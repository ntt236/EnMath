-- ============================================================================
-- 0005_unlock_chapter_lesson_limits.sql
-- Removes fixed 1..4 / 1..12 upper bounds so teachers can add Chapter 5+, Lesson 13+
-- ============================================================================

ALTER TABLE public.chapters
  DROP CONSTRAINT IF EXISTS chapters_chapter_number_check;

ALTER TABLE public.chapters
  ADD CONSTRAINT chapters_chapter_number_check CHECK (chapter_number > 0);

ALTER TABLE public.lessons
  DROP CONSTRAINT IF EXISTS lessons_lesson_number_check;

ALTER TABLE public.lessons
  ADD CONSTRAINT lessons_lesson_number_check CHECK (lesson_number > 0);
