-- ============================================================================
-- 0001_initial_schema.sql
-- Math9 English (THCS Nguyễn Phú Hường) — 14 Tables + Enums + Indexes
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
  school_name TEXT NOT NULL DEFAULT 'THCS Nguyễn Phú Hường',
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
