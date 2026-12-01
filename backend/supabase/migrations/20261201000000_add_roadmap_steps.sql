-- Add interactive generated roadmap steps and college course links to roadmaps table
ALTER TABLE public.roadmaps
  ADD COLUMN IF NOT EXISTS roadmap_steps JSONB DEFAULT '[]'::jsonb;

ALTER TABLE public.roadmaps
  ADD COLUMN IF NOT EXISTS recommended_courses TEXT[] DEFAULT '{}';
