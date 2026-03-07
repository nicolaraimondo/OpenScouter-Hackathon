"""Training pipeline, experiment tracking, quality gates.

Modules:
    - pipeline: End-to-end training pipeline orchestrator.
    - experiment: MLflow experiment tracking integration.
    - validators: Quality gate thresholds for model promotion.
"""

from .pipeline import TrainingPipeline
from .experiment import ExperimentTracker
from .validators import ModelValidator, PHASE_THRESHOLDS

__all__ = [
    "TrainingPipeline",
    "ExperimentTracker",
    "ModelValidator",
    "PHASE_THRESHOLDS",
]
