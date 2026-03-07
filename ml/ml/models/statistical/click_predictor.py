"""Click prediction model -- Phase 2.

Predicts P(click | element_features, nd_profile) using logistic regression
trained on both browsing-mode and testing-mode session data.

The model answers: "Given this element and the user's ND profile, how
likely is the user to click it?"  Elements with unexpectedly low click
probability relative to their importance may indicate accessibility
barriers (the user *should* click but *can't find* or *can't reach* the
element).

Typical usage
-------------
>>> predictor = ClickPredictor()
>>> predictor.load(Path("models/click_predictor_v1"))
>>> p = predictor.predict(element, nd_categories=["adhd", "dyspraxia"])
>>> print(f"P(click) = {p:.3f}")
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import cross_val_score
from sklearn.preprocessing import StandardScaler

from ...config import ND_CATEGORIES
from ...data.schemas import ElementFeatureVector

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Feature extraction helpers
# ---------------------------------------------------------------------------

# Numeric fields extracted directly from ElementFeatureVector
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

# Boolean fields converted to 0/1
_BOOL_FEATURES: list[str] = [
    "has_aria_label",
    "has_role",
    "has_alt_text",
    "is_interactive",
    "is_form_element",
    "input_focus_without_label",
]


def _element_to_numeric(element: ElementFeatureVector) -> list[float]:
    """Extract numeric feature values from an element."""
    values: list[float] = []
    for feat in _NUMERIC_FEATURES:
        val = getattr(element, feat, 0)
        values.append(float(val) if val is not None else 0.0)
    for feat in _BOOL_FEATURES:
        values.append(1.0 if getattr(element, feat, False) else 0.0)
    return values


def _nd_one_hot(nd_categories: list[str]) -> list[float]:
    """One-hot encode ND categories (multi-label)."""
    encoding = [0.0] * len(ND_CATEGORIES)
    for cat in nd_categories:
        if cat in ND_CATEGORIES:
            encoding[ND_CATEGORIES.index(cat)] = 1.0
    return encoding


def _build_feature_names() -> list[str]:
    """Return ordered list of feature names matching the vector layout."""
    names = list(_NUMERIC_FEATURES) + list(_BOOL_FEATURES)
    names += [f"nd_{cat}" for cat in ND_CATEGORIES]
    return names


# ---------------------------------------------------------------------------
# Model class
# ---------------------------------------------------------------------------

class ClickPredictor:
    """Phase 2: Predict P(click | element_features, nd_profile).

    Uses L2-regularised logistic regression with standardised features.
    Lightweight enough to run in real-time during a live session.
    """

    def __init__(self) -> None:
        self.model: LogisticRegression | None = None
        self.scaler: StandardScaler | None = None
        self.feature_names: list[str] = _build_feature_names()

    # ------------------------------------------------------------------
    # Feature preparation
    # ------------------------------------------------------------------

    def prepare_features(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
    ) -> np.ndarray:
        """Convert element + ND profile to a flat feature vector.

        Returns shape ``(1, n_features)`` suitable for model input.
        """
        numeric = _element_to_numeric(element)
        nd_enc = _nd_one_hot(nd_categories)
        return np.array([numeric + nd_enc], dtype=np.float64)

    def prepare_features_batch(
        self,
        elements: list[ElementFeatureVector],
        nd_categories_per_element: list[list[str]],
    ) -> np.ndarray:
        """Vectorised batch preparation.

        Parameters
        ----------
        elements:
            List of N elements.
        nd_categories_per_element:
            List of N ND category lists (one per element).

        Returns
        -------
        np.ndarray of shape ``(N, n_features)``.
        """
        rows: list[list[float]] = []
        for el, cats in zip(elements, nd_categories_per_element):
            rows.append(_element_to_numeric(el) + _nd_one_hot(cats))
        return np.array(rows, dtype=np.float64)

    # ------------------------------------------------------------------
    # Training
    # ------------------------------------------------------------------

    def train(
        self,
        X: np.ndarray,
        y: np.ndarray,
        feature_names: list[str] | None = None,
        cv_folds: int = 5,
        class_weight: str | dict | None = "balanced",
        C: float = 1.0,
        max_iter: int = 1000,
    ) -> dict[str, Any]:
        """Train the logistic regression model.

        Parameters
        ----------
        X:
            Feature matrix of shape ``(n_samples, n_features)``.
        y:
            Binary labels ``(n_samples,)`` -- 1 if the user clicked, 0 otherwise.
        feature_names:
            Optional override for feature names (must match ``X.shape[1]``).
        cv_folds:
            Number of cross-validation folds for evaluation.
        class_weight:
            Passed to ``LogisticRegression``.  ``"balanced"`` handles
            click / no-click class imbalance.
        C:
            Inverse regularisation strength.
        max_iter:
            Maximum iterations for the solver.

        Returns
        -------
        dict
            Training metrics: accuracy, precision, recall, f1, auc,
            cv_auc_mean, cv_auc_std, n_samples, n_features.
        """
        if feature_names is not None:
            self.feature_names = feature_names

        logger.info(
            "Training ClickPredictor on %d samples, %d features",
            X.shape[0],
            X.shape[1],
        )

        # Standardise features
        self.scaler = StandardScaler()
        X_scaled = self.scaler.fit_transform(X)

        # Fit model
        self.model = LogisticRegression(
            C=C,
            class_weight=class_weight,
            max_iter=max_iter,
            solver="lbfgs",
            random_state=42,
        )
        self.model.fit(X_scaled, y)

        # Evaluate on training data (for logging; real eval uses held-out set)
        y_pred = self.model.predict(X_scaled)
        y_proba = self.model.predict_proba(X_scaled)[:, 1]

        metrics: dict[str, Any] = {
            "accuracy": float(accuracy_score(y, y_pred)),
            "precision": float(precision_score(y, y_pred, zero_division=0)),
            "recall": float(recall_score(y, y_pred, zero_division=0)),
            "f1": float(f1_score(y, y_pred, zero_division=0)),
            "auc": float(roc_auc_score(y, y_proba)) if len(set(y)) > 1 else 0.0,
            "n_samples": int(X.shape[0]),
            "n_features": int(X.shape[1]),
        }

        # Cross-validated AUC
        if cv_folds > 1 and len(set(y)) > 1:
            cv_scores = cross_val_score(
                LogisticRegression(
                    C=C,
                    class_weight=class_weight,
                    max_iter=max_iter,
                    solver="lbfgs",
                    random_state=42,
                ),
                X_scaled,
                y,
                cv=cv_folds,
                scoring="roc_auc",
            )
            metrics["cv_auc_mean"] = float(cv_scores.mean())
            metrics["cv_auc_std"] = float(cv_scores.std())

        logger.info("ClickPredictor training metrics: %s", metrics)
        return metrics

    # ------------------------------------------------------------------
    # Prediction
    # ------------------------------------------------------------------

    def predict(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
    ) -> float:
        """Return P(click) for a single element given an ND profile.

        Raises
        ------
        RuntimeError
            If the model has not been trained or loaded.
        """
        if self.model is None or self.scaler is None:
            raise RuntimeError("Model not trained or loaded.  Call train() or load() first.")

        X = self.prepare_features(element, nd_categories)
        X_scaled = self.scaler.transform(X)
        return float(self.model.predict_proba(X_scaled)[0, 1])

    def predict_batch(
        self,
        elements: list[ElementFeatureVector],
        nd_categories_per_element: list[list[str]],
    ) -> np.ndarray:
        """Return P(click) for a batch of elements.

        Returns
        -------
        np.ndarray of shape ``(N,)`` with probabilities.
        """
        if self.model is None or self.scaler is None:
            raise RuntimeError("Model not trained or loaded.")

        X = self.prepare_features_batch(elements, nd_categories_per_element)
        X_scaled = self.scaler.transform(X)
        return self.model.predict_proba(X_scaled)[:, 1]

    # ------------------------------------------------------------------
    # Feature importance
    # ------------------------------------------------------------------

    def get_feature_importance(self) -> dict[str, float]:
        """Return absolute logistic regression coefficients per feature.

        Useful for interpretability / debugging.
        """
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        coefs = np.abs(self.model.coef_[0])
        return dict(zip(self.feature_names, coefs.tolist()))

    # ------------------------------------------------------------------
    # Serialisation
    # ------------------------------------------------------------------

    def save(self, path: Path) -> None:
        """Save model, scaler, and feature names to a directory."""
        path = Path(path)
        path.mkdir(parents=True, exist_ok=True)

        joblib.dump(self.model, path / "model.joblib")
        joblib.dump(self.scaler, path / "scaler.joblib")
        joblib.dump(self.feature_names, path / "feature_names.joblib")
        logger.info("ClickPredictor saved to %s", path)

    def load(self, path: Path) -> None:
        """Load model, scaler, and feature names from a directory."""
        path = Path(path)
        self.model = joblib.load(path / "model.joblib")
        self.scaler = joblib.load(path / "scaler.joblib")
        self.feature_names = joblib.load(path / "feature_names.joblib")
        logger.info("ClickPredictor loaded from %s", path)
