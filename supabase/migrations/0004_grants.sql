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
