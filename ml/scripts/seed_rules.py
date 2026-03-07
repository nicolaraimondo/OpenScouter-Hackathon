#!/usr/bin/env python3
"""CLI: Seed the rule-based model and score a test URL.

Usage:
    python scripts/seed_rules.py                                    # Show ND profiles
    python scripts/seed_rules.py --nd adhd --nd dyslexia            # Score for specific ND types
    python scripts/seed_rules.py --export rules_baseline.json       # Export rules to JSON
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import click
from rich.console import Console
from rich.table import Table

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ml.models.rules.nd_profiles import (
    ND_BEHAVIORAL_PROFILES,
    get_combined_profile,
    get_feature_importance_weights,
)
from ml.config import ND_CATEGORIES, MODELS_DIR

console = Console()


@click.command()
@click.option("--nd", multiple=True, help="ND categories to evaluate (e.g., --nd adhd --nd dyslexia)")
@click.option("--export", type=str, default=None, help="Export rules to JSON file")
@click.option("--list-profiles", is_flag=True, help="List all ND behavioral profiles")
def main(nd: tuple, export: str | None, list_profiles: bool) -> None:
    """Seed and inspect rule-based ND behavioral models."""

    console.print("\n[bold cyan]OpenScouter ML — Rule-Based Model Seeder[/bold cyan]\n")

    if list_profiles or not nd:
        _list_all_profiles()

    if nd:
        nd_list = list(nd)
        console.print(f"\n[bold]Combined profile for: {', '.join(nd_list)}[/bold]")
        combined = get_combined_profile(nd_list)
        for key, value in sorted(combined.items()):
            console.print(f"  {key}: {value}")

        console.print(f"\n[bold]Feature importance weights:[/bold]")
        for cat in nd_list:
            weights = get_feature_importance_weights(cat)
            console.print(f"\n  [{cat}]")
            for feature, weight in sorted(weights.items(), key=lambda x: -x[1]):
                bar = "█" * int(weight * 20)
                console.print(f"    {feature:40s} {weight:.2f} {bar}")

    if export:
        export_path = Path(export)
        export_data = {
            "nd_behavioral_profiles": ND_BEHAVIORAL_PROFILES,
            "nd_categories": ND_CATEGORIES,
            "version": "0.1.0",
            "phase": "rules",
        }
        with open(export_path, "w") as f:
            json.dump(export_data, f, indent=2, default=str)
        console.print(f"\n[green]Rules exported to: {export_path}[/green]")

    # Save rules to model registry
    rules_dir = MODELS_DIR / "rules"
    rules_dir.mkdir(parents=True, exist_ok=True)
    rules_file = rules_dir / "nd_profiles.json"
    with open(rules_file, "w") as f:
        json.dump(ND_BEHAVIORAL_PROFILES, f, indent=2, default=str)
    console.print(f"\n[green]Rules saved to model registry: {rules_file}[/green]")

    console.print("\n[bold green]Rule-based model seeded successfully.[/bold green]\n")


def _list_all_profiles() -> None:
    """Print all ND behavioral profiles."""
    for category in ND_CATEGORIES:
        if category not in ND_BEHAVIORAL_PROFILES:
            continue

        profile = ND_BEHAVIORAL_PROFILES[category]
        table = Table(title=f"{category.upper()}", show_header=True)
        table.add_column("Behavioral Modifier", style="cyan", min_width=35)
        table.add_column("Value", style="white")

        for key, value in sorted(profile.items()):
            table.add_row(key, str(value))

        console.print(table)
        console.print()


if __name__ == "__main__":
    main()
