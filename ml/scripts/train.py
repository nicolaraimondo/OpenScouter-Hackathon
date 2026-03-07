#!/usr/bin/env python3
"""CLI: Run the training pipeline.

Usage:
    python scripts/train.py --phase rules       # Rule-based baseline (no data needed)
    python scripts/train.py --phase statistical  # Phase 2 statistical models
    python scripts/train.py --phase deep         # Phase 3 deep learning models
    python scripts/train.py --phase all          # Run all phases in order
"""

from __future__ import annotations

import sys
from pathlib import Path

import click
from rich.console import Console

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.training.pipeline import TrainingPipeline

console = Console()


@click.command()
@click.option("--phase", type=click.Choice(["rules", "statistical", "deep", "all"]), default="rules")
@click.option("--incremental/--full", default=True, help="Incremental or full data extraction")
@click.option("--skip-extract", is_flag=True, help="Skip data extraction (use cached data)")
@click.option("--dry-run", is_flag=True, help="Validate pipeline without training")
def main(phase: str, incremental: bool, skip_extract: bool, dry_run: bool) -> None:
    """Run the OpenScouter ML training pipeline."""

    console.print("\n[bold cyan]OpenScouter ML — Training Pipeline[/bold cyan]\n")

    phases = ["rules", "statistical", "deep"] if phase == "all" else [phase]

    for p in phases:
        console.print(f"\n[bold yellow]Phase: {p.upper()}[/bold yellow]")

        pipeline = TrainingPipeline(phase=p)

        if dry_run:
            console.print("[dim]Dry run — validating pipeline configuration...[/dim]")
            thresholds = pipeline._get_thresholds()
            console.print(f"  Quality gates: {thresholds}")
            console.print("[green]Pipeline configuration valid.[/green]")
            continue

        try:
            results = pipeline.run(incremental=incremental, skip_extract=skip_extract)

            if results.get("passed_gates"):
                console.print(f"[green]Phase {p} PASSED quality gates[/green]")
                console.print(f"  Model version: {results.get('model_version', 'N/A')}")
            else:
                console.print(f"[yellow]Phase {p} did not pass quality gates[/yellow]")
                for reason in results.get("gate_failures", []):
                    console.print(f"  [red]- {reason}[/red]")

            # Print metrics
            metrics = results.get("metrics", {})
            if metrics:
                console.print("\n  Metrics:")
                for k, v in sorted(metrics.items()):
                    console.print(f"    {k}: {v:.4f}" if isinstance(v, float) else f"    {k}: {v}")

        except Exception as e:
            console.print(f"[red]Phase {p} failed: {e}[/red]")
            if phase != "all":
                raise

    console.print("\n[bold green]Training complete.[/bold green]\n")


if __name__ == "__main__":
    main()
