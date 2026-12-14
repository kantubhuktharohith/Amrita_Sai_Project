-- ============================================================
-- SUPABASE STORAGE BUCKETS & RLS POLICIES
-- Run this in your Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Create public buckets for notes, exam-papers, and avatars
INSERT INTO storage.buckets (id, name, public, file_size_limit)
VALUES
  ('notes', 'notes', true, 52428800),
  ('exam-papers', 'exam-papers', true, 52428800),
  ('avatars', 'avatars', true, 10485760)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit;

-- 2. Public read access for uploaded files
DROP POLICY IF EXISTS "Public read access for study buckets" ON storage.objects;
CREATE POLICY "Public read access for study buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('notes', 'exam-papers', 'avatars'));

-- 3. Authenticated users can upload into their own user-id folder
DROP POLICY IF EXISTS "Authenticated users can upload to own folder" ON storage.objects;
CREATE POLICY "Authenticated users can upload to own folder"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id IN ('notes', 'exam-papers', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4. Authenticated users can update their own files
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

-- 5. Authenticated users can delete their own files
DROP POLICY IF EXISTS "Users can delete own storage objects" ON storage.objects;
CREATE POLICY "Users can delete own storage objects"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id IN ('notes', 'exam-papers', 'avatars')
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
