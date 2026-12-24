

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


