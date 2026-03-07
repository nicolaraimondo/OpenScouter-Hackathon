#!/usr/bin/env python3
"""CLI: Evaluate trained models.

Usage:
    python scripts/evaluate.py --phase rules
    python scripts/evaluate.py --phase statistical --model-version v20260307_1
    python scripts/evaluate.py --compare rules statistical  # Compare phases
"""

from __future__ import annotations

import sys
from pathlib import Path

import click
from rich.console import Console
from rich.table import Table

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.training.validators import ModelValidator
from ml.config import MODELS_DIR

console = Console()


@click.command()
@click.option("--phase", type=click.Choice(["rules", "statistical", "deep"]), default="rules")
@click.option("--model-version", type=str, default=None, help="Specific model version to evaluate")
@click.option("--dataset-version", type=str, default=None, help="Specific dataset version to evaluate against")
@click.option("--compare", multiple=True, help="Compare multiple phases")
def main(phase: str, model_version: str | None, dataset_version: str | None, compare: tuple) -> None:
    """Evaluate trained ML models."""

    console.print("\n[bold cyan]OpenScouter ML — Model Evaluation[/bold cyan]\n")

    if compare:
        _compare_phases(list(compare))
        return

    console.print(f"Evaluating phase: [bold]{phase}[/bold]")
    if model_version:
        console.print(f"Model version: {model_version}")

    validator = ModelValidator(phase=phase)
    thresholds = validator.get_thresholds()

    console.print("\nQuality gates for this phase:")
    for metric, threshold in thresholds.items():
        console.print(f"  {metric}: {threshold}")

    # Check if model artifacts exist
    phase_dir = MODELS_DIR / phase
    if not phase_dir.exists():
        console.print(f"\n[yellow]No trained models found for phase '{phase}'.[/yellow]")
        console.print("Run training first: python scripts/train.py --phase " + phase)
        return

    console.print(f"\n[green]Model artifacts found at: {phase_dir}[/green]")
    console.print("[dim]Full evaluation requires test data — run extract first.[/dim]")


def _compare_phases(phases: list[str]) -> None:
    """Compare metrics across multiple phases."""
    table = Table(title="Phase Comparison")
    table.add_column("Metric", style="cyan")
    for p in phases:
        table.add_column(p.title(), style="white")

    # Placeholder — real implementation loads metrics from MLflow
    console.print(table)
    console.print("[dim]Full comparison requires trained models for each phase.[/dim]")


if __name__ == "__main__":
    main()
