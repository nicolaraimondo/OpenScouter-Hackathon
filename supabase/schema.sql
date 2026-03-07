-- =============================================================================
-- LATCH — Accessibility Testing Platform
-- Database Schema with Row Level Security
-- =============================================================================

-- Enable required extensions
create extension if not exists "uuid-ossp";

-- =============================================================================
-- ENUMS
-- =============================================================================

create type user_role as enum ('admin', 'tester', 'client');
create type session_status as enum ('scheduled', 'in_progress', 'completed', 'cancelled');
create type job_status as enum ('draft', 'open', 'in_progress', 'completed', 'closed');
create type application_status as enum ('pending', 'accepted', 'rejected', 'withdrawn');
create type payout_status as enum ('pending', 'processing', 'completed', 'failed');
create type note_author as enum ('ai', 'facilitator', 'tester');
create type severity_level as enum ('info', 'minor', 'major', 'critical');
create type nd_category as enum (
  'adhd', 'autism', 'dyslexia', 'dyspraxia', 'dyscalculia',
  'dysgraphia', 'tourette', 'ocd', 'anxiety', 'bipolar',
  'epilepsy', 'down_syndrome', 'other'
);

-- =============================================================================
-- 1. PROFILES (extends auth.users)
-- =============================================================================

create table profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null,
  avatar_url text,
  role user_role not null default 'tester',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table profiles enable row level security;

create policy "Users can view own profile"
  on profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on profiles for update using (auth.uid() = id);
create policy "Admins can view all profiles"
  on profiles for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- Auto-create profile on signup
create or replace function handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce((new.raw_user_meta_data->>'role')::public.user_role, 'tester')
  );
  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- =============================================================================
-- 2. TESTER PROFILES
-- =============================================================================

create table tester_profiles (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references profiles(id) on delete cascade not null unique,
  nd_categories nd_category[] not null default '{}',
  bio text,
  age_range text,
  assistive_tech text[] default '{}',
  device_preferences text[] default '{}',
  availability text,
  onboarding_completed boolean not null default false,
  hourly_rate numeric(8,2) not null default 15.00,
  total_sessions integer not null default 0,
  rating numeric(3,2),
  stripe_account_id text,
  telegram_chat_id text,
  whatsapp_number text,
  notification_channel text default 'telegram',
  created_at timestamptz not null default now()
);

alter table tester_profiles enable row level security;

create policy "Testers can view own tester profile"
  on tester_profiles for select using (user_id = auth.uid());
create policy "Testers can update own tester profile"
  on tester_profiles for update using (user_id = auth.uid());
create policy "Testers can insert own tester profile"
  on tester_profiles for insert with check (user_id = auth.uid());
create policy "Admins can view all tester profiles"
  on tester_profiles for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 3. ORGANIZATIONS
-- =============================================================================

create table organizations (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  website text,
  logo_url text,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

alter table organizations enable row level security;

-- =============================================================================
-- 4. ORG MEMBERS
-- =============================================================================

create table org_members (
  id uuid default uuid_generate_v4() primary key,
  organization_id uuid references organizations(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  unique(organization_id, user_id)
);

alter table org_members enable row level security;

create policy "Org members can view own org"
  on organizations for select using (
    exists (select 1 from org_members where organization_id = id and user_id = auth.uid())
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create policy "Org members can view memberships"
  on org_members for select using (
    user_id = auth.uid()
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 5. JOBS
-- =============================================================================

create table jobs (
  id uuid default uuid_generate_v4() primary key,
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  description text not null,
  target_url text not null,
  tasks jsonb not null default '[]',
  required_nd_categories nd_category[] default '{}',
  target_demographics jsonb,
  max_testers integer not null default 5,
  pay_per_session numeric(8,2) not null,
  status job_status not null default 'draft',
  created_at timestamptz not null default now(),
  deadline timestamptz
);

alter table jobs enable row level security;

create policy "Open jobs visible to all authenticated users"
  on jobs for select using (
    status = 'open'
    or exists (select 1 from org_members where organization_id = jobs.organization_id and user_id = auth.uid())
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Admins can manage all jobs"
  on jobs for all using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 6. JOB APPLICATIONS
-- =============================================================================

create table job_applications (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references jobs(id) on delete cascade not null,
  tester_id uuid references profiles(id) on delete cascade not null,
  status application_status not null default 'pending',
  message text,
  created_at timestamptz not null default now(),
  unique(job_id, tester_id)
);

alter table job_applications enable row level security;

create policy "Testers can view own applications"
  on job_applications for select using (tester_id = auth.uid());
create policy "Testers can create applications"
  on job_applications for insert with check (tester_id = auth.uid());
create policy "Admins can manage all applications"
  on job_applications for all using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 7. SESSIONS
-- =============================================================================

create table sessions (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references jobs(id) on delete cascade not null,
  tester_id uuid references profiles(id) on delete cascade not null,
  facilitator_id uuid references profiles(id),
  status session_status not null default 'scheduled',
  target_url text not null,
  recording_url text,
  transcript text,
  duration_seconds integer,
  started_at timestamptz,
  ended_at timestamptz,
  notes_confirmed boolean not null default false,
  notes_confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_sessions_notes_confirmed
  on sessions(job_id, notes_confirmed)
  where notes_confirmed = false;

alter table sessions enable row level security;

create policy "Testers can view own sessions"
  on sessions for select using (tester_id = auth.uid());
create policy "Facilitators can view assigned sessions"
  on sessions for select using (facilitator_id = auth.uid());
create policy "Admins can manage all sessions"
  on sessions for all using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 8. SESSION TASKS
-- =============================================================================

create table session_tasks (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  title text not null,
  description text,
  task_order integer not null,
  status text not null default 'pending',
  started_at timestamptz,
  completed_at timestamptz,
  notes text
);

alter table session_tasks enable row level security;

create policy "Session participants can view tasks"
  on session_tasks for select using (
    exists (
      select 1 from sessions
      where sessions.id = session_tasks.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Session participants can update tasks"
  on session_tasks for update using (
    exists (
      select 1 from sessions
      where sessions.id = session_tasks.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
  );

-- =============================================================================
-- 9. SESSION EVENTS (cursor, clicks, scrolls, navigation)
-- =============================================================================

create table session_events (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  event_type text not null,
  timestamp_ms bigint not null,
  data jsonb not null default '{}',
  element_selector text,
  page_url text
);

alter table session_events enable row level security;

create policy "Session participants can view events"
  on session_events for select using (
    exists (
      select 1 from sessions
      where sessions.id = session_events.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Session participants can insert events"
  on session_events for insert with check (
    exists (
      select 1 from sessions
      where sessions.id = session_events.session_id
      and sessions.tester_id = auth.uid()
    )
  );

-- =============================================================================
-- 10. FACIAL SNAPSHOTS
-- =============================================================================

create table facial_snapshots (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  timestamp_ms bigint not null,
  emotions jsonb,
  dominant_emotion text,
  element_selector text,
  cursor_position jsonb
);

alter table facial_snapshots enable row level security;

create policy "Session participants can view facial data"
  on facial_snapshots for select using (
    exists (
      select 1 from sessions
      where sessions.id = facial_snapshots.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Testers can insert own facial data"
  on facial_snapshots for insert with check (
    exists (
      select 1 from sessions
      where sessions.id = facial_snapshots.session_id
      and sessions.tester_id = auth.uid()
    )
  );

-- =============================================================================
-- 11. VOICE SEGMENTS
-- =============================================================================

create table voice_segments (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  timestamp_start_ms bigint not null,
  timestamp_end_ms bigint not null,
  transcript text not null,
  sentiment text,
  confidence numeric(5,4) not null,
  element_selector_start text,
  element_selector_end text,
  cursor_position_start jsonb,
  cursor_position_end jsonb,
  page_url text
);

alter table voice_segments enable row level security;

create policy "Session participants can view voice data"
  on voice_segments for select using (
    exists (
      select 1 from sessions
      where sessions.id = voice_segments.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Testers can insert own voice data"
  on voice_segments for insert with check (
    exists (
      select 1 from sessions
      where sessions.id = voice_segments.session_id
      and sessions.tester_id = auth.uid()
    )
  );

-- =============================================================================
-- 12. SESSION NOTES (AI-flagged issues + manual notes)
-- =============================================================================

create table session_notes (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  author_type note_author not null,
  content text not null,
  wcag_criterion text,
  severity severity_level,
  timestamp_ms bigint,
  created_at timestamptz not null default now()
);

alter table session_notes enable row level security;

create policy "Session participants can view notes"
  on session_notes for select using (
    exists (
      select 1 from sessions
      where sessions.id = session_notes.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
create policy "Session participants can insert notes"
  on session_notes for insert with check (
    exists (
      select 1 from sessions
      where sessions.id = session_notes.session_id
      and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid())
    )
  );

-- =============================================================================
-- 13. SESSION FEEDBACK (post-session tester feedback)
-- =============================================================================

create table session_feedback (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null unique,
  tester_id uuid references profiles(id) on delete cascade not null,
  overall_experience integer check (overall_experience between 1 and 5),
  difficulty_rating integer check (difficulty_rating between 1 and 5),
  comments text,
  created_at timestamptz not null default now()
);

alter table session_feedback enable row level security;

create policy "Testers can manage own feedback"
  on session_feedback for all using (tester_id = auth.uid());
create policy "Admins can view all feedback"
  on session_feedback for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 14. REPORTS
-- =============================================================================

create table reports (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  job_id uuid references jobs(id) on delete cascade not null,
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  summary text not null,
  accessibility_score integer not null check (accessibility_score between 0 and 100),
  wcag_compliance jsonb not null default '{}',
  sentiment_timeline jsonb,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);

alter table reports enable row level security;

create policy "Org members can view own reports"
  on reports for select using (
    exists (select 1 from org_members where organization_id = reports.organization_id and user_id = auth.uid())
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 15. REPORT INSIGHTS
-- =============================================================================

create table report_insights (
  id uuid default uuid_generate_v4() primary key,
  report_id uuid references reports(id) on delete cascade not null,
  category text not null,
  title text not null,
  description text not null,
  plain_description text,
  severity severity_level not null,
  confidence text check (confidence in ('high', 'medium', 'low')),
  wcag_criterion text,
  evidence jsonb not null default '{}',
  recommendation text not null,
  plain_recommendation text
);

alter table report_insights enable row level security;

create policy "Report viewers can see insights"
  on report_insights for select using (
    exists (
      select 1 from reports r
      join org_members om on om.organization_id = r.organization_id
      where r.id = report_insights.report_id and om.user_id = auth.uid()
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 16. PAYOUTS
-- =============================================================================

create table payouts (
  id uuid default uuid_generate_v4() primary key,
  tester_id uuid references profiles(id) on delete cascade not null,
  session_id uuid references sessions(id),
  amount numeric(10,2) not null,
  currency text not null default 'GBP',
  status payout_status not null default 'pending',
  stripe_transfer_id text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

alter table payouts enable row level security;

create policy "Testers can view own payouts"
  on payouts for select using (tester_id = auth.uid());
create policy "Admins can manage all payouts"
  on payouts for all using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- INDEXES for performance
-- =============================================================================

create index idx_sessions_tester on sessions(tester_id);
create index idx_sessions_job on sessions(job_id);
create index idx_sessions_status on sessions(status);
create index idx_session_events_session on session_events(session_id);
create index idx_session_events_timestamp on session_events(session_id, timestamp_ms);
create index idx_facial_snapshots_session on facial_snapshots(session_id);
create index idx_voice_segments_session on voice_segments(session_id);
create index idx_session_notes_session on session_notes(session_id);
create index idx_jobs_status on jobs(status);
create index idx_jobs_org on jobs(organization_id);
create index idx_job_applications_job on job_applications(job_id);
create index idx_job_applications_tester on job_applications(tester_id);
create index idx_payouts_tester on payouts(tester_id);
create index idx_reports_session on reports(session_id);
create index idx_reports_org on reports(organization_id);

-- =============================================================================
-- 17. JOB REPORTS (aggregated across all testers for a job)
-- =============================================================================

create table job_reports (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references jobs(id) on delete cascade not null,
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  summary text not null,
  plain_summary text,
  accessibility_score integer not null check (accessibility_score between 0 and 100),
  tester_count integer not null default 0,
  sentiment_timeline jsonb,
  created_at timestamptz not null default now()
);

alter table job_reports enable row level security;

create policy "Org members can view own job reports"
  on job_reports for select using (
    exists (select 1 from org_members where organization_id = job_reports.organization_id and user_id = auth.uid())
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

-- =============================================================================
-- 18. JOB REPORT FINDINGS (aggregated findings)
-- =============================================================================

create table job_report_findings (
  id uuid default uuid_generate_v4() primary key,
  job_report_id uuid references job_reports(id) on delete cascade not null,
  category text not null,
  title text not null,
  description text not null,
  plain_description text,
  severity severity_level not null,
  confidence text check (confidence in ('high', 'medium', 'low')),
  wcag_criterion text,
  evidence jsonb default '{}',
  recommendation text not null,
  plain_recommendation text,
  tester_frequency integer default 1,
  session_ids uuid[] default '{}'
);

alter table job_report_findings enable row level security;

create policy "Job report viewers can see findings"
  on job_report_findings for select using (
    exists (
      select 1 from job_reports jr
      join org_members om on om.organization_id = jr.organization_id
      where jr.id = job_report_findings.job_report_id and om.user_id = auth.uid()
    )
    or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create index idx_job_reports_job on job_reports(job_id);
create index idx_job_reports_org on job_reports(organization_id);
create index idx_job_report_findings_report on job_report_findings(job_report_id);

-- =============================================================================
-- 19. WHATSAPP JOB QUEUE (OpenClaw + Composio integration)
-- =============================================================================

create table whatsapp_job_queue (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  tester_id uuid references tester_profiles(id) on delete cascade not null,
  whatsapp_number text not null,
  job_title text not null,
  pay_amount numeric(8,2),
  estimated_duration integer,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'accepted', 'declined', 'expired')),
  created_at timestamptz not null default now(),
  sent_at timestamptz,
  responded_at timestamptz
);

alter table whatsapp_job_queue enable row level security;

create policy "Service role manages whatsapp queue"
  on whatsapp_job_queue for all
  using (true)
  with check (true);

create index idx_whatsapp_queue_pending on whatsapp_job_queue(status, created_at)
  where status = 'pending';

-- =============================================================================
-- 20. EXTENSION PROFILES (ND opt-in for browse-mode users)
-- =============================================================================

create table extension_profiles (
  id uuid default uuid_generate_v4() primary key,
  extension_id text unique not null,
  nd_categories nd_category[] not null default '{}',
  assistive_tech text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table extension_profiles enable row level security;

create policy "Service role manages extension profiles"
  on extension_profiles for all
  using (true)
  with check (true);

create index idx_extension_profiles_extension_id
  on extension_profiles(extension_id);

-- =============================================================================
-- 21. ML MODEL REGISTRY
-- =============================================================================

create table ml_models (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  version text not null,
  phase text not null check (phase in ('rules', 'statistical', 'deep')),
  storage_path text,
  metrics jsonb not null default '{}',
  config jsonb not null default '{}',
  dataset_version text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  unique(name, version)
);

alter table ml_models enable row level security;

create policy "Service role manages ml models"
  on ml_models for all using (true) with check (true);
create policy "Admins can view ml models"
  on ml_models for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create index idx_ml_models_active on ml_models(name, is_active) where is_active = true;
create index idx_ml_models_phase on ml_models(phase);

-- =============================================================================
-- 22. ML TRAINING RUNS
-- =============================================================================

create table ml_training_runs (
  id uuid default uuid_generate_v4() primary key,
  model_name text not null,
  phase text not null,
  dataset_version text not null,
  config jsonb not null default '{}',
  metrics jsonb not null default '{}',
  status text not null default 'running'
    check (status in ('running', 'completed', 'failed', 'cancelled')),
  passed_gates boolean,
  gate_failures text[] default '{}',
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_seconds integer
);

alter table ml_training_runs enable row level security;

create policy "Service role manages training runs"
  on ml_training_runs for all using (true) with check (true);
create policy "Admins can view training runs"
  on ml_training_runs for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create index idx_ml_training_runs_model on ml_training_runs(model_name, started_at desc);

-- =============================================================================
-- REALTIME — enable for live session data
-- =============================================================================

alter publication supabase_realtime add table session_events;
alter publication supabase_realtime add table session_notes;
alter publication supabase_realtime add table session_tasks;
alter publication supabase_realtime add table sessions;
