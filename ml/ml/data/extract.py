"""Data extraction from Supabase for the OpenScouter ML pipeline.

Pulls completed testing sessions and browsing sessions with all associated
data streams (events, facial snapshots, voice segments, notes) and ND labels.
"""

from __future__ import annotations

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import pandas as pd
from rich.console import Console
from rich.table import Table
from supabase import create_client, Client

from ..config import get_settings, RAW_DIR
from .schemas import DatasetMetadata

console = Console()

# Supabase REST API caps per-request rows at 1000 by default.
_PAGE_SIZE = 1000


# ---------------------------------------------------------------------------
# Internal helpers
# ---------------------------------------------------------------------------


def _supabase_client() -> Client:
    """Create an authenticated Supabase client using the service role key."""
    settings = get_settings()
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def _paginated_select(
    client: Client,
    table: str,
    column: str,
    value: str,
    select: str = "*",
    order_col: str | None = None,
) -> list[dict[str, Any]]:
    """Fetch all rows matching ``column == value`` with automatic pagination.

    Supabase returns at most ``_PAGE_SIZE`` rows per request.  This helper
    issues successive range-limited requests until no more rows are returned.
    """
    all_rows: list[dict[str, Any]] = []
    offset = 0

    while True:
        query = (
            client.table(table)
            .select(select)
            .eq(column, value)
            .range(offset, offset + _PAGE_SIZE - 1)
        )
        if order_col:
            query = query.order(order_col)
        result = query.execute()
        batch = result.data or []
        all_rows.extend(batch)
        if len(batch) < _PAGE_SIZE:
            break
        offset += _PAGE_SIZE

    return all_rows


def _paginated_query(
    client: Client,
    table: str,
    select: str = "*",
    filters: dict[str, Any] | None = None,
    order_col: str | None = None,
    since: datetime | None = None,
    since_col: str = "created_at",
) -> list[dict[str, Any]]:
    """Paginated full-table query with optional filters and ``since`` cutoff."""
    all_rows: list[dict[str, Any]] = []
    offset = 0

    while True:
        query = client.table(table).select(select).range(
            offset, offset + _PAGE_SIZE - 1
        )
        if filters:
            for col, val in filters.items():
                query = query.eq(col, val)
        if since:
            query = query.gte(since_col, since.isoformat())
        if order_col:
            query = query.order(order_col)
        result = query.execute()
        batch = result.data or []
        all_rows.extend(batch)
        if len(batch) < _PAGE_SIZE:
            break
        offset += _PAGE_SIZE

    return all_rows


def _nd_distribution(sessions: list[dict[str, Any]]) -> dict[str, int]:
    """Count ND category occurrences across all sessions."""
    counter: Counter[str] = Counter()
    for s in sessions:
        for cat in s.get("nd_categories") or []:
            counter[cat] += 1
    return dict(counter)


def _print_summary(
    label: str,
    sessions: list[dict[str, Any]],
    total_events: int,
    nd_dist: dict[str, int],
) -> None:
    """Pretty-print extraction statistics via rich."""
    table = Table(title=f"[bold]{label} Extraction Summary[/bold]")
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="green", justify="right")
    table.add_row("Sessions", str(len(sessions)))
    table.add_row("Total events", f"{total_events:,}")
    table.add_row(
        "Labeled sessions",
        str(sum(1 for s in sessions if s.get("nd_categories"))),
    )
    table.add_row(
        "Unlabeled sessions",
        str(sum(1 for s in sessions if not s.get("nd_categories"))),
    )
    console.print(table)

    if nd_dist:
        nd_table = Table(title="ND Category Distribution")
        nd_table.add_column("Category", style="magenta")
        nd_table.add_column("Count", style="green", justify="right")
        for cat, count in sorted(nd_dist.items(), key=lambda x: -x[1]):
            nd_table.add_row(cat, str(count))
        console.print(nd_table)


def _save_parquet(data: list[dict[str, Any]], prefix: str) -> Path:
    """Serialize session data to a timestamped Parquet file under RAW_DIR."""
    timestamp = datetime.now(tz=timezone.utc).strftime("%Y%m%dT%H%M%S")
    path = RAW_DIR / f"{prefix}_{timestamp}.parquet"

    # Flatten nested dicts/lists into JSON strings for Parquet compatibility.
    flat_rows: list[dict[str, Any]] = []
    for session in data:
        row: dict[str, Any] = {}
        for key, val in session.items():
            if isinstance(val, (dict, list)):
                row[key] = json.dumps(val, default=str)
            else:
                row[key] = val
        flat_rows.append(row)

    df = pd.DataFrame(flat_rows)
    df.to_parquet(path, index=False, engine="pyarrow")
    console.print(f"[green]Saved {len(flat_rows)} rows -> {path}[/green]")
    return path


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


def extract_testing_sessions(
    since: Optional[datetime] = None,
) -> DatasetMetadata:
    """Extract completed testing sessions from Supabase.

    Parameters
    ----------
    since:
        If provided, only sessions created after this datetime are fetched
        (for incremental extraction).

    Returns
    -------
    DatasetMetadata
        Metadata describing the extracted dataset snapshot.
    """
    client = _supabase_client()
    console.rule("[bold blue]Extracting Testing Sessions")

    # ------------------------------------------------------------------
    # 1. Fetch completed sessions whose ID does NOT start with 'browse-'
    # ------------------------------------------------------------------
    console.print("Querying completed testing sessions...")

    raw_sessions = _paginated_query(
        client,
        "sessions",
        filters={"status": "completed"},
        order_col="created_at",
        since=since,
        since_col="created_at",
    )
    # Filter out browsing-mode sessions (ID prefix).
    raw_sessions = [s for s in raw_sessions if not s["id"].startswith("browse-")]

    if not raw_sessions:
        console.print("[yellow]No testing sessions found.[/yellow]")
        return DatasetMetadata(
            version="",
            created_at=datetime.now(tz=timezone.utc),
            extraction_timestamp=datetime.now(tz=timezone.utc),
        )

    console.print(f"Found [bold]{len(raw_sessions)}[/bold] testing sessions.")

    # ------------------------------------------------------------------
    # 2. Build a tester_id -> profile lookup for ND labels
    # ------------------------------------------------------------------
    tester_ids = list({s["tester_id"] for s in raw_sessions if s.get("tester_id")})
    profiles_by_tester: dict[str, dict[str, Any]] = {}

    for tid in tester_ids:
        rows = _paginated_select(client, "tester_profiles", "user_id", tid)
        if rows:
            profiles_by_tester[tid] = rows[0]

    console.print(
        f"Matched [bold]{len(profiles_by_tester)}[/bold] tester profiles "
        f"out of {len(tester_ids)} unique tester IDs."
    )

    # ------------------------------------------------------------------
    # 3. For each session, fetch all associated data streams
    # ------------------------------------------------------------------
    sessions_data: list[dict[str, Any]] = []
    total_events = 0

    for idx, session in enumerate(raw_sessions, 1):
        sid = session["id"]
        if idx % 25 == 0 or idx == len(raw_sessions):
            console.print(
                f"  Processing session {idx}/{len(raw_sessions)} ({sid[:12]}...)"
            )

        events = _paginated_select(
            client, "session_events", "session_id", sid, order_col="timestamp_ms"
        )
        facial = _paginated_select(
            client, "facial_snapshots", "session_id", sid, order_col="timestamp_ms"
        )
        voice = _paginated_select(
            client, "voice_segments", "session_id", sid, order_col="timestamp_start_ms"
        )
        notes = _paginated_select(
            client, "session_notes", "session_id", sid, order_col="created_at"
        )

        profile = profiles_by_tester.get(session.get("tester_id", ""), {})
        nd_categories = profile.get("nd_categories", [])
        assistive_tech = profile.get("assistive_tech", [])

        total_events += len(events)

        sessions_data.append(
            {
                "session_id": sid,
                "job_id": session.get("job_id"),
                "tester_id": session.get("tester_id"),
                "target_url": session.get("target_url"),
                "status": session.get("status"),
                "duration_seconds": session.get("duration_seconds"),
                "started_at": session.get("started_at"),
                "ended_at": session.get("ended_at"),
                "nd_categories": nd_categories,
                "assistive_tech": assistive_tech,
                "events": events,
                "facial_snapshots": facial,
                "voice_segments": voice,
                "session_notes": notes,
                "event_count": len(events),
                "facial_count": len(facial),
                "voice_count": len(voice),
                "note_count": len(notes),
            }
        )

    nd_dist = _nd_distribution(sessions_data)
    _print_summary("Testing", sessions_data, total_events, nd_dist)
    _save_parquet(sessions_data, "testing")

    now = datetime.now(tz=timezone.utc)
    return DatasetMetadata(
        version="",  # Assigned by versioning module later.
        created_at=now,
        extraction_timestamp=now,
        total_sessions=len(sessions_data),
        testing_sessions=len(sessions_data),
        browsing_sessions=0,
        labeled_sessions=sum(1 for s in sessions_data if s.get("nd_categories")),
        unlabeled_sessions=sum(1 for s in sessions_data if not s.get("nd_categories")),
        nd_category_distribution=nd_dist,
        total_events=total_events,
        total_facial_snapshots=sum(s["facial_count"] for s in sessions_data),
        total_voice_segments=sum(s["voice_count"] for s in sessions_data),
    )


def extract_browsing_sessions(
    since: Optional[datetime] = None,
) -> DatasetMetadata:
    """Extract browsing-mode sessions from Supabase.

    Browsing sessions originate from the Latch extension and carry only
    interaction events (no facial/voice streams).  ND labels come either
    from ``tester_profiles`` (onboarded users) or ``extension_profiles``
    (extension-only users identified via ``extension_id`` in session
    metadata).

    Parameters
    ----------
    since:
        If provided, only sessions created after this datetime are fetched.

    Returns
    -------
    DatasetMetadata
        Metadata describing the extracted dataset snapshot.
    """
    client = _supabase_client()
    console.rule("[bold blue]Extracting Browsing Sessions")

    # ------------------------------------------------------------------
    # 1. Fetch completed sessions whose ID starts with 'browse-'
    # ------------------------------------------------------------------
    console.print("Querying completed browsing sessions...")

    raw_sessions = _paginated_query(
        client,
        "sessions",
        filters={"status": "completed"},
        order_col="created_at",
        since=since,
        since_col="created_at",
    )
    raw_sessions = [s for s in raw_sessions if s["id"].startswith("browse-")]

    if not raw_sessions:
        console.print("[yellow]No browsing sessions found.[/yellow]")
        return DatasetMetadata(
            version="",
            created_at=datetime.now(tz=timezone.utc),
            extraction_timestamp=datetime.now(tz=timezone.utc),
        )

    console.print(f"Found [bold]{len(raw_sessions)}[/bold] browsing sessions.")

    # ------------------------------------------------------------------
    # 2. Build lookup tables for ND labels
    # ------------------------------------------------------------------

    # Onboarded testers (tester_profiles).
    tester_ids = list({s["tester_id"] for s in raw_sessions if s.get("tester_id")})
    profiles_by_tester: dict[str, dict[str, Any]] = {}
    for tid in tester_ids:
        rows = _paginated_select(client, "tester_profiles", "user_id", tid)
        if rows:
            profiles_by_tester[tid] = rows[0]

    # Extension-only users (extension_profiles).
    # The extension_id is stored inside the session metadata JSONB column.
    ext_profile_cache: dict[str, dict[str, Any]] = {}

    def _resolve_extension_profile(session: dict[str, Any]) -> dict[str, Any]:
        """Look up extension_profiles by extension_id embedded in session."""
        meta = session.get("metadata") or session.get("data") or {}
        if isinstance(meta, str):
            try:
                meta = json.loads(meta)
            except (json.JSONDecodeError, TypeError):
                return {}
        ext_id = meta.get("extension_id")
        if not ext_id:
            return {}
        if ext_id in ext_profile_cache:
            return ext_profile_cache[ext_id]
        rows = _paginated_select(
            client, "extension_profiles", "extension_id", ext_id
        )
        profile = rows[0] if rows else {}
        ext_profile_cache[ext_id] = profile
        return profile

    console.print(
        f"Matched [bold]{len(profiles_by_tester)}[/bold] tester profiles."
    )

    # ------------------------------------------------------------------
    # 3. Fetch events for each session (no facial/voice for browse mode)
    # ------------------------------------------------------------------
    sessions_data: list[dict[str, Any]] = []
    total_events = 0

    for idx, session in enumerate(raw_sessions, 1):
        sid = session["id"]
        if idx % 50 == 0 or idx == len(raw_sessions):
            console.print(
                f"  Processing session {idx}/{len(raw_sessions)} ({sid[:12]}...)"
            )

        events = _paginated_select(
            client, "session_events", "session_id", sid, order_col="timestamp_ms"
        )

        # Resolve ND labels: prefer tester_profiles, fall back to extension_profiles.
        tester_id = session.get("tester_id", "")
        profile = profiles_by_tester.get(tester_id, {})
        label_source = "tester_profile" if profile else ""

        if not profile:
            profile = _resolve_extension_profile(session)
            if profile:
                label_source = "extension_profile"

        nd_categories = profile.get("nd_categories", [])
        assistive_tech = profile.get("assistive_tech", [])

        total_events += len(events)

        sessions_data.append(
            {
                "session_id": sid,
                "job_id": session.get("job_id"),
                "tester_id": tester_id or None,
                "target_url": session.get("target_url"),
                "status": session.get("status"),
                "duration_seconds": session.get("duration_seconds"),
                "started_at": session.get("started_at"),
                "ended_at": session.get("ended_at"),
                "nd_categories": nd_categories,
                "assistive_tech": assistive_tech,
                "label_source": label_source,
                "events": events,
                "event_count": len(events),
            }
        )

    nd_dist = _nd_distribution(sessions_data)
    _print_summary("Browsing", sessions_data, total_events, nd_dist)
    _save_parquet(sessions_data, "browsing")

    now = datetime.now(tz=timezone.utc)
    return DatasetMetadata(
        version="",
        created_at=now,
        extraction_timestamp=now,
        total_sessions=len(sessions_data),
        testing_sessions=0,
        browsing_sessions=len(sessions_data),
        labeled_sessions=sum(1 for s in sessions_data if s.get("nd_categories")),
        unlabeled_sessions=sum(1 for s in sessions_data if not s.get("nd_categories")),
        nd_category_distribution=nd_dist,
        total_events=total_events,
        total_facial_snapshots=0,
        total_voice_segments=0,
    )
