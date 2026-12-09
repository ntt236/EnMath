-- ============================================================================
-- 0001_initial_schema.sql
-- Math9 English (THCS Nguyá»…n PhÃº HÆ°á»ng) â€” 14 Tables + Enums + Indexes
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ENUMS
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('teacher', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE question_type AS ENUM ('mcq', 'true_false', 'short_answer', 'written');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE vocab_status AS ENUM ('unseen', 'needs_review', 'mastered');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE grading_status AS ENUM ('auto_graded', 'ai_pending', 'ai_graded', 'ai_failed', 'teacher_overridden');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE game_mechanic_type AS ENUM (
    'equation_detective',
    'door_mission',
    'real_life_quiz',
    'step_puzzle',
    'true_false_light',
    'number_line_race',
    'memory_flip',
    'treasure_hunt',
    'drag_classify',
    'spin_wheel_cube',
    'spin_wheel_trig',
    'geometry_explorer'
  );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. TEACHERS, CLASSES, STUDENTS
CREATE TABLE IF NOT EXISTS public.teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  school_name TEXT NOT NULL DEFAULT 'THCS Nguyá»…n PhÃº HÆ°á»ng',
  role user_role NOT NULL DEFAULT 'teacher',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026-2027',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, name, academic_year)
);

CREATE TABLE IF NOT EXISTS public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_code TEXT,
  full_name TEXT NOT NULL,
  pin_hash TEXT NOT NULL,
  pin_hint TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  failed_pin_attempts INT NOT NULL DEFAULT 0,
  pin_locked_until TIMESTAMPTZ,
  session_version INT NOT NULL DEFAULT 1,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (class_id, full_name)
);

CREATE INDEX IF NOT EXISTS idx_students_class_active ON public.students(class_id, is_active);

-- 3. CURRICULUM (4 CHAPTERS - 12 LESSONS - 16 UNITS)
CREATE TABLE IF NOT EXISTS public.chapters (
  id SERIAL PRIMARY KEY,
  chapter_number INT NOT NULL UNIQUE CHECK (chapter_number BETWEEN 1 AND 4),
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  description_vi TEXT,
  cover_image_url TEXT,
  order_index INT NOT NULL
);

CREATE TABLE IF NOT EXISTS public.lessons (
  id SERIAL PRIMARY KEY,
  chapter_id INT NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  lesson_number INT NOT NULL UNIQUE CHECK (lesson_number BETWEEN 1 AND 12),
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  cover_image_url TEXT,
  order_index INT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_lessons_chapter ON public.lessons(chapter_id, order_index);

CREATE TABLE IF NOT EXISTS public.lesson_units (
  id SERIAL PRIMARY KEY,
  lesson_id INT NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  unit_order INT NOT NULL DEFAULT 1,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  math_objective_vi TEXT NOT NULL,
  english_objective_vi TEXT NOT NULL,
  theory_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  max_score NUMERIC(5,2) NOT NULL DEFAULT 10.00,
  UNIQUE (lesson_id, unit_order)
);

CREATE TABLE IF NOT EXISTS public.vocabulary_items (
  id SERIAL PRIMARY KEY,
  unit_id INT NOT NULL REFERENCES public.lesson_units(id) ON DELETE CASCADE,
  term_en TEXT NOT NULL,
  ipa_uk TEXT NOT NULL,
  ipa_us TEXT,
  meaning_vi TEXT NOT NULL,
  example_math_latex TEXT,
  example_vi TEXT,
  illustration_url TEXT,
  audio_url TEXT,
  order_index INT NOT NULL DEFAULT 1,
  UNIQUE (unit_id, term_en)
);

CREATE INDEX IF NOT EXISTS idx_vocab_unit ON public.vocabulary_items(unit_id, order_index);

CREATE TABLE IF NOT EXISTS public.exercise_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id INT NOT NULL REFERENCES public.lesson_units(id) ON DELETE CASCADE,
  part_number INT NOT NULL CHECK (part_number BETWEEN 1 AND 4),
  question_number INT NOT NULL,
  question_type question_type NOT NULL,
  prompt_en TEXT NOT NULL,
  prompt_vi TEXT NOT NULL,
  image_url TEXT,
  points NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  question_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  answer_key JSONB NOT NULL,
  explanation_vi TEXT NOT NULL DEFAULT '',
  UNIQUE (unit_id, part_number, question_number)
);

CREATE INDEX IF NOT EXISTS idx_questions_unit_part ON public.exercise_questions(unit_id, part_number, question_number);

CREATE TABLE IF NOT EXISTS public.lesson_games (
  id SERIAL PRIMARY KEY,
  lesson_id INT NOT NULL UNIQUE REFERENCES public.lessons(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  mechanic game_mechanic_type NOT NULL,
  badge_name TEXT NOT NULL,
  instructions_vi TEXT NOT NULL,
  points_per_question INT NOT NULL DEFAULT 10,
  game_config JSONB NOT NULL
);

-- 4. PROGRESS, 2-ATTEMPT EXERCISES, AND GAMES
CREATE TABLE IF NOT EXISTS public.student_vocab_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  vocab_id INT NOT NULL REFERENCES public.vocabulary_items(id) ON DELETE CASCADE,
  status vocab_status NOT NULL DEFAULT 'unseen',
  review_count INT NOT NULL DEFAULT 0,
  last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, vocab_id)
);

CREATE INDEX IF NOT EXISTS idx_vocab_progress_student ON public.student_vocab_progress(student_id);

CREATE TABLE IF NOT EXISTS public.exercise_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  unit_id INT NOT NULL REFERENCES public.lesson_units(id) ON DELETE CASCADE,
  attempts_used INT NOT NULL DEFAULT 0 CHECK (attempts_used BETWEEN 0 AND 2),
  is_locked BOOLEAN NOT NULL DEFAULT false,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  total_duration_seconds INT NOT NULL DEFAULT 0,
  attempt_1_score NUMERIC(5,2),
  attempt_2_score NUMERIC(5,2),
  final_score NUMERIC(5,2),
  max_score NUMERIC(5,2) NOT NULL DEFAULT 10.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, unit_id)
);

CREATE INDEX IF NOT EXISTS idx_sessions_student ON public.exercise_sessions(student_id);
CREATE INDEX IF NOT EXISTS idx_sessions_unit ON public.exercise_sessions(unit_id);

CREATE TABLE IF NOT EXISTS public.exercise_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.exercise_sessions(id) ON DELETE CASCADE,
  attempt_number INT NOT NULL CHECK (attempt_number IN (1, 2)),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  duration_seconds INT NOT NULL DEFAULT 0,
  score_mcq NUMERIC(5,2) NOT NULL DEFAULT 0,
  score_true_false NUMERIC(5,2) NOT NULL DEFAULT 0,
  score_short_answer NUMERIC(5,2) NOT NULL DEFAULT 0,
  score_written NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  UNIQUE (session_id, attempt_number)
);

CREATE TABLE IF NOT EXISTS public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.exercise_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.exercise_questions(id) ON DELETE CASCADE,
  submitted_payload JSONB NOT NULL,
  is_correct BOOLEAN,
  sub_results JSONB,
  score_awarded NUMERIC(4,2) NOT NULL DEFAULT 0,
  max_points NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  locked_from_attempt_1 BOOLEAN NOT NULL DEFAULT false,
  grading_status grading_status NOT NULL DEFAULT 'auto_graded',
  ai_feedback_vi TEXT,
  ai_grading_details JSONB,
  needs_teacher_review BOOLEAN NOT NULL DEFAULT false,
  teacher_override_score NUMERIC(4,2),
  teacher_comment TEXT,
  teacher_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_answers_attempt ON public.attempt_answers(attempt_id);
CREATE INDEX IF NOT EXISTS idx_answers_written_review ON public.attempt_answers(grading_status)
  WHERE grading_status IN ('ai_graded', 'ai_failed', 'ai_pending');

CREATE TABLE IF NOT EXISTS public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  game_id INT NOT NULL REFERENCES public.lesson_games(id) ON DELETE CASCADE,
  score INT NOT NULL DEFAULT 0,
  max_score INT NOT NULL DEFAULT 80,
  correct_count INT NOT NULL DEFAULT 0,
  total_questions INT NOT NULL DEFAULT 8,
  duration_seconds INT NOT NULL DEFAULT 0,
  badge_earned BOOLEAN NOT NULL DEFAULT false,
  played_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_game_sessions_student_game ON public.game_sessions(student_id, game_id);

-- 5. AI PEDAGOGICAL EVALUATIONS
CREATE TABLE IF NOT EXISTS public.ai_student_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE,
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  scope TEXT NOT NULL DEFAULT 'overall',
  summary_vi TEXT NOT NULL,
  strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
  weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  english_math_vocab_gap JSONB NOT NULL DEFAULT '[]'::jsonb,
  action_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
  parent_message_draft_vi TEXT,
  metrics_snapshot JSONB NOT NULL,
  model_used TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ai_eval_student ON public.ai_student_evaluations(student_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_eval_class ON public.ai_student_evaluations(class_id, created_at DESC);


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


-- ============================================================================
-- 0003_rpc_functions.sql
-- PIN Authentication RPC + PIN Creation Helper + Teacher Analytics View
-- ============================================================================

-- 1. Create or update student with bcrypt-hashed 4-digit PIN
CREATE OR REPLACE FUNCTION public.upsert_student_with_pin(
  p_class_id UUID,
  p_full_name TEXT,
  p_pin TEXT,
  p_student_code TEXT DEFAULT NULL,
  p_pin_hint TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_id UUID;
BEGIN
  IF p_pin !~ '^[0-9]{4}$' THEN
    RAISE EXCEPTION 'PIN pháº£i gá»“m Ä‘Ãºng 4 chá»¯ sá»‘ (0-9)';
  END IF;

  INSERT INTO public.students (class_id, full_name, pin_hash, student_code, pin_hint)
  VALUES (p_class_id, trim(p_full_name), crypt(p_pin, gen_salt('bf', 10)), p_student_code, p_pin_hint)
  ON CONFLICT (class_id, full_name)
  DO UPDATE SET
    pin_hash = crypt(p_pin, gen_salt('bf', 10)),
    student_code = COALESCE(EXCLUDED.student_code, public.students.student_code),
    pin_hint = COALESCE(EXCLUDED.pin_hint, public.students.pin_hint),
    failed_pin_attempts = 0,
    pin_locked_until = NULL,
    session_version = public.students.session_version + 1,
    updated_at = now()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

-- 2. Verify 4-digit PIN with anti-brute-force lockout (5 fails -> 10 min lock)
CREATE OR REPLACE FUNCTION public.verify_student_pin(
  p_student_id UUID,
  p_pin TEXT
)
RETURNS TABLE (
  ok BOOLEAN,
  error_code TEXT,
  student_id UUID,
  class_id UUID,
  full_name TEXT,
  class_name TEXT,
  session_version INT,
  locked_until TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_student RECORD;
BEGIN
  SELECT s.*, c.name AS cname
  INTO v_student
  FROM public.students s
  JOIN public.classes c ON c.id = s.class_id
  WHERE s.id = p_student_id AND s.is_active = true AND c.is_active = true;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'STUDENT_NOT_FOUND', NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::INT, NULL::TIMESTAMPTZ;
    RETURN;
  END IF;

  IF v_student.pin_locked_until IS NOT NULL AND v_student.pin_locked_until > now() THEN
    RETURN QUERY SELECT false, 'PIN_LOCKED', NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::INT, v_student.pin_locked_until;
    RETURN;
  END IF;

  IF v_student.pin_hash = crypt(p_pin, v_student.pin_hash) THEN
    UPDATE public.students
    SET failed_pin_attempts = 0,
        pin_locked_until = NULL,
        last_login_at = now(),
        updated_at = now()
    WHERE id = p_student_id;

    RETURN QUERY SELECT true, NULL::TEXT, v_student.id, v_student.class_id, v_student.full_name, v_student.cname, v_student.session_version, NULL::TIMESTAMPTZ;
  ELSE
    UPDATE public.students
    SET failed_pin_attempts = failed_pin_attempts + 1,
        pin_locked_until = CASE
          WHEN failed_pin_attempts + 1 >= 5 THEN now() + interval '10 minutes'
          ELSE NULL
        END,
        updated_at = now()
    WHERE id = p_student_id;

    RETURN QUERY SELECT false, 'INVALID_PIN', NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::INT,
      CASE WHEN v_student.failed_pin_attempts + 1 >= 5 THEN now() + interval '10 minutes' ELSE NULL END;
  END IF;
END;
$$;

-- 3. Teacher Dashboard Overview View
CREATE OR REPLACE VIEW public.v_teacher_student_overview AS
SELECT
  s.id AS student_id,
  s.full_name,
  s.student_code,
  s.class_id,
  c.name AS class_name,
  c.teacher_id,
  COUNT(es.id) FILTER (WHERE es.attempts_used > 0) AS units_attempted,
  COUNT(es.id) FILTER (WHERE es.is_locked = true) AS units_completed,
  COALESCE(ROUND(AVG(es.final_score), 2), 0) AS avg_final_score,
  COALESCE(ROUND(AVG(es.attempt_1_score), 2), 0) AS avg_attempt_1_score,
  COALESCE(ROUND(AVG(es.attempt_2_score - es.attempt_1_score) FILTER (WHERE es.attempt_2_score IS NOT NULL), 2), 0) AS avg_score_improvement,
  COALESCE(SUM(es.total_duration_seconds), 0) AS total_study_seconds,
  COALESCE(ROUND(SUM(es.total_duration_seconds) / 60.0, 1), 0) AS total_study_minutes,
  (SELECT COUNT(*) FROM public.student_vocab_progress vp WHERE vp.student_id = s.id AND vp.status = 'mastered') AS vocab_mastered_count,
  (SELECT COUNT(*) FROM public.game_sessions gs WHERE gs.student_id = s.id AND gs.badge_earned = true) AS badges_earned_count,
  s.last_login_at
FROM public.students s
JOIN public.classes c ON c.id = s.class_id
LEFT JOIN public.exercise_sessions es ON es.student_id = s.id
WHERE s.is_active = true
GROUP BY s.id, s.full_name, s.student_code, s.class_id, c.name, c.teacher_id, s.last_login_at;


-- ============================================================================
-- 0004_grants.sql
-- Explicit PostgreSQL Role Grants for Supabase (service_role, authenticated, anon)
-- Required on hardened Supabase Postgres projects where public tables do not
-- auto-grant privileges to API roles.
-- ============================================================================

-- 1. Schema usage
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- 2. Privileged server role (used exclusively by Next.js server & seed script via sb_secret_*)
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO service_role;

-- 3. Public anonymous role (least privilege: ONLY non-sensitive curriculum metadata)
GRANT SELECT ON
  public.chapters,
  public.lessons,
  public.lesson_units,
  public.vocabulary_items,
  public.lesson_games
TO anon;

-- 4. Authenticated role (Teachers via Supabase Auth; row access further enforced by RLS)
GRANT SELECT ON
  public.chapters,
  public.lessons,
  public.lesson_units,
  public.vocabulary_items,
  public.lesson_games,
  public.exercise_questions,
  public.student_vocab_progress,
  public.exercise_sessions,
  public.exercise_attempts,
  public.game_sessions,
  public.v_teacher_student_overview
TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.teachers,
  public.classes,
  public.students,
  public.attempt_answers,
  public.ai_student_evaluations
TO authenticated;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION public.upsert_student_with_pin(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;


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

