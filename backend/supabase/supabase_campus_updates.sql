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

DROP POLICY IF EXISTS "Admins can insert campus updates" ON public.campus_updates;
CREATE POLICY "Admins can insert campus updates"
  ON public.campus_updates FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can update campus updates" ON public.campus_updates;
CREATE POLICY "Admins can update campus updates"
  ON public.campus_updates FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete campus updates" ON public.campus_updates;
CREATE POLICY "Admins can delete campus updates"
  ON public.campus_updates FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS update_campus_updates_updated_at ON public.campus_updates;
CREATE TRIGGER update_campus_updates_updated_at
  BEFORE UPDATE ON public.campus_updates
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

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

-- Reload PostgREST schema cache so the API immediatehhly recognizes public.campus_updates
NOTIFY pgrst, 'reload schema';
