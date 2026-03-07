"""Testing mode specific feature extraction.

Features unique to testing-mode sessions where tasks are defined by the
facilitator.  Captures task completion order, per-task timing, emotional
trajectories across tasks, and voice frustration density.
"""

from __future__ import annotations

from typing import Any, Optional

from ..config import NEGATIVE_EMOTIONS


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_FRUSTRATED_SENTIMENTS = {"negative", "frustrated", "angry"}
_STEP_TRANSITION_TYPE = "step_transition"


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def compute_testing_features(
    events: list[dict[str, Any]],
    tasks: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Compute features unique to testing mode sessions.

    Testing mode has a predefined task list.  These features capture how the
    user moves through the tasks, how long each takes, and the emotional
    trajectory per task.

    Parameters
    ----------
    events:
        List of raw event dicts sorted by ``timestamp_ms``.
    tasks:
        Optional list of task dicts from the ``session_tasks`` or ``job_tasks``
        table.  Each task should have at minimum ``id`` (or ``task_id``) and
        optionally ``title``, ``order``.

    Returns
    -------
    dict
        Testing-mode feature dictionary.
    """
    if not events:
        return {
            "task_completion_order": [],
            "time_per_task_ms": {},
            "tasks_completed_count": 0,
            "tasks_total": len(tasks) if tasks else 0,
            "emotion_trajectory_per_task": {},
            "voice_frustration_density": 0.0,
        }

    sorted_events = sorted(events, key=lambda e: e.get("timestamp_ms", 0))

    # Detect task boundaries from step_transition events
    task_boundaries = _detect_task_boundaries(sorted_events, tasks)
    task_completion_order = _compute_completion_order(sorted_events)
    time_per_task = _compute_time_per_task(task_boundaries)
    tasks_total = len(tasks) if tasks else len(task_boundaries)
    tasks_completed = len(time_per_task)

    # Voice frustration density (frustrated segments per minute)
    voice_frustration_density = _compute_voice_frustration_density(sorted_events)

    # Emotion trajectory (computed later via dedicated function with facial data)
    emotion_trajectory: dict[str, list[tuple[int, str]]] = {}

    return {
        "task_completion_order": task_completion_order,
        "time_per_task_ms": time_per_task,
        "tasks_completed_count": tasks_completed,
        "tasks_total": tasks_total,
        "emotion_trajectory_per_task": emotion_trajectory,
        "voice_frustration_density": voice_frustration_density,
    }


def compute_emotion_trajectory(
    facial: list[dict[str, Any]],
    task_boundaries: list[tuple[int, int]],
) -> list[list[tuple[int, str]]]:
    """Compute the emotional trajectory for each task.

    Parameters
    ----------
    facial:
        List of facial snapshot dicts sorted by ``timestamp_ms``.
    task_boundaries:
        List of ``(start_ms, end_ms)`` tuples defining each task's time
        range.

    Returns
    -------
    list[list[tuple[int, str]]]
        For each task, a list of ``(timestamp_ms, dominant_emotion)`` pairs
        in chronological order -- the emotional arc of that task.
    """
    if not facial or not task_boundaries:
        return [[] for _ in task_boundaries]

    sorted_facial = sorted(facial, key=lambda f: f.get("timestamp_ms", 0))
    trajectories: list[list[tuple[int, str]]] = []

    for start_ms, end_ms in task_boundaries:
        task_emotions: list[tuple[int, str]] = []
        for snap in sorted_facial:
            ts = snap.get("timestamp_ms", 0)
            if ts < start_ms:
                continue
            if ts > end_ms:
                break
            emotion = snap.get("dominant_emotion")
            if emotion:
                task_emotions.append((ts, emotion))
        trajectories.append(task_emotions)

    return trajectories


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _detect_task_boundaries(
    sorted_events: list[dict[str, Any]],
    tasks: list[dict[str, Any]] | None,
) -> list[tuple[int, int]]:
    """Detect task time boundaries from step_transition events.

    Each ``step_transition`` event marks the *start* of a new task.  The
    boundary of task N ends when task N+1 starts (or the session ends).

    Returns list of (start_ms, end_ms) tuples.
    """
    transitions: list[int] = []

    for event in sorted_events:
        if event.get("event_type") == _STEP_TRANSITION_TYPE:
            transitions.append(event.get("timestamp_ms", 0))

    if not transitions:
        # If no step transitions, treat the entire session as one task
        if sorted_events:
            return [(sorted_events[0]["timestamp_ms"], sorted_events[-1]["timestamp_ms"])]
        return []

    boundaries: list[tuple[int, int]] = []
    session_end_ts = sorted_events[-1].get("timestamp_ms", 0)

    for i, start_ts in enumerate(transitions):
        if i + 1 < len(transitions):
            end_ts = transitions[i + 1]
        else:
            end_ts = session_end_ts
        boundaries.append((start_ts, end_ts))

    return boundaries


def _compute_completion_order(sorted_events: list[dict[str, Any]]) -> list[int]:
    """Extract the order in which tasks were completed.

    Looks at step_transition events which include a ``task_index`` or
    ``step_index`` in their ``data`` field.
    """
    order: list[int] = []

    for event in sorted_events:
        if event.get("event_type") != _STEP_TRANSITION_TYPE:
            continue
        data = event.get("data", {}) or {}
        # Try task_index first, fall back to step_index
        idx = data.get("task_index", data.get("step_index"))
        if idx is not None:
            try:
                order.append(int(idx))
            except (ValueError, TypeError):
                continue

    return order


def _compute_time_per_task(
    boundaries: list[tuple[int, int]],
) -> dict[str, int]:
    """Compute duration in ms for each task.

    Keys are ``"task_0"``, ``"task_1"``, etc.
    """
    result: dict[str, int] = {}
    for i, (start_ms, end_ms) in enumerate(boundaries):
        duration = max(end_ms - start_ms, 0)
        result[f"task_{i}"] = duration
    return result


def _compute_voice_frustration_density(
    sorted_events: list[dict[str, Any]],
) -> float:
    """Compute frustrated speech segments per minute.

    Looks at events of type ``voice_segment`` (or voice data embedded in
    events) whose sentiment is negative/frustrated.

    Falls back to counting events whose ``data.sentiment`` is in
    ``_FRUSTRATED_SENTIMENTS``.
    """
    if not sorted_events:
        return 0.0

    # Session duration in minutes
    first_ts = sorted_events[0].get("timestamp_ms", 0)
    last_ts = sorted_events[-1].get("timestamp_ms", 0)
    duration_minutes = (last_ts - first_ts) / 60_000.0

    if duration_minutes <= 0:
        return 0.0

    frustrated_count = 0
    for event in sorted_events:
        data = event.get("data", {}) or {}
        sentiment = str(data.get("sentiment", "")).lower()
        if sentiment in _FRUSTRATED_SENTIMENTS:
            frustrated_count += 1

    return frustrated_count / duration_minutes
