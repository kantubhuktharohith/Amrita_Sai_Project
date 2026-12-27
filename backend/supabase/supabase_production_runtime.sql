-- Production runtime state tables for 5,000+ concurrent users.
-- Replaces synchronous local JSON files (mock_interview_usage.json,
-- resume_analyzer_usage.json, viva_settings.json, viva_rotation.json).
-- Safe to run multiple times (idempotent).

-- 1. Weekly AI usage limits (mock interviews & resume analyzer)
create table if not exists public.ai_feature_usage (
  user_id text not null,
  feature text not null check (feature in ('mock_interview', 'resume_analyzer')),
  sessions_used integer not null default 0,
  calls_used integer not null default 0,
  reset_at timestamptz not null,
  last_file_name text,
  last_analyzed_at timestamptz,
  last_analysis jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, feature)
);

create index if not exists idx_ai_feature_usage_reset_at
  on public.ai_feature_usage (reset_at);

alter table public.ai_feature_usage enable row level security;
-- Service-role backend only: no anon/authenticated policies added intentionally.

-- 2. Viva session settings
create table if not exists public.viva_settings (
  id integer primary key default 1 check (id = 1),
  questions_per_student integer not null default 5,
  updated_at timestamptz not null default now()
);

insert into public.viva_settings (id, questions_per_student)
values (1, 5)
on conflict (id) do nothing;

alter table public.viva_settings enable row level security;

-- 3. Viva LRU non-repeating rotation state
create table if not exists public.viva_rotation (
  lab_key text not null,
  question_id text not null,
  last_served_at timestamptz not null default now(),
  primary key (lab_key, question_id)
);

create index if not exists idx_viva_rotation_lab_served
  on public.viva_rotation (lab_key, last_served_at asc);

alter table public.viva_rotation enable row level security;

-- 4. Helpful performance indexes for 5,000+ users
create index if not exists idx_profiles_email_lower
  on public.profiles (lower(email));

create index if not exists idx_academics_notes_status_created
  on public.academics_notes (status, created_at desc);

create index if not exists idx_resources_exam_papers_status_created
  on public.resources_exam_papers (status, created_at desc);
