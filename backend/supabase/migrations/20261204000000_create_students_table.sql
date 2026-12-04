-- Create dedicated students table for Admin Panel Student Search & manual student records
CREATE TABLE IF NOT EXISTS public.students (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  roll_number TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  phone_number TEXT,
  department TEXT,
  year INTEGER,
  enrolled_courses TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Students are viewable by everyone" ON public.students;
CREATE POLICY "Students are viewable by everyone"
  ON public.students FOR SELECT USING (true);

DROP POLICY IF EXISTS "Students can be inserted" ON public.students;
CREATE POLICY "Students can be inserted"
  ON public.students FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Students can be updated" ON public.students;
CREATE POLICY "Students can be updated"
  ON public.students FOR UPDATE USING (true);

DROP POLICY IF EXISTS "Students can be deleted" ON public.students;
CREATE POLICY "Students can be deleted"
  ON public.students FOR DELETE USING (true);
