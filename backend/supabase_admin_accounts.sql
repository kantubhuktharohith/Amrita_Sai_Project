-- =============================================================================
-- Separate Admin Login Table for Supabase (CampusOrbit / Amrita Sai)
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New query
-- =============================================================================

-- 1. Enable pgcrypto for bcrypt password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- 2. Create dedicated admin_accounts table (separate from auth.users)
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

-- Case-insensitive lookup indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_accounts_email_lower
  ON public.admin_accounts (lower(email));

CREATE UNIQUE INDEX IF NOT EXISTS idx_admin_accounts_admin_id_lower
  ON public.admin_accounts (lower(admin_id))
  WHERE admin_id IS NOT NULL;

-- 3. Lock down table with Row-Level Security (no direct client reads/writes)
ALTER TABLE public.admin_accounts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_accounts FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_accounts TO service_role;

-- 4. RPC function used ONLY by the backend (service_role) to verify admin login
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

-- =============================================================================
-- 5. Add your Admin Accounts (CHANGE THE PASSWORDS BEFORE RUNNING!)
-- =============================================================================
-- Example:
--
-- INSERT INTO public.admin_accounts (admin_id, email, password_hash, full_name)
-- VALUES
--   (
--     'rohith-admin',
--     'kantubhuktharohith@gmail.com',
--     extensions.crypt('CHANGE_ME_STRONG_PASSWORD_1', extensions.gen_salt('bf')),
--     'Rohith'
--   ),
--   (
--     'sanjeev-admin',
--     'sanjeevchintala111@gmail.com',
--     extensions.crypt('CHANGE_ME_STRONG_PASSWORD_2', extensions.gen_salt('bf')),
--     'Sanjeev'
--   )
-- ON CONFLICT (email) DO UPDATE SET
--   admin_id = EXCLUDED.admin_id,
--   password_hash = EXCLUDED.password_hash,
--   full_name = EXCLUDED.full_name,
--   is_active = true;
