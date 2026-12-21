-- =============================================================================
-- Dedicated Question Banks table for Supabase (CampusOrbit / Amrita Sai)
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New query
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.question_banks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 2026,
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'pdf',
  downloads INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_question_banks_department
  ON public.question_banks (department);

CREATE INDEX IF NOT EXISTS idx_question_banks_semester
  ON public.question_banks (semester);

CREATE INDEX IF NOT EXISTS idx_question_banks_status
  ON public.question_banks (status);

ALTER TABLE public.question_banks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view approved question banks" ON public.question_banks;
CREATE POLICY "Anyone can view approved question banks"
  ON public.question_banks FOR SELECT
  USING (status = 'approved' OR auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own question banks" ON public.question_banks;
CREATE POLICY "Users can insert their own question banks"
  ON public.question_banks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own question banks or admins" ON public.question_banks;
CREATE POLICY "Users can update own question banks or admins"
  ON public.question_banks FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can delete own question banks or admins" ON public.question_banks;
CREATE POLICY "Users can delete own question banks or admins"
  ON public.question_banks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_question_banks_updated_at ON public.question_banks;
CREATE TRIGGER update_question_banks_updated_at
  BEFORE UPDATE ON public.question_banks
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Reload PostgREST schema cache so the API immediately recognizes public.question_banks
NOTIFY pgrst, 'reload schema';
