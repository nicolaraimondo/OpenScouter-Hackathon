"""Sequence and rhythm feature extraction.

Converts raw event streams into time-series behavioural patterns, including
inter-action intervals, burst/pause detection, sliding-window velocities,
and action-bigram transition counts.
"""

from __future__ import annotations

import math
from typing import Any, Optional

from ..config import get_settings
from ..data.schemas import BehavioralSequence, SessionMode, NdCategory


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

BURST_THRESHOLD_MS = 500       # Max gap between rapid actions in a burst
BURST_MIN_ACTIONS = 3          # Minimum actions to qualify as a burst
PAUSE_THRESHOLD_MS = 3_000     # Gap that qualifies as a pause
CLICK_EVENT_TYPES = {"click", "rage_click"}
SCROLL_EVENT_TYPES = {"scroll"}


# ---------------------------------------------------------------------------
# Temporal feature extraction
# ---------------------------------------------------------------------------

def compute_temporal_features(
    events: list[dict[str, Any]],
    session_id: str = "",
    mode: SessionMode = SessionMode.BROWSING,
    nd_categories: list[NdCategory] | None = None,
) -> BehavioralSequence:
    """Extract time-series behavioural patterns from raw events.

    Parameters
    ----------
    events:
        List of raw event dicts sorted by ``timestamp_ms``.
    session_id:
        Session identifier for the output model.
    mode:
        Session mode (testing vs browsing).
    nd_categories:
        ND categories from the tester profile (passed through to output).

    Returns
    -------
    BehavioralSequence
        Populated sequence model with all temporal features computed.
    """
    settings = get_settings()
    window_seconds = settings.sliding_window_seconds

    if not events:
        return BehavioralSequence(
            session_id=session_id,
            mode=mode,
            nd_categories=nd_categories or [],
        )

    # Sort events by timestamp
    sorted_events = sorted(events, key=lambda e: e.get("timestamp_ms", 0))

    # Build actions list: (timestamp_ms, action_type, element_selector)
    actions: list[tuple[int, str, Optional[str]]] = [
        (
            e.get("timestamp_ms", 0),
            e.get("event_type", "unknown"),
            e.get("element_selector"),
        )
        for e in sorted_events
    ]

    # --- Inter-click intervals ---
    click_timestamps = [
        ts for ts, etype, _ in actions if etype in CLICK_EVENT_TYPES
    ]
    inter_click_intervals = [
        click_timestamps[i] - click_timestamps[i - 1]
        for i in range(1, len(click_timestamps))
    ]

    # --- Burst detection (3+ rapid actions within 500ms gaps) ---
    burst_count = _count_bursts(actions)

    # --- Pause detection (gaps > 3s between any events) ---
    pause_count = 0
    for i in range(1, len(actions)):
        gap = actions[i][0] - actions[i - 1][0]
        if gap > PAUSE_THRESHOLD_MS:
            pause_count += 1

    # --- Sliding window aggregates ---
    events_per_window, click_velocity, scroll_velocity = _compute_windowed_features(
        actions, window_seconds
    )

    # --- Action bigrams ---
    action_bigrams = _compute_action_bigrams(actions)

    return BehavioralSequence(
        session_id=session_id,
        mode=mode,
        nd_categories=nd_categories or [],
        actions=actions,
        inter_click_intervals_ms=inter_click_intervals,
        burst_count=burst_count,
        pause_count=pause_count,
        action_bigrams=action_bigrams,
        events_per_window=events_per_window,
        click_velocity_per_window=click_velocity,
        scroll_velocity_per_window=scroll_velocity,
    )


# ---------------------------------------------------------------------------
# Rhythm / timing features
# ---------------------------------------------------------------------------

def compute_rhythm_features(intervals: list[int]) -> dict[str, float]:
    """Compute rhythm and timing features from inter-action intervals.

    These capture the regularity (or irregularity) of a user's interaction
    tempo, which differs across ND profiles.

    Parameters
    ----------
    intervals:
        List of inter-action intervals in milliseconds.

    Returns
    -------
    dict
        Statistical summary of the interval distribution.
    """
    if not intervals:
        return {
            "mean_interval": 0.0,
            "median_interval": 0.0,
            "std_interval": 0.0,
            "cv": 0.0,
            "skewness": 0.0,
            "kurtosis": 0.0,
        }

    n = len(intervals)
    vals = [float(v) for v in intervals]

    mean_val = sum(vals) / n

    sorted_vals = sorted(vals)
    if n % 2 == 0:
        median_val = (sorted_vals[n // 2 - 1] + sorted_vals[n // 2]) / 2.0
    else:
        median_val = sorted_vals[n // 2]

    # Standard deviation (population)
    variance = sum((v - mean_val) ** 2 for v in vals) / n
    std_val = math.sqrt(variance)

    # Coefficient of variation
    cv = std_val / mean_val if mean_val != 0 else 0.0

    # Skewness (Fisher-Pearson)
    if std_val > 0 and n >= 3:
        skewness = (
            sum(((v - mean_val) / std_val) ** 3 for v in vals) / n
        )
    else:
        skewness = 0.0

    # Kurtosis (excess kurtosis, Fisher definition)
    if std_val > 0 and n >= 4:
        kurtosis = (
            sum(((v - mean_val) / std_val) ** 4 for v in vals) / n
        ) - 3.0
    else:
        kurtosis = 0.0

    return {
        "mean_interval": mean_val,
        "median_interval": median_val,
        "std_interval": std_val,
        "cv": cv,
        "skewness": skewness,
        "kurtosis": kurtosis,
    }


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _count_bursts(actions: list[tuple[int, str, Optional[str]]]) -> int:
    """Count clusters of 3+ rapid actions within 500ms gaps."""
    if len(actions) < BURST_MIN_ACTIONS:
        return 0

    burst_count = 0
    current_burst_size = 1

    for i in range(1, len(actions)):
        gap = actions[i][0] - actions[i - 1][0]
        if gap <= BURST_THRESHOLD_MS:
            current_burst_size += 1
        else:
            if current_burst_size >= BURST_MIN_ACTIONS:
                burst_count += 1
            current_burst_size = 1

    # Check final run
    if current_burst_size >= BURST_MIN_ACTIONS:
        burst_count += 1

    return burst_count


def _compute_windowed_features(
    actions: list[tuple[int, str, Optional[str]]],
    window_seconds: int,
) -> tuple[list[int], list[float], list[float]]:
    """Compute event counts and velocities in sliding windows.

    Uses non-overlapping windows of ``window_seconds`` duration starting from
    the first event timestamp.

    Returns
    -------
    tuple
        (events_per_window, click_velocity_per_window, scroll_velocity_per_window)
    """
    if not actions:
        return [], [], []

    window_ms = window_seconds * 1000
    start_ts = actions[0][0]
    end_ts = actions[-1][0]

    # Calculate number of windows
    total_duration = end_ts - start_ts
    n_windows = max(1, math.ceil(total_duration / window_ms)) if total_duration > 0 else 1

    events_per_window: list[int] = [0] * n_windows
    clicks_per_window: list[float] = [0.0] * n_windows
    scrolls_per_window: list[float] = [0.0] * n_windows

    for ts, etype, _ in actions:
        window_idx = min((ts - start_ts) // window_ms, n_windows - 1) if window_ms > 0 else 0
        events_per_window[window_idx] += 1
        if etype in CLICK_EVENT_TYPES:
            clicks_per_window[window_idx] += 1.0
        if etype in SCROLL_EVENT_TYPES:
            scrolls_per_window[window_idx] += 1.0

    # Normalize to per-second velocity
    for i in range(n_windows):
        clicks_per_window[i] /= window_seconds
        scrolls_per_window[i] /= window_seconds

    return events_per_window, clicks_per_window, scrolls_per_window


def _compute_action_bigrams(
    actions: list[tuple[int, str, Optional[str]]],
) -> dict[str, int]:
    """Count consecutive action-type transitions.

    Example bigrams: ``"click->scroll"``, ``"hover->click"``.
    """
    bigrams: dict[str, int] = {}
    for i in range(1, len(actions)):
        prev_type = actions[i - 1][1]
        curr_type = actions[i][1]
        key = f"{prev_type}->{curr_type}"
        bigrams[key] = bigrams.get(key, 0) + 1
    return bigrams
