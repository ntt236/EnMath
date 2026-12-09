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
    RAISE EXCEPTION 'PIN phải gồm đúng 4 chữ số (0-9)';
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
