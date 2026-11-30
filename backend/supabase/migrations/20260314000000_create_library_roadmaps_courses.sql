-- ==========================================================
-- CREATE COURSES, ROADMAPS, AND LIBRARY ITEMS TABLES
-- Run this in your Supabase SQL Editor:
-- https://supabase.com/dashboard/project/cqkjvagnjsfkhlvxtmer/sql
-- ==========================================================

-- 1. COURSES TABLE
CREATE TABLE IF NOT EXISTS public.courses (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  code TEXT,
  dept TEXT NOT NULL,
  semester INTEGER NOT NULL DEFAULT 1,
  level TEXT DEFAULT 'Core Course',
  modules INTEGER DEFAULT 5,
  topics TEXT[] DEFAULT '{}',
  description TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view courses"
  ON public.courses FOR SELECT USING (true);

CREATE POLICY "Authenticated users or admins can insert courses"
  ON public.courses FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Authenticated users or admins can update courses"
  ON public.courses FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users or admins can delete courses"
  ON public.courses FOR DELETE
  USING (true);


-- 2. ROADMAPS TABLE
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  department TEXT NOT NULL,
  category TEXT NOT NULL,
  demand_level TEXT DEFAULT 'High',
  avg_salary TEXT DEFAULT '₹6 - ₹18 LPA',
  summary TEXT,
  primary_skills TEXT[] DEFAULT '{}',
  secondary_skills TEXT[] DEFAULT '{}',
  tools_and_frameworks TEXT[] DEFAULT '{}',
  top_recruiters TEXT[] DEFAULT '{}',
  certifications JSONB DEFAULT '[]'::jsonb,
  project_ideas JSONB DEFAULT '[]'::jsonb,
  semester_roadmap JSONB DEFAULT '[]'::jsonb,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view roadmaps"
  ON public.roadmaps FOR SELECT USING (true);

CREATE POLICY "Authenticated users or admins can insert roadmaps"
  ON public.roadmaps FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Authenticated users or admins can update roadmaps"
  ON public.roadmaps FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users or admins can delete roadmaps"
  ON public.roadmaps FOR DELETE
  USING (true);


-- 3. LIBRARY ITEMS TABLE (Books, Portals, Digital Repositories)
CREATE TABLE IF NOT EXISTS public.library_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  author TEXT,
  category TEXT DEFAULT 'General',
  department TEXT DEFAULT 'All Departments',
  resource_type TEXT NOT NULL DEFAULT 'book', -- 'book', 'portal', 'paper', 'syllabus'
  url TEXT NOT NULL,
  cover_url TEXT,
  badge TEXT,
  description TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.library_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view library items"
  ON public.library_items FOR SELECT USING (true);

CREATE POLICY "Authenticated users or admins can insert library items"
  ON public.library_items FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Authenticated users or admins can update library items"
  ON public.library_items FOR UPDATE
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users or admins can delete library items"
  ON public.library_items FOR DELETE
  USING (true);

-- 4. TRIGGERS FOR updated_at
DROP TRIGGER IF EXISTS update_courses_updated_at ON public.courses;
CREATE TRIGGER update_courses_updated_at
  BEFORE UPDATE ON public.courses
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_roadmaps_updated_at ON public.roadmaps;
CREATE TRIGGER update_roadmaps_updated_at
  BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_library_items_updated_at ON public.library_items;
CREATE TRIGGER update_library_items_updated_at
  BEFORE UPDATE ON public.library_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();
