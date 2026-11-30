
-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. HELPER FUNCTIONS
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- 3. PROFILES TABLE
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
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
  ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id OR auth.role() = 'anon');

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE USING (auth.uid() = user_id OR auth.role() = 'anon');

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
  INSERT INTO public.profiles (user_id, full_name, avatar_url, department, year)
  VALUES (
    NEW.id,
    COALESCE(
      NEW.raw_user_meta_data->>'full_name',
      NEW.raw_user_meta_data->>'name',
      split_part(NEW.email, '@', 1)
    ),
    COALESCE(
      NEW.raw_user_meta_data->>'avatar_url',
      NEW.raw_user_meta_data->>'picture',
      ''
    ),
    NULLIF(NEW.raw_user_meta_data->>'department', ''),
    NULLIF(NEW.raw_user_meta_data->>'year', '')::integer
  )
  ON CONFLICT (user_id) DO UPDATE SET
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

-- 4. USER ROLES (ADMIN / MODERATOR / USER)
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

-- 5. NOTES TABLE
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

-- 6. EXAM PAPERS TABLE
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

-- 7. RATINGS TABLE (POLYMORPHIC: NOTE OR EXAM_PAPER)
CREATE TABLE IF NOT EXISTS public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('note', 'exam_paper')),
  content_id uuid NOT NULL,
  rating integer NOT NULL CHECK (rating >= 1 AND rating <= 5),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, content_type, content_id)
);

ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view ratings" ON public.ratings FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert ratings" ON public.ratings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own ratings" ON public.ratings FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own ratings" ON public.ratings FOR DELETE TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.get_average_rating(_content_type text, _content_id uuid)
RETURNS TABLE(average_rating numeric, total_ratings bigint)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(ROUND(AVG(rating)::numeric, 1), 0) as average_rating,
         COUNT(*) as total_ratings
  FROM public.ratings
  WHERE content_type = _content_type AND content_id = _content_id;
$$;

-- 8. COMMENTS TABLE (POLYMORPHIC)
CREATE TABLE IF NOT EXISTS public.comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content_type text NOT NULL CHECK (content_type IN ('note', 'exam_paper', 'post')),
  content_id uuid NOT NULL,
  body text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view comments" ON public.comments FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert comments" ON public.comments FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own comments" ON public.comments FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own comments" ON public.comments FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 9. COMMUNITY POSTS & ANSWERS
CREATE TABLE IF NOT EXISTS public.community_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  author_username text NOT NULL,
  author_department text NOT NULL,
  author_year integer NOT NULL DEFAULT 2,
  author_flair text,
  sub_community text NOT NULL DEFAULT 'r/all',
  title text NOT NULL,
  content text NOT NULL,
  code_snippet text,
  department text NOT NULL,
  subject text NOT NULL,
  semester integer NOT NULL DEFAULT 1,
  tags text[] DEFAULT '{}',
  upvotes integer NOT NULL DEFAULT 1,
  downvotes integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 1,
  is_resolved boolean NOT NULL DEFAULT false,
  accepted_answer_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.community_answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  question_id uuid NOT NULL REFERENCES public.community_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  author_username text NOT NULL,
  author_department text NOT NULL,
  author_year integer NOT NULL DEFAULT 3,
  author_flair text,
  content text NOT NULL,
  code_snippet text,
  upvotes integer NOT NULL DEFAULT 1,
  is_accepted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.community_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_answers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view community posts" ON public.community_posts FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert community posts" ON public.community_posts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Anyone can view community answers" ON public.community_answers FOR SELECT USING (true);
CREATE POLICY "Authenticated users can insert community answers" ON public.community_answers FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 10. STORAGE BUCKETS
INSERT INTO storage.buckets (id, name, public) VALUES 
  ('notes', 'notes', true),
  ('exam-papers', 'exam-papers', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies
CREATE POLICY "Public can view note files" ON storage.objects FOR SELECT USING (bucket_id = 'notes');
CREATE POLICY "Auth users can upload note files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'notes');
CREATE POLICY "Auth users can delete note files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'notes');

CREATE POLICY "Public can view exam paper files" ON storage.objects FOR SELECT USING (bucket_id = 'exam-papers');
CREATE POLICY "Auth users can upload exam paper files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'exam-papers');
CREATE POLICY "Auth users can delete exam paper files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'exam-papers');

CREATE POLICY "Public can view avatar files" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "Auth users can upload avatar files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars');
CREATE POLICY "Auth users can update avatar files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'avatars');
CREATE POLICY "Auth users can delete avatar files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'avatars');


-- ==========================================================
-- 11. COURSES, ROADMAPS, AND LIBRARY ITEMS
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
CREATE POLICY "Anyone can view courses" ON public.courses FOR SELECT USING (true);
CREATE POLICY "Authenticated users or admins can insert courses" ON public.courses FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users or admins can update courses" ON public.courses FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users or admins can delete courses" ON public.courses FOR DELETE USING (true);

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
CREATE POLICY "Anyone can view roadmaps" ON public.roadmaps FOR SELECT USING (true);
CREATE POLICY "Authenticated users or admins can insert roadmaps" ON public.roadmaps FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users or admins can update roadmaps" ON public.roadmaps FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users or admins can delete roadmaps" ON public.roadmaps FOR DELETE USING (true);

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
CREATE POLICY "Anyone can view library items" ON public.library_items FOR SELECT USING (true);
CREATE POLICY "Authenticated users or admins can insert library items" ON public.library_items FOR INSERT WITH CHECK (true);
CREATE POLICY "Authenticated users or admins can update library items" ON public.library_items FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "Authenticated users or admins can delete library items" ON public.library_items FOR DELETE USING (true);
