#!/usr/bin/env python3
"""CLI: Extract data from Supabase into local parquet files.

Usage:
    python scripts/extract_data.py                    # Extract all
    python scripts/extract_data.py --mode testing     # Testing sessions only
    python scripts/extract_data.py --mode browsing    # Browsing sessions only
    python scripts/extract_data.py --since 2026-03-01 # Incremental from date
"""

from __future__ import annotations

import sys
from datetime import datetime
from pathlib import Path

import click
from rich.console import Console
from rich.table import Table

# Add ml/ to path for imports
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.data.extract import extract_testing_sessions, extract_browsing_sessions
from ml.data.versioning import create_dataset_version
from ml.data.schemas import DatasetMetadata

console = Console()


@click.command()
@click.option("--mode", type=click.Choice(["all", "testing", "browsing"]), default="all")
@click.option("--since", type=str, default=None, help="Extract sessions since date (YYYY-MM-DD)")
@click.option("--version/--no-version", default=True, help="Create versioned dataset snapshot")
def main(mode: str, since: str | None, version: bool) -> None:
    """Extract accessibility testing data from Supabase."""

    console.print("\n[bold cyan]OpenScouter ML — Data Extraction[/bold cyan]\n")

    since_dt = datetime.fromisoformat(since) if since else None
    if since_dt:
        console.print(f"Incremental extraction since: {since_dt.isoformat()}")

    testing_meta = None
    browsing_meta = None

    if mode in ("all", "testing"):
        console.print("\n[bold]Extracting testing sessions...[/bold]")
        try:
            testing_meta = extract_testing_sessions(since=since_dt)
            _print_meta(testing_meta, "Testing")
        except Exception as e:
            console.print(f"[red]Testing extraction failed: {e}[/red]")

    if mode in ("all", "browsing"):
        console.print("\n[bold]Extracting browsing sessions...[/bold]")
        try:
            browsing_meta = extract_browsing_sessions(since=since_dt)
            _print_meta(browsing_meta, "Browsing")
        except Exception as e:
            console.print(f"[red]Browsing extraction failed: {e}[/red]")

    # Create versioned snapshot
    if version and (testing_meta or browsing_meta):
        combined = DatasetMetadata(
            version="",  # Will be set by create_dataset_version
            created_at=datetime.now(),
            extraction_timestamp=datetime.now(),
            total_sessions=(testing_meta.total_sessions if testing_meta else 0)
                + (browsing_meta.total_sessions if browsing_meta else 0),
            testing_sessions=testing_meta.testing_sessions if testing_meta else 0,
            browsing_sessions=browsing_meta.browsing_sessions if browsing_meta else 0,
            labeled_sessions=(testing_meta.labeled_sessions if testing_meta else 0)
                + (browsing_meta.labeled_sessions if browsing_meta else 0),
            unlabeled_sessions=(testing_meta.unlabeled_sessions if testing_meta else 0)
                + (browsing_meta.unlabeled_sessions if browsing_meta else 0),
            nd_category_distribution=_merge_distributions(
                testing_meta.nd_category_distribution if testing_meta else {},
                browsing_meta.nd_category_distribution if browsing_meta else {},
            ),
            total_events=(testing_meta.total_events if testing_meta else 0)
                + (browsing_meta.total_events if browsing_meta else 0),
            total_facial_snapshots=testing_meta.total_facial_snapshots if testing_meta else 0,
            total_voice_segments=testing_meta.total_voice_segments if testing_meta else 0,
        )
        version_id = create_dataset_version(combined)
        console.print(f"\n[green]Dataset version created: {version_id}[/green]")

    console.print("\n[bold green]Extraction complete.[/bold green]\n")


def _print_meta(meta: DatasetMetadata, label: str) -> None:
    """Print extraction summary table."""
    table = Table(title=f"{label} Extraction Summary")
    table.add_column("Metric", style="cyan")
    table.add_column("Value", style="white")

    table.add_row("Sessions", str(meta.total_sessions))
    table.add_row("Labeled", str(meta.labeled_sessions))
    table.add_row("Unlabeled", str(meta.unlabeled_sessions))
    table.add_row("Events", str(meta.total_events))
    table.add_row("Facial snapshots", str(meta.total_facial_snapshots))
    table.add_row("Voice segments", str(meta.total_voice_segments))

    if meta.nd_category_distribution:
        dist_str = ", ".join(f"{k}: {v}" for k, v in sorted(meta.nd_category_distribution.items()))
        table.add_row("ND distribution", dist_str)

    console.print(table)


def _merge_distributions(a: dict[str, int], b: dict[str, int]) -> dict[str, int]:
    """Merge two ND category distribution dicts."""
    merged = dict(a)
    for k, v in b.items():
        merged[k] = merged.get(k, 0) + v
    return merged


if __name__ == "__main__":
    main()
