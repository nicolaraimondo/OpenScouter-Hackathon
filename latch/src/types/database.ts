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
  created_at: string;
}

export interface Organization {
  id: string;
  name: string;
  website: string | null;
  logo_url: string | null;
  stripe_customer_id: string | null;
  created_at: string;
}

export interface Job {
  id: string;
  organization_id: string;
  title: string;
  description: string;
  target_url: string;
  tasks: JobTask[];
  required_nd_categories: NdCategory[];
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
  event_type: "click" | "scroll" | "navigation" | "input" | "error" | "custom";
  timestamp: number;
  data: Record<string, unknown>;
  element_selector: string | null;
  page_url: string | null;
}

export interface FacialSnapshot {
  id: string;
  session_id: string;
  timestamp: number;
  emotion: string;
  confidence: number;
  landmarks: Record<string, unknown> | null;
}

export interface VoiceSegment {
  id: string;
  session_id: string;
  timestamp_start: number;
  timestamp_end: number;
  transcript: string;
  sentiment: string | null;
  confidence: number;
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

export interface Report {
  id: string;
  session_id: string;
  job_id: string;
  organization_id: string;
  title: string;
  summary: string;
  accessibility_score: number;
  wcag_compliance: Record<string, unknown>;
  created_at: string;
  sent_at: string | null;
}

export interface ReportInsight {
  id: string;
  report_id: string;
  category: string;
  title: string;
  description: string;
  severity: "info" | "minor" | "major" | "critical";
  wcag_criterion: string | null;
  evidence: Record<string, unknown>;
  recommendation: string;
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
