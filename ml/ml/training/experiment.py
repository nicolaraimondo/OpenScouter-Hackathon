"""MLflow experiment tracking integration.

Provides a clean wrapper around the MLflow tracking API for the OpenScouter
ML pipeline.  All experiments are stored under a single MLflow experiment
name configured via ``Settings.mlflow_experiment_name``.

Usage:
    tracker = ExperimentTracker()
    tracker.start_run("rules-20260305")
    tracker.log_params({"phase": "rules", "threshold": 0.5})
    tracker.log_metrics({"finding_coverage": 0.62, "fpr": 0.35})
    tracker.log_model(model, "rules-model")
    tracker.end_run()

    # Retrieve the best historical run.
    best = tracker.get_best_run(metric="finding_coverage", maximize=True)
"""

from __future__ import annotations

import logging
import tempfile
from pathlib import Path
from typing import Any, Optional

import mlflow
from mlflow.entities import RunStatus

from ..config import get_settings

logger = logging.getLogger(__name__)


class ExperimentTracker:
    """MLflow experiment tracking wrapper.

    Initializes the MLflow tracking URI and experiment from pipeline
    settings.  Provides convenience methods that handle common error
    cases (missing runs, duplicate params, etc.) gracefully.

    Parameters
    ----------
    experiment_name:
        Override the default experiment name from settings.
    tracking_uri:
        Override the default tracking URI from settings.
    """

    def __init__(
        self,
        experiment_name: str | None = None,
        tracking_uri: str | None = None,
    ) -> None:
        settings = get_settings()

        self._tracking_uri = tracking_uri or settings.mlflow_tracking_uri
        self.experiment_name = experiment_name or settings.mlflow_experiment_name

        mlflow.set_tracking_uri(self._tracking_uri)
        mlflow.set_experiment(self.experiment_name)

        self._active_run_id: str | None = None

    # ------------------------------------------------------------------
    # Run lifecycle
    # ------------------------------------------------------------------

    def start_run(
        self,
        run_name: str,
        tags: dict[str, str] | None = None,
    ) -> str:
        """Start a new MLflow run.

        Parameters
        ----------
        run_name:
            Human-readable run name (displayed in the MLflow UI).
        tags:
            Optional tags to attach to the run (e.g. ``{"phase": "rules"}``).

        Returns
        -------
        str
            The MLflow run ID.
        """
        run = mlflow.start_run(run_name=run_name, tags=tags)
        self._active_run_id = run.info.run_id
        logger.info(
            "MLflow run started: name=%s, id=%s, experiment=%s",
            run_name,
            self._active_run_id,
            self.experiment_name,
        )
        return self._active_run_id

    def end_run(self, status: str = "FINISHED") -> None:
        """End the current MLflow run.

        Parameters
        ----------
        status:
            Final run status: ``"FINISHED"``, ``"FAILED"``, or ``"KILLED"``.
        """
        status_map = {
            "FINISHED": RunStatus.to_string(RunStatus.FINISHED),
            "FAILED": RunStatus.to_string(RunStatus.FAILED),
            "KILLED": RunStatus.to_string(RunStatus.KILLED),
        }
        mlflow_status = status_map.get(status.upper(), "FINISHED")

        try:
            mlflow.end_run(status=mlflow_status)
            logger.info("MLflow run ended: id=%s, status=%s", self._active_run_id, status)
        except Exception:
            logger.exception("Failed to end MLflow run %s.", self._active_run_id)
        finally:
            self._active_run_id = None

    # ------------------------------------------------------------------
    # Logging
    # ------------------------------------------------------------------

    def log_params(self, params: dict[str, Any]) -> None:
        """Log a dictionary of parameters to the active run.

        Parameters are converted to strings.  If a parameter was already
        logged (e.g. from a resumed run), the duplicate is silently skipped.

        Parameters
        ----------
        params:
            Dictionary of parameter names to values.
        """
        for key, value in params.items():
            try:
                mlflow.log_param(key, str(value))
            except mlflow.exceptions.MlflowException:
                logger.debug("Param %s already logged (skipping).", key)

    def log_metrics(
        self,
        metrics: dict[str, float],
        step: int | None = None,
    ) -> None:
        """Log a dictionary of metrics to the active run.

        Parameters
        ----------
        metrics:
            Dictionary of metric names to float values.
        step:
            Optional step number for time-series metrics (e.g. epoch).
        """
        for key, value in metrics.items():
            try:
                mlflow.log_metric(key, float(value), step=step)
            except Exception:
                logger.warning("Failed to log metric %s=%s.", key, value)

    def log_artifact(self, path: str) -> None:
        """Log a local file or directory as an artifact.

        Parameters
        ----------
        path:
            Local filesystem path to the artifact.
        """
        try:
            mlflow.log_artifact(path)
            logger.info("Logged artifact: %s", path)
        except Exception:
            logger.exception("Failed to log artifact %s.", path)

    def log_model(self, model: Any, name: str) -> None:
        """Log a model artifact to the active run.

        Attempts to use the appropriate MLflow flavor based on the model
        type.  Falls back to pickling if no specific flavor is detected.

        Parameters
        ----------
        model:
            The trained model object.
        name:
            Artifact name (subdirectory in the run's artifact store).
        """
        try:
            # Try PyTorch first.
            import torch
            if isinstance(model, torch.nn.Module):
                mlflow.pytorch.log_model(model, name)
                logger.info("Logged PyTorch model as artifact: %s", name)
                return
        except (ImportError, Exception):
            pass

        try:
            # Try sklearn-compatible.
            if hasattr(model, "predict"):
                mlflow.sklearn.log_model(model, name)
                logger.info("Logged sklearn model as artifact: %s", name)
                return
        except (ImportError, Exception):
            pass

        # Fallback: serialize as a generic artifact.
        try:
            import pickle
            with tempfile.NamedTemporaryFile(suffix=".pkl", delete=False) as f:
                pickle.dump(model, f)
                tmp_path = f.name
            mlflow.log_artifact(tmp_path, artifact_path=name)
            Path(tmp_path).unlink(missing_ok=True)
            logger.info("Logged model as pickle artifact: %s", name)
        except Exception:
            logger.exception("Failed to log model %s.", name)

    def log_dict(self, data: dict[str, Any], filename: str) -> None:
        """Log a dictionary as a JSON artifact.

        Parameters
        ----------
        data:
            Dictionary to serialize.
        filename:
            Filename for the artifact (e.g. ``"config.json"``).
        """
        import json

        try:
            with tempfile.NamedTemporaryFile(
                mode="w", suffix=".json", delete=False
            ) as f:
                json.dump(data, f, indent=2, default=str)
                tmp_path = f.name
            mlflow.log_artifact(tmp_path)
            Path(tmp_path).unlink(missing_ok=True)
            logger.info("Logged dict artifact: %s", filename)
        except Exception:
            logger.exception("Failed to log dict artifact %s.", filename)

    # ------------------------------------------------------------------
    # Querying
    # ------------------------------------------------------------------

    def get_best_run(
        self,
        metric: str,
        maximize: bool = True,
        filter_tags: dict[str, str] | None = None,
    ) -> dict[str, Any] | None:
        """Find the best historical run by a given metric.

        Parameters
        ----------
        metric:
            The metric name to optimize (e.g. ``"finding_coverage"``).
        maximize:
            If ``True``, return the run with the highest metric value.
            If ``False``, return the run with the lowest.
        filter_tags:
            Optional tag filters (e.g. ``{"phase": "rules"}``) to
            restrict the search.

        Returns
        -------
        dict | None
            Dictionary with ``"run_id"``, ``"metrics"``, ``"params"``,
            and ``"tags"`` for the best run, or ``None`` if no runs
            match.
        """
        try:
            experiment = mlflow.get_experiment_by_name(self.experiment_name)
            if experiment is None:
                return None

            order = f"metrics.{metric} {'DESC' if maximize else 'ASC'}"

            # Build filter string from tags.
            filter_parts: list[str] = []
            if filter_tags:
                for tag_key, tag_val in filter_tags.items():
                    filter_parts.append(f"tags.{tag_key} = '{tag_val}'")

            filter_string = " AND ".join(filter_parts) if filter_parts else ""

            runs = mlflow.search_runs(
                experiment_ids=[experiment.experiment_id],
                filter_string=filter_string,
                order_by=[order],
                max_results=1,
            )

            if runs.empty:
                return None

            best_row = runs.iloc[0]
            run_id = best_row["run_id"]

            # Fetch full run data.
            run = mlflow.get_run(run_id)
            return {
                "run_id": run_id,
                "metrics": run.data.metrics,
                "params": run.data.params,
                "tags": run.data.tags,
            }

        except Exception:
            logger.exception("Failed to query best run for metric %s.", metric)
            return None

    def list_runs(
        self,
        max_results: int = 20,
        filter_tags: dict[str, str] | None = None,
    ) -> list[dict[str, Any]]:
        """List recent runs for the current experiment.

        Parameters
        ----------
        max_results:
            Maximum number of runs to return.
        filter_tags:
            Optional tag filters.

        Returns
        -------
        list[dict]
            List of run summary dicts.
        """
        try:
            experiment = mlflow.get_experiment_by_name(self.experiment_name)
            if experiment is None:
                return []

            filter_parts: list[str] = []
            if filter_tags:
                for tag_key, tag_val in filter_tags.items():
                    filter_parts.append(f"tags.{tag_key} = '{tag_val}'")

            filter_string = " AND ".join(filter_parts) if filter_parts else ""

            runs = mlflow.search_runs(
                experiment_ids=[experiment.experiment_id],
                filter_string=filter_string,
                max_results=max_results,
                order_by=["start_time DESC"],
            )

            results: list[dict[str, Any]] = []
            for _, row in runs.iterrows():
                results.append({
                    "run_id": row["run_id"],
                    "run_name": row.get("tags.mlflow.runName", ""),
                    "status": row.get("status", ""),
                    "start_time": row.get("start_time", ""),
                })

            return results

        except Exception:
            logger.exception("Failed to list runs.")
            return []
