"""Quality gates for model promotion.

Defines per-phase metric thresholds that a trained model must meet before
it can be promoted to the model registry and eventually activated for
production inference.

Each phase has its own set of metrics and minimum/maximum acceptable values.
The validator checks all thresholds and returns a pass/fail decision along
with detailed failure reasons.

Usage:
    validator = ModelValidator(phase="statistical")
    passed, failures = validator.validate({
        "click_auc": 0.72,
        "frustration_f1": 0.48,
        "behavioral_similarity": 0.65,
    })
    if not passed:
        print(f"Gate failed: {failures}")
"""

from __future__ import annotations

import logging
from typing import Any

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Phase-specific thresholds
# ---------------------------------------------------------------------------

# Keys ending in ``_max`` are upper-bound thresholds (metric must be <= value).
# All other keys are lower-bound thresholds (metric must be >= value).

PHASE_THRESHOLDS: dict[str, dict[str, float]] = {
    "rules": {
        # Phase 1: Basic coverage and false positive control.
        "finding_coverage": 0.5,
        "false_positive_rate_max": 0.4,
    },
    "statistical": {
        # Phase 2: Statistical ML models must beat rules baseline.
        "click_auc": 0.65,
        "frustration_f1": 0.5,
        "behavioral_similarity": 0.6,
    },
    "deep": {
        # Phase 3: Deep learning models must substantially improve.
        "sequence_perplexity_max": 10.0,
        "finding_recall": 0.7,
        "behavioral_similarity": 0.75,
        "nd_differentiation_score": 0.5,
    },
}


# ---------------------------------------------------------------------------
# ModelValidator
# ---------------------------------------------------------------------------


class ModelValidator:
    """Validates model metrics against phase-specific quality gates.

    Parameters
    ----------
    phase:
        Training phase: ``"rules"``, ``"statistical"``, or ``"deep"``.
    custom_thresholds:
        Optional dictionary of metric thresholds to override the defaults.
    """

    def __init__(
        self,
        phase: str,
        custom_thresholds: dict[str, float] | None = None,
    ) -> None:
        if phase not in PHASE_THRESHOLDS:
            raise ValueError(
                f"Unknown phase: {phase!r}.  "
                f"Valid phases: {list(PHASE_THRESHOLDS.keys())}"
            )

        self.phase = phase
        self._thresholds = dict(PHASE_THRESHOLDS[phase])

        if custom_thresholds:
            self._thresholds.update(custom_thresholds)

    def validate(self, metrics: dict[str, float]) -> tuple[bool, list[str]]:
        """Validate metrics against quality gate thresholds.

        Parameters
        ----------
        metrics:
            Dictionary of metric names to float values produced by the
            evaluation step.

        Returns
        -------
        tuple[bool, list[str]]
            ``(passed, failure_reasons)``

            - ``passed``: ``True`` if all thresholds are satisfied.
            - ``failure_reasons``: List of human-readable strings describing
              each failed threshold.  Empty if all passed.
        """
        failures: list[str] = []

        for metric_name, threshold in self._thresholds.items():
            is_upper_bound = metric_name.endswith("_max")

            # Derive the actual metric key (strip ``_max`` suffix for lookups).
            lookup_key = metric_name[:-4] if is_upper_bound else metric_name

            value = metrics.get(lookup_key)

            if value is None:
                # Metric not available -- treat as a soft warning, not a failure.
                logger.warning(
                    "Metric %r not found in evaluation results.  "
                    "Gate check skipped for this metric.",
                    lookup_key,
                )
                continue

            if is_upper_bound:
                if value > threshold:
                    msg = (
                        f"{lookup_key} = {value:.4f} exceeds maximum "
                        f"threshold {threshold:.4f}"
                    )
                    failures.append(msg)
                    logger.info("GATE FAIL: %s", msg)
                else:
                    logger.info(
                        "GATE PASS: %s = %.4f <= %.4f (max)",
                        lookup_key, value, threshold,
                    )
            else:
                if value < threshold:
                    msg = (
                        f"{metric_name} = {value:.4f} below minimum "
                        f"threshold {threshold:.4f}"
                    )
                    failures.append(msg)
                    logger.info("GATE FAIL: %s", msg)
                else:
                    logger.info(
                        "GATE PASS: %s = %.4f >= %.4f",
                        metric_name, value, threshold,
                    )

        passed = len(failures) == 0

        if passed:
            logger.info(
                "Quality gate PASSED for phase %r.  All %d thresholds met.",
                self.phase,
                len(self._thresholds),
            )
        else:
            logger.warning(
                "Quality gate FAILED for phase %r.  %d / %d thresholds not met.",
                self.phase,
                len(failures),
                len(self._thresholds),
            )

        return passed, failures

    def get_thresholds(self) -> dict[str, float]:
        """Return a copy of the current thresholds.

        Returns
        -------
        dict[str, float]
            Metric name to threshold value mapping.
        """
        return dict(self._thresholds)

    def summary(self, metrics: dict[str, float]) -> dict[str, dict[str, Any]]:
        """Produce a detailed summary of each metric vs its threshold.

        Useful for dashboard display and audit logging.

        Parameters
        ----------
        metrics:
            Evaluation metrics dictionary.

        Returns
        -------
        dict[str, dict]
            Mapping of metric name to:
            ``{"value": float | None, "threshold": float, "direction": str, "passed": bool}``
        """
        result: dict[str, dict[str, Any]] = {}

        for metric_name, threshold in self._thresholds.items():
            is_upper_bound = metric_name.endswith("_max")
            lookup_key = metric_name[:-4] if is_upper_bound else metric_name
            value = metrics.get(lookup_key)

            if value is None:
                passed = None  # Unknown
            elif is_upper_bound:
                passed = value <= threshold
            else:
                passed = value >= threshold

            result[metric_name] = {
                "value": value,
                "threshold": threshold,
                "direction": "max" if is_upper_bound else "min",
                "passed": passed,
            }

        return result
