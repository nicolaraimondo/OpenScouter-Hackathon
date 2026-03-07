"""Dwell-time (hover duration) prediction model -- Phase 2.

Predicts expected hover_duration_ms given element features and an ND
profile, using gradient-boosted regression (XGBoost).

The model answers: "How long should a user with this ND profile hover
over this element?"  Observed dwell times significantly above or below
the prediction surface accessibility issues:

*  **Much longer than predicted** -- cognitive overload, unclear content,
   indecision (anxiety), reading difficulty (dyslexia).
*  **Much shorter than predicted** -- element may be missed entirely,
   or the user is distracted / frustrated.

Typical usage
-------------
>>> model = DwellTimePredictor()
>>> model.load(Path("models/dwell_v1"))
>>> predicted_ms = model.predict(element, nd_categories=["dyslexia"])
>>> residual = element.hover_duration_max_ms - predicted_ms
>>> if residual > 3000:  # 3s above expected
...     print("Potential reading difficulty")
"""

from __future__ import annotations

import logging
from pathlib import Path
from typing import Any

import joblib
import numpy as np
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
)
from xgboost import XGBRegressor

from ...config import ND_CATEGORIES
from ...data.schemas import ElementFeatureVector

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Feature extraction (shared layout with other statistical models)
# ---------------------------------------------------------------------------

_NUMERIC_FEATURES: list[str] = [
    "click_count",
    "rage_click_count",
    "rage_click_max_burst",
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


def _element_to_numeric(element: ElementFeatureVector) -> list[float]:
    """Extract numeric feature values from an element.

    Note: ``hover_duration_max_ms`` is deliberately excluded because it
    is the prediction target.
    """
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


def _build_feature_names() -> list[str]:
    """Ordered feature names matching the vector layout."""
    names = list(_NUMERIC_FEATURES) + list(_BOOL_FEATURES)
    names += [f"nd_{cat}" for cat in ND_CATEGORIES]
    return names


# ---------------------------------------------------------------------------
# Model class
# ---------------------------------------------------------------------------

class DwellTimePredictor:
    """Phase 2: Predict hover_duration_ms given element + ND profile.

    Uses XGBoost regression.  Predictions are floored at 0 (negative
    dwell times are not meaningful).
    """

    def __init__(self) -> None:
        self.model: XGBRegressor | None = None
        self.feature_names: list[str] = _build_feature_names()

    # ------------------------------------------------------------------
    # Feature preparation
    # ------------------------------------------------------------------

    def prepare_features(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
    ) -> np.ndarray:
        """Convert element + ND profile to a feature vector.

        Returns shape ``(1, n_features)``.
        """
        numeric = _element_to_numeric(element)
        nd_enc = _nd_one_hot(nd_categories)
        return np.array([numeric + nd_enc], dtype=np.float64)

    def prepare_features_batch(
        self,
        elements: list[ElementFeatureVector],
        nd_categories_per_element: list[list[str]],
    ) -> np.ndarray:
        """Batch version. Returns ``(N, n_features)``."""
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
        n_estimators: int = 300,
        max_depth: int = 6,
        learning_rate: float = 0.1,
        eval_set: tuple[np.ndarray, np.ndarray] | None = None,
    ) -> dict[str, Any]:
        """Train the XGBoost regressor.

        Parameters
        ----------
        X:
            Feature matrix ``(n_samples, n_features)``.
        y:
            Target values ``(n_samples,)`` -- hover_duration_ms.
        n_estimators:
            Number of boosting rounds.
        max_depth:
            Maximum tree depth.
        learning_rate:
            XGBoost learning rate (eta).
        eval_set:
            Optional ``(X_val, y_val)`` for early stopping / monitoring.

        Returns
        -------
        dict
            Training metrics: mse, rmse, mae, r2, n_samples, n_features.
        """
        logger.info(
            "Training DwellTimePredictor on %d samples, %d features",
            X.shape[0],
            X.shape[1],
        )

        self.model = XGBRegressor(
            n_estimators=n_estimators,
            max_depth=max_depth,
            learning_rate=learning_rate,
            objective="reg:squarederror",
            random_state=42,
            n_jobs=-1,
        )

        fit_params: dict[str, Any] = {}
        if eval_set is not None:
            X_val, y_val = eval_set
            fit_params["eval_set"] = [(X_val, y_val)]
            fit_params["verbose"] = False

        self.model.fit(X, y, **fit_params)

        # Training metrics
        y_pred = np.maximum(self.model.predict(X), 0.0)
        mse = float(mean_squared_error(y, y_pred))
        metrics: dict[str, Any] = {
            "mse": mse,
            "rmse": float(np.sqrt(mse)),
            "mae": float(mean_absolute_error(y, y_pred)),
            "r2": float(r2_score(y, y_pred)),
            "n_samples": int(X.shape[0]),
            "n_features": int(X.shape[1]),
            "y_mean": float(y.mean()),
            "y_std": float(y.std()),
        }

        # Validation metrics
        if eval_set is not None:
            X_val, y_val = eval_set
            y_val_pred = np.maximum(self.model.predict(X_val), 0.0)
            val_mse = float(mean_squared_error(y_val, y_val_pred))
            metrics["val_mse"] = val_mse
            metrics["val_rmse"] = float(np.sqrt(val_mse))
            metrics["val_mae"] = float(mean_absolute_error(y_val, y_val_pred))
            metrics["val_r2"] = float(r2_score(y_val, y_val_pred))

        logger.info("DwellTimePredictor training metrics: %s", metrics)
        return metrics

    # ------------------------------------------------------------------
    # Prediction
    # ------------------------------------------------------------------

    def predict(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
    ) -> float:
        """Predict expected hover_duration_ms for a single element.

        Returns
        -------
        float
            Predicted dwell time in milliseconds (>= 0).

        Raises
        ------
        RuntimeError
            If model not trained or loaded.
        """
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        X = self.prepare_features(element, nd_categories)
        pred = float(self.model.predict(X)[0])
        return max(pred, 0.0)

    def predict_batch(
        self,
        elements: list[ElementFeatureVector],
        nd_categories_per_element: list[list[str]],
    ) -> np.ndarray:
        """Batch prediction. Returns array of shape ``(N,)`` (all >= 0)."""
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        X = self.prepare_features_batch(elements, nd_categories_per_element)
        return np.maximum(self.model.predict(X), 0.0)

    def predict_residual(
        self,
        element: ElementFeatureVector,
        nd_categories: list[str],
    ) -> float:
        """Return observed - predicted dwell time (ms).

        Positive residual means the user dwelled longer than expected
        (potential cognitive load issue).  Negative means shorter than
        expected (potential miss / distraction).
        """
        predicted = self.predict(element, nd_categories)
        observed = float(element.hover_duration_max_ms)
        return observed - predicted

    # ------------------------------------------------------------------
    # Feature importance
    # ------------------------------------------------------------------

    def get_feature_importance(self, importance_type: str = "gain") -> dict[str, float]:
        """Return XGBoost feature importance scores."""
        if self.model is None:
            raise RuntimeError("Model not trained or loaded.")

        booster = self.model.get_booster()
        raw_importance = booster.get_score(importance_type=importance_type)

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
        logger.info("DwellTimePredictor saved to %s", path)

    def load(self, path: Path) -> None:
        """Load model and feature names from a directory."""
        path = Path(path)
        self.model = joblib.load(path / "model.joblib")
        self.feature_names = joblib.load(path / "feature_names.joblib")
        logger.info("DwellTimePredictor loaded from %s", path)
