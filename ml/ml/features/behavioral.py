"""User behavioral feature extraction.

Per-element interaction metrics and session-level aggregates derived from
ElementFeatureVector profiles.
"""

from __future__ import annotations

from typing import Any

from ..config import NEGATIVE_EMOTIONS, DEEPFACE_EMOTIONS
from ..data.schemas import ElementFeatureVector


# ---------------------------------------------------------------------------
# Per-element behavioral features
# ---------------------------------------------------------------------------

def compute_behavioral_features(profile: ElementFeatureVector) -> dict[str, Any]:
    """Compute behavioral feature dict from an element profile.

    Parameters
    ----------
    profile:
        A single element's feature vector produced by
        ``build_element_profiles``.

    Returns
    -------
    dict
        Flat dictionary of behavioral features for the element.
    """
    # Dominant emotion from the element's emotion distribution
    dominant = profile.dominant_emotion
    if dominant is None and profile.emotions:
        dominant = max(profile.emotions, key=lambda e: profile.emotions[e])

    # Negative emotion percentage (already computed, but recalculate if needed)
    neg_pct = profile.negative_emotion_pct
    if neg_pct == 0.0 and profile.emotions:
        total = sum(profile.emotions.values())
        if total > 0:
            neg = sum(profile.emotions.get(e, 0) for e in NEGATIVE_EMOTIONS)
            neg_pct = neg / total

    # Emotion variance across the DeepFace 7-class distribution
    emotion_var = profile.emotion_variance
    if emotion_var == 0.0 and profile.emotions:
        counts = [profile.emotions.get(e, 0) for e in DEEPFACE_EMOTIONS]
        n = len(counts)
        if n > 0:
            mean = sum(counts) / n
            emotion_var = sum((c - mean) ** 2 for c in counts) / n

    # Speech sentiment -- use stored value or infer simple heuristic
    speech_sentiment = profile.speech_sentiment
    if speech_sentiment is None and profile.speech_nearby:
        # Simple majority-rule heuristic from confusion keywords
        if profile.confusion_keyword_count > 0:
            speech_sentiment = "negative"
        else:
            speech_sentiment = "neutral"

    return {
        "click_count": profile.click_count,
        "rage_click_count": profile.rage_click_count,
        "hover_duration_max_ms": profile.hover_duration_max_ms,
        "hover_count": profile.hover_count,
        "scrolls_before_reaching": profile.scrolls_before_reaching,
        "tab_navigations_to_reach": profile.tab_navigations_to_reach,
        "time_to_first_interaction_ms": profile.time_to_first_interaction_ms,
        "dominant_emotion": dominant,
        "negative_emotion_pct": neg_pct,
        "emotion_variance": emotion_var,
        "confusion_keyword_count": profile.confusion_keyword_count,
        "speech_sentiment": speech_sentiment,
    }


# ---------------------------------------------------------------------------
# Session-level aggregate behavioral features
# ---------------------------------------------------------------------------

def compute_session_behavioral_features(
    profiles: list[ElementFeatureVector],
) -> dict[str, Any]:
    """Aggregate behavioral features across all elements in a session.

    Parameters
    ----------
    profiles:
        List of per-element feature vectors for a single session.

    Returns
    -------
    dict
        Session-level behavioral summary.
    """
    if not profiles:
        return {
            "total_clicks": 0,
            "total_rage_clicks": 0,
            "avg_hover_duration_ms": 0.0,
            "max_hover_duration_ms": 0,
            "unique_elements_interacted": 0,
            "rage_click_rate": 0.0,
            "avg_scrolls_before": 0.0,
            "total_tab_navigations": 0,
            "overall_negative_emotion_pct": 0.0,
        }

    total_clicks = sum(p.click_count for p in profiles)
    total_rage_clicks = sum(p.rage_click_count for p in profiles)

    hover_durations = [p.hover_duration_max_ms for p in profiles if p.hover_duration_max_ms > 0]
    avg_hover = sum(hover_durations) / len(hover_durations) if hover_durations else 0.0
    max_hover = max(hover_durations) if hover_durations else 0

    # Count elements that had at least one interaction
    interacted = [
        p for p in profiles
        if p.click_count > 0 or p.hover_count > 0 or p.rage_click_count > 0
    ]

    # Rage click rate
    rage_rate = total_rage_clicks / total_clicks if total_clicks > 0 else 0.0

    # Average scrolls before reaching an element
    scrolls = [p.scrolls_before_reaching for p in profiles]
    avg_scrolls = sum(scrolls) / len(scrolls) if scrolls else 0.0

    # Total tab navigations
    total_tabs = sum(p.tab_navigations_to_reach for p in profiles)

    # Overall negative emotion percentage (weighted by emotion count per element)
    total_emotion_count = 0
    total_negative_count = 0
    for p in profiles:
        element_total = sum(p.emotions.values())
        element_neg = sum(p.emotions.get(e, 0) for e in NEGATIVE_EMOTIONS)
        total_emotion_count += element_total
        total_negative_count += element_neg

    overall_neg_pct = (
        total_negative_count / total_emotion_count if total_emotion_count > 0 else 0.0
    )

    return {
        "total_clicks": total_clicks,
        "total_rage_clicks": total_rage_clicks,
        "avg_hover_duration_ms": avg_hover,
        "max_hover_duration_ms": max_hover,
        "unique_elements_interacted": len(interacted),
        "rage_click_rate": rage_rate,
        "avg_scrolls_before": avg_scrolls,
        "total_tab_navigations": total_tabs,
        "overall_negative_emotion_pct": overall_neg_pct,
    }
