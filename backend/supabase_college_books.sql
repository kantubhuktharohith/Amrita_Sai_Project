-- ============================================================
-- College Library Books Table (Excel Catalog Import & Search)
-- Columns mirror the college Excel sheet:
--   S.No: | Accession number | Title | Author | Department
-- ============================================================

CREATE TABLE IF NOT EXISTS public.college_books (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  s_no INTEGER,
  accession_number TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  author TEXT,
  department TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Indexes for fast searching by students
CREATE INDEX IF NOT EXISTS idx_college_books_title
  ON public.college_books (LOWER(title));

CREATE INDEX IF NOT EXISTS idx_college_books_author
  ON public.college_books (LOWER(author));

CREATE INDEX IF NOT EXISTS idx_college_books_department
  ON public.college_books (LOWER(department));

CREATE INDEX IF NOT EXISTS idx_college_books_accession
  ON public.college_books (accession_number);

-- Row Level Security: anyone can search/read; writes happen via admin backend
ALTER TABLE public.college_books ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow read access to college_books" ON public.college_books;
CREATE POLICY "Allow read access to college_books"
  ON public.college_books
  FOR SELECT
  USING (true);
