-- =============================================================================
-- Enhanced Reports: Dual-tone descriptions, AI confidence, sentiment timeline
-- =============================================================================

-- Add dual-tone and confidence fields to report_insights
ALTER TABLE report_insights ADD COLUMN IF NOT EXISTS confidence text CHECK (confidence IN ('high', 'medium', 'low'));
ALTER TABLE report_insights ADD COLUMN IF NOT EXISTS plain_description text;
ALTER TABLE report_insights ADD COLUMN IF NOT EXISTS plain_recommendation text;

-- Add sentiment timeline to reports
ALTER TABLE reports ADD COLUMN IF NOT EXISTS sentiment_timeline jsonb;
