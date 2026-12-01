-- Remove unused ratings function and table (ratings feature removed from notes & exam papers)
DROP FUNCTION IF EXISTS public.get_average_rating(text, uuid);
DROP TABLE IF EXISTS public.ratings;

-- Remove any orphaned note/exam_paper comments (community_post/community_answer comments remain active)
DELETE FROM public.comments
WHERE content_type IN ('note', 'exam_paper');
