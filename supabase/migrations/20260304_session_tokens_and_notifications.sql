-- Session tokens for extension-based auth (no Supabase login needed)
-- Tokens are embedded in Telegram/WhatsApp links, validated by the extension
create table if not exists session_tokens (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references sessions(id) on delete cascade not null,
  token text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_session_tokens_token on session_tokens(token);
create index if not exists idx_session_tokens_session on session_tokens(session_id);

-- Row Level Security: tokens are validated server-side via API routes
alter table session_tokens enable row level security;

-- Service role can manage tokens (API routes use service role)
create policy "Service role manages session tokens"
  on session_tokens for all
  using (true)
  with check (true);

-- Tester contact info for Telegram/WhatsApp notifications
alter table tester_profiles add column if not exists telegram_chat_id text;
alter table tester_profiles add column if not exists notification_channel text default 'telegram';

-- Track which testers were notified about which jobs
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

create policy "Service role manages job notifications"
  on job_notifications for all
  using (true)
  with check (true);

-- Add would_repeat to feedback if column doesn't exist
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_name = 'session_feedback' and column_name = 'would_repeat'
  ) then
    alter table session_feedback add column would_repeat boolean;
  end if;
end $$;
