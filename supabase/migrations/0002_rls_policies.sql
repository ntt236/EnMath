-- ============================================================================
-- 0002_rls_policies.sql
-- Row Level Security + Storage Buckets
-- ============================================================================

ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_vocab_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_student_evaluations ENABLE ROW LEVEL SECURITY;

-- Public read only for non-sensitive curriculum metadata (NEVER exercise_questions or students!)
DROP POLICY IF EXISTS "Public read chapters" ON public.chapters;
CREATE POLICY "Public read chapters" ON public.chapters FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read lessons" ON public.lessons;
CREATE POLICY "Public read lessons" ON public.lessons FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read lesson_units" ON public.lesson_units;
CREATE POLICY "Public read lesson_units" ON public.lesson_units FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read vocabulary" ON public.vocabulary_items;
CREATE POLICY "Public read vocabulary" ON public.vocabulary_items FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read lesson_games" ON public.lesson_games;
CREATE POLICY "Public read lesson_games" ON public.lesson_games FOR SELECT USING (true);

-- Teacher policies (authenticated via Supabase Auth)
DROP POLICY IF EXISTS "Teacher read own profile" ON public.teachers;
CREATE POLICY "Teacher read own profile" ON public.teachers
  FOR SELECT TO authenticated USING (id = auth.uid());

DROP POLICY IF EXISTS "Teacher manage own classes" ON public.classes;
CREATE POLICY "Teacher manage own classes" ON public.classes
  FOR ALL TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

DROP POLICY IF EXISTS "Teacher manage own students" ON public.students;
CREATE POLICY "Teacher manage own students" ON public.students
  FOR ALL TO authenticated
  USING (class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid()))
  WITH CHECK (class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid()));

DROP POLICY IF EXISTS "Teacher read questions" ON public.exercise_questions;
CREATE POLICY "Teacher read questions" ON public.exercise_questions
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.teachers WHERE id = auth.uid()));

DROP POLICY IF EXISTS "Teacher read class vocab progress" ON public.student_vocab_progress;
CREATE POLICY "Teacher read class vocab progress" ON public.student_vocab_progress
  FOR SELECT TO authenticated
  USING (student_id IN (
    SELECT s.id FROM public.students s
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Teacher read class sessions" ON public.exercise_sessions;
CREATE POLICY "Teacher read class sessions" ON public.exercise_sessions
  FOR SELECT TO authenticated
  USING (student_id IN (
    SELECT s.id FROM public.students s
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Teacher read class attempts" ON public.exercise_attempts;
CREATE POLICY "Teacher read class attempts" ON public.exercise_attempts
  FOR SELECT TO authenticated
  USING (session_id IN (
    SELECT es.id FROM public.exercise_sessions es
    JOIN public.students s ON s.id = es.student_id
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Teacher read and override class answers" ON public.attempt_answers;
CREATE POLICY "Teacher read and override class answers" ON public.attempt_answers
  FOR ALL TO authenticated
  USING (attempt_id IN (
    SELECT ea.id FROM public.exercise_attempts ea
    JOIN public.exercise_sessions es ON es.id = ea.session_id
    JOIN public.students s ON s.id = es.student_id
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Teacher read class game sessions" ON public.game_sessions;
CREATE POLICY "Teacher read class game sessions" ON public.game_sessions
  FOR SELECT TO authenticated
  USING (student_id IN (
    SELECT s.id FROM public.students s
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

DROP POLICY IF EXISTS "Teacher manage own AI evaluations" ON public.ai_student_evaluations;
CREATE POLICY "Teacher manage own AI evaluations" ON public.ai_student_evaluations
  FOR ALL TO authenticated
  USING (teacher_id = auth.uid())
  WITH CHECK (teacher_id = auth.uid());

-- Storage buckets setup (idempotent)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('lesson-assets', 'lesson-assets', true, 5242880, ARRAY['image/png', 'image/jpeg', 'image/webp', 'audio/mpeg']),
  ('student-submissions', 'student-submissions', false, 3145728, ARRAY['image/png', 'image/jpeg', 'image/webp'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read lesson-assets" ON storage.objects;
CREATE POLICY "Public read lesson-assets" ON storage.objects
  FOR SELECT USING (bucket_id = 'lesson-assets');
