"""Pydantic data models matching Supabase table schemas and processed shapes.

These serve as the data contract between the database and the ML pipeline,
ensuring type safety and validation at ingestion boundaries.
"""

from __future__ import annotations

from datetime import datetime
from enum import Enum
from typing import Any, Optional

from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Enums (mirror Supabase)
# ---------------------------------------------------------------------------

class NdCategory(str, Enum):
    ADHD = "adhd"
    AUTISM = "autism"
    DYSLEXIA = "dyslexia"
    DYSPRAXIA = "dyspraxia"
    DYSCALCULIA = "dyscalculia"
    DYSGRAPHIA = "dysgraphia"
    TOURETTE = "tourette"
    OCD = "ocd"
    ANXIETY = "anxiety"
    BIPOLAR = "bipolar"
    EPILEPSY = "epilepsy"
    DOWN_SYNDROME = "down_syndrome"
    OTHER = "other"


class SessionStatus(str, Enum):
    SCHEDULED = "scheduled"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    CANCELLED = "cancelled"


class Severity(str, Enum):
    INFO = "info"
    MINOR = "minor"
    MAJOR = "major"
    CRITICAL = "critical"


class SessionMode(str, Enum):
    """Distinguishes testing-mode vs browsing-mode sessions."""
    TESTING = "testing"
    BROWSING = "browsing"


# ---------------------------------------------------------------------------
# Raw Data Models (match Supabase tables)
# ---------------------------------------------------------------------------

class RawSessionEvent(BaseModel):
    """Single event row from session_events table."""

    id: str
    session_id: str
    event_type: str
    timestamp_ms: int
    data: dict[str, Any] = Field(default_factory=dict)
    element_selector: Optional[str] = None
    page_url: Optional[str] = None


class RawFacialSnapshot(BaseModel):
    """Single facial snapshot from facial_snapshots table."""

    id: str
    session_id: str
    timestamp_ms: int
    dominant_emotion: Optional[str] = None
    emotions: Optional[dict[str, float]] = None
    element_selector: Optional[str] = None
    cursor_position: Optional[dict[str, float]] = None


class RawVoiceSegment(BaseModel):
    """Single voice segment from voice_segments table."""

    id: str
    session_id: str
    timestamp_start_ms: int
    timestamp_end_ms: int
    transcript: str
    sentiment: Optional[str] = None
    confidence: float = 0.0
    element_selector_start: Optional[str] = None
    element_selector_end: Optional[str] = None
    cursor_position_start: Optional[dict[str, float]] = None
    cursor_position_end: Optional[dict[str, float]] = None
    page_url: Optional[str] = None


class RawSession(BaseModel):
    """Session metadata from sessions table."""

    id: str
    job_id: str
    tester_id: str
    status: SessionStatus
    target_url: str
    duration_seconds: Optional[int] = None
    started_at: Optional[datetime] = None
    ended_at: Optional[datetime] = None
    created_at: datetime


class RawSessionNote(BaseModel):
    """AI or human note from session_notes table."""

    id: str
    session_id: str
    author_type: str  # "ai" | "facilitator" | "tester"
    content: str
    wcag_criterion: Optional[str] = None
    severity: Optional[Severity] = None
    timestamp_ms: Optional[int] = None
    created_at: datetime


# ---------------------------------------------------------------------------
# Profile Models
# ---------------------------------------------------------------------------

class TesterProfile(BaseModel):
    """Tester ND profile from tester_profiles table (onboarded users)."""

    id: str
    user_id: str
    nd_categories: list[NdCategory] = Field(default_factory=list)
    assistive_tech: list[str] = Field(default_factory=list)
    device_preferences: list[str] = Field(default_factory=list)
    age_range: Optional[str] = None
    created_at: Optional[datetime] = None


class ExtensionProfile(BaseModel):
    """ND profile from extension-only users (opt-in via browsing mode)."""

    id: str
    extension_id: str
    nd_categories: list[NdCategory] = Field(default_factory=list)
    assistive_tech: list[str] = Field(default_factory=list)
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None


# ---------------------------------------------------------------------------
# Processed Data Models (output of feature engineering)
# ---------------------------------------------------------------------------

class ElementFeatureVector(BaseModel):
    """Per-element feature vector — the core ML input unit.

    Produced by correlating all data streams by element_selector,
    matching the output of buildElementProfiles() in the TS codebase.
    """

    # Identity
    selector: str
    tag: str = ""
    text: str = ""  # truncated to 80 chars
    page_url: str = ""

    # Accessibility attributes
    has_aria_label: bool = False
    has_role: bool = False
    has_alt_text: bool = False
    is_interactive: bool = False
    is_form_element: bool = False
    selector_depth: int = 0  # nesting level from CSS selector

    # Viewport position (normalized 0-1)
    viewport_x: float = 0.0
    viewport_y: float = 0.0

    # Interaction metrics
    click_count: int = 0
    rage_click_count: int = 0
    rage_click_max_burst: int = 0
    hover_duration_max_ms: int = 0
    hover_count: int = 0
    scrolls_before_reaching: int = 0
    tab_navigations_to_reach: int = 0
    time_to_first_interaction_ms: Optional[int] = None
    input_focus_without_label: bool = False

    # Emotional metrics (testing mode only)
    emotions: dict[str, int] = Field(default_factory=dict)
    dominant_emotion: Optional[str] = None
    negative_emotion_pct: float = 0.0
    emotion_variance: float = 0.0

    # Voice metrics (testing mode only)
    speech_nearby: list[str] = Field(default_factory=list)
    confusion_keyword_count: int = 0
    speech_sentiment: Optional[str] = None

    # Derived issue score (for ranking)
    issue_score: float = 0.0


class BehavioralSequence(BaseModel):
    """Time-ordered sequence of actions for a session.

    Used as input to sequence models (Phase 3 Transformer).
    """

    session_id: str
    mode: SessionMode
    nd_categories: list[NdCategory] = Field(default_factory=list)

    # Sequence of (timestamp_ms, action_type, element_selector) tuples
    actions: list[tuple[int, str, Optional[str]]] = Field(default_factory=list)

    # Temporal features (computed from actions)
    inter_click_intervals_ms: list[int] = Field(default_factory=list)
    burst_count: int = 0
    pause_count: int = 0  # gaps > 3s
    action_bigrams: dict[str, int] = Field(default_factory=dict)

    # Windowed aggregates (5-second windows)
    events_per_window: list[int] = Field(default_factory=list)
    click_velocity_per_window: list[float] = Field(default_factory=list)
    scroll_velocity_per_window: list[float] = Field(default_factory=list)


class ProcessedSession(BaseModel):
    """Fully processed session ready for model consumption.

    Combines element profiles, behavioral sequences, and metadata.
    """

    session_id: str
    mode: SessionMode
    tester_id: Optional[str] = None
    nd_categories: list[NdCategory] = Field(default_factory=list)

    # Element-level features
    element_profiles: list[ElementFeatureVector] = Field(default_factory=list)

    # Session-level behavioral sequence
    behavioral_sequence: Optional[BehavioralSequence] = None

    # Session metadata
    target_url: str = ""
    duration_seconds: Optional[int] = None
    total_events: int = 0
    total_facial_snapshots: int = 0
    total_voice_segments: int = 0
    total_unique_elements: int = 0
    total_pages_visited: int = 0

    # Testing-mode specific (None for browsing)
    task_count: Optional[int] = None
    tasks_completed: Optional[int] = None

    # Data quality indicators
    has_voice: bool = False
    has_facial: bool = False
    label_source: str = ""  # "tester_profile", "extension_profile", "unlabeled"


# ---------------------------------------------------------------------------
# Dataset Models
# ---------------------------------------------------------------------------

class DatasetMetadata(BaseModel):
    """Metadata for a versioned dataset snapshot."""

    version: str
    created_at: datetime
    extraction_timestamp: datetime

    # Counts
    total_sessions: int = 0
    testing_sessions: int = 0
    browsing_sessions: int = 0

    # Label distribution
    labeled_sessions: int = 0
    unlabeled_sessions: int = 0
    nd_category_distribution: dict[str, int] = Field(default_factory=dict)

    # Event volumes
    total_events: int = 0
    total_facial_snapshots: int = 0
    total_voice_segments: int = 0


class ModelMetadata(BaseModel):
    """Metadata for a trained model artifact."""

    model_id: str
    name: str
    version: str
    phase: str  # "rules", "statistical", "deep"
    storage_path: Optional[str] = None
    is_active: bool = False

    # Training info
    dataset_version: str = ""
    training_config: dict[str, Any] = Field(default_factory=dict)

    # Performance metrics
    metrics: dict[str, float] = Field(default_factory=dict)

    created_at: Optional[datetime] = None
