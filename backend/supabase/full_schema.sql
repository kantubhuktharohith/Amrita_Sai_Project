CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 1. Helper Functions
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- 1B. Legacy Table Renames (no-op on fresh databases)
BEGIN;

ALTER TABLE IF EXISTS public.notes RENAME TO academics_notes;
ALTER TABLE IF EXISTS public.exam_papers RENAME TO resources_exam_papers;
ALTER TABLE IF EXISTS public.courses RENAME TO free_courses;
ALTER TABLE IF EXISTS public.roadmaps RENAME TO course_roadmaps;
ALTER TABLE IF EXISTS public.library_items RENAME TO technical_bodies;
ALTER TABLE IF EXISTS public.visual_representations RENAME TO visual_represent;
ALTER TABLE IF EXISTS public.viva_questions RENAME TO mock_viva;

COMMIT;

-- 2. Profiles Table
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
  auth_provider TEXT NOT NULL DEFAULT 'email',
  last_login_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Safe migration for existing databases
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS auth_provider TEXT NOT NULL DEFAULT 'email',
  ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMP WITH TIME ZONE;

CREATE INDEX IF NOT EXISTS idx_profiles_email_lower
  ON public.profiles (lower(email));

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile or admins" ON public.profiles;
CREATE POLICY "Users can view own profile or admins"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Auto create or update profile on user signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (
    user_id,
    full_name,
    email,
    avatar_url,
    department,
    year,
    auth_provider,
    last_login_at
  )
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
    NULLIF(NEW.raw_user_meta_data->>'year', '')::integer,
    COALESCE(NEW.raw_app_meta_data->>'provider', 'email'),
    now()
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
    END,
    auth_provider = COALESCE(EXCLUDED.auth_provider, public.profiles.auth_provider),
    last_login_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- 3. User Roles (admin / moderator / user)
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

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 4. Academics Notes Table (formerly public.notes)
CREATE TABLE IF NOT EXISTS public.academics_notes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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

CREATE INDEX IF NOT EXISTS idx_academics_notes_status_created
  ON public.academics_notes (status, created_at desc);

ALTER TABLE public.academics_notes ENABLE ROW LEVEL SECURITY;

-- 5. Resources Exam Papers Table (formerly public.exam_papers)
CREATE TABLE IF NOT EXISTS public.resources_exam_papers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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

CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_created
  ON public.resources_exam_papers (status, created_at desc);

ALTER TABLE public.resources_exam_papers ENABLE ROW LEVEL SECURITY;

-- 6. Question Banks Table
CREATE TABLE IF NOT EXISTS public.question_banks (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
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

-- 7. Student Activity Table (courses, study time, interviews, downloads)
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

-- Ensure columns exist on older student_activity tables
ALTER TABLE public.student_activity
  ADD COLUMN IF NOT EXISTS daily_activity JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS resume_draft JSONB;

ALTER TABLE public.student_activity ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view student activity" ON public.student_activity;
DROP POLICY IF EXISTS "Users can view own activity or admins" ON public.student_activity;
CREATE POLICY "Users can view own activity or admins"
  ON public.student_activity FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Users can update their own activity" ON public.student_activity;
CREATE POLICY "Users can update their own activity"
  ON public.student_activity FOR UPDATE TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 8. Free Courses, Course Roadmaps & Technical Bodies
CREATE TABLE IF NOT EXISTS public.free_courses (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  code TEXT,
  dept TEXT NOT NULL,
  semester INTEGER NOT NULL DEFAULT 1,
  level TEXT DEFAULT 'Core Course',
  modules INTEGER DEFAULT 5,
  topics TEXT[] DEFAULT '{}',
  description TEXT,
  youtube_url TEXT DEFAULT '',
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.free_courses
  ADD COLUMN IF NOT EXISTS youtube_url TEXT DEFAULT '';

ALTER TABLE public.free_courses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users or admins can insert courses" ON public.free_courses;
DROP POLICY IF EXISTS "Authenticated users or admins can update courses" ON public.free_courses;
DROP POLICY IF EXISTS "Authenticated users or admins can delete courses" ON public.free_courses;

CREATE TABLE IF NOT EXISTS public.course_roadmaps (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
  title TEXT NOT NULL,
  department TEXT NOT NULL DEFAULT 'All Departments',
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
  roadmap_steps JSONB DEFAULT '[]'::jsonb,
  recommended_courses JSONB DEFAULT '[]'::jsonb,
  file_url TEXT,
  file_name TEXT,
  file_type TEXT,
  file_size INTEGER,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.course_roadmaps
  ADD COLUMN IF NOT EXISTS department TEXT NOT NULL DEFAULT 'All Departments';

ALTER TABLE public.course_roadmaps
  ALTER COLUMN department SET DEFAULT 'All Departments';

ALTER TABLE public.course_roadmaps
  ADD COLUMN IF NOT EXISTS roadmap_steps JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS recommended_courses JSONB DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS file_url TEXT,
  ADD COLUMN IF NOT EXISTS file_name TEXT,
  ADD COLUMN IF NOT EXISTS file_type TEXT,
  ADD COLUMN IF NOT EXISTS file_size INTEGER;

ALTER TABLE public.course_roadmaps ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users or admins can insert roadmaps" ON public.course_roadmaps;
DROP POLICY IF EXISTS "Authenticated users or admins can update roadmaps" ON public.course_roadmaps;
DROP POLICY IF EXISTS "Authenticated users or admins can delete roadmaps" ON public.course_roadmaps;

CREATE TABLE IF NOT EXISTS public.technical_bodies (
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

ALTER TABLE public.technical_bodies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Authenticated users or admins can insert library items" ON public.technical_bodies;
DROP POLICY IF EXISTS "Authenticated users or admins can update library items" ON public.technical_bodies;
DROP POLICY IF EXISTS "Authenticated users or admins can delete library items" ON public.technical_bodies;

-- 9. Campus Updates Table
CREATE TABLE IF NOT EXISTS public.campus_updates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('exam_schedule', 'upcoming_event')),
  title TEXT NOT NULL,
  details TEXT,
  display_date TEXT,
  link_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campus_updates_category
  ON public.campus_updates (category);

CREATE INDEX IF NOT EXISTS idx_campus_updates_is_active
  ON public.campus_updates (is_active);

CREATE INDEX IF NOT EXISTS idx_campus_updates_created_at
  ON public.campus_updates (created_at DESC);

ALTER TABLE public.campus_updates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can view active campus updates" ON public.campus_updates;
CREATE POLICY "Anyone can view active campus updates"
  ON public.campus_updates FOR SELECT
  USING (is_active = true OR public.has_role(auth.uid(), 'admin'));

-- Sample seed data (only inserted if table is empty)
INSERT INTO public.campus_updates (category, title, details, display_date, is_active)
SELECT * FROM (
  VALUES
    (
      'exam_schedule',
      'B.Tech Mid-1 Examinations Timetable Released',
      'Check department notice boards for room allotments.',
      'Jan 18, 2027',
      true
    ),
    (
      'exam_schedule',
      'Lab External Practical Exams Schedule',
      'CSE, ECE & EEE batches begin from morning 9:30 AM.',
      'Feb 02, 2027',
      true
    ),
    (
      'exam_schedule',
      'Supplementary Exam Fee Last Date',
      'Submit forms online without late fee before 5:00 PM.',
      'Feb 10, 2027',
      true
    ),
    (
      'upcoming_event',
      'Annual Tech Fest — HackAmrita 2027',
      '24-hour coding hackathon with cash prizes & certificates.',
      'Jan 28, 2027',
      true
    ),
    (
      'upcoming_event',
      'Campus Placement Drive: Software Engineer Roles',
      'Final year students register on the T&P portal.',
      'Feb 05, 2027',
      true
    ),
    (
      'upcoming_event',
      'AI & Cloud Computing Hands-on Workshop',
      'Main Auditorium • Open to all engineering branches.',
      'Feb 14, 2027',
      true
    )
) AS seed(category, title, details, display_date, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.campus_updates LIMIT 1);

-- 10. Student Perks Table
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
DROP POLICY IF EXISTS "Authenticated users or admins can insert student perks" ON public.student_perks;
DROP POLICY IF EXISTS "Authenticated users or admins can update student perks" ON public.student_perks;
DROP POLICY IF EXISTS "Authenticated users or admins can delete student perks" ON public.student_perks;

-- 11. Visual Represent Table (formerly public.visual_representations)
CREATE TABLE IF NOT EXISTS public.visual_represent (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.visual_represent ENABLE ROW LEVEL SECURITY;

-- 12. Removed unused Students Directory table
DROP TABLE IF EXISTS public.students;

-- 13. Mock Viva Question Bank (formerly public.viva_questions)
CREATE TABLE IF NOT EXISTS public.mock_viva (
  id TEXT PRIMARY KEY,
  branch TEXT NOT NULL DEFAULT 'General / All Branches',
  subject TEXT NOT NULL DEFAULT 'General Lab Viva',
  year TEXT NOT NULL DEFAULT 'All',
  semester TEXT NOT NULL DEFAULT 'All',
  question TEXT NOT NULL,
  answer TEXT NOT NULL,
  tip TEXT DEFAULT '',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.mock_viva
  DROP COLUMN IF EXISTS difficulty;

ALTER TABLE public.mock_viva
  ADD COLUMN IF NOT EXISTS year TEXT NOT NULL DEFAULT 'All',
  ADD COLUMN IF NOT EXISTS semester TEXT NOT NULL DEFAULT 'All';

ALTER TABLE public.mock_viva ENABLE ROW LEVEL SECURITY;

-- 14. Admin Accounts & verify_admin_login RPC
CREATE TABLE IF NOT EXISTS public.admin_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id text UNIQUE,
  email text UNIQUE NOT NULL,
  password_hash text NOT NULL,
  full_name text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  last_login_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_accounts_email_lower
  ON public.admin_accounts (lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_accounts_admin_id_lower
  ON public.admin_accounts (lower(admin_id))
  WHERE admin_id IS NOT NULL;

ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_accounts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_accounts TO service_role;

CREATE OR REPLACE FUNCTION public.verify_admin_login(
  p_identifier text,
  p_password text
)
RETURNS TABLE (
  id uuid,
  admin_id text,
  email text,
  full_name text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin public.admin_accounts%ROWTYPE;
BEGIN
  IF p_identifier IS NULL OR p_password IS NULL THEN
    RETURN;
  END IF;

  SELECT *
  INTO v_admin
  FROM public.admin_accounts a
  WHERE a.is_active = true
    AND (
      lower(a.email) = lower(trim(p_identifier))
      OR (a.admin_id IS NOT NULL AND lower(a.admin_id) = lower(trim(p_identifier)))
    )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_admin.password_hash = extensions.crypt(p_password, v_admin.password_hash) THEN
    UPDATE public.admin_accounts
    SET last_login_at = now()
    WHERE public.admin_accounts.id = v_admin.id;

    RETURN QUERY SELECT v_admin.id, v_admin.admin_id, v_admin.email, v_admin.full_name;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_admin_login(text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_admin_login(text, text) TO service_role;

-- 15. College Books & Library Management
CREATE TABLE IF NOT EXISTS public.college_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  s_no INTEGER,
  accession_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT,
  department TEXT,
  total_copies INTEGER NOT NULL DEFAULT 1,
  available_copies INTEGER NOT NULL DEFAULT 1,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Ensure copy-count columns exist on older college_books tables
ALTER TABLE public.college_books
  ADD COLUMN IF NOT EXISTS total_copies INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS available_copies INTEGER NOT NULL DEFAULT 1;

-- Keep available_copies non-negative and <= total_copies for existing rows
UPDATE public.college_books
SET
  total_copies = GREATEST(COALESCE(total_copies, 1), 1),
  available_copies = GREATEST(LEAST(COALESCE(available_copies, 1), GREATEST(COALESCE(total_copies, 1), 1)), 0)
WHERE total_copies IS NULL OR available_copies IS NULL OR total_copies < 1 OR available_copies < 0;

CREATE INDEX IF NOT EXISTS idx_college_books_title
  ON public.college_books (LOWER(title));

CREATE INDEX IF NOT EXISTS idx_college_books_author
  ON public.college_books (LOWER(author));

CREATE INDEX IF NOT EXISTS idx_college_books_department
  ON public.college_books (LOWER(department));

CREATE INDEX IF NOT EXISTS idx_college_books_accession
  ON public.college_books (accession_number);

ALTER TABLE public.college_books ENABLE ROW LEVEL SECURITY;

-- Library Admin accounts table (separate from main admin_accounts)
CREATE TABLE IF NOT EXISTS public.library_admin_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id TEXT UNIQUE,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL DEFAULT 'Library Admin',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_login_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_library_admin_accounts_email_lower
  ON public.library_admin_accounts (LOWER(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_library_admin_accounts_admin_id_lower
  ON public.library_admin_accounts (LOWER(admin_id))
  WHERE admin_id IS NOT NULL;

ALTER TABLE public.library_admin_accounts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.library_admin_accounts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.library_admin_accounts TO service_role;

CREATE OR REPLACE FUNCTION public.verify_library_admin_login(
  p_identifier TEXT,
  p_password TEXT
)
RETURNS TABLE (
  id UUID,
  admin_id TEXT,
  email TEXT,
  full_name TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_admin public.library_admin_accounts%ROWTYPE;
BEGIN
  IF p_identifier IS NULL OR p_password IS NULL THEN
    RETURN;
  END IF;

  SELECT *
  INTO v_admin
  FROM public.library_admin_accounts a
  WHERE a.is_active = true
    AND (
      LOWER(a.email) = LOWER(TRIM(p_identifier))
      OR (a.admin_id IS NOT NULL AND LOWER(a.admin_id) = LOWER(TRIM(p_identifier)))
    )
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN;
  END IF;

  IF v_admin.password_hash = extensions.crypt(p_password, v_admin.password_hash) THEN
    UPDATE public.library_admin_accounts
    SET last_login_at = now()
    WHERE public.library_admin_accounts.id = v_admin.id;

    RETURN QUERY SELECT v_admin.id, v_admin.admin_id, v_admin.email, v_admin.full_name;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.verify_library_admin_login(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.verify_library_admin_login(TEXT, TEXT) TO service_role;

-- Book Requests / Pickup Reservations table
CREATE TABLE IF NOT EXISTS public.book_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pickup_code TEXT NOT NULL UNIQUE,
  book_id UUID NOT NULL REFERENCES public.college_books(id) ON DELETE CASCADE,
  accession_number TEXT NOT NULL,
  book_title TEXT NOT NULL,
  book_author TEXT,
  book_department TEXT,
  user_id TEXT NOT NULL,
  student_name TEXT,
  student_email TEXT,
  student_department TEXT,
  roll_number TEXT,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'ready', 'collected', 'returned', 'rejected', 'cancelled')),
  pickup_date DATE NOT NULL,
  student_note TEXT,
  admin_note TEXT,
  due_date DATE,
  requested_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at TIMESTAMPTZ,
  collected_at TIMESTAMPTZ,
  returned_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_book_requests_user_id
  ON public.book_requests (user_id);

CREATE INDEX IF NOT EXISTS idx_book_requests_status
  ON public.book_requests (status);

CREATE INDEX IF NOT EXISTS idx_book_requests_pickup_date
  ON public.book_requests (pickup_date);

CREATE INDEX IF NOT EXISTS idx_book_requests_book_id
  ON public.book_requests (book_id);

CREATE INDEX IF NOT EXISTS idx_book_requests_pickup_code
  ON public.book_requests (pickup_code);

ALTER TABLE public.book_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.book_requests FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.book_requests TO service_role;

-- Example Library Admin insert: INSERT INTO public.library_admin_accounts (admin_id, email, password_hash, full_name) VALUES ('LIB001', 'librarian@amritasai.org.in', extensions.crypt('ChangeThisStrongPassword!', extensions.gen_salt('bf')), 'Head Librarian');

-- 16. Production Runtime State Tables (5,000+ concurrent users)

-- AI usage limits (yearly mock interviews & weekly resume analyzer)
CREATE TABLE IF NOT EXISTS public.ai_feature_usage (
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

CREATE INDEX IF NOT EXISTS idx_ai_feature_usage_reset_at
  ON public.ai_feature_usage (reset_at);

ALTER TABLE public.ai_feature_usage ENABLE ROW LEVEL SECURITY;
-- Service-role backend only: no anon/authenticated policies added intentionally.

-- Global & year-wise AI access settings (singleton row id = 1, service-role backend only)
CREATE TABLE IF NOT EXISTS public.ai_settings (
  id integer primary key default 1 check (id = 1),
  global_ai_enabled boolean not null default true,
  year_ai_enabled jsonb not null default '{"1":true,"2":true,"3":true,"4":true}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Safe migration for existing databases
ALTER TABLE public.ai_settings
  ADD COLUMN IF NOT EXISTS year_ai_enabled jsonb not null default '{"1":true,"2":true,"3":true,"4":true}'::jsonb;

INSERT INTO public.ai_settings (id, global_ai_enabled, year_ai_enabled)
VALUES (1, true, '{"1":true,"2":true,"3":true,"4":true}'::jsonb)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
-- Service-role backend only: no anon/authenticated policies added intentionally.

-- Per-user AI access override (service-role backend only)
CREATE TABLE IF NOT EXISTS public.user_ai_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  ai_enabled boolean not null default true,
  updated_at timestamptz not null default now()
);

ALTER TABLE public.user_ai_access ENABLE ROW LEVEL SECURITY;
-- Service-role backend only: no anon/authenticated policies added intentionally.

-- Viva session settings
CREATE TABLE IF NOT EXISTS public.viva_settings (
  id integer primary key default 1 check (id = 1),
  questions_per_student integer not null default 5,
  updated_at timestamptz not null default now()
);

INSERT INTO public.viva_settings (id, questions_per_student)
VALUES (1, 5)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.viva_settings ENABLE ROW LEVEL SECURITY;

-- Viva LRU non-repeating rotation state
CREATE TABLE IF NOT EXISTS public.viva_rotation (
  lab_key text not null,
  question_id text not null,
  last_served_at timestamptz not null default now(),
  primary key (lab_key, question_id)
);

CREATE INDEX IF NOT EXISTS idx_viva_rotation_lab_served
  ON public.viva_rotation (lab_key, last_served_at asc);

ALTER TABLE public.viva_rotation ENABLE ROW LEVEL SECURITY;

-- Notes Google Drive links settings (singleton row id = 1)
CREATE TABLE IF NOT EXISTS public.notes_drive_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  drive_url TEXT NOT NULL DEFAULT '',
  year_links JSONB NOT NULL DEFAULT '{"year1":{"sem1":"","sem2":""},"year2":"","year3":"","year4":""}'::jsonb,
  branch_links JSONB NOT NULL DEFAULT '{"year2":{},"year3":{},"year4":{}}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.notes_drive_settings (id, drive_url, year_links, branch_links)
VALUES (
  1,
  '',
  '{"year1":{"sem1":"","sem2":""},"year2":"","year3":"","year4":""}'::jsonb,
  '{"year2":{},"year3":{},"year4":{}}'::jsonb
)
ON CONFLICT (id) DO NOTHING;

-- Ensure column default and migrate legacy string year1 to { sem1, sem2 }
ALTER TABLE public.notes_drive_settings
  ALTER COLUMN year_links
  SET DEFAULT '{"year1":{"sem1":"","sem2":""},"year2":"","year3":"","year4":""}'::jsonb;

UPDATE public.notes_drive_settings
SET
  year_links = jsonb_set(
    year_links,
    '{year1}',
    jsonb_build_object(
      'sem1', COALESCE(year_links->>'year1', ''),
      'sem2', ''
    )
  ),
  updated_at = now()
WHERE id = 1
  AND jsonb_typeof(year_links->'year1') = 'string';

ALTER TABLE public.notes_drive_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can manage drive settings" ON public.notes_drive_settings;
CREATE POLICY "Admins can manage drive settings"
  ON public.notes_drive_settings FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 16B. Atomic Library & Portal Stats RPCs

CREATE OR REPLACE FUNCTION public.create_book_request_atomic(
  p_pickup_code TEXT,
  p_book_id UUID,
  p_user_id TEXT,
  p_student_name TEXT,
  p_student_email TEXT,
  p_student_department TEXT,
  p_roll_number TEXT,
  p_pickup_date DATE,
  p_student_note TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_book public.college_books%ROWTYPE;
  v_existing_code TEXT;
  v_created public.book_requests%ROWTYPE;
BEGIN
  SELECT *
  INTO v_book
  FROM public.college_books
  WHERE id = p_book_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error_code', 'NOT_FOUND');
  END IF;

  SELECT pickup_code
  INTO v_existing_code
  FROM public.book_requests
  WHERE book_id = p_book_id
    AND user_id = p_user_id
    AND status IN ('pending', 'ready', 'collected')
  LIMIT 1;

  IF FOUND THEN
    RETURN jsonb_build_object('error_code', 'DUPLICATE', 'pickup_code', v_existing_code);
  END IF;

  IF COALESCE(v_book.available_copies, 0) <= 0 THEN
    RETURN jsonb_build_object('error_code', 'OUT_OF_STOCK');
  END IF;

  UPDATE public.college_books
  SET available_copies = GREATEST(COALESCE(available_copies, 1) - 1, 0)
  WHERE id = p_book_id;

  INSERT INTO public.book_requests (
    pickup_code,
    book_id,
    accession_number,
    book_title,
    book_author,
    book_department,
    user_id,
    student_name,
    student_email,
    student_department,
    roll_number,
    status,
    pickup_date,
    student_note
  )
  VALUES (
    p_pickup_code,
    v_book.id,
    v_book.accession_number,
    v_book.title,
    v_book.author,
    v_book.department,
    p_user_id,
    p_student_name,
    p_student_email,
    p_student_department,
    p_roll_number,
    'pending',
    p_pickup_date,
    p_student_note
  )
  RETURNING * INTO v_created;

  RETURN jsonb_build_object('data', to_jsonb(v_created));
END;
$$;

REVOKE ALL ON FUNCTION public.create_book_request_atomic(TEXT, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_book_request_atomic(TEXT, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, DATE, TEXT) TO service_role;

CREATE OR REPLACE FUNCTION public.restore_book_copy_atomic(p_book_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.college_books
  SET available_copies = LEAST(COALESCE(available_copies, 0) + 1, GREATEST(COALESCE(total_copies, 1), 1))
  WHERE id = p_book_id;
END;
$$;

REVOKE ALL ON FUNCTION public.restore_book_copy_atomic(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.restore_book_copy_atomic(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.get_portal_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'totalNotes', (SELECT COUNT(*) FROM public.academics_notes WHERE status = 'approved'),
    'totalExamPapers', (SELECT COUNT(*) FROM public.resources_exam_papers WHERE status = 'approved'),
    'totalDownloads',
      COALESCE((SELECT SUM(downloads) FROM public.academics_notes WHERE status = 'approved'), 0)
      + COALESCE((SELECT SUM(downloads) FROM public.resources_exam_papers WHERE status = 'approved'), 0)
  );
$$;

GRANT EXECUTE ON FUNCTION public.get_portal_stats() TO anon, authenticated, service_role;

-- 17. Supabase Storage Buckets & RLS Policies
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

-- 18. Reload PostgREST Schema Cache
NOTIFY pgrst, 'reload schema';

-- Shared policies and triggers (generated in loops)
DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.free_courses', 'Anyone can view courses'),
    ('public.course_roadmaps', 'Anyone can view roadmaps'),
    ('public.technical_bodies', 'Anyone can view library items'),
    ('public.student_perks', 'Anyone can view student perks'),
    ('public.visual_represent', 'Visual representations are viewable by everyone'),
    ('public.mock_viva', 'Viva questions are viewable by everyone'),
    ('public.college_books', 'Allow read access to college_books'),
    ('public.notes_drive_settings', 'Drive settings viewable by everyone')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR SELECT USING (true)$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.profiles', 'Users can insert their own profile'),
    ('public.academics_notes', 'Users can insert their own notes'),
    ('public.resources_exam_papers', 'Users can insert their own exam papers'),
    ('public.question_banks', 'Users can insert their own question banks'),
    ('public.student_activity', 'Users can insert their own activity')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id)$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.profiles', 'update_profiles_updated_at'),
    ('public.academics_notes', 'update_notes_updated_at'),
    ('public.resources_exam_papers', 'update_exam_papers_updated_at'),
    ('public.question_banks', 'update_question_banks_updated_at'),
    ('public.student_activity', 'update_student_activity_updated_at'),
    ('public.campus_updates', 'update_campus_updates_updated_at')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE TRIGGER %I BEFORE UPDATE ON %s FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column()$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.academics_notes', 'Anyone can view approved notes'),
    ('public.resources_exam_papers', 'Anyone can view approved exam papers'),
    ('public.question_banks', 'Anyone can view approved question banks')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR SELECT USING (status = 'approved' OR auth.uid() = user_id)$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.academics_notes', 'Users can update own notes or admins'),
    ('public.resources_exam_papers', 'Users can update own papers or admins'),
    ('public.question_banks', 'Users can update own question banks or admins')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR UPDATE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin')) WITH CHECK (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.academics_notes', 'Users can delete own notes or admins'),
    ('public.resources_exam_papers', 'Users can delete own papers or admins'),
    ('public.question_banks', 'Users can delete own question banks or admins')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR DELETE TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'))$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.free_courses', 'Admins can insert courses'),
    ('public.course_roadmaps', 'Admins can insert roadmaps'),
    ('public.technical_bodies', 'Admins can insert library items'),
    ('public.campus_updates', 'Admins can insert campus updates'),
    ('public.student_perks', 'Admins can insert student perks')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'))$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.free_courses', 'Admins can update courses'),
    ('public.course_roadmaps', 'Admins can update roadmaps'),
    ('public.technical_bodies', 'Admins can update library items'),
    ('public.campus_updates', 'Admins can update campus updates'),
    ('public.student_perks', 'Admins can update student perks')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'))$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.free_courses', 'Admins can delete courses'),
    ('public.course_roadmaps', 'Admins can delete roadmaps'),
    ('public.technical_bodies', 'Admins can delete library items'),
    ('public.campus_updates', 'Admins can delete campus updates'),
    ('public.student_perks', 'Admins can delete student perks')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'))$q$, r.obj, r.tbl);
  END LOOP;
END $do$;

DO $do$
DECLARE r record;
BEGIN
  FOR r IN SELECT * FROM (VALUES
    ('public.visual_represent', 'Admins can manage visual representations'),
    ('public.mock_viva', 'Admins can manage viva questions')
  ) AS v(tbl, obj)
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %s', r.obj, r.tbl);
    EXECUTE format($q$CREATE POLICY %I ON %s FOR ALL USING ( EXISTS ( SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin' ) ) WITH CHECK ( EXISTS ( SELECT 1 FROM public.user_roles ur WHERE ur.user_id = auth.uid() AND ur.role = 'admin' ) )$q$, r.obj, r.tbl);
  END LOOP;
END $do$;


-- 19. Performance Indexes (filtered, joined, and sorted columns)
CREATE INDEX IF NOT EXISTS idx_profiles_department
  ON public.profiles (department);
CREATE INDEX IF NOT EXISTS idx_profiles_year
  ON public.profiles (year);
CREATE INDEX IF NOT EXISTS idx_profiles_updated_at
  ON public.profiles (updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_profiles_created_at
  ON public.profiles (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_academics_notes_user_id
  ON public.academics_notes (user_id);
CREATE INDEX IF NOT EXISTS idx_academics_notes_status_downloads
  ON public.academics_notes (status, downloads DESC);
CREATE INDEX IF NOT EXISTS idx_academics_notes_status_dept_sem
  ON public.academics_notes (status, department, semester);

CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_user_id
  ON public.resources_exam_papers (user_id);
CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_year
  ON public.resources_exam_papers (status, year DESC);
CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_downloads
  ON public.resources_exam_papers (status, downloads DESC);
CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_dept_sem_type
  ON public.resources_exam_papers (status, department, semester, exam_type);

CREATE INDEX IF NOT EXISTS idx_question_banks_status_created
  ON public.question_banks (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_question_banks_year
  ON public.question_banks (year);
CREATE INDEX IF NOT EXISTS idx_question_banks_user_id
  ON public.question_banks (user_id);

CREATE INDEX IF NOT EXISTS idx_free_courses_created_at
  ON public.free_courses (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_free_courses_dept
  ON public.free_courses (dept);

CREATE INDEX IF NOT EXISTS idx_course_roadmaps_created_at
  ON public.course_roadmaps (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_course_roadmaps_category
  ON public.course_roadmaps (category);
CREATE INDEX IF NOT EXISTS idx_course_roadmaps_department
  ON public.course_roadmaps (department);

CREATE INDEX IF NOT EXISTS idx_technical_bodies_created_at
  ON public.technical_bodies (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_technical_bodies_resource_type
  ON public.technical_bodies (resource_type);
CREATE INDEX IF NOT EXISTS idx_technical_bodies_department
  ON public.technical_bodies (department);

CREATE INDEX IF NOT EXISTS idx_student_perks_created_at
  ON public.student_perks (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_visual_represent_created_at
  ON public.visual_represent (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mock_viva_branch_subject
  ON public.mock_viva (branch, subject);
CREATE INDEX IF NOT EXISTS idx_mock_viva_created_at
  ON public.mock_viva (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_campus_updates_active_created
  ON public.campus_updates (is_active, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_college_books_sno_accession
  ON public.college_books (s_no ASC NULLS LAST, accession_number ASC);

CREATE INDEX IF NOT EXISTS idx_book_requests_requested_at
  ON public.book_requests (requested_at DESC);
CREATE INDEX IF NOT EXISTS idx_book_requests_status_due_date
  ON public.book_requests (status, due_date);


-- 20. Ensure resource user_id FKs use ON DELETE SET NULL (idempotent migration)
DO $$
DECLARE
  v_table TEXT;
  v_constraint TEXT;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'academics_notes',
    'resources_exam_papers',
    'question_banks'
  ]
  LOOP
    IF to_regclass(format('public.%I', v_table)) IS NULL THEN
      CONTINUE;
    END IF;

    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN user_id DROP NOT NULL', v_table);

    FOR v_constraint IN
      SELECT c.conname
      FROM pg_constraint c
      JOIN pg_attribute a
        ON a.attrelid = c.conrelid
       AND a.attnum = ANY(c.conkey)
      WHERE c.conrelid = to_regclass(format('public.%I', v_table))
        AND c.contype = 'f'
        AND a.attname = 'user_id'
    LOOP
      EXECUTE format('ALTER TABLE public.%I DROP CONSTRAINT IF EXISTS %I', v_table, v_constraint);
    END LOOP;

    EXECUTE format(
      'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL',
      v_table,
      v_table || '_user_id_fkey'
    );
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
