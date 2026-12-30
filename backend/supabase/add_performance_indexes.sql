-- Performance Indexes Migration (idempotent)
-- Adds missing indexes for every column filtered, joined, or sorted by.
-- Existing indexes are intentionally skipped:
--   profiles: (user_id UNIQUE), lower(email)
--   academics_notes: (status, created_at DESC)
--   resources_exam_papers: (status, created_at DESC)
--   question_banks: (department), (semester), (status)
--   campus_updates: (category), (is_active), (created_at DESC)
--   college_books: LOWER(title), LOWER(author), LOWER(department), (accession_number)
--   book_requests: (user_id), (status), (pickup_date), (book_id), (pickup_code)
--   ai_feature_usage: (reset_at)
--   viva_rotation: (lab_key, last_served_at ASC)

-- profiles (admin listing & student-tracking filters/sorts)
CREATE INDEX IF NOT EXISTS idx_profiles_department
  ON public.profiles (department);

CREATE INDEX IF NOT EXISTS idx_profiles_year
  ON public.profiles (year);

CREATE INDEX IF NOT EXISTS idx_profiles_updated_at
  ON public.profiles (updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_profiles_created_at
  ON public.profiles (created_at DESC);

-- academics_notes (user_id filter/join, downloads sort, department+semester filter)
CREATE INDEX IF NOT EXISTS idx_academics_notes_user_id
  ON public.academics_notes (user_id);

CREATE INDEX IF NOT EXISTS idx_academics_notes_status_downloads
  ON public.academics_notes (status, downloads DESC);

CREATE INDEX IF NOT EXISTS idx_academics_notes_status_dept_sem
  ON public.academics_notes (status, department, semester);

-- resources_exam_papers (user_id filter/join, year/downloads sort, dept+sem+exam_type filter)
CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_user_id
  ON public.resources_exam_papers (user_id);

CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_year
  ON public.resources_exam_papers (status, year DESC);

CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_downloads
  ON public.resources_exam_papers (status, downloads DESC);

CREATE INDEX IF NOT EXISTS idx_resources_exam_papers_status_dept_sem_type
  ON public.resources_exam_papers (status, department, semester, exam_type);

-- question_banks (status+created_at sort, year filter, user_id join)
CREATE INDEX IF NOT EXISTS idx_question_banks_status_created
  ON public.question_banks (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_question_banks_year
  ON public.question_banks (year);

CREATE INDEX IF NOT EXISTS idx_question_banks_user_id
  ON public.question_banks (user_id);

-- free_courses (created_at sort, dept filter)
CREATE INDEX IF NOT EXISTS idx_free_courses_created_at
  ON public.free_courses (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_free_courses_dept
  ON public.free_courses (dept);

-- course_roadmaps (created_at sort, category & department filters)
CREATE INDEX IF NOT EXISTS idx_course_roadmaps_created_at
  ON public.course_roadmaps (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_course_roadmaps_category
  ON public.course_roadmaps (category);

CREATE INDEX IF NOT EXISTS idx_course_roadmaps_department
  ON public.course_roadmaps (department);

-- technical_bodies (created_at sort, resource_type & department filters)
CREATE INDEX IF NOT EXISTS idx_technical_bodies_created_at
  ON public.technical_bodies (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_technical_bodies_resource_type
  ON public.technical_bodies (resource_type);

CREATE INDEX IF NOT EXISTS idx_technical_bodies_department
  ON public.technical_bodies (department);

-- student_perks & visual_represent (created_at sort)
CREATE INDEX IF NOT EXISTS idx_student_perks_created_at
  ON public.student_perks (created_at DESC);

CREATE INDEX IF NOT EXISTS idx_visual_represent_created_at
  ON public.visual_represent (created_at DESC);

-- mock_viva (branch+subject filter, created_at sort)
CREATE INDEX IF NOT EXISTS idx_mock_viva_branch_subject
  ON public.mock_viva (branch, subject);

CREATE INDEX IF NOT EXISTS idx_mock_viva_created_at
  ON public.mock_viva (created_at DESC);

-- campus_updates (composite for active public feed)
CREATE INDEX IF NOT EXISTS idx_campus_updates_active_created
  ON public.campus_updates (is_active, created_at DESC);

-- college_books (default sort order: s_no ASC, accession_number ASC)
CREATE INDEX IF NOT EXISTS idx_college_books_sno_accession
  ON public.college_books (s_no ASC NULLS LAST, accession_number ASC);

-- book_requests (default sort order & overdue filter)
CREATE INDEX IF NOT EXISTS idx_book_requests_requested_at
  ON public.book_requests (requested_at DESC);

CREATE INDEX IF NOT EXISTS idx_book_requests_status_due_date
  ON public.book_requests (status, due_date);
