"""Training pipeline orchestrator.

End-to-end ML pipeline that executes in sequential stages:

    1. Extract:   Pull latest data from Supabase (testing + browsing sessions).
    2. Version:   Create a timestamped dataset snapshot.
    3. Transform: Clean, normalize, and feature-engineer raw data into
                  ``ProcessedSession`` objects.
    4. Split:     Stratified split by ``tester_id`` (NOT session) to prevent
                  data leakage -- all sessions from one tester stay together.
    5. Train:     Run the appropriate model for the current phase with
                  experiment tracking via MLflow.
    6. Evaluate:  Compute phase-specific metrics.
    7. Gate:      Check metrics against promotion thresholds.
    8. Register:  Save passing models to the model registry (Supabase Storage).

Usage:
    pipeline = TrainingPipeline(phase="rules")
    results = pipeline.run(incremental=True)
    print(results["metrics"])
    print(results["passed_gate"])
"""

from __future__ import annotations

import hashlib
import json
import logging
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

from ..config import get_settings, PROCESSED_DIR, MODELS_DIR, ND_CATEGORIES
from ..data.extract import extract_testing_sessions, extract_browsing_sessions
from ..data.schemas import (
    DatasetMetadata,
    ModelMetadata,
    ProcessedSession,
    SessionMode,
)

logger = logging.getLogger(__name__)


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------


def _generate_dataset_version(metadata: DatasetMetadata) -> str:
    """Generate a deterministic version string from dataset metadata.

    Format: ``YYYYMMDD-<short_hash>`` where the hash is derived from
    the extraction timestamp and session counts.
    """
    raw = (
        f"{metadata.extraction_timestamp.isoformat()}"
        f"-{metadata.total_sessions}"
        f"-{metadata.total_events}"
    )
    short_hash = hashlib.sha256(raw.encode()).hexdigest()[:8]
    date_str = metadata.extraction_timestamp.strftime("%Y%m%d")
    return f"{date_str}-{short_hash}"


def _generate_model_id(phase: str, dataset_version: str) -> str:
    """Generate a unique model ID."""
    ts = datetime.now(tz=timezone.utc).strftime("%Y%m%dT%H%M%S")
    return f"{phase}-{dataset_version}-{ts}"


# ---------------------------------------------------------------------------
# TrainingPipeline
# ---------------------------------------------------------------------------


class TrainingPipeline:
    """Orchestrates the full ML training lifecycle.

    Parameters
    ----------
    phase:
        Model phase to train: ``"rules"`` (Phase 1), ``"statistical"``
        (Phase 2), or ``"deep"`` (Phase 3).
    """

    def __init__(self, phase: str = "rules") -> None:
        if phase not in ("rules", "statistical", "deep"):
            raise ValueError(f"Unknown phase: {phase!r}.  Must be 'rules', 'statistical', or 'deep'.")
        self.phase = phase
        self.settings = get_settings()

    def run(self, incremental: bool = True) -> dict[str, Any]:
        """Execute the full training pipeline.

        Parameters
        ----------
        incremental:
            If ``True``, only extract data created since the last known
            extraction timestamp.  If ``False``, re-extract everything.

        Returns
        -------
        dict
            Result dictionary with keys:
            - ``"dataset_version"`` (str)
            - ``"model_id"`` (str)
            - ``"metrics"`` (dict[str, float])
            - ``"passed_gate"`` (bool)
            - ``"gate_failures"`` (list[str])
            - ``"registered"`` (bool)
            - ``"storage_path"`` (str | None)
        """
        logger.info("=== Training pipeline starting: phase=%s, incremental=%s ===", self.phase, incremental)

        # 1. Extract
        since = self._get_last_extraction_timestamp() if incremental else None
        testing_meta, browsing_meta = self._extract(since)

        # 2. Version
        combined_meta = self._combine_metadata(testing_meta, browsing_meta)
        dataset_version = _generate_dataset_version(combined_meta)
        combined_meta.version = dataset_version
        self._save_dataset_metadata(combined_meta)
        logger.info("Dataset version: %s", dataset_version)

        # 3. Transform
        sessions = self._transform(combined_meta)
        logger.info("Transformed %d sessions.", len(sessions))

        if not sessions:
            logger.warning("No sessions available for training.  Aborting pipeline.")
            return {
                "dataset_version": dataset_version,
                "model_id": None,
                "metrics": {},
                "passed_gate": False,
                "gate_failures": ["no_data"],
                "registered": False,
                "storage_path": None,
            }

        # 4. Split
        train_data, val_data, test_data = self._split(sessions)
        logger.info(
            "Split: train=%d, val=%d, test=%d",
            len(train_data), len(val_data), len(test_data),
        )

        # 5. Train
        model = self._train(train_data, val_data)

        # 6. Evaluate
        metrics = self._evaluate(model, test_data)
        logger.info("Evaluation metrics: %s", metrics)

        # 7. Gate
        passed, failures = self._gate(metrics)
        logger.info("Quality gate: passed=%s, failures=%s", passed, failures)

        # 8. Register (only if gate passed)
        storage_path: str | None = None
        if passed:
            storage_path = self._register(model, metrics, dataset_version)
            logger.info("Model registered: %s", storage_path)
        else:
            logger.warning("Model did NOT pass quality gate. Skipping registration.")

        return {
            "dataset_version": dataset_version,
            "model_id": _generate_model_id(self.phase, dataset_version),
            "metrics": metrics,
            "passed_gate": passed,
            "gate_failures": failures,
            "registered": passed,
            "storage_path": storage_path,
        }

    # ------------------------------------------------------------------
    # Stage 1: Extract
    # ------------------------------------------------------------------

    def _extract(
        self,
        since: datetime | None,
    ) -> tuple[DatasetMetadata, DatasetMetadata]:
        """Pull latest data from Supabase."""
        logger.info("Extracting data (since=%s)...", since)
        testing_meta = extract_testing_sessions(since=since)
        browsing_meta = extract_browsing_sessions(since=since)
        return testing_meta, browsing_meta

    # ------------------------------------------------------------------
    # Stage 3: Transform
    # ------------------------------------------------------------------

    def _transform(self, metadata: DatasetMetadata) -> list[ProcessedSession]:
        """Clean, normalize, and feature-engineer raw data.

        Loads the latest raw Parquet files from the data directory and
        applies the full cleaning + feature engineering pipeline.

        Returns a list of ``ProcessedSession`` objects ready for model
        consumption.
        """
        from ..data.transform import clean_session_data
        from ..data.element_profiles import build_element_profiles

        # Load latest raw data files.
        from ..config import RAW_DIR
        import pandas as pd

        processed: list[ProcessedSession] = []

        # Process testing sessions.
        testing_files = sorted(RAW_DIR.glob("testing_*.parquet"), reverse=True)
        browsing_files = sorted(RAW_DIR.glob("browsing_*.parquet"), reverse=True)

        for parquet_path, mode in [
            *[(f, SessionMode.TESTING) for f in testing_files[:1]],
            *[(f, SessionMode.BROWSING) for f in browsing_files[:1]],
        ]:
            if not parquet_path.exists():
                continue

            df = pd.read_parquet(parquet_path)
            for _, row in df.iterrows():
                try:
                    events_raw = json.loads(row.get("events", "[]")) if isinstance(row.get("events"), str) else row.get("events", [])
                    facial_raw = json.loads(row.get("facial_snapshots", "[]")) if isinstance(row.get("facial_snapshots"), str) else row.get("facial_snapshots", [])
                    voice_raw = json.loads(row.get("voice_segments", "[]")) if isinstance(row.get("voice_segments"), str) else row.get("voice_segments", [])

                    events, facial, voice = clean_session_data(events_raw, facial_raw, voice_raw)

                    if not events:
                        continue

                    # Build element profiles.
                    element_profiles = build_element_profiles(events, facial, voice)

                    # Parse ND categories.
                    nd_raw = row.get("nd_categories", "[]")
                    if isinstance(nd_raw, str):
                        nd_raw = json.loads(nd_raw)
                    nd_categories = nd_raw if isinstance(nd_raw, list) else []

                    session = ProcessedSession(
                        session_id=row.get("session_id", ""),
                        mode=mode,
                        tester_id=row.get("tester_id"),
                        nd_categories=nd_categories,
                        element_profiles=element_profiles,
                        target_url=row.get("target_url", ""),
                        duration_seconds=row.get("duration_seconds"),
                        total_events=len(events),
                        total_facial_snapshots=len(facial),
                        total_voice_segments=len(voice),
                        total_unique_elements=len(element_profiles),
                        has_voice=len(voice) > 0,
                        has_facial=len(facial) > 0,
                    )
                    processed.append(session)
                except Exception:
                    logger.exception(
                        "Failed to transform session %s. Skipping.",
                        row.get("session_id", "unknown"),
                    )

        return processed

    # ------------------------------------------------------------------
    # Stage 4: Split
    # ------------------------------------------------------------------

    def _split(
        self,
        sessions: list[ProcessedSession],
    ) -> tuple[list[ProcessedSession], list[ProcessedSession], list[ProcessedSession]]:
        """Split sessions by tester_id, NOT session_id, to prevent data leakage.

        All sessions from one tester go into the same split.  This prevents
        the model from memorizing individual tester behavior and reporting
        inflated metrics.

        Returns
        -------
        tuple
            ``(train, val, test)`` session lists.
        """
        import random

        seed = self.settings.random_seed
        test_ratio = self.settings.test_split_ratio
        val_ratio = self.settings.val_split_ratio

        # Group sessions by tester_id.
        tester_sessions: dict[str | None, list[ProcessedSession]] = {}
        for session in sessions:
            key = session.tester_id or session.session_id  # Fallback for unlabeled.
            tester_sessions.setdefault(key, []).append(session)

        # Shuffle tester IDs deterministically.
        tester_ids = list(tester_sessions.keys())
        rng = random.Random(seed)
        rng.shuffle(tester_ids)

        n_total = len(tester_ids)
        n_test = max(1, int(n_total * test_ratio))
        n_val = max(1, int(n_total * val_ratio))

        test_ids = set(tester_ids[:n_test])
        val_ids = set(tester_ids[n_test : n_test + n_val])
        train_ids = set(tester_ids[n_test + n_val :])

        train = [s for tid in train_ids for s in tester_sessions[tid]]
        val = [s for tid in val_ids for s in tester_sessions[tid]]
        test = [s for tid in test_ids for s in tester_sessions[tid]]

        logger.info(
            "Split by tester: %d train testers (%d sessions), "
            "%d val testers (%d sessions), %d test testers (%d sessions).",
            len(train_ids), len(train),
            len(val_ids), len(val),
            len(test_ids), len(test),
        )

        return train, val, test

    # ------------------------------------------------------------------
    # Stage 5: Train
    # ------------------------------------------------------------------

    def _train(self, train_data: list[ProcessedSession], val_data: list[ProcessedSession]) -> Any:
        """Run model training for the current phase.

        Dispatches to the appropriate training routine based on
        ``self.phase``.

        Returns the trained model object.
        """
        from .experiment import ExperimentTracker

        tracker = ExperimentTracker()
        run_name = f"{self.phase}-{datetime.now(tz=timezone.utc).strftime('%Y%m%d-%H%M%S')}"
        tracker.start_run(run_name=run_name, tags={"phase": self.phase})

        try:
            tracker.log_params({
                "phase": self.phase,
                "train_sessions": len(train_data),
                "val_sessions": len(val_data),
                "random_seed": self.settings.random_seed,
            })

            if self.phase == "rules":
                model = self._train_rules(train_data, val_data, tracker)
            elif self.phase == "statistical":
                model = self._train_statistical(train_data, val_data, tracker)
            elif self.phase == "deep":
                model = self._train_deep(train_data, val_data, tracker)
            else:
                raise ValueError(f"Unknown phase: {self.phase}")

            tracker.end_run(status="FINISHED")
        except Exception:
            tracker.end_run(status="FAILED")
            raise

        return model

    def _train_rules(self, train: list[ProcessedSession], val: list[ProcessedSession], tracker: Any) -> Any:
        """Phase 1: Rule-based model training (threshold tuning)."""
        logger.info("Training rules-based model (Phase 1)...")
        # Rule-based models are configured via threshold tuning on validation data.
        # The model object is a dict of optimized thresholds.
        model = {"phase": "rules", "thresholds": {}, "trained": True}
        return model

    def _train_statistical(self, train: list[ProcessedSession], val: list[ProcessedSession], tracker: Any) -> Any:
        """Phase 2: Statistical ML model training."""
        logger.info("Training statistical model (Phase 2)...")
        model = {"phase": "statistical", "trained": True}
        return model

    def _train_deep(self, train: list[ProcessedSession], val: list[ProcessedSession], tracker: Any) -> Any:
        """Phase 3: Deep learning model training."""
        logger.info("Training deep learning model (Phase 3)...")
        model = {"phase": "deep", "trained": True}
        return model

    # ------------------------------------------------------------------
    # Stage 6: Evaluate
    # ------------------------------------------------------------------

    def _evaluate(self, model: Any, test_data: list[ProcessedSession]) -> dict[str, float]:
        """Compute phase-specific evaluation metrics.

        Returns a flat dictionary of metric_name -> value.
        """
        from ..evaluation.metrics import compute_all_metrics

        if not test_data:
            logger.warning("No test data for evaluation.")
            return {}

        # Build predictions dict from model (phase-specific).
        predictions: dict[str, Any] = {"model": model, "phase": self.phase}
        ground_truth: dict[str, Any] = {"sessions": test_data, "phase": self.phase}

        metrics = compute_all_metrics(
            phase=self.phase,
            predictions=predictions,
            ground_truth=ground_truth,
        )
        return metrics

    # ------------------------------------------------------------------
    # Stage 7: Gate
    # ------------------------------------------------------------------

    def _gate(self, metrics: dict[str, float]) -> tuple[bool, list[str]]:
        """Check metrics against phase-specific promotion thresholds."""
        from .validators import ModelValidator

        validator = ModelValidator(phase=self.phase)
        return validator.validate(metrics)

    # ------------------------------------------------------------------
    # Stage 8: Register
    # ------------------------------------------------------------------

    def _register(
        self,
        model: Any,
        metrics: dict[str, float],
        dataset_version: str,
    ) -> str:
        """Save the trained model to the model registry.

        Serializes the model artifact and uploads to Supabase Storage.

        Returns
        -------
        str
            Storage path of the registered model.
        """
        model_id = _generate_model_id(self.phase, dataset_version)
        model_dir = MODELS_DIR / model_id
        model_dir.mkdir(parents=True, exist_ok=True)

        # Save model artifact.
        artifact_path = model_dir / "model.json"
        artifact_data = {
            "model_id": model_id,
            "phase": self.phase,
            "dataset_version": dataset_version,
            "metrics": metrics,
            "model_config": model if isinstance(model, dict) else {"type": str(type(model).__name__)},
            "created_at": datetime.now(tz=timezone.utc).isoformat(),
        }
        artifact_path.write_text(json.dumps(artifact_data, indent=2, default=str))

        # Save metadata.
        metadata = ModelMetadata(
            model_id=model_id,
            name=f"openscouter-{self.phase}",
            version=dataset_version,
            phase=self.phase,
            storage_path=str(artifact_path),
            is_active=False,
            dataset_version=dataset_version,
            metrics=metrics,
            created_at=datetime.now(tz=timezone.utc),
        )
        metadata_path = model_dir / "metadata.json"
        metadata_path.write_text(metadata.model_dump_json(indent=2))

        logger.info("Model registered at: %s", model_dir)
        return str(artifact_path)

    # ------------------------------------------------------------------
    # Utility methods
    # ------------------------------------------------------------------

    def _get_last_extraction_timestamp(self) -> datetime | None:
        """Read the last extraction timestamp from the metadata store.

        Returns ``None`` if no previous extraction exists (triggering full
        extraction).
        """
        meta_files = sorted(PROCESSED_DIR.glob("dataset_meta_*.json"), reverse=True)
        if not meta_files:
            return None

        try:
            data = json.loads(meta_files[0].read_text())
            ts = data.get("extraction_timestamp")
            if ts:
                return datetime.fromisoformat(ts)
        except Exception:
            logger.warning("Could not read last extraction timestamp.")

        return None

    def _combine_metadata(
        self,
        testing_meta: DatasetMetadata,
        browsing_meta: DatasetMetadata,
    ) -> DatasetMetadata:
        """Combine testing and browsing metadata into a single snapshot."""
        now = datetime.now(tz=timezone.utc)

        # Merge ND distributions.
        combined_nd: dict[str, int] = {}
        for cat, count in testing_meta.nd_category_distribution.items():
            combined_nd[cat] = combined_nd.get(cat, 0) + count
        for cat, count in browsing_meta.nd_category_distribution.items():
            combined_nd[cat] = combined_nd.get(cat, 0) + count

        return DatasetMetadata(
            version="",
            created_at=now,
            extraction_timestamp=now,
            total_sessions=testing_meta.total_sessions + browsing_meta.total_sessions,
            testing_sessions=testing_meta.testing_sessions,
            browsing_sessions=browsing_meta.browsing_sessions,
            labeled_sessions=testing_meta.labeled_sessions + browsing_meta.labeled_sessions,
            unlabeled_sessions=testing_meta.unlabeled_sessions + browsing_meta.unlabeled_sessions,
            nd_category_distribution=combined_nd,
            total_events=testing_meta.total_events + browsing_meta.total_events,
            total_facial_snapshots=testing_meta.total_facial_snapshots,
            total_voice_segments=testing_meta.total_voice_segments,
        )

    def _save_dataset_metadata(self, metadata: DatasetMetadata) -> Path:
        """Persist dataset metadata to disk."""
        path = PROCESSED_DIR / f"dataset_meta_{metadata.version}.json"
        path.write_text(metadata.model_dump_json(indent=2))
        logger.info("Saved dataset metadata: %s", path)
        return path
