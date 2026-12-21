-- =============================================================================
-- Rename Supabase tables in schema `public` to match Admin / Sidebar UI names
-- Run this entire script in: Supabase Dashboard -> SQL Editor -> New query
--
-- IMPORTANT: Deploy the updated backend code right after running this script
-- so the backend queries the new table names.
-- =============================================================================

BEGIN;

ALTER TABLE IF EXISTS public.notes RENAME TO academics_notes;
ALTER TABLE IF EXISTS public.exam_papers RENAME TO resources_exam_papers;
ALTER TABLE IF EXISTS public.courses RENAME TO free_courses;
ALTER TABLE IF EXISTS public.roadmaps RENAME TO course_roadmaps;
ALTER TABLE IF EXISTS public.library_items RENAME TO technical_bodies;
ALTER TABLE IF EXISTS public.visual_representations RENAME TO visual_represent;
ALTER TABLE IF EXISTS public.viva_questions RENAME TO mock_viva;

COMMIT;

-- Reload PostgREST schema cache so Supabase API immediately sees the new names
NOTIFY pgrst, 'reload schema';

-- =============================================================================
-- Rollback (only if you ever need to revert):
-- =============================================================================
-- BEGIN;
-- ALTER TABLE IF EXISTS public.academics_notes RENAME TO notes;
-- ALTER TABLE IF EXISTS public.resources_exam_papers RENAME TO exam_papers;
-- ALTER TABLE IF EXISTS public.free_courses RENAME TO courses;
-- ALTER TABLE IF EXISTS public.course_roadmaps RENAME TO roadmaps;
-- ALTER TABLE IF EXISTS public.technical_bodies RENAME TO library_items;
-- ALTER TABLE IF EXISTS public.visual_represent RENAME TO visual_representations;
-- ALTER TABLE IF EXISTS public.mock_viva RENAME TO viva_questions;
-- COMMIT;
-- NOTIFY pgrst, 'reload schema';
