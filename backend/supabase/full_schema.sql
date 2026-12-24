
-- 1. HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- 2. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT,
  department TEXT,
  year INTEGER,
  avatar_url TEXT,
  bio TEXT,
  github_url TEXT,
  linkedin_url TEXT,
  twitter_url TEXT,
  website_url TEXT,
  skills TEXT[],
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Profiles are viewable by everyone"
  ON public.profiles FOR SELECT USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Auto create or update profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, email, avatar_url, department, year)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(NEW.email, '@', 1)
    ),
    NEW.email,
    COALESCE(
      NEW.raw_user_meta_data->>'avatar_url',
      NEW.raw_user_meta_data->>'picture',
      ''
    ),
    NULLIF(NEW.raw_user_meta_data->>'department', ''),
    NULLIF(NEW.raw_user_meta_data->>'year', '')::integer
  )
  ON CONFLICT (user_id) DO UPDATE SET
    email = COALESCE(EXCLUDED.email, public.profiles.email),
    full_name = CASE 
      WHEN public.profiles.full_name = '' OR public.profiles.full_name IS NULL 
      THEN EXCLUDED.full_name 
      ELSE public.profiles.full_name 
    END,
    department = COALESCE(EXCLUDED.department, public.profiles.department),
    year = COALESCE(EXCLUDED.year, public.profiles.year),
    avatar_url = CASE 
      WHEN public.profiles.avatar_url = '' OR public.profiles.avatar_url IS NULL 
      THEN EXCLUDED.avatar_url 
      ELSE public.profiles.avatar_url 
    END;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 3. USER ROLES (ADMIN / MODERATOR / USER)
DO $$ BEGIN
  CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  UNIQUE (user_id, role)
);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 4. NOTES TABLE
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 1,
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'pdf',
  downloads INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved notes"
  ON public.notes FOR SELECT
  USING (status = 'approved' OR auth.uid() = user_id);

CREATE POLICY "Users can insert their own notes"
  ON public.notes FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own notes or admins"
  ON public.notes FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can delete own notes or admins"
  ON public.notes FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_notes_updated_at
  BEFORE UPDATE ON public.notes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 5. EXAM PAPERS TABLE
CREATE TABLE IF NOT EXISTS public.exam_papers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  subject TEXT NOT NULL,
  department TEXT NOT NULL,
  semester INTEGER NOT NULL,
  year INTEGER NOT NULL DEFAULT 1,
  exam_year INTEGER NOT NULL DEFAULT 2026,
  exam_type TEXT NOT NULL DEFAULT 'mid',
  description TEXT,
  file_url TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL DEFAULT 'pdf',
  downloads INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'approved',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.exam_papers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view approved exam papers"
  ON public.exam_papers FOR SELECT
  USING (status = 'approved' OR auth.uid() = user_id);

CREATE POLICY "Users can insert their own exam papers"
  ON public.exam_papers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own papers or admins"
  ON public.exam_papers FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))
  WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can delete own papers or admins"
  ON public.exam_papers FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER update_exam_papers_updated_at
  BEFORE UPDATE ON public.exam_papers
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 7. STUDENT ACTIVITY TABLE (Courses, Study Time, Mock Interviews, Note Downloads)
CREATE TABLE IF NOT EXISTS public.student_activity (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  course_progress JSONB NOT NULL DEFAULT '{}'::jsonb,
  interview_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  note_downloads JSONB NOT NULL DEFAULT '{"totalDownloads":0,"noteIds":[]}'::jsonb,
  daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  resume_draft JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.student_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view student activity" ON public.student_activity;
DROP POLICY IF EXISTS "Users can view own activity or admins" ON public.student_activity;
CREATE POLICY "Users can view own activity or admins"
  ON public.student_activity FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can insert their own activity" ON public.student_activity;
CREATE POLICY "Users can insert their own activity"
  ON public.student_activity FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own activity" ON public.student_activity;
CREATE POLICY "Users can update their own activity"
  ON public.student_activity FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP TRIGGER IF EXISTS update_student_activity_updated_at ON public.student_activity;
CREATE TRIGGER update_student_activity_updated_at
  BEFORE UPDATE ON public.student_activity
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ==========================================================
-- 8. COURSES, ROADMAPS, AND LIBRARY ITEMS
-- ==========================================================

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
DROP POLICY IF EXISTS "Anyone can view courses" ON public.courses;
CREATE POLICY "Anyone can view courses" ON public.courses FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users or admins can insert courses" ON public.courses;
DROP POLICY IF EXISTS "Admins can insert courses" ON public.courses;
CREATE POLICY "Admins can insert courses" ON public.courses FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can update courses" ON public.courses;
DROP POLICY IF EXISTS "Admins can update courses" ON public.courses;
CREATE POLICY "Admins can update courses" ON public.courses FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can delete courses" ON public.courses;
DROP POLICY IF EXISTS "Admins can delete courses" ON public.courses;
CREATE POLICY "Admins can delete courses" ON public.courses FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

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
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view roadmaps" ON public.roadmaps;
CREATE POLICY "Anyone can view roadmaps" ON public.roadmaps FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users or admins can insert roadmaps" ON public.roadmaps;
DROP POLICY IF EXISTS "Admins can insert roadmaps" ON public.roadmaps;
CREATE POLICY "Admins can insert roadmaps" ON public.roadmaps FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can update roadmaps" ON public.roadmaps;
DROP POLICY IF EXISTS "Admins can update roadmaps" ON public.roadmaps;
CREATE POLICY "Admins can update roadmaps" ON public.roadmaps FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can delete roadmaps" ON public.roadmaps;
DROP POLICY IF EXISTS "Admins can delete roadmaps" ON public.roadmaps;
CREATE POLICY "Admins can delete roadmaps" ON public.roadmaps FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE TABLE IF NOT EXISTS public.library_items (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  author TEXT,
  category TEXT DEFAULT 'General',
  department TEXT DEFAULT 'All Departments',
  resource_type TEXT NOT NULL DEFAULT 'book',
  url TEXT NOT NULL,
  cover_url TEXT,
  badge TEXT,
  description TEXT,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.library_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view library items" ON public.library_items;
CREATE POLICY "Anyone can view library items" ON public.library_items FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users or admins can insert library items" ON public.library_items;
DROP POLICY IF EXISTS "Admins can insert library items" ON public.library_items;
CREATE POLICY "Admins can insert library items" ON public.library_items FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can update library items" ON public.library_items;
DROP POLICY IF EXISTS "Admins can update library items" ON public.library_items;
CREATE POLICY "Admins can update library items" ON public.library_items FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can delete library items" ON public.library_items;
DROP POLICY IF EXISTS "Admins can delete library items" ON public.library_items;
CREATE POLICY "Admins can delete library items" ON public.library_items FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));


-- ============================================================
-- 10. STUDENT PERKS (Free AI tools & student email offers)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.student_perks (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  provider TEXT DEFAULT '',
  category TEXT NOT NULL DEFAULT 'ai',
  badge TEXT DEFAULT '',
  benefit TEXT DEFAULT '',
  how_to_claim TEXT DEFAULT '',
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE public.student_perks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Anyone can view student perks" ON public.student_perks;
CREATE POLICY "Anyone can view student perks" ON public.student_perks FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users or admins can insert student perks" ON public.student_perks;
DROP POLICY IF EXISTS "Admins can insert student perks" ON public.student_perks;
CREATE POLICY "Admins can insert student perks" ON public.student_perks FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can update student perks" ON public.student_perks;
DROP POLICY IF EXISTS "Admins can update student perks" ON public.student_perks;
CREATE POLICY "Admins can update student perks" ON public.student_perks FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "Authenticated users or admins can delete student perks" ON public.student_perks;
DROP POLICY IF EXISTS "Admins can delete student perks" ON public.student_perks;
CREATE POLICY "Admins can delete student perks" ON public.student_perks FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));


-- ============================================================
-- SUPABASE STORAGE BUCKETS & RLS POLICIES
-- ============================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('notes', 'notes', true, 52428800),
  ('exam-papers', 'exam-papers', true, 52428800),
  ('avatars', 'avatars', true, 10485760)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit;

DROP POLICY IF EXISTS "Public read access for study buckets" ON storage.objects;
CREATE POLICY "Public read access for study buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('notes', 'exam-papers', 'avatars'));

DROP POLICY IF EXISTS "Authenticated users can upload to own folder" ON storage.objects;
CREATE POLICY "Authenticated users can upload to own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('notes', 'exam-papers', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can update own storage objects" ON storage.objects;
CREATE POLICY "Users can update own storage objects"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id IN ('notes', 'exam-papers', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  )
  WITH CHECK (
    bucket_id IN ('notes', 'exam-papers', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can delete own storage objects" ON storage.objects;
CREATE POLICY "Users can delete own storage objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('notes', 'exam-papers', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- ============================================================
-- VISUAL REPRESENTATIONS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.visual_representations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.visual_representations ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Visual representations are viewable by everyone" ON public.visual_representations;
CREATE POLICY "Visual representations are viewable by everyone"
  ON public.visual_representations FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Admins can manage visual representations" ON public.visual_representations;
CREATE POLICY "Admins can manage visual representations"
  ON public.visual_representations FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ============================================================
-- STUDENTS DIRECTORY TABLE (email_id & password only)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.students (
  email_id TEXT PRIMARY KEY,
  password TEXT NOT NULL
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students directory viewable by everyone" ON public.students;
DROP POLICY IF EXISTS "Admins can manage students directory" ON public.students;
CREATE POLICY "Admins can manage students directory"
  ON public.students FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );

-- ============================================================
-- MOCK LAB VIVA QUESTION BANK (up to 50 admin-dumped questions)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.viva_questions (
  id TEXT PRIMARY KEY,
  branch TEXT NOT NULL DEFAULT 'General / All Branches',
  subject TEXT NOT NULL DEFAULT 'General Lab Viva',
  difficulty TEXT NOT NULL DEFAULT 'Basic',
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tip TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.viva_questions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Viva questions are viewable by everyone" ON public.viva_questions;
CREATE POLICY "Viva questions are viewable by everyone"
  ON public.viva_questions FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can manage viva questions" ON public.viva_questions;
CREATE POLICY "Admins can manage viva questions"
  ON public.viva_questions FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.user_roles ur
      WHERE ur.user_id = auth.uid() AND ur.role = 'admin'
    )
  );
