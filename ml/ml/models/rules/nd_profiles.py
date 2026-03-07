"""Research-backed neurodivergent behavioral profiles.

Each profile encodes empirically-grounded modifiers that describe how
different neurodivergent populations typically interact with web interfaces.
Sources include WCAG 2.2 cognitive accessibility guidance, the British
Dyslexia Association style guide, ADDitude research summaries, and NHS
Digital accessibility findings.

These profiles serve two purposes:
1.  Configure the rule-based heuristic scorer (Phase 1) so that element
    risk scores are personalised per ND category.
2.  Provide prior weights for statistical models (Phase 2) to bias
    predictions toward known accessibility barriers.
"""

from __future__ import annotations

from typing import Any

from ...config import ND_CATEGORIES

# ---------------------------------------------------------------------------
# Behavioural profile definitions
# ---------------------------------------------------------------------------

ND_BEHAVIORAL_PROFILES: dict[str, dict[str, Any]] = {
    # ------------------------------------------------------------------
    # ADHD  (Attention-Deficit / Hyperactivity Disorder)
    # ------------------------------------------------------------------
    "adhd": {
        "click_velocity_multiplier": 1.3,
        "hover_duration_multiplier": 0.6,
        "rage_click_probability": 0.15,
        "scroll_pattern": "jumping",
        "distraction_probability": 0.2,
        "information_density_threshold": "low",
        "inter_action_interval_cv": 0.8,
        "task_switching_frequency": "high",
        "form_completion_pattern": "skip_and_return",
    },
    # ------------------------------------------------------------------
    # Dyslexia
    # ------------------------------------------------------------------
    "dyslexia": {
        "hover_duration_multiplier": 1.5,
        "text_heavy_frustration": 0.7,
        "form_error_rate": 0.3,
        "font_size_sensitivity": "high",
        "contrast_sensitivity": "high",
        "reading_pattern": "regression",
        "line_tracking_difficulty": 0.6,
        "cognitive_load_per_word": 1.4,
    },
    # ------------------------------------------------------------------
    # Autism Spectrum
    # ------------------------------------------------------------------
    "autism": {
        "pattern_break_frustration": 0.8,
        "animation_sensitivity": "high",
        "sensory_overload_threshold": "low",
        "predictability_preference": "high",
        "tab_navigation_preference": 0.6,
        "literal_interpretation": 0.7,
        "routine_adherence": "strict",
        "color_sensitivity": "high",
        "unexpected_change_reaction": "strong",
    },
    # ------------------------------------------------------------------
    # Dyspraxia (DCD)
    # ------------------------------------------------------------------
    "dyspraxia": {
        "click_accuracy_modifier": 0.7,
        "double_click_difficulty": 0.5,
        "drag_drop_difficulty": 0.8,
        "small_target_frustration": 0.7,
        "hover_stability": "low",
        "keyboard_preference": 0.5,
        "fine_motor_score": 0.4,
        "scroll_precision": "low",
    },
    # ------------------------------------------------------------------
    # Dyscalculia
    # ------------------------------------------------------------------
    "dyscalculia": {
        "number_input_error_rate": 0.4,
        "date_picker_difficulty": 0.6,
        "table_comprehension_difficulty": 0.5,
        "pagination_confusion": 0.4,
        "price_comparison_difficulty": 0.5,
        "time_estimation_difficulty": 0.6,
        "sequential_step_difficulty": 0.3,
    },
    # ------------------------------------------------------------------
    # Dysgraphia
    # ------------------------------------------------------------------
    "dysgraphia": {
        "text_input_error_rate": 0.4,
        "typing_speed_modifier": 0.6,
        "form_abandonment_rate": 0.3,
        "autocomplete_dependency": 0.7,
        "text_field_avoidance": 0.4,
    },
    # ------------------------------------------------------------------
    # Anxiety
    # ------------------------------------------------------------------
    "anxiety": {
        "error_message_reaction": "strong",
        "timeout_pressure_sensitivity": "high",
        "decision_paralysis_probability": 0.3,
        "confirmation_seeking": 0.6,
        "hover_before_click_duration_multiplier": 1.8,
        "undo_frequency": "high",
        "progress_indicator_dependency": "high",
        "ambiguous_action_avoidance": 0.5,
    },
    # ------------------------------------------------------------------
    # OCD
    # ------------------------------------------------------------------
    "ocd": {
        "repetitive_check_frequency": "high",
        "form_recheck_rate": 0.6,
        "symmetry_sensitivity": 0.5,
        "completion_compulsion": 0.7,
        "backtrack_frequency": "high",
        "validation_message_dependency": "high",
    },
    # ------------------------------------------------------------------
    # Tourette Syndrome
    # ------------------------------------------------------------------
    "tourette": {
        "involuntary_click_rate": 0.05,
        "input_interruption_rate": 0.1,
        "timing_variability": "high",
    },
    # ------------------------------------------------------------------
    # Bipolar Disorder
    # ------------------------------------------------------------------
    "bipolar": {
        "session_energy_variability": "high",
        "click_velocity_variability": "high",
        "focus_duration_variability": "high",
    },
    # ------------------------------------------------------------------
    # Epilepsy
    # ------------------------------------------------------------------
    "epilepsy": {
        "flashing_content_risk": "critical",
        "animation_avoidance": "high",
        "screen_brightness_sensitivity": "high",
        "pattern_sensitivity": "high",
    },
    # ------------------------------------------------------------------
    # Down Syndrome
    # ------------------------------------------------------------------
    "down_syndrome": {
        "cognitive_load_threshold": "low",
        "simple_language_preference": "high",
        "step_by_step_preference": "high",
        "visual_cue_dependency": "high",
        "processing_speed_modifier": 0.5,
    },
}

# Fallback profile for the "other" category
_DEFAULT_PROFILE: dict[str, Any] = {
    "hover_duration_multiplier": 1.0,
    "rage_click_probability": 0.05,
    "information_density_threshold": "medium",
}


# ---------------------------------------------------------------------------
# Feature importance weights per ND category
# ---------------------------------------------------------------------------
# Maps ND category -> dict of element feature name -> importance weight (0-1).
# Higher weight means the feature is more diagnostically relevant for that
# population.  Used by the heuristic scorer and as prior weights in
# statistical models.

_FEATURE_IMPORTANCE: dict[str, dict[str, float]] = {
    "adhd": {
        "rage_click_count": 0.9,
        "rage_click_max_burst": 0.85,
        "hover_duration_max_ms": 0.5,
        "scrolls_before_reaching": 0.7,
        "click_count": 0.6,
        "negative_emotion_pct": 0.7,
        "confusion_keyword_count": 0.5,
        "time_to_first_interaction_ms": 0.4,
        "tab_navigations_to_reach": 0.3,
        "is_interactive": 0.5,
        "selector_depth": 0.4,
    },
    "dyslexia": {
        "hover_duration_max_ms": 0.95,
        "negative_emotion_pct": 0.8,
        "confusion_keyword_count": 0.85,
        "has_aria_label": 0.6,
        "has_alt_text": 0.5,
        "is_form_element": 0.7,
        "selector_depth": 0.5,
        "scrolls_before_reaching": 0.4,
        "input_focus_without_label": 0.7,
        "rage_click_count": 0.5,
    },
    "autism": {
        "rage_click_count": 0.7,
        "negative_emotion_pct": 0.85,
        "tab_navigations_to_reach": 0.8,
        "has_role": 0.7,
        "has_aria_label": 0.75,
        "is_interactive": 0.6,
        "confusion_keyword_count": 0.8,
        "hover_duration_max_ms": 0.6,
        "selector_depth": 0.6,
        "scrolls_before_reaching": 0.5,
    },
    "dyspraxia": {
        "rage_click_count": 0.95,
        "rage_click_max_burst": 0.9,
        "click_count": 0.8,
        "tab_navigations_to_reach": 0.7,
        "hover_duration_max_ms": 0.5,
        "is_interactive": 0.85,
        "viewport_x": 0.4,
        "viewport_y": 0.4,
        "negative_emotion_pct": 0.6,
        "selector_depth": 0.3,
    },
    "dyscalculia": {
        "is_form_element": 0.9,
        "input_focus_without_label": 0.85,
        "confusion_keyword_count": 0.8,
        "negative_emotion_pct": 0.7,
        "hover_duration_max_ms": 0.6,
        "rage_click_count": 0.5,
        "tab_navigations_to_reach": 0.4,
    },
    "dysgraphia": {
        "is_form_element": 0.95,
        "input_focus_without_label": 0.9,
        "rage_click_count": 0.6,
        "hover_duration_max_ms": 0.5,
        "negative_emotion_pct": 0.7,
        "confusion_keyword_count": 0.65,
    },
    "anxiety": {
        "hover_duration_max_ms": 0.9,
        "negative_emotion_pct": 0.95,
        "confusion_keyword_count": 0.85,
        "rage_click_count": 0.6,
        "time_to_first_interaction_ms": 0.8,
        "scrolls_before_reaching": 0.5,
        "is_interactive": 0.5,
        "tab_navigations_to_reach": 0.4,
    },
    "ocd": {
        "click_count": 0.9,
        "rage_click_count": 0.5,
        "hover_duration_max_ms": 0.7,
        "is_form_element": 0.8,
        "negative_emotion_pct": 0.6,
        "tab_navigations_to_reach": 0.5,
    },
    "tourette": {
        "rage_click_count": 0.4,
        "click_count": 0.7,
        "is_interactive": 0.6,
        "negative_emotion_pct": 0.5,
    },
    "bipolar": {
        "rage_click_count": 0.6,
        "negative_emotion_pct": 0.7,
        "hover_duration_max_ms": 0.6,
        "click_count": 0.5,
        "confusion_keyword_count": 0.5,
    },
    "epilepsy": {
        "negative_emotion_pct": 0.7,
        "confusion_keyword_count": 0.5,
        "hover_duration_max_ms": 0.4,
    },
    "down_syndrome": {
        "hover_duration_max_ms": 0.9,
        "confusion_keyword_count": 0.95,
        "negative_emotion_pct": 0.85,
        "has_aria_label": 0.8,
        "is_interactive": 0.7,
        "input_focus_without_label": 0.85,
        "scrolls_before_reaching": 0.6,
        "selector_depth": 0.7,
    },
}

# Default importance weights when no specific mapping exists
_DEFAULT_IMPORTANCE: dict[str, float] = {
    "rage_click_count": 0.6,
    "hover_duration_max_ms": 0.5,
    "negative_emotion_pct": 0.6,
    "confusion_keyword_count": 0.5,
    "has_aria_label": 0.5,
    "is_interactive": 0.5,
    "input_focus_without_label": 0.5,
    "scrolls_before_reaching": 0.4,
    "tab_navigations_to_reach": 0.4,
    "selector_depth": 0.3,
}


# ---------------------------------------------------------------------------
# Public helpers
# ---------------------------------------------------------------------------

def get_profile(nd_category: str) -> dict[str, Any]:
    """Get the behavioural profile for a single ND category.

    Parameters
    ----------
    nd_category:
        One of the values in ``ND_CATEGORIES``.  If the category is
        ``"other"`` or unrecognised, a conservative default profile is
        returned.

    Returns
    -------
    dict[str, Any]
        Shallow copy of the profile so callers can mutate freely.
    """
    profile = ND_BEHAVIORAL_PROFILES.get(nd_category, _DEFAULT_PROFILE)
    return {**profile}


def get_combined_profile(nd_categories: list[str]) -> dict[str, Any]:
    """Merge multiple ND profiles for comorbid users.

    Merging strategy
    ----------------
    * **Numeric values**: take the *maximum* (worst-case risk).
    * **String enums** (``"high"``, ``"low"``, etc.): pick the most
      restrictive / highest-risk value.
    * **Unique keys** that appear in only one profile are preserved.

    Parameters
    ----------
    nd_categories:
        List of ND category strings.

    Returns
    -------
    dict[str, Any]
        Combined profile dictionary.
    """
    if not nd_categories:
        return {**_DEFAULT_PROFILE}

    if len(nd_categories) == 1:
        return get_profile(nd_categories[0])

    # Ordering for string-valued severity / preference fields.
    _STR_SEVERITY_ORDER: dict[str, int] = {
        "critical": 4,
        "strong": 3,
        "high": 3,
        "strict": 3,
        "low": 2,  # "low threshold" = higher risk
        "medium": 1,
        "none": 0,
    }

    merged: dict[str, Any] = {}
    for cat in nd_categories:
        profile = get_profile(cat)
        for key, value in profile.items():
            if key not in merged:
                merged[key] = value
                continue

            existing = merged[key]

            # Numeric: keep max (worst-case)
            if isinstance(value, (int, float)) and isinstance(existing, (int, float)):
                merged[key] = max(existing, value)

            # String severity: keep most restrictive
            elif isinstance(value, str) and isinstance(existing, str):
                val_rank = _STR_SEVERITY_ORDER.get(value.lower(), 0)
                ex_rank = _STR_SEVERITY_ORDER.get(existing.lower(), 0)
                if val_rank > ex_rank:
                    merged[key] = value

    return merged


def get_feature_importance_weights(nd_category: str) -> dict[str, float]:
    """Return feature-importance weights for a given ND category.

    Weights range 0-1 and indicate how diagnostically relevant each
    ``ElementFeatureVector`` field is for this population.

    Parameters
    ----------
    nd_category:
        One of the values in ``ND_CATEGORIES``.

    Returns
    -------
    dict[str, float]
        Feature name to importance weight mapping.
    """
    return {**_FEATURE_IMPORTANCE.get(nd_category, _DEFAULT_IMPORTANCE)}
