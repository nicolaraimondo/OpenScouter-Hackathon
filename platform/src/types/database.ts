export type UserRole = "admin" | "tester" | "client";
export type SessionStatus = "scheduled" | "in_progress" | "completed" | "cancelled";
export type JobStatus = "draft" | "open" | "in_progress" | "completed" | "closed";
export type ApplicationStatus = "pending" | "accepted" | "rejected" | "withdrawn";
export type PayoutStatus = "pending" | "processing" | "completed" | "failed";
export type NdCategory =
  | "adhd"
  | "autism"
  | "dyslexia"
  | "dyspraxia"
  | "dyscalculia"
  | "dysgraphia"
  | "tourette"
  | "ocd"
  | "anxiety"
  | "bipolar"
  | "epilepsy"
  | "down_syndrome"
  | "other";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  role: UserRole;
  created_at: string;
  updated_at: string;
}

export interface TesterProfile {
  id: string;
  user_id: string;
  nd_categories: NdCategory[];
  bio: string | null;
  age_range: string | null;
  assistive_tech: string[];
  device_preferences: string[];
  availability: string | null;
  onboarding_completed: boolean;
  hourly_rate: number;
  total_sessions: number;
  rating: number | null;
  stripe_account_id: string | null;
  telegram_chat_id: string | null;
  created_at: string;
}

export interface UserJourney {
  title: string;
  url: string;
  steps: string[];
  successCriteria: string;
}

export interface Organization {
  id: string;
  name: string;
  website: string | null;
  logo_url: string | null;
  stripe_customer_id: string | null;
  industry: string | null;
  company_size: string | null;
  primary_goal: string | null;
  journeys: UserJourney[];
  created_at: string;
}

export interface TargetDemographics {
  nd_categories?: NdCategory[];
  age_ranges?: string[];
  assistive_tech?: string[];
}

export interface Job {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  target_url: string;
  tasks: JobTask[];
  required_nd_categories: NdCategory[];
  target_demographics: TargetDemographics | null;
  max_testers: number;
  pay_per_session: number;
  status: JobStatus;
  created_at: string;
  deadline: string | null;
}

export interface JobTask {
  id: string;
  title: string;
  description: string;
  order: number;
}

export interface JobApplication {
  id: string;
  job_id: string;
  tester_id: string;
  status: ApplicationStatus;
  message: string | null;
  created_at: string;
}

export interface Session {
  id: string;
  job_id: string;
  tester_id: string;
  facilitator_id: string | null;
  status: SessionStatus;
  target_url: string;
  recording_url: string | null;
  transcript: string | null;
  duration_seconds: number | null;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
}

export interface SessionTask {
  id: string;
  session_id: string;
  job_task_id: string;
  status: "pending" | "in_progress" | "completed" | "skipped";
  started_at: string | null;
  completed_at: string | null;
  notes: string | null;
}

export interface SessionEvent {
  id: string;
  session_id: string;
  event_type: "click" | "scroll" | "navigation" | "input" | "error" | "custom" | "cursor_move" | "rage_click" | "hover" | "flag" | "session_start" | "session_end" | "step_transition" | "break_start";
  timestamp: number;
  data: Record<string, unknown>;
  element_selector: string | null;
  page_url: string | null;
}

export interface FacialSnapshot {
  id: string;
  session_id: string;
  timestamp: number;
  emotion: "confusion" | "frustration" | "surprise" | "neutral";
  confidence: number;
  landmarks: Record<string, unknown> | null;
  element_selector: string | null;
  cursor_position: { x: number; y: number } | null;
  gaze_position: { x: number; y: number } | null;
  page_url: string | null;
}

export interface VoiceSegment {
  id: string;
  session_id: string;
  timestamp_start: number;
  timestamp_end: number;
  transcript: string;
  sentiment: string | null;
  confidence: number;
  element_selector_start: string | null;
  element_selector_end: string | null;
  cursor_position_start: { x: number; y: number } | null;
  cursor_position_end: { x: number; y: number } | null;
  page_url: string | null;
}

export interface SessionNote {
  id: string;
  session_id: string;
  author_type: "ai" | "facilitator" | "tester";
  content: string;
  wcag_criterion: string | null;
  severity: "info" | "minor" | "major" | "critical" | null;
  timestamp: number | null;
  created_at: string;
}

export interface SentimentBucket {
  timestamp_bucket: string;
  dominant_emotion: string;
  intensity: number;
}

export interface Report {
  id: string;
  session_id: string;
  job_id: string;
  organization_id: string;
  title: string;
  summary: string;
  accessibility_score: number;
  wcag_compliance: Record<string, unknown>;
  sentiment_timeline: SentimentBucket[] | null;
  created_at: string;
  sent_at: string | null;
}

export interface ReportInsight {
  id: string;
  report_id: string;
  category: string;
  title: string;
  description: string;
  plain_description: string | null;
  severity: "info" | "minor" | "major" | "critical";
  confidence: "high" | "medium" | "low" | null;
  wcag_criterion: string | null;
  evidence: Record<string, unknown>;
  recommendation: string;
  plain_recommendation: string | null;
}

export interface JobReport {
  id: string;
  job_id: string;
  organization_id: string;
  title: string;
  summary: string;
  plain_summary: string | null;
  accessibility_score: number;
  tester_count: number;
  sentiment_timeline: SentimentBucket[] | null;
  created_at: string;
}

export interface JobReportFinding {
  id: string;
  job_report_id: string;
  category: string;
  title: string;
  description: string;
  plain_description: string | null;
  severity: "info" | "minor" | "major" | "critical";
  confidence: "high" | "medium" | "low" | null;
  wcag_criterion: string | null;
  evidence: Record<string, unknown>;
  recommendation: string;
  plain_recommendation: string | null;
  tester_frequency: number;
  session_ids: string[];
}

export interface JobReportWithRelations extends JobReport {
  jobs?: { title?: string; target_url?: string };
  organizations?: { name?: string };
}

export interface Payout {
  id: string;
  tester_id: string;
  amount: number;
  currency: string;
  status: PayoutStatus;
  stripe_transfer_id: string | null;
  created_at: string;
  completed_at: string | null;
}

// Typed join shapes for Supabase select with relations
export interface JobWithOrg extends Job {
  organizations?: { name?: string; website?: string };
}

export interface SessionWithJob extends Session {
  jobs?: { title?: string; target_url?: string; description?: string; tasks?: JobTask[] };
}

export interface ReportWithRelations extends Report {
  jobs?: { title?: string };
  organizations?: { name?: string };
}

export interface PayoutWithTester extends Payout {
  profiles?: { full_name?: string; email?: string };
}

// B2B Portal types

export type TestStatus = "draft" | "recruiting" | "in_progress" | "analysis" | "complete";

export type FocusArea =
  | "navigation"
  | "forms"
  | "content_readability"
  | "visual_design"
  | "error_handling"
  | "task_completion";

export type OrgMemberRole = "admin" | "member" | "viewer";

export interface OrgMember {
  id: string;
  organization_id: string;
  user_id: string;
  role: OrgMemberRole;
  created_at: string;
  profiles?: { full_name: string; email: string; avatar_url: string | null };
}

export interface TestCommission {
  id: string;
  organization_id: string;
  title: string;
  target_url: string;
  description: string;
  success_criteria: string;
  credentials: { username: string; password: string } | null;
  tasks: JobTask[];
  required_nd_categories: NdCategory[];
  focus_areas: FocusArea[];
  max_testers: number;
  pay_per_session: number;
  status: TestStatus;
  created_at: string;
  deadline: string | null;
  testers_assigned: number;
  testers_completed: number;
  organizations?: { name: string };
}

export interface ActionItem {
  id: string;
  insight_id: string;
  status: "todo" | "in_progress" | "done";
}

export interface ReportWithActions extends Report {
  jobs?: { title?: string };
  organizations?: { name?: string };
  insights?: ReportInsight[];
  is_read?: boolean;
}

export interface Invoice {
  id: string;
  date: string;
  description: string;
  amount: number;
  status: "paid" | "pending" | "failed";
}

export interface PlanInfo {
  name: string;
  price: number;
  tests_limit: number;
  tests_used: number;
  renewal_date: string;
}
