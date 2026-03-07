"""Data cleaning and normalization for the OpenScouter ML pipeline.

Applies timestamp normalization, cursor-move downsampling, noise filtering,
and sliding-window aggregation to raw session event streams.
"""

from __future__ import annotations

import logging
from collections import defaultdict
from typing import Any, Optional

from ..config import get_settings

logger = logging.getLogger(__name__)

# Event types that are allowed to have a null element_selector.
_SELECTORLESS_EVENT_TYPES = frozenset(
    {"scroll", "session_start", "session_end", "navigation", "step_transition", "break_start"}
)


# ---------------------------------------------------------------------------
# Timestamp normalization
# ---------------------------------------------------------------------------


def normalize_timestamps(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Zero-base event timestamps relative to the session start.

    Subtracts the minimum ``timestamp_ms`` value from every event so that the
    first event begins at t=0.  A new ``timestamp_ms_raw`` field preserves the
    original value.

    Parameters
    ----------
    events:
        List of event dicts, each containing a ``timestamp_ms`` key.

    Returns
    -------
    list[dict]
        Events with adjusted ``timestamp_ms`` and added ``timestamp_ms_raw``.
    """
    if not events:
        return events

    t_min = min(e["timestamp_ms"] for e in events)

    normalised: list[dict[str, Any]] = []
    for event in events:
        out = {**event}
        out["timestamp_ms_raw"] = event["timestamp_ms"]
        out["timestamp_ms"] = event["timestamp_ms"] - t_min
        normalised.append(out)

    return normalised


# ---------------------------------------------------------------------------
# Cursor-move downsampling
# ---------------------------------------------------------------------------


def downsample_cursor_moves(
    events: list[dict[str, Any]],
    target_fps: int | None = None,
) -> list[dict[str, Any]]:
    """Reduce ``cursor_move`` events to *target_fps* samples per second.

    Non-cursor_move events pass through unmodified.  Cursor moves are kept
    only if their ``timestamp_ms`` is at least ``1000 / target_fps`` ms after
    the previous kept cursor move.

    Parameters
    ----------
    events:
        Chronologically ordered event dicts.
    target_fps:
        Desired cursor-move samples per second.  Defaults to the pipeline
        setting ``cursor_move_downsample_fps`` (usually 2).

    Returns
    -------
    list[dict]
        Downsampled event list.
    """
    if target_fps is None:
        target_fps = get_settings().cursor_move_downsample_fps

    if target_fps <= 0:
        # Keep everything.
        return events

    interval_ms = 1000 / target_fps
    last_cursor_ts: float = -interval_ms  # force first cursor_move through

    output: list[dict[str, Any]] = []
    for event in events:
        if event.get("event_type") != "cursor_move":
            output.append(event)
            continue

        ts = event["timestamp_ms"]
        if (ts - last_cursor_ts) >= interval_ms:
            output.append(event)
            last_cursor_ts = ts

    removed = len(events) - len(output)
    if removed:
        logger.debug("Downsampled %d cursor_move events (target %d FPS).", removed, target_fps)

    return output


# ---------------------------------------------------------------------------
# Noise filtering
# ---------------------------------------------------------------------------


def filter_noise(events: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """Remove duplicate events within 50 ms on the same element.

    Two events are considered duplicates when they share the same
    ``event_type`` and ``element_selector`` and are separated by less than
    50 ms.  The first occurrence is kept.

    Parameters
    ----------
    events:
        Chronologically ordered event dicts.

    Returns
    -------
    list[dict]
        De-duplicated events.
    """
    if not events:
        return events

    _DEDUP_THRESHOLD_MS = 50
    output: list[dict[str, Any]] = []

    # Track the last timestamp seen per (event_type, element_selector) pair.
    last_seen: dict[tuple[str, Optional[str]], int] = {}

    for event in events:
        key = (event.get("event_type", ""), event.get("element_selector"))
        ts = event["timestamp_ms"]

        prev_ts = last_seen.get(key)
        if prev_ts is not None and (ts - prev_ts) < _DEDUP_THRESHOLD_MS:
            continue

        last_seen[key] = ts
        output.append(event)

    removed = len(events) - len(output)
    if removed:
        logger.debug("Filtered %d noise/duplicate events (<50 ms gap).", removed)

    return output


# ---------------------------------------------------------------------------
# Sliding-window aggregation
# ---------------------------------------------------------------------------


def sliding_window_aggregate(
    events: list[dict[str, Any]],
    window_seconds: int | None = None,
) -> list[dict[str, Any]]:
    """Aggregate events into fixed-duration time windows.

    Each output dict represents one window and contains counts per event type,
    the window boundaries, and the total event count.

    Parameters
    ----------
    events:
        Chronologically ordered event dicts with zero-based ``timestamp_ms``
        (i.e. after :func:`normalize_timestamps`).
    window_seconds:
        Window length in seconds.  Defaults to the pipeline setting
        ``sliding_window_seconds`` (usually 5).

    Returns
    -------
    list[dict]
        One dict per window:

        .. code-block:: python

            {
                "window_index": int,
                "window_start_ms": int,
                "window_end_ms": int,
                "total_events": int,
                "event_type_counts": {"click": 3, "scroll": 7, ...},
            }
    """
    if not events:
        return []

    if window_seconds is None:
        window_seconds = get_settings().sliding_window_seconds

    window_ms = window_seconds * 1000
    max_ts = max(e["timestamp_ms"] for e in events)
    num_windows = (max_ts // window_ms) + 1

    # Pre-allocate window buckets.
    windows: list[dict[str, int]] = [defaultdict(int) for _ in range(num_windows)]

    for event in events:
        win_idx = event["timestamp_ms"] // window_ms
        if win_idx >= num_windows:
            win_idx = num_windows - 1
        etype = event.get("event_type", "unknown")
        windows[win_idx][etype] += 1

    output: list[dict[str, Any]] = []
    for idx, type_counts in enumerate(windows):
        total = sum(type_counts.values())
        output.append(
            {
                "window_index": idx,
                "window_start_ms": idx * window_ms,
                "window_end_ms": (idx + 1) * window_ms,
                "total_events": total,
                "event_type_counts": dict(type_counts),
            }
        )

    return output


# ---------------------------------------------------------------------------
# Full cleaning pipeline
# ---------------------------------------------------------------------------


def clean_session_data(
    events: list[dict[str, Any]],
    facial: list[dict[str, Any]] | None = None,
    voice: list[dict[str, Any]] | None = None,
) -> tuple[
    list[dict[str, Any]],
    list[dict[str, Any]],
    list[dict[str, Any]],
]:
    """Apply all cleaning and normalization steps to a single session.

    Processing order:

    1. Remove events with null ``element_selector`` (except session
       lifecycle / scroll / navigation events).
    2. Normalize timestamps to zero-based.
    3. Downsample cursor-move events.
    4. Filter duplicate/noise events.
    5. Normalize facial snapshot timestamps (same zero-base offset).
    6. Normalize voice segment timestamps.

    Missing or empty ``facial`` / ``voice`` streams are handled gracefully;
    empty lists are returned for them.

    Parameters
    ----------
    events:
        Raw session event dicts.
    facial:
        Raw facial snapshot dicts (optional).
    voice:
        Raw voice segment dicts (optional).

    Returns
    -------
    tuple[list[dict], list[dict], list[dict]]
        ``(cleaned_events, cleaned_facial, cleaned_voice)``
    """
    facial = facial or []
    voice = voice or []

    # ------------------------------------------------------------------
    # Events
    # ------------------------------------------------------------------
    # Step 1 -- remove events missing element_selector unless whitelisted.
    events = [
        e
        for e in events
        if e.get("element_selector") is not None
        or e.get("event_type") in _SELECTORLESS_EVENT_TYPES
    ]

    if not events:
        return [], facial, voice

    # Step 2 -- normalize timestamps.
    events = normalize_timestamps(events)

    # Compute the time offset so we can apply it to other streams.
    # The first event in the original (pre-normalise) list provides t_min.
    t_min = events[0].get("timestamp_ms_raw", 0) if events else 0

    # Step 3 -- downsample cursor moves.
    events = downsample_cursor_moves(events)

    # Step 4 -- de-duplicate noise.
    events = filter_noise(events)

    # ------------------------------------------------------------------
    # Facial snapshots
    # ------------------------------------------------------------------
    if facial:
        for snap in facial:
            snap["timestamp_ms_raw"] = snap["timestamp_ms"]
            snap["timestamp_ms"] = snap["timestamp_ms"] - t_min

    # ------------------------------------------------------------------
    # Voice segments
    # ------------------------------------------------------------------
    if voice:
        for seg in voice:
            seg["timestamp_start_ms_raw"] = seg["timestamp_start_ms"]
            seg["timestamp_end_ms_raw"] = seg["timestamp_end_ms"]
            seg["timestamp_start_ms"] = seg["timestamp_start_ms"] - t_min
            seg["timestamp_end_ms"] = seg["timestamp_end_ms"] - t_min

    return events, facial, voice
