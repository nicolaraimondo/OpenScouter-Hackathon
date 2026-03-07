-- =============================================================================
-- SAFE SCHEMA — Only creates what doesn't already exist
-- =============================================================================

create extension if not exists "uuid-ossp";

-- Enums (skip if they exist)
DO $$ BEGIN CREATE TYPE user_role AS ENUM ('admin', 'tester', 'client'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE session_status AS ENUM ('scheduled', 'in_progress', 'completed', 'cancelled'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE job_status AS ENUM ('draft', 'open', 'in_progress', 'completed', 'closed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE application_status AS ENUM ('pending', 'accepted', 'rejected', 'withdrawn'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE payout_status AS ENUM ('pending', 'processing', 'completed', 'failed'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE note_author AS ENUM ('ai', 'facilitator', 'tester'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE severity_level AS ENUM ('info', 'minor', 'major', 'critical'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN CREATE TYPE nd_category AS ENUM ('adhd', 'autism', 'dyslexia', 'dyspraxia', 'dyscalculia', 'dysgraphia', 'tourette', 'ocd', 'anxiety', 'bipolar', 'epilepsy', 'down_syndrome', 'other'); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 1. PROFILES
create table if not exists profiles (
  id uuid references auth.users on delete cascade primary key,
  email text not null,
  full_name text not null,
  avatar_url text,
  role user_role not null default 'tester',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table profiles enable row level security;
DO $$ BEGIN
  create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  create policy "Users can update own profile" on profiles for update using (auth.uid() = id);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN
  create policy "Admins can view all profiles" on profiles for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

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

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- 2. TESTER PROFILES
create table if not exists tester_profiles (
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
  created_at timestamptz not null default now()
);
alter table tester_profiles enable row level security;
DO $$ BEGIN create policy "Testers can view own tester profile" on tester_profiles for select using (user_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Testers can update own tester profile" on tester_profiles for update using (user_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Testers can insert own tester profile" on tester_profiles for insert with check (user_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Admins can view all tester profiles" on tester_profiles for select using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 3. ORGANIZATIONS
create table if not exists organizations (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  website text,
  logo_url text,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);
alter table organizations enable row level security;

-- 4. ORG MEMBERS
create table if not exists org_members (
  id uuid default uuid_generate_v4() primary key,
  organization_id uuid references organizations(id) on delete cascade not null,
  user_id uuid references profiles(id) on delete cascade not null,
  role text not null default 'member',
  created_at timestamptz not null default now(),
  unique(organization_id, user_id)
);
alter table org_members enable row level security;
DO $$ BEGIN create policy "Org members can view own org" on organizations for select using (
  exists (select 1 from org_members where organization_id = id and user_id = auth.uid())
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Org members can view memberships" on org_members for select using (
  user_id = auth.uid()
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 5. JOBS
create table if not exists jobs (
  id uuid default uuid_generate_v4() primary key,
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  description text not null,
  target_url text not null,
  tasks jsonb not null default '[]',
  required_nd_categories nd_category[] default '{}',
  max_testers integer not null default 5,
  pay_per_session numeric(8,2) not null,
  status job_status not null default 'draft',
  created_at timestamptz not null default now(),
  deadline timestamptz
);
alter table jobs enable row level security;
DO $$ BEGIN create policy "Open jobs visible to all authenticated users" on jobs for select using (
  status = 'open'
  or exists (select 1 from org_members where organization_id = jobs.organization_id and user_id = auth.uid())
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Admins can manage all jobs" on jobs for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 6. JOB APPLICATIONS
create table if not exists job_applications (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references jobs(id) on delete cascade not null,
  tester_id uuid references profiles(id) on delete cascade not null,
  status application_status not null default 'pending',
  message text,
  created_at timestamptz not null default now(),
  unique(job_id, tester_id)
);
alter table job_applications enable row level security;
DO $$ BEGIN create policy "Testers can view own applications" on job_applications for select using (tester_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Testers can create applications" on job_applications for insert with check (tester_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Admins can manage all applications" on job_applications for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 7. SESSIONS
create table if not exists sessions (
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
  created_at timestamptz not null default now()
);
alter table sessions enable row level security;
DO $$ BEGIN create policy "Testers can view own sessions" on sessions for select using (tester_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Facilitators can view assigned sessions" on sessions for select using (facilitator_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Admins can manage all sessions" on sessions for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 8. SESSION TASKS
create table if not exists session_tasks (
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
DO $$ BEGIN create policy "Session participants can view tasks" on session_tasks for select using (
  exists (select 1 from sessions where sessions.id = session_tasks.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Session participants can update tasks" on session_tasks for update using (
  exists (select 1 from sessions where sessions.id = session_tasks.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 9. SESSION EVENTS
create table if not exists session_events (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  event_type text not null,
  timestamp_ms bigint not null,
  data jsonb not null default '{}',
  element_selector text,
  page_url text
);
alter table session_events enable row level security;
DO $$ BEGIN create policy "Session participants can view events" on session_events for select using (
  exists (select 1 from sessions where sessions.id = session_events.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Session participants can insert events" on session_events for insert with check (
  exists (select 1 from sessions where sessions.id = session_events.session_id and sessions.tester_id = auth.uid())
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 10. FACIAL SNAPSHOTS
create table if not exists facial_snapshots (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  timestamp_ms bigint not null,
  emotions jsonb,
  dominant_emotion text,
  element_selector text,
  cursor_position jsonb
);
alter table facial_snapshots enable row level security;
DO $$ BEGIN create policy "Session participants can view facial data" on facial_snapshots for select using (
  exists (select 1 from sessions where sessions.id = facial_snapshots.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Testers can insert own facial data" on facial_snapshots for insert with check (
  exists (select 1 from sessions where sessions.id = facial_snapshots.session_id and sessions.tester_id = auth.uid())
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 11. VOICE SEGMENTS
create table if not exists voice_segments (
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
DO $$ BEGIN create policy "Session participants can view voice data" on voice_segments for select using (
  exists (select 1 from sessions where sessions.id = voice_segments.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Testers can insert own voice data" on voice_segments for insert with check (
  exists (select 1 from sessions where sessions.id = voice_segments.session_id and sessions.tester_id = auth.uid())
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 12. SESSION NOTES
create table if not exists session_notes (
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
DO $$ BEGIN create policy "Session participants can view notes" on session_notes for select using (
  exists (select 1 from sessions where sessions.id = session_notes.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Session participants can insert notes" on session_notes for insert with check (
  exists (select 1 from sessions where sessions.id = session_notes.session_id and (sessions.tester_id = auth.uid() or sessions.facilitator_id = auth.uid()))
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 13. SESSION FEEDBACK
create table if not exists session_feedback (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null unique,
  tester_id uuid references profiles(id) on delete cascade not null,
  overall_experience integer check (overall_experience between 1 and 5),
  difficulty_rating integer check (difficulty_rating between 1 and 5),
  comments text,
  created_at timestamptz not null default now()
);
alter table session_feedback enable row level security;
DO $$ BEGIN create policy "Testers can manage own feedback" on session_feedback for all using (tester_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Admins can view all feedback" on session_feedback for select using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 14. REPORTS
create table if not exists reports (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  job_id uuid references jobs(id) on delete cascade not null,
  organization_id uuid references organizations(id) on delete cascade not null,
  title text not null,
  summary text not null,
  accessibility_score integer not null check (accessibility_score between 0 and 100),
  wcag_compliance jsonb not null default '{}',
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table reports enable row level security;
DO $$ BEGIN create policy "Org members can view own reports" on reports for select using (
  exists (select 1 from org_members where organization_id = reports.organization_id and user_id = auth.uid())
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 15. REPORT INSIGHTS
create table if not exists report_insights (
  id uuid default uuid_generate_v4() primary key,
  report_id uuid references reports(id) on delete cascade not null,
  category text not null,
  title text not null,
  description text not null,
  severity severity_level not null,
  wcag_criterion text,
  evidence jsonb not null default '{}',
  recommendation text not null
);
alter table report_insights enable row level security;
DO $$ BEGIN create policy "Report viewers can see insights" on report_insights for select using (
  exists (
    select 1 from reports r
    join org_members om on om.organization_id = r.organization_id
    where r.id = report_insights.report_id and om.user_id = auth.uid()
  )
  or exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 16. PAYOUTS
create table if not exists payouts (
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
DO $$ BEGIN create policy "Testers can view own payouts" on payouts for select using (tester_id = auth.uid()); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Admins can manage all payouts" on payouts for all using (
  exists (select 1 from profiles where id = auth.uid() and role = 'admin')
); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- INDEXES
create index if not exists idx_sessions_tester on sessions(tester_id);
create index if not exists idx_sessions_job on sessions(job_id);
create index if not exists idx_sessions_status on sessions(status);
create index if not exists idx_session_events_session on session_events(session_id);
create index if not exists idx_session_events_timestamp on session_events(session_id, timestamp_ms);
create index if not exists idx_facial_snapshots_session on facial_snapshots(session_id);
create index if not exists idx_voice_segments_session on voice_segments(session_id);
create index if not exists idx_session_notes_session on session_notes(session_id);
create index if not exists idx_jobs_status on jobs(status);
create index if not exists idx_jobs_org on jobs(organization_id);
create index if not exists idx_job_applications_job on job_applications(job_id);
create index if not exists idx_job_applications_tester on job_applications(tester_id);
create index if not exists idx_payouts_tester on payouts(tester_id);
create index if not exists idx_reports_session on reports(session_id);
create index if not exists idx_reports_org on reports(organization_id);

-- REALTIME
DO $$ BEGIN alter publication supabase_realtime add table session_events; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN alter publication supabase_realtime add table session_notes; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN alter publication supabase_realtime add table session_tasks; EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN alter publication supabase_realtime add table sessions; EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- =============================================================================
-- MIGRATIONS (session tokens + notifications + extras)
-- =============================================================================

-- Session tokens for extension auth
create table if not exists session_tokens (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  token text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_session_tokens_token on session_tokens(token);
alter table session_tokens enable row level security;
DO $$ BEGIN create policy "Service role can manage session tokens" on session_tokens for all using (true) with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Job notifications
create table if not exists job_notifications (
  id uuid default uuid_generate_v4() primary key,
  job_id uuid references jobs(id) on delete cascade not null,
  tester_id uuid references profiles(id) on delete cascade not null,
  channel text not null default 'telegram',
  status text not null default 'sent',
  sent_at timestamptz not null default now(),
  responded_at timestamptz,
  unique(job_id, tester_id)
);
alter table job_notifications enable row level security;
DO $$ BEGIN create policy "Service role can manage job notifications" on job_notifications for all using (true) with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Add telegram columns to tester_profiles
ALTER TABLE tester_profiles ADD COLUMN IF NOT EXISTS telegram_chat_id text;
ALTER TABLE tester_profiles ADD COLUMN IF NOT EXISTS notification_channel text DEFAULT 'telegram';

-- Add would_repeat to session_feedback
ALTER TABLE session_feedback ADD COLUMN IF NOT EXISTS would_repeat boolean;

-- Add service role policies for API routes that use service role key
DO $$ BEGIN create policy "Service role can manage sessions" on sessions for all using (true) with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Service role can manage payouts" on payouts for insert with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Service role can manage feedback" on session_feedback for insert with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Service role can insert events" on session_events for insert with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Service role can insert facial" on facial_snapshots for insert with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Service role can insert voice" on voice_segments for insert with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
DO $$ BEGIN create policy "Service role can insert notes" on session_notes for insert with check (true); EXCEPTION WHEN duplicate_object THEN NULL; END $$;
