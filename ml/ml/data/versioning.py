"""Filesystem-based dataset versioning for the OpenScouter ML pipeline.

Provides lightweight, DVC-free dataset snapshots.  Each version is a
directory under ``PROCESSED_DIR`` containing a copy of the raw Parquet
files and a ``metadata.json`` file describing the dataset.
"""

from __future__ import annotations

import json
import shutil
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

from rich.console import Console

from ..config import PROCESSED_DIR, RAW_DIR
from .schemas import DatasetMetadata

console = Console()


def _version_dir(version: str) -> Path:
    """Return the directory for a given version string."""
    return PROCESSED_DIR / version


def _next_version_string() -> str:
    """Generate the next version string ``v{YYYYMMDD}_{count}``.

    ``count`` is a 1-based integer that increments when multiple versions
    are created on the same calendar day.
    """
    today_tag = datetime.now(tz=timezone.utc).strftime("%Y%m%d")
    prefix = f"v{today_tag}_"

    existing = sorted(
        d.name
        for d in PROCESSED_DIR.iterdir()
        if d.is_dir() and d.name.startswith(prefix)
    )

    if existing:
        last = existing[-1]
        try:
            count = int(last.split("_")[-1]) + 1
        except (ValueError, IndexError):
            count = 1
    else:
        count = 1

    return f"{prefix}{count}"


# ---------------------------------------------------------------------------
# Public API
# ---------------------------------------------------------------------------


def create_dataset_version(metadata: DatasetMetadata) -> str:
    """Create a versioned snapshot of the current raw data.

    Copies every Parquet file in ``RAW_DIR`` into a new version directory
    under ``PROCESSED_DIR`` and writes ``metadata.json`` alongside them.

    Parameters
    ----------
    metadata:
        Dataset metadata produced by the extraction step.  The ``version``
        field is auto-assigned if blank.

    Returns
    -------
    str
        The version string (e.g. ``"v20260307_1"``).
    """
    version = metadata.version or _next_version_string()
    metadata.version = version

    dest = _version_dir(version)
    if dest.exists():
        console.print(
            f"[yellow]Version {version} already exists -- overwriting.[/yellow]"
        )
        shutil.rmtree(dest)

    dest.mkdir(parents=True, exist_ok=True)

    # Copy raw Parquet files into the version directory.
    parquet_files = sorted(RAW_DIR.glob("*.parquet"))
    for pf in parquet_files:
        shutil.copy2(pf, dest / pf.name)

    # Write metadata.
    meta_path = dest / "metadata.json"
    meta_path.write_text(
        json.dumps(
            metadata.model_dump(mode="json"),
            indent=2,
            default=str,
        ),
        encoding="utf-8",
    )

    console.print(
        f"[green]Created dataset version [bold]{version}[/bold] "
        f"({len(parquet_files)} parquet file(s)) -> {dest}[/green]"
    )
    return version


def list_dataset_versions() -> list[DatasetMetadata]:
    """List all versioned datasets in ``PROCESSED_DIR``.

    Returns
    -------
    list[DatasetMetadata]
        Metadata objects sorted by creation date (oldest first).
    """
    versions: list[DatasetMetadata] = []

    for child in sorted(PROCESSED_DIR.iterdir()):
        if not child.is_dir():
            continue
        meta_path = child / "metadata.json"
        if not meta_path.exists():
            continue
        try:
            raw = json.loads(meta_path.read_text(encoding="utf-8"))
            versions.append(DatasetMetadata(**raw))
        except (json.JSONDecodeError, TypeError, KeyError) as exc:
            console.print(
                f"[yellow]Skipping {child.name}: invalid metadata ({exc})[/yellow]"
            )

    return versions


def load_dataset_version(version: str) -> Path:
    """Return the filesystem path to a specific dataset version.

    Parameters
    ----------
    version:
        The version string (e.g. ``"v20260307_1"``).

    Returns
    -------
    Path
        Absolute path to the version directory.

    Raises
    ------
    FileNotFoundError
        If the requested version does not exist.
    """
    dest = _version_dir(version)
    if not dest.exists():
        available = [
            d.name
            for d in sorted(PROCESSED_DIR.iterdir())
            if d.is_dir() and (d / "metadata.json").exists()
        ]
        raise FileNotFoundError(
            f"Dataset version '{version}' not found.  "
            f"Available versions: {available or '(none)'}"
        )
    return dest
