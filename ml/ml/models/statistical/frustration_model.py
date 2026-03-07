"""Frustration (rage-click) prediction model -- Phase 2.

Predicts P(rage_click | element_features, nd_profile, context) using
an XGBoost classifier.  Testing-mode sessions provide emotion labels
as additional context features; browsing-mode sessions use behavioural
signals only.

The model answers: "Given this element, the user's ND profile, and
optional emotional context, how likely is the user to rage-click?"
High-probability elements are strong candidates for accessibility
findings.

Typical usage
-------------
>>> model = FrustrationPredictor()
>>> model.load(Path("models/frustration_v1"))
>>> p = model.predict_proba(element, ["dyspraxia"], context={"dominant_emotion": "angry"})
>>> print(f"P(rage_click) = {p:.3f}")
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from xgboost import XGBClassifier

from ...config import DEEPFACE_EMOTIONS, ND_CATEGORIES, NEGATIVE_EMOTIONS
from ...data.schemas import ElementFeatureVector

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Feature extraction
# ---------------------------------------------------------------------------

_NUMERIC_FEATURES: list[str] = [
    "click_count",
    "rage_click_count",
    "rage_click_max_burst",
    "hover_duration_max_ms",
    "hover_count",
    "scrolls_before_reaching",
    "tab_navigations_to_reach",
    "negative_emotion_pct",
    "emotion_variance",
    "confusion_keyword_count",
    "selector_depth",
    "viewport_x",
    "viewport_y",
    "issue_score",
]

_BOOL_FEATURES: list[str] = [
    "has_aria_label",
    "has_role",
    "has_alt_text",
    "is_interactive",
    "is_form_element",
    "input_focus_without_label",
]

# Context features from the optional context dict
_CONTEXT_EMOTION_FEATURES: list[str] = [f"ctx_emotion_{e}" for e in DEEPFACE_EMOTIONS]
_CONTEXT_EXTRA_FEATURES: list[str] = [
    "ctx_session_duration_s",
    "ctx_events_so_far",
    "ctx_time_since_last_click_ms",
]


def _element_to_numeric(element: ElementFeatureVector) -> list[float]:
    """Extract numeric values from an ElementFeatureVector."""
    values: list[float] = []
    for feat in _NUMERIC_FEATURES:
        val = getattr(element, feat, 0)
        values.append(float(val) if val is not None else 0.0)
    for feat in _BOOL_FEATURES:
        values.append(1.0 if getattr(element, feat, False) else 0.0)
    return values


def _nd_one_hot(nd_categories: list[str]) -> list[float]:
    """Multi-label one-hot encoding for ND categories."""
    encoding = [0.0] * len(ND_CATEGORIES)
    for cat in nd_categories:
        if cat in ND_CATEGORIES:
            encoding[ND_CATEGORIES.index(cat)] = 1.0
    return encoding


def _context_features(context: dict[str, Any] | None) -> list[float]:
    """Extract context features (emotion + session context).

    Missing context is represented as zeros (graceful degradation for
    browsing-mode data which has no emotion labels).
    """
    if context is None:
        context = {}

    # Per-emotion scores (from facial snapshot closest to the event)
    emotion_scores: list[float] = []
    emotions_dict: dict[str, float] = context.get("emotions", {})
    for emotion in DEEPFACE_EMOTIONS:
        emotion_scores.append(float(emotions_dict.get(emotion, 0.0)))

    # Extra context
    extras: list[float] = [
        float(context.get("session_duration_s", 0)),
        float(context.get("events_so_far", 0)),
        float(context.get("time_since_last_click_ms", 0)),
    ]

    return emotion_scores + extras


def _build_feature_names() -> list[str]:
    """Ordered feature names matching the full vector layout."""
    names = list(_NUMERIC_FEATURES) + list(_BOOL_FEATURES)
    names += [f"nd_{cat}" for cat in ND_CATEGORIES]
    names += _CONTEXT_EMOTION_FEATURES + _CONTEXT_EXTRA_FEATURES
    return names


# ---------------------------------------------------------------------------
# Model class
# ---------------------------------------------------------------------------

class FrustrationPredictor:
    """Phase 2: Predict P(rage_click | element, nd_profile, context).

    Uses XGBoost for its ability to handle missing features (browsing
    mode has no emotion context), class imbalance via ``scale_pos_weight``,
    and native feature importance.
    """

    def __init__(self) -> None:
        self.model: XGBClassifier | None = None
        self.feature_names: list[str] = _build_feature_names()

    # ------------------------------------------------------------------
    # Feature preparation
    # ------------------------------------------------------------------

    def prepare_features(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
        context: dict[str, Any] | None = None,
    ) -> np.ndarray:
        """Convert element + ND profile + context to a flat feature vector.

        Returns shape ``(1, n_features)``.
        """
        numeric = _element_to_numeric(element)
        nd_enc = _nd_one_hot(nd_categories)
        ctx = _context_features(context)
        return np.array([numeric + nd_enc + ctx], dtype=np.float64)

    def prepare_features_batch(
        self,
        elements: list[ElementFeatureVector],
        nd_categories_list: list[list[str]],
        contexts: list[dict[str, Any] | None] | None = None,
    ) -> np.ndarray:
        """Batch version of ``prepare_features``.

        Parameters
        ----------
        elements:
            N elements.
        nd_categories_list:
            N lists of ND categories.
        contexts:
            N context dicts (or None for all).

        Returns
        -------
        np.ndarray of shape ``(N, n_features)``.
        """
        if contexts is None:
            contexts = [None] * len(elements)
        rows: list[list[float]] = []
        for el, cats, ctx in zip(elements, nd_categories_list, contexts):
            rows.append(
                _element_to_numeric(el) + _nd_one_hot(cats) + _context_features(ctx)
            )
        return np.array(rows, dtype=np.float64)

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    def train(
        self,
        X: np.ndarray,
        y: np.ndarray,
        sample_weights: np.ndarray | None = None,
        n_estimators: int = 200,
        max_depth: int = 6,
        learning_rate: float = 0.1,
        scale_pos_weight: float | None = None,
        eval_set: tuple[np.ndarray, np.ndarray] | None = None,
    ) -> dict[str, Any]:
        """Train the XGBoost frustration classifier.

        Parameters
        ----------
        X:
            Feature matrix ``(n_samples, n_features)``.
        y:
            Binary labels ``(n_samples,)`` -- 1 if rage-click, 0 otherwise.
        sample_weights:
            Optional per-sample weights.  Recommended: give higher weight
            to testing-mode samples (which have emotion labels).
        n_estimators:
            Number of boosting rounds.
        max_depth:
            Maximum tree depth.
        learning_rate:
            XGBoost learning rate (eta).
        scale_pos_weight:
            Balances the positive and negative class weights.  If None,
            auto-computed as ``n_negative / n_positive``.
        eval_set:
            Optional ``(X_val, y_val)`` tuple for early stopping.

        Returns
        -------
        dict
            Training metrics.
        """
        logger.info(
            "Training FrustrationPredictor on %d samples, %d features",
            X.shape[0],
            X.shape[1],
        )

        # Auto-compute class weight if not provided
        if scale_pos_weight is None:
            n_pos = int(y.sum())
            n_neg = len(y) - n_pos
            scale_pos_weight = n_neg / max(n_pos, 1)

        self.model = XGBClassifier(
            n_estimators=n_estimators,
            max_depth=max_depth,
            learning_rate=learning_rate,
            scale_pos_weight=scale_pos_weight,
            use_label_encoder=False,
            eval_metric="logloss",
            random_state=42,
            n_jobs=-1,
        )

        fit_params: dict[str, Any] = {}
        if sample_weights is not None:
            fit_params["sample_weight"] = sample_weights
        if eval_set is not None:
            X_val, y_val = eval_set
            fit_params["eval_set"] = [(X_val, y_val)]
            fit_params["verbose"] = False

        self.model.fit(X, y, **fit_params)

        # Compute metrics on training data
        y_pred = self.model.predict(X)
        y_proba = self.model.predict_proba(X)[:, 1]

        metrics: dict[str, Any] = {
            "accuracy": float(accuracy_score(y, y_pred)),
            "precision": float(precision_score(y, y_pred, zero_division=0)),
            "recall": float(recall_score(y, y_pred, zero_division=0)),
            "f1": float(f1_score(y, y_pred, zero_division=0)),
            "auc": float(roc_auc_score(y, y_proba)) if len(set(y)) > 1 else 0.0,
            "n_samples": int(X.shape[0]),
            "n_features": int(X.shape[1]),
            "n_positive": int(y.sum()),
            "n_negative": int(len(y) - y.sum()),
            "scale_pos_weight": float(scale_pos_weight),
        }

        # Validation metrics
        if eval_set is not None:
            X_val, y_val = eval_set
            y_val_pred = self.model.predict(X_val)
            y_val_proba = self.model.predict_proba(X_val)[:, 1]
            metrics["val_accuracy"] = float(accuracy_score(y_val, y_val_pred))
            metrics["val_f1"] = float(f1_score(y_val, y_val_pred, zero_division=0))
            metrics["val_auc"] = (
                float(roc_auc_score(y_val, y_val_proba))
                if len(set(y_val)) > 1
                else 0.0
            )

        logger.info("FrustrationPredictor training metrics: %s", metrics)
        return metrics

    # ------------------------------------------------------------------
    # Prediction
    # ------------------------------------------------------------------

    def predict_proba(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
        context: dict[str, Any] | None = None,
    ) -> float:
        """Return P(rage_click) for a single element.

        Raises
        ------
        RuntimeError
            If model not trained or loaded.
        """
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        X = self.prepare_features(element, nd_categories, context)
        return float(self.model.predict_proba(X)[0, 1])

    def predict_proba_batch(
        self,
        elements: list[ElementFeatureVector],
        nd_categories_list: list[list[str]],
        contexts: list[dict[str, Any] | None] | None = None,
    ) -> np.ndarray:
        """Batch P(rage_click). Returns array of shape ``(N,)``."""
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        X = self.prepare_features_batch(elements, nd_categories_list, contexts)
        return self.model.predict_proba(X)[:, 1]

    # ------------------------------------------------------------------
    # Feature importance
    # ------------------------------------------------------------------

    def get_feature_importance(self, importance_type: str = "gain") -> dict[str, float]:
        """Return XGBoost feature importance scores.

        Parameters
        ----------
        importance_type:
            One of ``"gain"``, ``"weight"``, ``"cover"``.
        """
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        booster = self.model.get_booster()
        raw_importance = booster.get_score(importance_type=importance_type)

        # Map internal feature names (f0, f1, ...) to our names
        importance: dict[str, float] = {}
        for internal_name, score in raw_importance.items():
            idx = int(internal_name.replace("f", ""))
            if idx < len(self.feature_names):
                importance[self.feature_names[idx]] = float(score)

        return dict(sorted(importance.items(), key=lambda kv: kv[1], reverse=True))

    # ------------------------------------------------------------------
    # Serialisation
    # ------------------------------------------------------------------

    def save(self, path: Path) -> None:
        """Save model and feature names to a directory."""
        path = Path(path)
        path.mkdir(parents=True, exist_ok=True)

        joblib.dump(self.model, path / "model.joblib")
        joblib.dump(self.feature_names, path / "feature_names.joblib")
        logger.info("FrustrationPredictor saved to %s", path)

    def load(self, path: Path) -> None:
        """Load model and feature names from a directory."""
        path = Path(path)
        self.model = joblib.load(path / "model.joblib")
        self.feature_names = joblib.load(path / "feature_names.joblib")
        logger.info("FrustrationPredictor loaded from %s", path)
