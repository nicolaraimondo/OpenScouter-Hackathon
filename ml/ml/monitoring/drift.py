"""Data drift detection using PSI and KS tests.

Monitors whether the distribution of incoming session features has shifted
relative to the training data distribution.  Drift is a key signal for
triggering model retraining.

Two complementary statistical tests are used:

    - **PSI (Population Stability Index)**: Measures overall distributional
      shift by comparing binned histograms.  Industry thresholds:
      PSI < 0.1 = no significant change, 0.1-0.2 = moderate,
      PSI > 0.2 = significant drift.

    - **KS (Kolmogorov-Smirnov) test**: Non-parametric test for whether
      two samples come from the same distribution.  Returns a p-value;
      small p-values (< alpha) indicate statistically significant drift.

Usage:
    monitor = DriftMonitor(reference_data=training_features)
    report = monitor.check(new_data=production_features)
    for feature, info in report["features"].items():
        if info["drifted"]:
            print(f"DRIFT: {feature} PSI={info['psi']:.3f}")
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from typing import Any

import numpy as np
from scipy import stats

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Statistical tests
# ---------------------------------------------------------------------------


def population_stability_index(
    expected: np.ndarray,
    actual: np.ndarray,
    bins: int = 10,
    eps: float = 1e-6,
) -> float:
    """Population Stability Index (PSI) between two distributions.

    PSI measures the shift between an expected (reference) distribution
    and an actual (current) distribution by comparing their binned
    histograms.

    Parameters
    ----------
    expected:
        Reference distribution values (1D array from training data).
    actual:
        Current distribution values (1D array from production data).
    bins:
        Number of equal-width bins for histogram comparison.
    eps:
        Small constant added to bin counts to avoid log(0).

    Returns
    -------
    float
        PSI value.  Interpretation:
        - < 0.10: No significant shift
        - 0.10 - 0.20: Moderate shift (monitor closely)
        - > 0.20: Significant shift (retrain recommended)
    """
    expected = np.asarray(expected, dtype=np.float64).ravel()
    actual = np.asarray(actual, dtype=np.float64).ravel()

    if len(expected) == 0 or len(actual) == 0:
        return 0.0

    # Compute bin edges from the combined range.
    combined_min = min(expected.min(), actual.min())
    combined_max = max(expected.max(), actual.max())

    if combined_max - combined_min < 1e-12:
        # All values are identical -- no drift.
        return 0.0

    bin_edges = np.linspace(combined_min, combined_max, bins + 1)

    # Compute normalized histograms (proportions, not counts).
    expected_counts, _ = np.histogram(expected, bins=bin_edges)
    actual_counts, _ = np.histogram(actual, bins=bin_edges)

    expected_pct = (expected_counts + eps) / (expected_counts.sum() + eps * bins)
    actual_pct = (actual_counts + eps) / (actual_counts.sum() + eps * bins)

    # PSI = sum( (actual_pct - expected_pct) * ln(actual_pct / expected_pct) )
    psi = float(np.sum((actual_pct - expected_pct) * np.log(actual_pct / expected_pct)))

    return max(psi, 0.0)  # PSI is non-negative by construction.


def ks_test(
    reference: np.ndarray,
    current: np.ndarray,
) -> tuple[float, float]:
    """Two-sample Kolmogorov-Smirnov test.

    Tests whether two samples come from the same continuous distribution.

    Parameters
    ----------
    reference:
        Reference sample (1D array).
    current:
        Current sample (1D array).

    Returns
    -------
    tuple[float, float]
        ``(ks_statistic, p_value)``.

        - ``ks_statistic``: Maximum absolute difference between the two
          empirical CDFs.  Range ``[0.0, 1.0]``.
        - ``p_value``: Probability of observing this statistic under the
          null hypothesis (same distribution).  Small values (< alpha)
          reject the null.
    """
    reference = np.asarray(reference, dtype=np.float64).ravel()
    current = np.asarray(current, dtype=np.float64).ravel()

    if len(reference) < 2 or len(current) < 2:
        return 0.0, 1.0

    statistic, p_value = stats.ks_2samp(reference, current)
    return float(statistic), float(p_value)


# ---------------------------------------------------------------------------
# Multi-feature drift detection
# ---------------------------------------------------------------------------


def detect_feature_drift(
    reference_features: dict[str, np.ndarray],
    current_features: dict[str, np.ndarray],
    psi_threshold: float = 0.2,
    ks_alpha: float = 0.05,
    psi_bins: int = 10,
) -> dict[str, dict[str, Any]]:
    """Check drift for each feature independently.

    Runs both PSI and KS tests on each feature and flags features where
    either test indicates significant drift.

    Parameters
    ----------
    reference_features:
        Dictionary mapping feature names to reference arrays (training data).
    current_features:
        Dictionary mapping feature names to current arrays (production data).
    psi_threshold:
        PSI value above which drift is flagged.
    ks_alpha:
        Significance level for the KS test.
    psi_bins:
        Number of bins for PSI computation.

    Returns
    -------
    dict[str, dict]
        Mapping of feature_name to:
        ``{"psi": float, "ks_stat": float, "ks_pvalue": float, "drifted": bool, "drift_reasons": list[str]}``
    """
    results: dict[str, dict[str, Any]] = {}

    # Only check features present in both sets.
    shared_features = set(reference_features.keys()) & set(current_features.keys())

    for feature_name in sorted(shared_features):
        ref_vals = reference_features[feature_name]
        cur_vals = current_features[feature_name]

        psi = population_stability_index(ref_vals, cur_vals, bins=psi_bins)
        ks_stat, ks_pvalue = ks_test(ref_vals, cur_vals)

        drift_reasons: list[str] = []
        if psi > psi_threshold:
            drift_reasons.append(f"PSI={psi:.4f} > {psi_threshold}")
        if ks_pvalue < ks_alpha:
            drift_reasons.append(f"KS p-value={ks_pvalue:.6f} < {ks_alpha}")

        drifted = len(drift_reasons) > 0

        results[feature_name] = {
            "psi": psi,
            "ks_stat": ks_stat,
            "ks_pvalue": ks_pvalue,
            "drifted": drifted,
            "drift_reasons": drift_reasons,
        }

        if drifted:
            logger.warning(
                "DRIFT detected in feature %r: %s",
                feature_name,
                "; ".join(drift_reasons),
            )

    return results


# ---------------------------------------------------------------------------
# DriftMonitor
# ---------------------------------------------------------------------------


class DriftMonitor:
    """Stateful drift monitor that tracks reference distributions.

    Initialize with reference (training) data, then call ``check()``
    with new production data to detect drift.

    Parameters
    ----------
    reference_data:
        Dictionary mapping feature names to reference arrays.
    psi_threshold:
        PSI value above which drift is flagged.
    ks_alpha:
        Significance level for the KS test.
    psi_bins:
        Number of bins for PSI computation.
    """

    def __init__(
        self,
        reference_data: dict[str, np.ndarray],
        psi_threshold: float = 0.2,
        ks_alpha: float = 0.05,
        psi_bins: int = 10,
    ) -> None:
        self.reference = {k: np.asarray(v) for k, v in reference_data.items()}
        self.psi_threshold = psi_threshold
        self.ks_alpha = ks_alpha
        self.psi_bins = psi_bins

        # Track history for trend analysis.
        self._check_history: list[dict[str, Any]] = []

    def check(self, new_data: dict[str, np.ndarray]) -> dict[str, Any]:
        """Run drift detection on new data against the reference.

        Parameters
        ----------
        new_data:
            Dictionary mapping feature names to current arrays.

        Returns
        -------
        dict
            Report with keys:
            - ``"timestamp"``: ISO timestamp of the check.
            - ``"features"``: Per-feature drift results (from
              ``detect_feature_drift``).
            - ``"num_features_checked"``: Total features evaluated.
            - ``"num_features_drifted"``: Count of drifted features.
            - ``"max_psi"``: Maximum PSI observed across all features.
            - ``"any_drift"``: Boolean flag for any detected drift.
            - ``"alert_level"``: ``"none"``, ``"warning"``, or ``"critical"``.
        """
        timestamp = datetime.now(tz=timezone.utc).isoformat()

        feature_results = detect_feature_drift(
            reference_features=self.reference,
            current_features=new_data,
            psi_threshold=self.psi_threshold,
            ks_alpha=self.ks_alpha,
            psi_bins=self.psi_bins,
        )

        num_checked = len(feature_results)
        num_drifted = sum(1 for r in feature_results.values() if r["drifted"])
        max_psi = max((r["psi"] for r in feature_results.values()), default=0.0)

        # Determine alert level.
        drift_ratio = num_drifted / max(num_checked, 1)
        if drift_ratio >= 0.5 or max_psi > 0.5:
            alert_level = "critical"
        elif num_drifted > 0:
            alert_level = "warning"
        else:
            alert_level = "none"

        report = {
            "timestamp": timestamp,
            "features": feature_results,
            "num_features_checked": num_checked,
            "num_features_drifted": num_drifted,
            "max_psi": max_psi,
            "any_drift": num_drifted > 0,
            "alert_level": alert_level,
        }

        self._check_history.append(report)

        if alert_level == "critical":
            logger.error(
                "CRITICAL DRIFT: %d / %d features drifted, max PSI=%.4f",
                num_drifted, num_checked, max_psi,
            )
        elif alert_level == "warning":
            logger.warning(
                "DRIFT WARNING: %d / %d features drifted, max PSI=%.4f",
                num_drifted, num_checked, max_psi,
            )
        else:
            logger.info(
                "No drift detected: %d features checked, max PSI=%.4f",
                num_checked, max_psi,
            )

        return report

    def get_history(self) -> list[dict[str, Any]]:
        """Return the history of all drift checks.

        Returns
        -------
        list[dict]
            Chronologically ordered list of drift check reports.
        """
        return list(self._check_history)

    def get_trending_features(self, min_checks: int = 3) -> dict[str, dict[str, Any]]:
        """Identify features with increasing drift trend.

        Looks at PSI values across the last ``min_checks`` checks to
        detect features where drift is consistently increasing.

        Parameters
        ----------
        min_checks:
            Minimum number of historical checks required.

        Returns
        -------
        dict[str, dict]
            Features with trending drift.  Each entry contains
            ``"psi_values"`` (list of recent PSI values) and
            ``"trend"`` (``"increasing"``, ``"stable"``, or ``"decreasing"``).
        """
        if len(self._check_history) < min_checks:
            return {}

        recent = self._check_history[-min_checks:]
        all_features = set()
        for report in recent:
            all_features.update(report["features"].keys())

        trending: dict[str, dict[str, Any]] = {}

        for feature in sorted(all_features):
            psi_values = [
                report["features"].get(feature, {}).get("psi", 0.0)
                for report in recent
            ]

            # Simple monotonicity check.
            diffs = [psi_values[i] - psi_values[i - 1] for i in range(1, len(psi_values))]
            if all(d > 0.01 for d in diffs):
                trend = "increasing"
            elif all(d < -0.01 for d in diffs):
                trend = "decreasing"
            else:
                trend = "stable"

            if trend == "increasing":
                trending[feature] = {
                    "psi_values": psi_values,
                    "trend": trend,
                }

        return trending
