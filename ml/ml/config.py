"""Configuration and environment for the ML pipeline."""

from __future__ import annotations

import os
from pathlib import Path
from functools import lru_cache

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


# ---------------------------------------------------------------------------
# Paths
# ---------------------------------------------------------------------------

ML_ROOT = Path(__file__).resolve().parent.parent  # ml/
DATA_DIR = ML_ROOT / "data"
RAW_DIR = DATA_DIR / "raw"
PROCESSED_DIR = DATA_DIR / "processed"
MODELS_DIR = DATA_DIR / "models"

# Ensure dirs exist
for d in (RAW_DIR, PROCESSED_DIR, MODELS_DIR):
    d.mkdir(parents=True, exist_ok=True)


# ---------------------------------------------------------------------------
# Settings (loads from .env or platform/.env.local)
# ---------------------------------------------------------------------------

class Settings(BaseSettings):
    """ML pipeline settings — reads from env vars or .env files."""

    model_config = SettingsConfigDict(
        env_file=(
            str(ML_ROOT.parent / "platform" / ".env.local"),
            str(ML_ROOT / ".env"),
        ),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Supabase
    supabase_url: str = Field(alias="NEXT_PUBLIC_SUPABASE_URL")
    supabase_anon_key: str = Field(alias="NEXT_PUBLIC_SUPABASE_ANON_KEY")
    supabase_service_role_key: str = Field(alias="SUPABASE_SERVICE_ROLE_KEY")

    # MLflow
    mlflow_tracking_uri: str = Field(
        default=str(ML_ROOT / "mlruns"),
        alias="MLFLOW_TRACKING_URI",
    )
    mlflow_experiment_name: str = Field(
        default="openscouter-nd-agent",
        alias="MLFLOW_EXPERIMENT_NAME",
    )

    # Training
    random_seed: int = Field(default=42, alias="ML_RANDOM_SEED")
    test_split_ratio: float = Field(default=0.2, alias="ML_TEST_SPLIT_RATIO")
    val_split_ratio: float = Field(default=0.1, alias="ML_VAL_SPLIT_RATIO")

    # Data
    cursor_move_downsample_fps: int = Field(
        default=2,
        alias="ML_CURSOR_DOWNSAMPLE_FPS",
    )
    sliding_window_seconds: int = Field(
        default=5,
        alias="ML_SLIDING_WINDOW_SECONDS",
    )
    max_events_per_session: int = Field(
        default=50_000,
        alias="ML_MAX_EVENTS_PER_SESSION",
    )

    # Model registry (Supabase Storage bucket)
    model_registry_bucket: str = Field(
        default="ml-models",
        alias="ML_MODEL_REGISTRY_BUCKET",
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Cached settings singleton."""
    return Settings()  # type: ignore[call-arg]


# ---------------------------------------------------------------------------
# ND Categories (mirrors the Supabase enum)
# ---------------------------------------------------------------------------

ND_CATEGORIES = [
    "adhd",
    "autism",
    "dyslexia",
    "dyspraxia",
    "dyscalculia",
    "dysgraphia",
    "tourette",
    "ocd",
    "anxiety",
    "bipolar",
    "epilepsy",
    "down_syndrome",
    "other",
]

# Event types from the extension
EVENT_TYPES = [
    "click",
    "scroll",
    "navigation",
    "input",
    "error",
    "custom",
    "cursor_move",
    "rage_click",
    "hover",
    "flag",
    "session_start",
    "session_end",
    "step_transition",
    "break_start",
]

# Emotions from DeepFace (7-class)
DEEPFACE_EMOTIONS = [
    "angry",
    "disgust",
    "fear",
    "happy",
    "neutral",
    "sad",
    "surprise",
]

NEGATIVE_EMOTIONS = {"angry", "disgust", "fear", "sad"}
