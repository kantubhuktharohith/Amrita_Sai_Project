
-- 1. Ensure pgcrypto is enabled for bcrypt password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. Track copy counts / availability on existing college_books table
ALTER TABLE public.college_books
  ADD COLUMN IF NOT EXISTS total_copies INTEGER NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS available_copies INTEGER NOT NULL DEFAULT 1;

-- Keep available_copies non-negative and <= total_copies for existing rows
UPDATE public.college_books
SET
  total_copies = GREATEST(COALESCE(total_copies, 1), 1),
  available_copies = GREATEST(LEAST(COALESCE(available_copies, 1), GREATEST(COALESCE(total_copies, 1), 1)), 0)
WHERE total_copies IS NULL OR available_copies IS NULL OR total_copies < 1 OR available_copies < 0;

-- 3. Dedicated Library Admin accounts table (separate from main admin_accounts)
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

-- 4. RPC function used ONLY by the backend (service_role) to verify library admin login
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

-- 5. Book Requests / Pickup Reservations table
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

-- -----------------------------------------------------------------------------
-- Create your first Library Admin account (change ID, email, and password!):
--
-- INSERT INTO public.library_admin_accounts (admin_id, email, password_hash, full_name)
-- VALUES (
--   'LIB001',
--   'librarian@amritasai.org.in',
--   extensions.crypt('ChangeThisStrongPassword!', extensions.gen_salt('bf')),
--   'Head Librarian'
-- );
-- -----------------------------------------------------------------------------
