-- Add notes_confirmed tracking to sessions
-- Gates the report pipeline: Agent 3 + Agent 4 only run after tester confirms notes

alter table sessions add column if not exists notes_confirmed boolean not null default false;
alter table sessions add column if not exists notes_confirmed_at timestamptz;

-- Index for querying unconfirmed sessions per job (used by Agent 4 gating)
create index if not exists idx_sessions_notes_confirmed
  on sessions(job_id, notes_confirmed)
  where notes_confirmed = false;
