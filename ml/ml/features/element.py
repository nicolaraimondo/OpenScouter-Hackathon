"""DOM element structural feature extraction.

Extracts per-element features from the JSONB ``data`` field of session events
and converts ElementFeatureVector lists into numpy feature matrices for ML
model consumption.
"""

from __future__ import annotations

from typing import Any

import numpy as np

from ..data.schemas import ElementFeatureVector


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

INTERACTIVE_TAGS = {"button", "a", "input", "select", "textarea", "summary", "details"}
FORM_TAGS = {"input", "select", "textarea", "form", "label", "fieldset"}

# Ordered list of numeric features extracted from ElementFeatureVector.
# This defines the column order of the feature matrix.
ELEMENT_FEATURE_NAMES: list[str] = [
    # Accessibility flags
    "has_aria_label",
    "has_role",
    "has_alt_text",
    "is_interactive",
    "is_form_element",
    "selector_depth",
    # Viewport position
    "viewport_x",
    "viewport_y",
    # Interaction counts
    "click_count",
    "rage_click_count",
    "rage_click_max_burst",
    "hover_duration_max_ms",
    "hover_count",
    "scrolls_before_reaching",
    "tab_navigations_to_reach",
    "time_to_first_interaction_ms",
    "input_focus_without_label",
    # Emotional metrics
    "negative_emotion_pct",
    "emotion_variance",
    # Voice metrics
    "confusion_keyword_count",
    # Text length (derived)
    "text_length",
    # Derived score
    "issue_score",
]


# ---------------------------------------------------------------------------
# Single-event extraction
# ---------------------------------------------------------------------------

def extract_element_features(event_data: dict[str, Any]) -> dict[str, Any]:
    """Extract structural features from a single event's ``data`` field.

    Parameters
    ----------
    event_data:
        The ``data`` JSONB dict from a ``session_events`` row.

    Returns
    -------
    dict
        Flat dictionary of element-level features suitable for downstream
        aggregation or direct model input.
    """
    tag = str(event_data.get("element_tag", "unknown")).lower()
    selector = event_data.get("element_selector", "") or ""

    return {
        "tag_type": tag,
        "is_interactive": tag in INTERACTIVE_TAGS,
        "is_form_element": tag in FORM_TAGS,
        "has_aria_label": bool(event_data.get("has_aria_label")),
        "has_role": bool(event_data.get("has_role")),
        "has_alt_text": bool(event_data.get("has_alt_text")),
        "text_length": len(str(event_data.get("element_text", ""))),
        "viewport_x": (
            float(event_data.get("x", 0))
            / max(float(event_data.get("viewport_width", 1920)), 1)
        ),
        "viewport_y": (
            float(event_data.get("y", 0))
            / max(float(event_data.get("viewport_height", 1080)), 1)
        ),
        "selector_depth": selector.count(" > ") if selector else 0,
    }


# ---------------------------------------------------------------------------
# Batch matrix extraction
# ---------------------------------------------------------------------------

def _profile_to_row(profile: ElementFeatureVector) -> list[float]:
    """Convert a single ElementFeatureVector to a flat numeric row.

    Boolean fields are cast to 1.0/0.0.  ``time_to_first_interaction_ms``
    uses -1.0 as a sentinel for *None* (element never interacted with
    directly).
    """
    return [
        float(profile.has_aria_label),
        float(profile.has_role),
        float(profile.has_alt_text),
        float(profile.is_interactive),
        float(profile.is_form_element),
        float(profile.selector_depth),
        profile.viewport_x,
        profile.viewport_y,
        float(profile.click_count),
        float(profile.rage_click_count),
        float(profile.rage_click_max_burst),
        float(profile.hover_duration_max_ms),
        float(profile.hover_count),
        float(profile.scrolls_before_reaching),
        float(profile.tab_navigations_to_reach),
        float(profile.time_to_first_interaction_ms) if profile.time_to_first_interaction_ms is not None else -1.0,
        float(profile.input_focus_without_label),
        profile.negative_emotion_pct,
        profile.emotion_variance,
        float(profile.confusion_keyword_count),
        float(len(profile.text)),
        profile.issue_score,
    ]


def extract_element_feature_matrix(
    profiles: list[ElementFeatureVector],
) -> tuple[np.ndarray, list[str]]:
    """Convert a list of ElementFeatureVectors to a numpy feature matrix.

    Parameters
    ----------
    profiles:
        List of per-element feature vectors (output of
        ``build_element_profiles``).

    Returns
    -------
    tuple[np.ndarray, list[str]]
        - 2D float array of shape ``(n_elements, n_features)``.
        - Ordered list of feature names matching the columns.

    If *profiles* is empty, returns an array of shape ``(0, n_features)``.
    """
    n_features = len(ELEMENT_FEATURE_NAMES)

    if not profiles:
        return np.empty((0, n_features), dtype=np.float64), list(ELEMENT_FEATURE_NAMES)

    rows = [_profile_to_row(p) for p in profiles]
    matrix = np.array(rows, dtype=np.float64)
    return matrix, list(ELEMENT_FEATURE_NAMES)


def extract_element_feature_dict(profile: ElementFeatureVector) -> dict[str, float]:
    """Return a named dict of numeric features for a single profile.

    Useful for SHAP explanations or single-element inference where a dict
    is more convenient than a matrix row.
    """
    row = _profile_to_row(profile)
    return dict(zip(ELEMENT_FEATURE_NAMES, row))
