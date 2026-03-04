-- =============================================================================
-- Migration: Add element correlation columns to facial_snapshots and voice_segments
--
-- Enables every data point from face tracking and voice capture to be
-- correlated with the specific page element the user was interacting with.
-- =============================================================================

-- facial_snapshots: add element correlation
ALTER TABLE facial_snapshots ADD COLUMN IF NOT EXISTS element_selector text;
ALTER TABLE facial_snapshots ADD COLUMN IF NOT EXISTS cursor_position jsonb;
ALTER TABLE facial_snapshots ADD COLUMN IF NOT EXISTS gaze_position jsonb;
ALTER TABLE facial_snapshots ADD COLUMN IF NOT EXISTS page_url text;

-- voice_segments: add element correlation at segment start and end
ALTER TABLE voice_segments ADD COLUMN IF NOT EXISTS element_selector_start text;
ALTER TABLE voice_segments ADD COLUMN IF NOT EXISTS element_selector_end text;
ALTER TABLE voice_segments ADD COLUMN IF NOT EXISTS cursor_position_start jsonb;
ALTER TABLE voice_segments ADD COLUMN IF NOT EXISTS cursor_position_end jsonb;
ALTER TABLE voice_segments ADD COLUMN IF NOT EXISTS page_url text;

-- Index for querying facial snapshots by element
CREATE INDEX IF NOT EXISTS idx_facial_snapshots_element
  ON facial_snapshots(element_selector)
  WHERE element_selector IS NOT NULL;

-- Index for querying voice segments by element
CREATE INDEX IF NOT EXISTS idx_voice_segments_element_start
  ON voice_segments(element_selector_start)
  WHERE element_selector_start IS NOT NULL;
