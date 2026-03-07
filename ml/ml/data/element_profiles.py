"""Python port of buildElementProfiles() from the TypeScript platform.

Correlates events, facial snapshots, and voice segments by element_selector
to produce per-element feature vectors ranked by issue score.
"""

from __future__ import annotations

from typing import Any, Optional

from ..config import NEGATIVE_EMOTIONS, DEEPFACE_EMOTIONS
from ..data.schemas import ElementFeatureVector


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

INTERACTIVE_TAGS = {"button", "a", "input", "select", "textarea", "summary", "details"}
INTERACTIVE_ROLES = {"button", "link"}

FORM_TAGS = {"input", "select", "textarea", "form", "label", "fieldset"}

CONFUSION_KEYWORDS = [
    "confused",
    "where",
    "can't find",
    "don't understand",
    "what",
    "lost",
    "wrong",
    "broken",
    "hard",
]

MAX_SPEECH_SNIPPETS = 5
TEXT_TRUNCATE_LEN = 80


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _is_interactive(tag: str, has_role: bool, role_value: str | None = None) -> bool:
    """Check whether an element is interactive by tag or role."""
    if tag.lower() in INTERACTIVE_TAGS:
        return True
    if role_value and role_value.lower() in INTERACTIVE_ROLES:
        return True
    return False


def _is_form_element(tag: str) -> bool:
    return tag.lower() in FORM_TAGS


def _count_confusion_keywords(snippets: list[str]) -> int:
    """Count confusion keyword occurrences across speech snippets."""
    text = " ".join(snippets).lower()
    return sum(text.count(kw) for kw in CONFUSION_KEYWORDS)


def _compute_negative_emotion_pct(emotions: dict[str, int]) -> float:
    """Fraction of total emotion counts that are negative."""
    total = sum(emotions.values())
    if total == 0:
        return 0.0
    negative = sum(emotions.get(e, 0) for e in NEGATIVE_EMOTIONS)
    return negative / total


def _compute_emotion_variance(emotions: dict[str, int]) -> float:
    """Variance of the emotion count distribution."""
    counts = [emotions.get(e, 0) for e in DEEPFACE_EMOTIONS]
    n = len(counts)
    if n == 0:
        return 0.0
    mean = sum(counts) / n
    return sum((c - mean) ** 2 for c in counts) / n


def _dominant_emotion(emotions: dict[str, int]) -> str | None:
    """Return the emotion with the highest count, or None."""
    if not emotions:
        return None
    return max(emotions, key=lambda e: emotions[e])


def _compute_issue_score(profile: dict[str, Any]) -> float:
    """Weighted issue score mirroring the TypeScript implementation."""
    score = 0.0
    score += profile.get("rage_click_count", 0) * 10
    score += profile.get("negative_emotion_pct", 0.0)
    score += len(profile.get("speech_nearby", [])) * 5
    if profile.get("input_focus_without_label", False):
        score += 8
    if not profile.get("has_aria_label", False):
        score += 3
    if not profile.get("has_role", False):
        score += 2
    return score


# ---------------------------------------------------------------------------
# Main entry point
# ---------------------------------------------------------------------------

def build_element_profiles(
    events: list[dict[str, Any]],
    facial: list[dict[str, Any]] | None = None,
    voice: list[dict[str, Any]] | None = None,
) -> list[ElementFeatureVector]:
    """Build per-element feature profiles from raw session data.

    This is a direct port of the TypeScript ``buildElementProfiles()`` function
    used in the platform live-session analysis.

    Parameters
    ----------
    events:
        List of raw event dicts (matches ``session_events`` rows).
    facial:
        List of facial snapshot dicts (matches ``facial_snapshots`` rows).
    voice:
        List of voice segment dicts (matches ``voice_segments`` rows).

    Returns
    -------
    list[ElementFeatureVector]
        Element profiles sorted by ``issue_score`` descending (most
        problematic first).
    """
    facial = facial or []
    voice = voice or []

    profiles: dict[str, dict[str, Any]] = {}
    scroll_count = 0

    # ---- Pass 1: Process events ----
    for event in events:
        event_type: str = event.get("event_type", "")
        data: dict[str, Any] = event.get("data", {}) or {}
        selector: str | None = event.get("element_selector")
        timestamp_ms: int = event.get("timestamp_ms", 0)

        # Track scrolls globally (but don't build a profile for scroll events)
        if event_type == "scroll":
            scroll_count += 1
            continue

        if not selector:
            continue

        # Get or create profile dict for this selector
        if selector not in profiles:
            tag = data.get("element_tag", "").lower()
            role_value = data.get("role") or data.get("aria_role")
            profiles[selector] = {
                "selector": selector,
                "tag": tag,
                "text": str(data.get("element_text", ""))[:TEXT_TRUNCATE_LEN],
                "page_url": event.get("page_url", "") or "",
                "has_aria_label": bool(data.get("has_aria_label")),
                "has_role": bool(data.get("has_role")),
                "has_alt_text": bool(data.get("has_alt_text", False)),
                "is_interactive": _is_interactive(tag, bool(data.get("has_role")), role_value),
                "is_form_element": _is_form_element(tag),
                "selector_depth": selector.count(" > "),
                "viewport_x": (
                    float(data.get("x", 0))
                    / max(float(data.get("viewport_width", 1920)), 1)
                ),
                "viewport_y": (
                    float(data.get("y", 0))
                    / max(float(data.get("viewport_height", 1080)), 1)
                ),
                "click_count": 0,
                "rage_click_count": 0,
                "rage_click_max_burst": 0,
                "hover_duration_max_ms": 0,
                "hover_count": 0,
                "scrolls_before_reaching": scroll_count,
                "tab_navigations_to_reach": 0,
                "time_to_first_interaction_ms": None,
                "input_focus_without_label": False,
                "emotions": {},
                "speech_nearby": [],
                "speech_sentiment": None,
                "_first_interaction_ts": timestamp_ms,
            }

        prof = profiles[selector]

        # Track first interaction
        if prof["time_to_first_interaction_ms"] is None and prof["_first_interaction_ts"]:
            prof["time_to_first_interaction_ms"] = timestamp_ms - prof["_first_interaction_ts"]

        # Count by event type
        if event_type == "click":
            prof["click_count"] += 1
        elif event_type == "rage_click":
            prof["rage_click_count"] += 1
            burst = data.get("click_burst_count", 0)
            if burst > prof["rage_click_max_burst"]:
                prof["rage_click_max_burst"] = burst
        elif event_type == "hover":
            prof["hover_count"] += 1
            duration = int(data.get("hover_duration_ms", 0))
            if duration > prof["hover_duration_max_ms"]:
                prof["hover_duration_max_ms"] = duration
        elif event_type == "navigation":
            if data.get("navigation_method") == "tab":
                prof["tab_navigations_to_reach"] += 1
        elif event_type == "input_focus" or event_type == "input":
            if not data.get("has_associated_label", True):
                prof["input_focus_without_label"] = True

    # ---- Pass 2: Process facial snapshots ----
    for snap in facial:
        selector = snap.get("element_selector")
        if not selector or selector not in profiles:
            continue
        prof = profiles[selector]
        emotion = snap.get("dominant_emotion")
        if emotion:
            prof["emotions"][emotion] = prof["emotions"].get(emotion, 0) + 1

    # ---- Pass 3: Process voice segments ----
    for seg in voice:
        transcript: str = seg.get("transcript", "")
        if not transcript:
            continue
        sentiment = seg.get("sentiment")

        # Associate with start and end selectors
        for sel_key in ("element_selector_start", "element_selector_end"):
            selector = seg.get(sel_key)
            if not selector or selector not in profiles:
                continue
            prof = profiles[selector]
            if len(prof["speech_nearby"]) < MAX_SPEECH_SNIPPETS:
                prof["speech_nearby"].append(transcript)
            if sentiment and prof["speech_sentiment"] is None:
                prof["speech_sentiment"] = sentiment

    # ---- Pass 4: Compute derived fields and build output ----
    results: list[ElementFeatureVector] = []

    for prof in profiles.values():
        neg_pct = _compute_negative_emotion_pct(prof["emotions"])
        prof["negative_emotion_pct"] = neg_pct
        prof["emotion_variance"] = _compute_emotion_variance(prof["emotions"])
        prof["dominant_emotion"] = _dominant_emotion(prof["emotions"])
        prof["confusion_keyword_count"] = _count_confusion_keywords(prof["speech_nearby"])
        prof["issue_score"] = _compute_issue_score(prof)

        # Remove internal tracking keys
        prof.pop("_first_interaction_ts", None)

        results.append(ElementFeatureVector(**prof))

    # Sort by issue_score descending (most problematic first)
    results.sort(key=lambda p: p.issue_score, reverse=True)
    return results
