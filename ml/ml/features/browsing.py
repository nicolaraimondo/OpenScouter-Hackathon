"""Browsing mode specific feature extraction.

Features unique to browsing-mode sessions where there is no task structure.
Captures cross-site navigation patterns, page dwell times, scroll depth,
and general exploration behaviour.
"""

from __future__ import annotations

from typing import Any
from urllib.parse import urlparse


# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

_NAVIGATION_EVENTS = {"navigation"}
_SCROLL_EVENTS = {"scroll"}
_BACK_INDICATORS = {"back", "popstate"}


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------

def compute_browsing_features(events: list[dict[str, Any]]) -> dict[str, Any]:
    """Compute features unique to browsing mode sessions.

    Browsing mode has no predefined tasks -- the user is freely navigating.
    These features capture *how* they navigate across pages and domains.

    Parameters
    ----------
    events:
        List of raw event dicts sorted by ``timestamp_ms``.

    Returns
    -------
    dict
        Browsing-mode feature dictionary.
    """
    if not events:
        return {
            "page_visit_duration_ms": {},
            "pages_per_session": 0,
            "navigation_pattern": "unknown",
            "cross_site_domains": 0,
            "avg_time_per_page_ms": 0.0,
            "scroll_depth_per_page": {},
        }

    sorted_events = sorted(events, key=lambda e: e.get("timestamp_ms", 0))

    page_visit_duration = _compute_page_durations(sorted_events)
    scroll_depth = _compute_scroll_depths(sorted_events)
    nav_pattern = _classify_navigation_pattern(sorted_events)
    domains = _count_unique_domains(sorted_events)
    pages_per_session = len(page_visit_duration)

    durations = list(page_visit_duration.values())
    avg_time = sum(durations) / len(durations) if durations else 0.0

    return {
        "page_visit_duration_ms": page_visit_duration,
        "pages_per_session": pages_per_session,
        "navigation_pattern": nav_pattern,
        "cross_site_domains": domains,
        "avg_time_per_page_ms": avg_time,
        "scroll_depth_per_page": scroll_depth,
    }


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------

def _compute_page_durations(
    sorted_events: list[dict[str, Any]],
) -> dict[str, int]:
    """Compute time spent on each page URL.

    Groups events by ``page_url`` and measures the time span from first to
    last event on that page.  If a page is visited multiple times the
    durations are summed.
    """
    page_intervals: dict[str, list[int]] = {}

    for event in sorted_events:
        url = event.get("page_url")
        if not url:
            continue
        ts = event.get("timestamp_ms", 0)
        page_intervals.setdefault(url, []).append(ts)

    durations: dict[str, int] = {}
    for url, timestamps in page_intervals.items():
        if len(timestamps) >= 2:
            durations[url] = timestamps[-1] - timestamps[0]
        else:
            # Single event -- attribute a minimum dwell of 0
            durations[url] = 0

    return durations


def _compute_scroll_depths(
    sorted_events: list[dict[str, Any]],
) -> dict[str, float]:
    """Compute max scroll depth percentage per page.

    Looks at scroll events that include ``scroll_y`` and ``page_height``
    in their ``data`` field.
    """
    depths: dict[str, float] = {}

    for event in sorted_events:
        if event.get("event_type") not in _SCROLL_EVENTS:
            continue
        url = event.get("page_url")
        if not url:
            continue

        data = event.get("data", {}) or {}
        scroll_y = float(data.get("scroll_y", 0))
        viewport_h = float(data.get("viewport_height", 0))
        page_h = float(data.get("page_height", 0))

        if page_h > 0:
            depth_pct = min((scroll_y + viewport_h) / page_h, 1.0)
        else:
            depth_pct = 0.0

        if url not in depths or depth_pct > depths[url]:
            depths[url] = depth_pct

    return depths


def _classify_navigation_pattern(
    sorted_events: list[dict[str, Any]],
) -> str:
    """Classify the user's overall navigation pattern.

    Returns one of:
        - ``"linear"``: mostly forward navigation
        - ``"backtracking"``: many back navigations (>25% of nav events)
        - ``"exploratory"``: many different pages with moderate back usage

    The heuristic is deliberately simple and interpretable.
    """
    nav_events = [
        e for e in sorted_events if e.get("event_type") in _NAVIGATION_EVENTS
    ]
    if not nav_events:
        return "unknown"

    total_navs = len(nav_events)
    back_count = 0

    for e in nav_events:
        data = e.get("data", {}) or {}
        nav_type = str(data.get("navigation_type", "")).lower()
        if nav_type in _BACK_INDICATORS:
            back_count += 1

    unique_pages = len({e.get("page_url") for e in sorted_events if e.get("page_url")})
    back_ratio = back_count / total_navs if total_navs > 0 else 0.0

    if back_ratio > 0.25:
        return "backtracking"
    elif unique_pages > 5 and total_navs > 3:
        return "exploratory"
    else:
        return "linear"


def _count_unique_domains(sorted_events: list[dict[str, Any]]) -> int:
    """Count unique domains across all page URLs in the session."""
    domains: set[str] = set()
    for event in sorted_events:
        url = event.get("page_url")
        if not url:
            continue
        try:
            parsed = urlparse(url)
            if parsed.netloc:
                domains.add(parsed.netloc)
        except Exception:
            continue
    return len(domains)
