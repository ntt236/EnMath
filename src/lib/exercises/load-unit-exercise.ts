import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ExerciseQuestionClient,
  GradedAnswerRecord,
} from "@/components/lesson/exercise/types";

export interface ExerciseSessionSummary {
  id: string;
  attempts_used: number;
  is_locked: boolean;
  started_at: string;
  completed_at: string | null;
  total_duration_seconds: number;
  attempt_1_score: number | null;
  attempt_2_score: number | null;
  final_score: number | null;
  max_score: number;
}

export interface LatestAttemptBreakdown {
  attempt_number: number;
  score_mcq: number;
  score_true_false: number;
  score_short_answer: number;
  score_written: number;
  total_score: number;
  duration_seconds: number;
}

export interface ExercisePayload {
  unitId: number;
  session: ExerciseSessionSummary | null;
  latestAttempt: LatestAttemptBreakdown | null;
  objectiveAllCorrect: boolean;
  questions: ExerciseQuestionClient[];
  answersByQuestionId: Record<string, GradedAnswerRecord>;
}

/**
 * Loads exercise payloads for one or more units in batched parallel queries
 * (no N+1, joins exercise_attempts + attempt_answers in 1 round-trip).
 * Strictly strips answer_key & explanation_vi whenever session.is_locked !== true.
 */
export async function loadUnitsExerciseData(
  supabase: SupabaseClient,
  studentId: string,
  unitIds: number[],
  preloadedQuestions?: Array<Record<string, unknown>>
): Promise<Map<number, ExercisePayload>> {
  const resultMap = new Map<number, ExercisePayload>();
  if (unitIds.length === 0) return resultMap;

  const [questionsRes, { data: allSessions }] = await Promise.all([
    preloadedQuestions
      ? Promise.resolve({ data: preloadedQuestions, error: null })
      : supabase
          .from("exercise_questions")
          .select(
            "id, unit_id, part_number, question_number, question_type, prompt_en, prompt_vi, image_url, points, question_payload, answer_key, explanation_vi"
          )
          .in("unit_id", unitIds)
          .order("part_number", { ascending: true })
          .order("question_number", { ascending: true }),
    supabase
      .from("exercise_sessions")
      .select(
        "id, unit_id, attempts_used, is_locked, started_at, completed_at, total_duration_seconds, attempt_1_score, attempt_2_score, final_score, max_score"
      )
      .eq("student_id", studentId)
      .in("unit_id", unitIds),
  ]);

  if (questionsRes.error) {
    throw new Error(
      `Không thể tải danh sách câu hỏi: ${questionsRes.error.message}`
    );
  }
  const allQuestions = (questionsRes.data ?? []) as Array<
    Record<string, unknown>
  >;

  const sessionByUnit = new Map<number, Record<string, unknown>>();
  const activeSessionIds: string[] = [];

  for (const s of allSessions ?? []) {
    const uid = Number(s.unit_id);
    sessionByUnit.set(uid, s as Record<string, unknown>);
    if (Number(s.attempts_used ?? 0) > 0 && s.id) {
      activeSessionIds.push(String(s.id));
    }
  }

  // Fetch attempts + nested attempt_answers in a SINGLE PostgREST join query
  const latestAttemptBySession = new Map<string, Record<string, unknown>>();
  const allImagePaths: string[] = [];

  if (activeSessionIds.length > 0) {
    const { data: attemptRows } = await supabase
      .from("exercise_attempts")
      .select("*, attempt_answers(*)")
      .in("session_id", activeSessionIds)
      .order("attempt_number", { ascending: false });

    for (const att of (attemptRows ?? []) as Array<Record<string, unknown>>) {
      const sid = String(att.session_id);
      // Ordered desc by attempt_number -> first seen per session is the latest attempt
      if (!latestAttemptBySession.has(sid)) {
        latestAttemptBySession.set(sid, att);
        const ansList = (att.attempt_answers ?? []) as Array<Record<string, unknown>>;
        for (const ans of ansList) {
          const payload = ans.submitted_payload as { image_paths?: string[] } | null;
          if (Array.isArray(payload?.image_paths)) {
            allImagePaths.push(...payload.image_paths);
          }
        }
      }
    }
  }

  // Batch sign all written submission URLs in 1 Storage call
  const signedUrlMap = new Map<string, string>();
  if (allImagePaths.length > 0) {
    const { data: signed } = await supabase.storage
      .from("student-submissions")
      .createSignedUrls(allImagePaths, 900);
    for (const item of signed ?? []) {
      if (item.path && item.signedUrl) {
        signedUrlMap.set(item.path, item.signedUrl);
      }
    }
  }

  for (const uid of unitIds) {
    const session = sessionByUnit.get(uid) ?? null;
    const isLocked = Boolean(session?.is_locked);
    const attemptsUsed = Number(session?.attempts_used ?? 0);
    const latestAttempt = session
      ? latestAttemptBySession.get(String(session.id)) ?? null
      : null;
    const latestAnswers = (
      (latestAttempt?.attempt_answers as Array<Record<string, unknown>> | undefined) ??
      []
    );

    const unitQuestions = allQuestions.filter(
      (q) => Number(q.unit_id) === uid
    );
    const questionTypeById = new Map<string, string>(
      unitQuestions.map((q) => [String(q.id), String(q.question_type)])
    );
    const objectiveQuestions = unitQuestions.filter(
      (q) => String(q.question_type) !== "written"
    );
    const latestAnswerByQId = new Map<string, Record<string, unknown>>();
    for (const ans of latestAnswers) {
      latestAnswerByQId.set(String(ans.question_id), ans);
    }

    // Unlock objective (Parts I-III) answers immediately on Attempt 1 if 100% of objective questions are correct
    const objectiveAllCorrect =
      attemptsUsed >= 1 &&
      objectiveQuestions.length > 0 &&
      objectiveQuestions.every(
        (q) => latestAnswerByQId.get(String(q.id))?.is_correct === true
      );
    const objectiveUnlocked = isLocked || objectiveAllCorrect;

    const answersByQuestionId: Record<string, GradedAnswerRecord> = {};
    for (const ans of latestAnswers) {
      const qid = String(ans.question_id);
      const isWritten = questionTypeById.get(qid) === "written";
      const revealPayload = isWritten ? isLocked : objectiveUnlocked;

      const payload = (ans.submitted_payload ?? {}) as {
        selected_key?: string;
        sub_answers?: Record<string, boolean>;
        raw_text?: string;
        image_paths?: string[];
      };
      const aiDetails = (ans.ai_grading_details ?? null) as {
        feedback_for_attempt_1_vi?: string;
        feedback_final_vi?: string;
        detected_language?: string;
        image_quality?: string;
        extracted_final_answer?: string;
        english_bonus_awarded?: boolean;
        english_bonus_points?: number;
        step_checks?: Array<{ step_name: string; passed: boolean; note_vi: string }>;
        english_sentence_check?: { present: boolean; comment_vi: string };
      } | null;

      const imagePreviews = (payload.image_paths ?? []).map((p) => ({
        path: p,
        previewUrl: signedUrlMap.get(p) ?? "",
      }));

      answersByQuestionId[qid] = {
        // Reveal submitted choices immediately for Parts I-III when 100% objective correct, or all parts once locked
        submitted_payload: revealPayload ? payload : {},
        image_previews: isLocked ? imagePreviews : [],
        is_correct: (ans.is_correct as boolean | null) ?? null,
        sub_results: (ans.sub_results as Record<string, boolean> | null) ?? null,
        score_awarded: Number(ans.teacher_override_score ?? ans.score_awarded ?? 0),
        max_points: Number(ans.max_points ?? 1),
        locked_from_attempt_1: Boolean(ans.locked_from_attempt_1),
        grading_status: String(ans.grading_status ?? "auto_graded"),
        // ANTI-CHEAT: Unlock AI written details ONLY after Attempt 2 (isLocked)
        feedback_vi: isLocked
          ? (aiDetails?.feedback_final_vi ?? (ans.ai_feedback_vi as string | null) ?? null)
          : null,
        ai_meta:
          isLocked && aiDetails
            ? {
                detected_language: aiDetails.detected_language,
                image_quality: aiDetails.image_quality,
                extracted_final_answer: aiDetails.extracted_final_answer,
                english_bonus_awarded: aiDetails.english_bonus_awarded,
                english_bonus_points: aiDetails.english_bonus_points,
                step_checks: aiDetails.step_checks,
                english_sentence_check: aiDetails.english_sentence_check,
              }
            : null,
        teacher_comment: isLocked
          ? ((ans.teacher_comment as string | null) ?? null)
          : null,
      };
    }

    // ANTI-CHEAT: Strip answer_key & explanation_vi unless unlocked (100% objective right -> unlock I-III; isLocked -> unlock all)
    const safeQuestions: ExerciseQuestionClient[] = unitQuestions.map((q) => {
      const isWritten = String(q.question_type) === "written";
      const revealAnswer = isWritten ? isLocked : objectiveUnlocked;
      return {
        id: String(q.id),
        part_number: Number(q.part_number) as 1 | 2 | 3 | 4,
        question_number: Number(q.question_number),
        question_type: q.question_type as ExerciseQuestionClient["question_type"],
        prompt_en: String(q.prompt_en ?? ""),
        prompt_vi: String(q.prompt_vi ?? ""),
        image_url: (q.image_url as string | null) ?? null,
        points: Number(q.points),
        question_payload: (q.question_payload ?? {}) as ExerciseQuestionClient["question_payload"],
        ...(revealAnswer
          ? {
              answer_key: (q.answer_key ?? undefined) as ExerciseQuestionClient["answer_key"],
              explanation_vi:
                typeof q.explanation_vi === "string"
                  ? q.explanation_vi
                  : undefined,
            }
          : {}),
      };
    });

    resultMap.set(uid, {
      unitId: uid,
      session: session
        ? {
            id: String(session.id),
            attempts_used: attemptsUsed,
            is_locked: isLocked,
            started_at: String(session.started_at),
            completed_at: (session.completed_at as string | null) ?? null,
            total_duration_seconds: Number(session.total_duration_seconds ?? 0),
            attempt_1_score:
              session.attempt_1_score !== null && session.attempt_1_score !== undefined
                ? Number(session.attempt_1_score)
                : null,
            attempt_2_score:
              session.attempt_2_score !== null && session.attempt_2_score !== undefined
                ? Number(session.attempt_2_score)
                : null,
            final_score:
              session.final_score !== null && session.final_score !== undefined
                ? Number(session.final_score)
                : null,
            max_score: Number(session.max_score ?? 10),
          }
        : null,
      latestAttempt: latestAttempt
        ? {
            attempt_number: Number(latestAttempt.attempt_number),
            score_mcq: Number(latestAttempt.score_mcq ?? 0),
            score_true_false: Number(latestAttempt.score_true_false ?? 0),
            score_short_answer: Number(latestAttempt.score_short_answer ?? 0),
            score_written: Number(latestAttempt.score_written ?? 0),
            total_score: Number(latestAttempt.total_score ?? 0),
            duration_seconds: Number(latestAttempt.duration_seconds ?? 0),
          }
        : null,
      objectiveAllCorrect,
      questions: safeQuestions,
      answersByQuestionId,
    });
  }

  return resultMap;
}
