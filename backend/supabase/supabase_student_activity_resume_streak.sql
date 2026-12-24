

ALTER TABLE public.student_activity
  ADD COLUMN IF NOT EXISTS daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS resume_draft JSONB;

-- Reload PostgREST schema cache so the API immediately recognizes the new columns
NOTIFY pgrst, 'reload schema';
