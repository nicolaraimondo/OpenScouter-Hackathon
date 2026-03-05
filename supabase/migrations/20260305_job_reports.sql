-- =============================================================================
-- Job Reports: Aggregated accessibility reports across all testers for a job
-- =============================================================================

CREATE TABLE job_reports (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  job_id uuid REFERENCES jobs(id) ON DELETE CASCADE NOT NULL,
  organization_id uuid REFERENCES organizations(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  summary text NOT NULL,
  plain_summary text,
  accessibility_score integer NOT NULL CHECK (accessibility_score BETWEEN 0 AND 100),
  tester_count integer NOT NULL DEFAULT 0,
  sentiment_timeline jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE job_reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can view own job reports"
  ON job_reports FOR SELECT USING (
    EXISTS (SELECT 1 FROM org_members WHERE organization_id = job_reports.organization_id AND user_id = auth.uid())
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE TABLE job_report_findings (
  id uuid DEFAULT uuid_generate_v4() PRIMARY KEY,
  job_report_id uuid REFERENCES job_reports(id) ON DELETE CASCADE NOT NULL,
  category text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  plain_description text,
  severity severity_level NOT NULL,
  confidence text CHECK (confidence IN ('high', 'medium', 'low')),
  wcag_criterion text,
  evidence jsonb DEFAULT '{}',
  recommendation text NOT NULL,
  plain_recommendation text,
  tester_frequency integer DEFAULT 1,
  session_ids uuid[] DEFAULT '{}'
);

ALTER TABLE job_report_findings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Job report viewers can see findings"
  ON job_report_findings FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM job_reports jr
      JOIN org_members om ON om.organization_id = jr.organization_id
      WHERE jr.id = job_report_findings.job_report_id AND om.user_id = auth.uid()
    )
    OR EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Indexes
CREATE INDEX idx_job_reports_job ON job_reports(job_id);
CREATE INDEX idx_job_reports_org ON job_reports(organization_id);
CREATE INDEX idx_job_report_findings_report ON job_report_findings(job_report_id);
