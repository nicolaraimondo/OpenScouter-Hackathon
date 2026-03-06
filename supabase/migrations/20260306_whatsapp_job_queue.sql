-- WhatsApp job queue for OpenClaw + Composio integration
-- The OpenClaw agent polls this table via Composio's Supabase MCP tools

-- Add whatsapp_number to tester profiles
alter table tester_profiles add column if not exists whatsapp_number text;

-- Queue table for WhatsApp job notifications
create table if not exists whatsapp_job_queue (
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

-- Service role manages this table (API routes + OpenClaw agent via Composio)
DO $$ BEGIN
  create policy "Service role manages whatsapp queue"
    on whatsapp_job_queue for all
    using (true)
    with check (true);
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- Index for efficient polling of pending jobs
create index if not exists idx_whatsapp_queue_pending
  on whatsapp_job_queue(status, created_at)
  where status = 'pending';
