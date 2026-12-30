-- Migration: Prevent cascade deletion of uploaded study materials when a user is deleted
-- Makes user_id nullable and changes FK onDelete from CASCADE to SET NULL on:
--   public.academics_notes
--   public.resources_exam_papers
--   public.question_banks
-- Safe to run multiple times (idempotent).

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
    -- Skip if table does not exist
    IF to_regclass(format('public.%I', v_table)) IS NULL THEN
      CONTINUE;
    END IF;

    -- 1. Allow NULL user_id so rows survive user deletion
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN user_id DROP NOT NULL', v_table);

    -- 2. Drop any existing foreign key constraints on user_id -> auth.users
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

    -- 3. Re-add foreign key with ON DELETE SET NULL
    EXECUTE format(
      'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL',
      v_table,
      v_table || '_user_id_fkey'
    );
  END LOOP;
END $$;

NOTIFY pgrst, 'reload schema';
