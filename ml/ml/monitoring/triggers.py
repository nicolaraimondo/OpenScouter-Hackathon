"""Automatic retraining trigger logic.

Evaluates multiple signals to determine when models should be retrained:

    1. **Data volume**: Enough new sessions have been collected since the
       last training run.
    2. **Performance degradation**: The active model's recall has dropped
       below baseline by more than a configured percentage.
    3. **Data drift**: PSI or KS tests indicate significant distribution
       shift in production features.
    4. **Staleness**: Too many days have elapsed since the last training.

Any single trigger firing is sufficient to recommend retraining.  The
``check_triggers`` method returns a structured result indicating which
triggers fired and why.

Usage:
    trigger = RetrainingTrigger()
    should_retrain, reasons = trigger.check_triggers(
        new_testing_count=25,
        new_browsing_count=150,
        current_recall=0.58,
        baseline_recall=0.65,
        max_psi=0.25,
        last_trained=datetime(2026, 2, 15),
    )
    if should_retrain:
        print(f"Retraining recommended: {reasons}")
"""

from __future__ import annotations

import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Optional

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# RetrainingTrigger
# ---------------------------------------------------------------------------


class RetrainingTrigger:
    """Determines when to retrain models based on multiple signals.

    Each threshold can be customized at initialization.  The default
    values are tuned for the OpenScouter project's expected data
    velocity and model characteristics.

    Parameters
    ----------
    custom_thresholds:
        Optional dictionary of threshold overrides.  Valid keys match
        the class-level ``THRESHOLDS`` dictionary.
    """

    THRESHOLDS: dict[str, float | int] = {
        # Minimum new testing sessions to justify retraining.
        "new_testing_sessions": 20,
        # Minimum new browsing sessions (pre-training data).
        "new_browsing_sessions": 100,
        # Maximum acceptable recall drop (percentage points).
        "recall_drop_pct": 10.0,
        # PSI threshold for triggering on data drift.
        "psi_threshold": 0.2,
        # Maximum days between training runs.
        "max_days_since_train": 30,
    }

    def __init__(
        self,
        custom_thresholds: dict[str, float | int] | None = None,
    ) -> None:
        self._thresholds = dict(self.THRESHOLDS)
        if custom_thresholds:
            for key, value in custom_thresholds.items():
                if key in self._thresholds:
                    self._thresholds[key] = value
                else:
                    logger.warning("Unknown threshold key %r (ignored).", key)

    # ------------------------------------------------------------------
    # Core trigger evaluation
    # ------------------------------------------------------------------

    def check_triggers(
        self,
        new_testing_count: int = 0,
        new_browsing_count: int = 0,
        current_recall: float | None = None,
        baseline_recall: float | None = None,
        max_psi: float | None = None,
        last_trained: datetime | None = None,
    ) -> tuple[bool, list[str]]:
        """Check all retraining triggers.

        Parameters
        ----------
        new_testing_count:
            Number of new testing sessions since the last training run.
        new_browsing_count:
            Number of new browsing sessions since the last training run.
        current_recall:
            The active model's current finding recall on recent data.
        baseline_recall:
            The model's recall at training time (from the model registry).
        max_psi:
            Maximum PSI value observed across features in the latest
            drift check.
        last_trained:
            Datetime when the active model was last trained.

        Returns
        -------
        tuple[bool, list[str]]
            ``(should_retrain, triggered_reasons)``

            - ``should_retrain``: ``True`` if any trigger fired.
            - ``triggered_reasons``: Human-readable list of reasons.
        """
        reasons: list[str] = []

        # --- Trigger 1: New testing data volume ---
        testing_threshold = int(self._thresholds["new_testing_sessions"])
        if new_testing_count >= testing_threshold:
            reasons.append(
                f"data_volume_testing: {new_testing_count} new testing sessions "
                f"(>= {testing_threshold})"
            )

        # --- Trigger 2: New browsing data volume ---
        browsing_threshold = int(self._thresholds["new_browsing_sessions"])
        if new_browsing_count >= browsing_threshold:
            reasons.append(
                f"data_volume_browsing: {new_browsing_count} new browsing sessions "
                f"(>= {browsing_threshold})"
            )

        # --- Trigger 3: Performance degradation ---
        recall_drop_threshold = float(self._thresholds["recall_drop_pct"])
        if current_recall is not None and baseline_recall is not None:
            if baseline_recall > 0:
                drop_pct = ((baseline_recall - current_recall) / baseline_recall) * 100
                if drop_pct >= recall_drop_threshold:
                    reasons.append(
                        f"performance_drop: recall dropped {drop_pct:.1f}% "
                        f"(from {baseline_recall:.3f} to {current_recall:.3f}, "
                        f"threshold {recall_drop_threshold:.1f}%)"
                    )

        # --- Trigger 4: Data drift ---
        psi_threshold = float(self._thresholds["psi_threshold"])
        if max_psi is not None and max_psi > psi_threshold:
            reasons.append(
                f"data_drift: max PSI={max_psi:.4f} > {psi_threshold:.2f}"
            )

        # --- Trigger 5: Staleness ---
        max_days = int(self._thresholds["max_days_since_train"])
        if last_trained is not None:
            # Ensure timezone-aware comparison.
            now = datetime.now(tz=timezone.utc)
            if last_trained.tzinfo is None:
                last_trained = last_trained.replace(tzinfo=timezone.utc)
            days_since = (now - last_trained).days
            if days_since >= max_days:
                reasons.append(
                    f"staleness: {days_since} days since last training "
                    f"(>= {max_days})"
                )

        should_retrain = len(reasons) > 0

        if should_retrain:
            logger.info(
                "RETRAIN RECOMMENDED: %d trigger(s) fired: %s",
                len(reasons),
                "; ".join(reasons),
            )
        else:
            logger.info("No retraining triggers fired.")

        return should_retrain, reasons

    # ------------------------------------------------------------------
    # Status reporting
    # ------------------------------------------------------------------

    def get_status(
        self,
        new_testing_count: int = 0,
        new_browsing_count: int = 0,
        current_recall: float | None = None,
        baseline_recall: float | None = None,
        max_psi: float | None = None,
        last_trained: datetime | None = None,
    ) -> dict[str, Any]:
        """Return detailed trigger status for dashboard display.

        Evaluates each trigger independently and returns a structured
        status report suitable for rendering in the OpenScouter admin
        dashboard.

        Parameters
        ----------
        Same as ``check_triggers``.

        Returns
        -------
        dict
            Status report with keys:
            - ``"should_retrain"`` (bool)
            - ``"triggered_reasons"`` (list[str])
            - ``"triggers"`` (dict of individual trigger statuses)
            - ``"thresholds"`` (dict of current threshold values)
            - ``"checked_at"`` (ISO timestamp)
        """
        should_retrain, reasons = self.check_triggers(
            new_testing_count=new_testing_count,
            new_browsing_count=new_browsing_count,
            current_recall=current_recall,
            baseline_recall=baseline_recall,
            max_psi=max_psi,
            last_trained=last_trained,
        )

        # Compute individual trigger details.
        testing_threshold = int(self._thresholds["new_testing_sessions"])
        browsing_threshold = int(self._thresholds["new_browsing_sessions"])
        recall_drop_threshold = float(self._thresholds["recall_drop_pct"])
        psi_threshold = float(self._thresholds["psi_threshold"])
        max_days = int(self._thresholds["max_days_since_train"])

        # Recall drop calculation.
        recall_drop_pct: float | None = None
        if current_recall is not None and baseline_recall is not None and baseline_recall > 0:
            recall_drop_pct = ((baseline_recall - current_recall) / baseline_recall) * 100

        # Days since training.
        days_since: int | None = None
        if last_trained is not None:
            now = datetime.now(tz=timezone.utc)
            if last_trained.tzinfo is None:
                last_trained = last_trained.replace(tzinfo=timezone.utc)
            days_since = (now - last_trained).days

        triggers = {
            "data_volume_testing": {
                "current": new_testing_count,
                "threshold": testing_threshold,
                "fired": new_testing_count >= testing_threshold,
            },
            "data_volume_browsing": {
                "current": new_browsing_count,
                "threshold": browsing_threshold,
                "fired": new_browsing_count >= browsing_threshold,
            },
            "performance_drop": {
                "current_recall": current_recall,
                "baseline_recall": baseline_recall,
                "drop_pct": recall_drop_pct,
                "threshold_pct": recall_drop_threshold,
                "fired": recall_drop_pct is not None and recall_drop_pct >= recall_drop_threshold,
            },
            "data_drift": {
                "max_psi": max_psi,
                "threshold": psi_threshold,
                "fired": max_psi is not None and max_psi > psi_threshold,
            },
            "staleness": {
                "days_since_train": days_since,
                "max_days": max_days,
                "last_trained": last_trained.isoformat() if last_trained else None,
                "fired": days_since is not None and days_since >= max_days,
            },
        }

        return {
            "should_retrain": should_retrain,
            "triggered_reasons": reasons,
            "triggers": triggers,
            "thresholds": dict(self._thresholds),
            "checked_at": datetime.now(tz=timezone.utc).isoformat(),
        }
