import type { SupabaseClient } from "@supabase/supabase-js";
import {
  gradeWrittenBatchWithAI,
  type SingleWrittenGrade,
} from "@/lib/grading/ai-vision-grader";

function inferMime(storagePath: string): string {
  const lower = storagePath.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

/**
 * Recalculates an attempt's 4-part scores and rolls them up cleanly into
 * `exercise_attempts` and parent `exercise_sessions`.
 */
export async function recalculateAttemptAndSessionScores(
  supabase: SupabaseClient,
  attemptId: string
): Promise<{ newAttemptTotal: number; newFinalScore: number }> {
  const { data: attemptRow } = await supabase
    .from("exercise_attempts")
    .select(
      "id, session_id, attempt_number, exercise_sessions!inner(id, attempt_1_score, attempt_2_score, max_score)"
    )
    .eq("id", attemptId)
    .single();

  if (!attemptRow) {
    throw new Error("Không tìm thấy lượt làm bài để tính lại điểm.");
  }

  const sess = (
    attemptRow as unknown as {
      exercise_sessions: {
        id: string;
        attempt_1_score: number | null;
        attempt_2_score: number | null;
        max_score: number;
      };
    }
  ).exercise_sessions;

  const { data: allAnswers } = await supabase
    .from("attempt_answers")
    .select("score_awarded, teacher_override_score, exercise_questions!inner(part_number)")
    .eq("attempt_id", attemptId);

  let s1 = 0;
  let s2 = 0;
  let s3 = 0;
  let s4 = 0;
  for (const a of allAnswers ?? []) {
    const pts = Number(a.teacher_override_score ?? a.score_awarded ?? 0);
    const part = (a.exercise_questions as unknown as { part_number: number }).part_number;
    if (part === 1) s1 += pts;
    else if (part === 2) s2 += pts;
    else if (part === 3) s3 += pts;
    else s4 += pts;
  }

  const maxSessScore = Number(sess.max_score ?? 10);
  const newTotal = Math.round(Math.min(maxSessScore, s1 + s2 + s3 + s4) * 100) / 100;

  await supabase
    .from("exercise_attempts")
    .update({
      score_mcq: Math.round(s1 * 100) / 100,
      score_true_false: Math.round(s2 * 100) / 100,
      score_short_answer: Math.round(s3 * 100) / 100,
      score_written: Math.round(s4 * 100) / 100,
      total_score: newTotal,
    })
    .eq("id", attemptId);

  const nextAtt1 =
    attemptRow.attempt_number === 1
      ? newTotal
      : sess.attempt_1_score !== null
        ? Number(sess.attempt_1_score)
        : null;
  const nextAtt2 =
    attemptRow.attempt_number >= 2
      ? newTotal
      : sess.attempt_2_score !== null
        ? Number(sess.attempt_2_score)
        : null;
  const nextFinal = nextAtt2 ?? nextAtt1 ?? newTotal;

  await supabase
    .from("exercise_sessions")
    .update({
      attempt_1_score: nextAtt1,
      attempt_2_score: nextAtt2,
      final_score: nextFinal,
      updated_at: new Date().toISOString(),
    })
    .eq("id", attemptRow.session_id);

  return { newAttemptTotal: newTotal, newFinalScore: nextFinal };
}

/**
 * Downloads student's uploaded photos for a `written` attempt_answer row
 * and re-runs Vision AI grading, updating attempt & session totals atomically.
 */
export async function regradeWrittenAnswerWithAI(
  supabase: SupabaseClient,
  teacherId: string,
  answerId: string
): Promise<{
  grade: SingleWrittenGrade;
  newAttemptTotal: number;
  newFinalScore: number;
  modelUsed: string;
}> {
  const { data: ans } = await supabase
    .from("attempt_answers")
    .select(
      "id, attempt_id, question_id, max_points, submitted_payload, exercise_questions!inner(question_number, question_type, prompt_en, prompt_vi, answer_key, explanation_vi), exercise_attempts!inner(id, attempt_number, exercise_sessions!inner(id, students!inner(class_id, classes!inner(teacher_id))))"
    )
    .eq("id", answerId)
    .maybeSingle();

  const typed = ans as unknown as {
    id: string;
    attempt_id: string;
    question_id: string;
    max_points: number;
    submitted_payload: { image_paths?: string[] } | null;
    exercise_questions: {
      question_number: number;
      question_type: string;
      prompt_en: string;
      prompt_vi: string;
      answer_key: { reference_solution_vi?: string; sample_english_sentence?: string } | null;
      explanation_vi: string | null;
    };
    exercise_attempts: {
      id: string;
      attempt_number: number;
      exercise_sessions: {
        id: string;
        students: { classes: { teacher_id: string } };
      };
    };
  } | null;

  if (!typed || typed.exercise_attempts.exercise_sessions.students.classes.teacher_id !== teacherId) {
    throw new Error("FORBIDDEN");
  }

  if (typed.exercise_questions.question_type !== "written") {
    throw new Error("Chỉ câu tự luận có ảnh mới chấm lại bằng Vision AI.");
  }

  const imagePaths = Array.isArray(typed.submitted_payload?.image_paths)
    ? typed.submitted_payload!.image_paths.filter((p): p is string => typeof p === "string" && p.length > 0)
    : [];

  if (imagePaths.length === 0) {
    throw new Error("Học sinh chưa tải ảnh bài làm cho câu này.");
  }

  const downloadedImages: Array<{ mimeType: string; base64: string }> = [];
  for (const p of imagePaths.slice(0, 3)) {
    const { data: blob } = await supabase.storage.from("student-submissions").download(p);
    if (blob) {
      const arrBuf = await blob.arrayBuffer();
      downloadedImages.push({
        mimeType: inferMime(p),
        base64: Buffer.from(arrBuf).toString("base64"),
      });
    }
  }

  if (downloadedImages.length === 0) {
    throw new Error("Không tải được ảnh bài làm từ bộ nhớ để AI chấm lại.");
  }

  const maxPts = Number(typed.max_points ?? 1.5);
  const ak = typed.exercise_questions.answer_key ?? {};
  const { gradesByQuestionId, modelUsed } = await gradeWrittenBatchWithAI([
    {
      questionId: typed.question_id,
      questionNumber: typed.exercise_questions.question_number,
      promptEn: typed.exercise_questions.prompt_en,
      promptVi: typed.exercise_questions.prompt_vi,
      referenceSolutionVi:
        ak.reference_solution_vi ?? typed.exercise_questions.explanation_vi ?? "",
      sampleEnglishSentence: ak.sample_english_sentence ?? "",
      maxPoints: maxPts,
      images: downloadedImages,
    },
  ]);

  const grade = gradesByQuestionId.get(typed.question_id);
  if (!grade) {
    throw new Error("AI không trả về kết quả hợp lệ cho câu hỏi này.");
  }

  const awarded = grade.score_awarded;
  const isFullCorrect = grade.is_final_answer_correct && awarded >= maxPts * 0.9;
  const needsReview = grade.confidence < 0.75 || grade.image_quality !== "clear";

  await supabase
    .from("attempt_answers")
    .update({
      is_correct: isFullCorrect,
      score_awarded: awarded,
      teacher_override_score: null,
      grading_status: "ai_graded",
      ai_feedback_vi:
        typed.exercise_attempts.attempt_number === 1
          ? grade.feedback_for_attempt_1_vi
          : grade.feedback_final_vi,
      ai_grading_details: grade,
      needs_teacher_review: needsReview,
    })
    .eq("id", answerId);

  const totals = await recalculateAttemptAndSessionScores(supabase, typed.attempt_id);
  return {
    grade,
    newAttemptTotal: totals.newAttemptTotal,
    newFinalScore: totals.newFinalScore,
    modelUsed,
  };
}
