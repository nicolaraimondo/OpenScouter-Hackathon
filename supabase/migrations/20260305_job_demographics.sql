-- =============================================================================
-- Job Demographics: target_demographics jsonb column for advanced tester filtering
-- =============================================================================

ALTER TABLE jobs ADD COLUMN IF NOT EXISTS target_demographics jsonb;
-- null = "any neurodivergent tester" (simple mode)
-- { "nd_categories": ["adhd","autism"], "age_ranges": ["18-25","26-35"], "assistive_tech": ["screen_reader"] } = advanced mode
