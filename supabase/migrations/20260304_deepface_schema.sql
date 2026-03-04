-- Migration: FaceMesh → DeepFace schema changes
-- Replaces single emotion/confidence with full emotion scores object

-- Add new DeepFace columns
ALTER TABLE facial_snapshots
  ADD COLUMN IF NOT EXISTS emotions jsonb,
  ADD COLUMN IF NOT EXISTS dominant_emotion text;

-- Drop FaceMesh-specific columns that no longer apply
ALTER TABLE facial_snapshots
  DROP COLUMN IF EXISTS emotion,
  DROP COLUMN IF EXISTS confidence,
  DROP COLUMN IF EXISTS landmarks,
  DROP COLUMN IF EXISTS gaze_position,
  DROP COLUMN IF EXISTS page_url;

-- Index on dominant_emotion for per-emotion queries
CREATE INDEX IF NOT EXISTS idx_facial_snapshots_dominant_emotion
  ON facial_snapshots(dominant_emotion)
  WHERE dominant_emotion IS NOT NULL;
