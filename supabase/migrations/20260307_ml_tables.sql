-- =============================================================================
-- ML Pipeline Tables — Extension profiles + Model registry
-- Migration: 2026-03-07
-- =============================================================================

-- Extension ND Profiles (for browse-mode users who opt-in)
-- These users aren't onboarded testers but share ND details via the extension.
-- Used for ML data labeling alongside tester_profiles.
create table if not exists extension_profiles (
  id uuid default uuid_generate_v4() primary key,
  extension_id text unique not null,          -- anonymous extension instance ID (ext-{uuid})
  nd_categories nd_category[] not null default '{}',
  assistive_tech text[] default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- RLS: service role only (ML pipeline + API route)
alter table extension_profiles enable row level security;

create policy "Service role manages extension profiles"
  on extension_profiles for all
  using (true)
  with check (true);

create index idx_extension_profiles_extension_id
  on extension_profiles(extension_id);

-- ML Model Registry — tracks trained model artifacts and their metrics
-- Supports the 3-phase model progression: rules → statistical → deep
create table if not exists ml_models (
  id uuid default uuid_generate_v4() primary key,
  name text not null,                         -- e.g., "click_predictor", "heuristic_scorer"
  version text not null,                      -- e.g., "v20260307_1"
  phase text not null                         -- "rules", "statistical", "deep"
    check (phase in ('rules', 'statistical', 'deep')),
  storage_path text,                          -- path in Supabase Storage bucket
  metrics jsonb not null default '{}',        -- evaluation metrics
  config jsonb not null default '{}',         -- training configuration
  dataset_version text,                       -- which dataset version was used
  is_active boolean not null default false,   -- currently deployed model
  created_at timestamptz not null default now(),

  -- Only one active model per name
  unique(name, version)
);

alter table ml_models enable row level security;

create policy "Service role manages ml models"
  on ml_models for all
  using (true)
  with check (true);

-- Allow admins to view ML models
create policy "Admins can view ml models"
  on ml_models for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create index idx_ml_models_active on ml_models(name, is_active) where is_active = true;
create index idx_ml_models_phase on ml_models(phase);

-- ML Training Runs — tracks experiment history
create table if not exists ml_training_runs (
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
  on ml_training_runs for all
  using (true)
  with check (true);

create policy "Admins can view training runs"
  on ml_training_runs for select using (
    exists (select 1 from profiles where id = auth.uid() and role = 'admin')
  );

create index idx_ml_training_runs_model on ml_training_runs(model_name, started_at desc);

-- Data Drift Snapshots — tracks feature distribution drift over time
create table if not exists ml_drift_snapshots (
  id uuid default uuid_generate_v4() primary key,
  reference_dataset_version text not null,
  current_dataset_version text not null,
  feature_drift jsonb not null default '{}',  -- { feature_name: { psi, ks_stat, drifted } }
  max_psi float,
  drifted_features integer default 0,
  total_features integer default 0,
  created_at timestamptz not null default now()
);

alter table ml_drift_snapshots enable row level security;

create policy "Service role manages drift snapshots"
  on ml_drift_snapshots for all
  using (true)
  with check (true);
