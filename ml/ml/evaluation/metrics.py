"""Custom evaluation metrics for ND accessibility models.

Provides domain-specific metrics tailored to the OpenScouter problem:
behavioral similarity between synthetic and real sessions, finding
recall/precision for accessibility issues, ND profile differentiation,
and action sequence similarity.

These metrics are used by the training pipeline's evaluation stage and
by the quality gate validators.

Usage:
    from ml.evaluation.metrics import compute_all_metrics

    results = compute_all_metrics(
        phase="statistical",
        predictions={"findings": [...], "behavior_profiles": [...]},
        ground_truth={"findings": [...], "behavior_profiles": [...]},
    )
"""

from __future__ import annotations

import logging
from typing import Any

import numpy as np
from sklearn.metrics import (
    f1_score,
    mean_squared_error,
    precision_score,
    recall_score,
    roc_auc_score,
)

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Behavioral similarity
# ---------------------------------------------------------------------------


def behavioral_similarity(
    synthetic_profiles: list[dict[str, float]],
    real_profiles: list[dict[str, float]],
) -> float:
    """Cosine similarity between synthetic and real behavioral profile centroids.

    Computes the mean feature vector for each group and returns their
    cosine similarity.  A value of 1.0 means the synthetic profiles
    perfectly match the real distribution's centroid; lower values
    indicate distributional divergence.

    Parameters
    ----------
    synthetic_profiles:
        List of behavioral feature dicts (from VAE sampling or model output).
    real_profiles:
        List of behavioral feature dicts (from real sessions).

    Returns
    -------
    float
        Cosine similarity in ``[-1.0, 1.0]``.  Typically ``[0.0, 1.0]``
        for non-negative behavioral features.
    """
    if not synthetic_profiles or not real_profiles:
        return 0.0

    # Extract shared feature keys.
    keys = sorted(set(synthetic_profiles[0].keys()) & set(real_profiles[0].keys()))
    if not keys:
        return 0.0

    # Build centroids.
    synth_matrix = np.array([[p.get(k, 0.0) for k in keys] for p in synthetic_profiles])
    real_matrix = np.array([[p.get(k, 0.0) for k in keys] for p in real_profiles])

    synth_centroid = synth_matrix.mean(axis=0)
    real_centroid = real_matrix.mean(axis=0)

    # Cosine similarity.
    dot = np.dot(synth_centroid, real_centroid)
    norm_synth = np.linalg.norm(synth_centroid)
    norm_real = np.linalg.norm(real_centroid)

    if norm_synth < 1e-12 or norm_real < 1e-12:
        return 0.0

    return float(dot / (norm_synth * norm_real))


# ---------------------------------------------------------------------------
# Finding recall / precision
# ---------------------------------------------------------------------------


def _match_findings(
    predicted: list[dict[str, Any]],
    ground_truth: list[dict[str, Any]],
    match_key: str = "element_selector",
) -> tuple[int, int, int]:
    """Count true positives, false positives, and false negatives.

    Two findings match if they share the same ``match_key`` value.

    Returns
    -------
    tuple[int, int, int]
        ``(true_positives, false_positives, false_negatives)``
    """
    gt_set = {f.get(match_key) for f in ground_truth if f.get(match_key)}
    pred_set = {f.get(match_key) for f in predicted if f.get(match_key)}

    tp = len(gt_set & pred_set)
    fp = len(pred_set - gt_set)
    fn = len(gt_set - pred_set)
    return tp, fp, fn


def finding_recall(
    predicted_findings: list[dict[str, Any]],
    ground_truth_findings: list[dict[str, Any]],
    match_key: str = "element_selector",
) -> float:
    """Percentage of human-found issues that the model also predicts.

    Parameters
    ----------
    predicted_findings:
        Model-generated findings, each with at least a ``match_key`` field.
    ground_truth_findings:
        Human-identified findings (from tester session notes).
    match_key:
        Field to match on (default: ``"element_selector"``).

    Returns
    -------
    float
        Recall in ``[0.0, 1.0]``.
    """
    tp, _fp, fn = _match_findings(predicted_findings, ground_truth_findings, match_key)
    total_relevant = tp + fn
    if total_relevant == 0:
        return 0.0
    return tp / total_relevant


def finding_precision(
    predicted_findings: list[dict[str, Any]],
    ground_truth_findings: list[dict[str, Any]],
    match_key: str = "element_selector",
) -> float:
    """Percentage of model predictions that correspond to real issues.

    Parameters
    ----------
    predicted_findings:
        Model-generated findings.
    ground_truth_findings:
        Human-identified findings.
    match_key:
        Field to match on.

    Returns
    -------
    float
        Precision in ``[0.0, 1.0]``.
    """
    tp, fp, _fn = _match_findings(predicted_findings, ground_truth_findings, match_key)
    total_predicted = tp + fp
    if total_predicted == 0:
        return 0.0
    return tp / total_predicted


def finding_f1(
    predicted_findings: list[dict[str, Any]],
    ground_truth_findings: list[dict[str, Any]],
    match_key: str = "element_selector",
) -> float:
    """Harmonic mean of finding precision and recall.

    Returns
    -------
    float
        F1 score in ``[0.0, 1.0]``.
    """
    prec = finding_precision(predicted_findings, ground_truth_findings, match_key)
    rec = finding_recall(predicted_findings, ground_truth_findings, match_key)
    if prec + rec < 1e-12:
        return 0.0
    return 2 * prec * rec / (prec + rec)


# ---------------------------------------------------------------------------
# ND differentiation score
# ---------------------------------------------------------------------------


def nd_differentiation_score(
    sessions_by_nd: dict[str, list[dict[str, float]]],
    n_splits: int = 5,
) -> float:
    """Can a classifier distinguish sessions by ND profile?

    Trains a simple logistic regression with cross-validation on the
    behavioral feature vectors, using ND category as the label.  Higher
    accuracy means the model's behavioral representations preserve
    meaningful ND-specific differences.

    Parameters
    ----------
    sessions_by_nd:
        Dictionary mapping ND category strings to lists of behavioral
        feature dicts.
    n_splits:
        Number of cross-validation folds.

    Returns
    -------
    float
        Mean cross-validated accuracy in ``[0.0, 1.0]``.  A score of
        ``1/num_categories`` is chance level.
    """
    if not sessions_by_nd or len(sessions_by_nd) < 2:
        return 0.0

    from sklearn.linear_model import LogisticRegression
    from sklearn.model_selection import cross_val_score
    from sklearn.preprocessing import StandardScaler

    # Build feature matrix and labels.
    all_features: list[list[float]] = []
    all_labels: list[int] = []
    label_map: dict[str, int] = {}

    for nd_cat, profiles in sessions_by_nd.items():
        if nd_cat not in label_map:
            label_map[nd_cat] = len(label_map)
        label_id = label_map[nd_cat]

        for profile in profiles:
            keys = sorted(profile.keys())
            row = [profile.get(k, 0.0) for k in keys]
            all_features.append(row)
            all_labels.append(label_id)

    if len(all_features) < n_splits * 2:
        # Not enough data for meaningful cross-validation.
        return 0.0

    X = np.array(all_features, dtype=np.float64)
    y = np.array(all_labels, dtype=np.int64)

    # Standardize features.
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Cross-validated logistic regression.
    clf = LogisticRegression(
        max_iter=500,
        multi_class="multinomial",
        solver="lbfgs",
        random_state=42,
    )

    # Use min(n_splits, min_class_count) to avoid sklearn errors.
    from collections import Counter
    class_counts = Counter(y)
    min_count = min(class_counts.values())
    actual_splits = min(n_splits, min_count)

    if actual_splits < 2:
        return 0.0

    scores = cross_val_score(clf, X_scaled, y, cv=actual_splits, scoring="accuracy")
    return float(np.mean(scores))


# ---------------------------------------------------------------------------
# Sequence similarity
# ---------------------------------------------------------------------------


def sequence_similarity(
    predicted_actions: list[str],
    real_actions: list[str],
) -> float:
    """Edit distance-based similarity between action sequences.

    Uses normalized Levenshtein distance:
        similarity = 1 - (edit_distance / max(len(a), len(b)))

    Parameters
    ----------
    predicted_actions:
        List of predicted action type strings.
    real_actions:
        List of ground-truth action type strings.

    Returns
    -------
    float
        Similarity in ``[0.0, 1.0]``.  Higher is better.
    """
    if not predicted_actions and not real_actions:
        return 1.0
    if not predicted_actions or not real_actions:
        return 0.0

    n = len(predicted_actions)
    m = len(real_actions)

    # Dynamic programming Levenshtein distance.
    # Use two rows for O(min(n,m)) memory.
    if n < m:
        predicted_actions, real_actions = real_actions, predicted_actions
        n, m = m, n

    prev_row = list(range(m + 1))
    curr_row = [0] * (m + 1)

    for i in range(1, n + 1):
        curr_row[0] = i
        for j in range(1, m + 1):
            cost = 0 if predicted_actions[i - 1] == real_actions[j - 1] else 1
            curr_row[j] = min(
                prev_row[j] + 1,       # deletion
                curr_row[j - 1] + 1,    # insertion
                prev_row[j - 1] + cost, # substitution
            )
        prev_row, curr_row = curr_row, [0] * (m + 1)

    edit_distance = prev_row[m]
    max_len = max(n, m)

    return 1.0 - (edit_distance / max_len)


# ---------------------------------------------------------------------------
# Aggregate metric computation
# ---------------------------------------------------------------------------


def compute_all_metrics(
    phase: str,
    predictions: dict[str, Any],
    ground_truth: dict[str, Any],
) -> dict[str, float]:
    """Compute all relevant metrics for a given training phase.

    Dispatches to phase-specific metric computation.  Missing data
    results in metrics being set to 0.0 with a warning.

    Parameters
    ----------
    phase:
        Training phase: ``"rules"``, ``"statistical"``, or ``"deep"``.
    predictions:
        Model outputs (structure depends on phase).
    ground_truth:
        Ground truth data (structure depends on phase).

    Returns
    -------
    dict[str, float]
        Flat dictionary of metric names to values.
    """
    metrics: dict[str, float] = {}

    if phase == "rules":
        metrics.update(_compute_rules_metrics(predictions, ground_truth))
    elif phase == "statistical":
        metrics.update(_compute_statistical_metrics(predictions, ground_truth))
    elif phase == "deep":
        metrics.update(_compute_deep_metrics(predictions, ground_truth))
    else:
        logger.warning("Unknown phase %r; returning empty metrics.", phase)

    return metrics


def _compute_rules_metrics(
    predictions: dict[str, Any],
    ground_truth: dict[str, Any],
) -> dict[str, float]:
    """Phase 1 metrics: finding coverage and false positive rate."""
    pred_findings = predictions.get("findings", [])
    gt_findings = ground_truth.get("findings", [])

    recall = finding_recall(pred_findings, gt_findings)
    precision = finding_precision(pred_findings, gt_findings)

    # False positive rate = 1 - precision (among predictions).
    fpr = 1.0 - precision if precision > 0 else 0.0

    return {
        "finding_coverage": recall,
        "finding_precision": precision,
        "false_positive_rate": fpr,
        "finding_f1": finding_f1(pred_findings, gt_findings),
    }


def _compute_statistical_metrics(
    predictions: dict[str, Any],
    ground_truth: dict[str, Any],
) -> dict[str, float]:
    """Phase 2 metrics: click AUC, frustration F1, behavioral similarity."""
    metrics: dict[str, float] = {}

    # Click prediction AUC.
    click_true = ground_truth.get("click_labels")
    click_scores = predictions.get("click_scores")
    if click_true is not None and click_scores is not None:
        try:
            metrics["click_auc"] = float(roc_auc_score(click_true, click_scores))
        except ValueError:
            logger.warning("Could not compute click AUC (single class?).")
            metrics["click_auc"] = 0.0
    else:
        metrics["click_auc"] = 0.0

    # Frustration classification F1.
    frustration_true = ground_truth.get("frustration_labels")
    frustration_pred = predictions.get("frustration_predictions")
    if frustration_true is not None and frustration_pred is not None:
        metrics["frustration_f1"] = float(
            f1_score(frustration_true, frustration_pred, average="binary", zero_division=0.0)
        )
    else:
        metrics["frustration_f1"] = 0.0

    # Behavioral similarity.
    synth_profiles = predictions.get("behavior_profiles", [])
    real_profiles = ground_truth.get("behavior_profiles", [])
    metrics["behavioral_similarity"] = behavioral_similarity(synth_profiles, real_profiles)

    return metrics


def _compute_deep_metrics(
    predictions: dict[str, Any],
    ground_truth: dict[str, Any],
) -> dict[str, float]:
    """Phase 3 metrics: sequence perplexity, finding recall, behavioral
    similarity, ND differentiation.
    """
    metrics: dict[str, float] = {}

    # Sequence perplexity (lower is better).
    metrics["sequence_perplexity"] = float(predictions.get("sequence_perplexity", 100.0))

    # Finding recall.
    pred_findings = predictions.get("findings", [])
    gt_findings = ground_truth.get("findings", [])
    metrics["finding_recall"] = finding_recall(pred_findings, gt_findings)
    metrics["finding_precision"] = finding_precision(pred_findings, gt_findings)
    metrics["finding_f1"] = finding_f1(pred_findings, gt_findings)

    # Behavioral similarity.
    synth_profiles = predictions.get("behavior_profiles", [])
    real_profiles = ground_truth.get("behavior_profiles", [])
    metrics["behavioral_similarity"] = behavioral_similarity(synth_profiles, real_profiles)

    # ND differentiation.
    sessions_by_nd = ground_truth.get("sessions_by_nd", {})
    metrics["nd_differentiation_score"] = nd_differentiation_score(sessions_by_nd)

    # Sequence similarity (average across test sessions).
    pred_sequences = predictions.get("action_sequences", [])
    real_sequences = ground_truth.get("action_sequences", [])
    if pred_sequences and real_sequences:
        similarities = [
            sequence_similarity(p, r)
            for p, r in zip(pred_sequences, real_sequences)
        ]
        metrics["sequence_similarity"] = float(np.mean(similarities))
    else:
        metrics["sequence_similarity"] = 0.0

    return metrics
