import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isShortAnswerCorrect } from "@/lib/grading/short-answer-normalizer";
import {
  gradeWrittenBatchWithAI,
  type WrittenGradingInputItem,
} from "@/lib/grading/ai-vision-grader";

const SubmitSchema = z.object({
  unitId: z.number().int().positive(),
  elapsedSeconds: z.number().int().min(0).max(7200).optional(),
  answers: z.record(
    z.string(),
    z.object({
      selected_key: z.string().optional(),
      sub_answers: z.record(z.string(), z.boolean()).optional(),
      raw_text: z.string().optional(),
      image_paths: z.array(z.string()).max(3).optional(),
    })
  ),
});

function inferMime(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith(".png")) return "image/png";
  if (lower.endsWith(".webp")) return "image/webp";
  return "image/jpeg";
}

export async function POST(request: Request) {
  try {
    const student = await getStudentSession();
    if (!student) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = SubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu nộp bài không hợp lệ." },
        { status: 400 }
      );
    }

    const { unitId, elapsedSeconds, answers } = parsed.data;
    const supabase = createSupabaseAdminClient();

    // 1. Load or create session and enforce strict 2-attempt ceiling
    let { data: session } = await supabase
      .from("exercise_sessions")
      .select("*")
      .eq("student_id", student.studentId)
      .eq("unit_id", unitId)
      .maybeSingle();

    if (!session) {
      const { data: created, error: createErr } = await supabase
        .from("exercise_sessions")
        .insert({
          student_id: student.studentId,
          unit_id: unitId,
          attempts_used: 0,
          is_locked: false,
          started_at: new Date().toISOString(),
          max_score: 10.0,
        })
        .select("*")
        .single();
      if (createErr || !created) {
        return NextResponse.json(
          { error: "Không thể khởi tạo phiên làm bài." },
          { status: 500 }
        );
      }
      session = created;
    }

    if (session.is_locked || session.attempts_used >= 2) {
      return NextResponse.json(
        { error: "Bạn đã hoàn thành tối đa 2 lượt làm bài cho phần này." },
        { status: 403 }
      );
    }

    const attemptNumber = (session.attempts_used + 1) as 1 | 2;

    // 2. Load questions (server-side with answer_key)
    const { data: questions, error: qErr } = await supabase
      .from("exercise_questions")
      .select("*")
      .eq("unit_id", unitId)
      .order("part_number", { ascending: true })
      .order("question_number", { ascending: true });

    if (qErr || !questions || questions.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy đề bài." },
        { status: 404 }
      );
    }

    // 3. If Attempt 2, load Attempt 1 answers to lock & carry over already-correct items
    const prevAnswerByQ = new Map<string, Record<string, unknown>>();
    if (attemptNumber === 2) {
      const { data: att1 } = await supabase
        .from("exercise_attempts")
        .select("id")
        .eq("session_id", session.id)
        .eq("attempt_number", 1)
        .maybeSingle();

      if (att1) {
        const { data: att1Answers } = await supabase
          .from("attempt_answers")
          .select("*")
          .eq("attempt_id", att1.id);
        for (const a of att1Answers ?? []) {
          prevAnswerByQ.set(String(a.question_id), a as Record<string, unknown>);
        }
      }
    }

    // 4. Prepare written batch for Vision AI (only for non-locked written questions with images)
    const writtenBatchInputs: WrittenGradingInputItem[] = [];
    const writtenQuestionsNeedingAi = new Set<string>();

    for (const q of questions) {
      if (q.question_type !== "written") continue;
      const submitted = answers[q.id];
      // Guard path ownership: every uploaded path must start with this student's prefix
      const studentPrefix = `${student.classId}/${student.studentId}/unit-${unitId}/`;
      const validPaths = (submitted?.image_paths ?? []).filter((p) =>
        p.startsWith(studentPrefix)
      );

      if (validPaths.length > 0) {
        const downloadedImages: Array<{ mimeType: string; base64: string }> = [];
        for (const p of validPaths) {
          const { data: blob } = await supabase.storage
            .from("student-submissions")
            .download(p);
          if (blob) {
            const arrBuf = await blob.arrayBuffer();
            downloadedImages.push({
              mimeType: inferMime(p),
              base64: Buffer.from(arrBuf).toString("base64"),
            });
          }
        }

        if (downloadedImages.length > 0) {
          const ak = (q.answer_key ?? {}) as {
            reference_solution_vi?: string;
            sample_english_sentence?: string;
          };
          writtenBatchInputs.push({
            questionId: q.id,
            questionNumber: q.question_number,
            promptEn: q.prompt_en,
            promptVi: q.prompt_vi,
            referenceSolutionVi: ak.reference_solution_vi ?? q.explanation_vi ?? "",
            sampleEnglishSentence: ak.sample_english_sentence ?? "",
            maxPoints: Number(q.points),
            images: downloadedImages,
          });
          writtenQuestionsNeedingAi.add(q.id);
        }
      }
    }

    // Call Batched Dual-Endpoint Vision AI (1 request for all written questions!)
    let aiGradesMap = new Map<
      string,
      Awaited<ReturnType<typeof gradeWrittenBatchWithAI>>["gradesByQuestionId"] extends Map<
        string,
        infer V
      >
        ? V
        : never
    >();
    let aiBatchError: string | null = null;

    if (writtenBatchInputs.length > 0) {
      try {
        const res = await gradeWrittenBatchWithAI(writtenBatchInputs);
        aiGradesMap = res.gradesByQuestionId;
      } catch (err) {
        console.error("[AI Vision Batch Grading Failed]", err);
        aiBatchError =
          err instanceof Error ? err.message : "Vision AI tạm thời quá tải.";
      }
    }

    // 5. Grade all 4 parts deterministically
    // If Attempt 2 is submitted after student ALREADY got 100% of objective (Parts I-III) right on Attempt 1,
    // preserve their verified 100% objective answers so they only need to submit/improve Part IV.
    const preservedAtt1ObjectiveByQId = new Map<
      string,
      {
        submitted_payload: Record<string, unknown>;
        sub_results: Record<string, boolean> | null;
        score_awarded: number;
      }
    >();

    if (attemptNumber === 2) {
      const { data: att1Row } = await supabase
        .from("exercise_attempts")
        .select("id, attempt_answers(question_id, submitted_payload, is_correct, sub_results, score_awarded)")
        .eq("session_id", session.id)
        .eq("attempt_number", 1)
        .maybeSingle();

      const att1Answers = (
        (att1Row?.attempt_answers as Array<{
          question_id: string;
          submitted_payload: Record<string, unknown>;
          is_correct: boolean | null;
          sub_results: Record<string, boolean> | null;
          score_awarded: number;
        }> | undefined) ?? []
      );
      const att1Map = new Map(att1Answers.map((a) => [a.question_id, a]));
      const objectiveQs = questions.filter((q) => q.question_type !== "written");
      const att1AllObjectiveRight =
        objectiveQs.length > 0 &&
        objectiveQs.every((q) => att1Map.get(q.id)?.is_correct === true);

      if (att1AllObjectiveRight) {
        for (const q of objectiveQs) {
          const prev = att1Map.get(q.id);
          if (prev) {
            preservedAtt1ObjectiveByQId.set(q.id, {
              submitted_payload: prev.submitted_payload ?? {},
              sub_results: prev.sub_results ?? null,
              score_awarded: Number(prev.score_awarded ?? q.points),
            });
          }
        }
      }
    }

    let scoreMcq = 0;
    let scoreTrueFalse = 0;
    let scoreShortAnswer = 0;
    let scoreWritten = 0;
    let maxTotalScore = 0;

    const answerRowsToInsert: Array<Record<string, unknown>> = [];

    for (const q of questions) {
      const maxPts = Number(q.points);
      maxTotalScore += maxPts;
      const submitted = answers[q.id] ?? {};

      // Preserve 100%-correct objective answers from Attempt 1 when redoing Part IV on Attempt 2
      const preserved = preservedAtt1ObjectiveByQId.get(q.id);
      if (preserved && q.question_type !== "written") {
        const awarded = preserved.score_awarded;
        if (q.question_type === "mcq") scoreMcq += awarded;
        else if (q.question_type === "true_false") scoreTrueFalse += awarded;
        else if (q.question_type === "short_answer") scoreShortAnswer += awarded;

        answerRowsToInsert.push({
          question_id: q.id,
          submitted_payload: preserved.submitted_payload,
          is_correct: true,
          sub_results: preserved.sub_results,
          score_awarded: awarded,
          max_points: maxPts,
          locked_from_attempt_1: true,
          grading_status: "auto_graded",
          ai_feedback_vi: null,
          ai_grading_details: null,
          needs_teacher_review: false,
        });
        continue;
      }

      if (q.question_type === "mcq") {
        const correctKey = String(
          (q.answer_key as { correct_key?: string })?.correct_key ?? ""
        ).toUpperCase();
        const selectedKey = String(submitted.selected_key ?? "").toUpperCase();
        const isCorrect = Boolean(selectedKey) && selectedKey === correctKey;
        const awarded = isCorrect ? maxPts : 0;
        scoreMcq += awarded;

        answerRowsToInsert.push({
          question_id: q.id,
          submitted_payload: { selected_key: selectedKey },
          is_correct: isCorrect,
          sub_results: null,
          score_awarded: awarded,
          max_points: maxPts,
          locked_from_attempt_1: false,
          grading_status: "auto_graded",
          ai_feedback_vi: null,
          ai_grading_details: null,
          needs_teacher_review: false,
        });
      } else if (q.question_type === "true_false") {
        const expectedSubs =
          (q.answer_key as { sub_answers?: Record<string, boolean> })
            ?.sub_answers ?? {};

        const mergedSubs: Record<string, boolean> = {};
        const subResults: Record<string, boolean> = {};
        const keys = Object.keys(expectedSubs);
        let rightCount = 0;

        for (const k of keys) {
          const val = submitted.sub_answers?.[k];
          if (typeof val === "boolean") {
            mergedSubs[k] = val;
            const ok = val === expectedSubs[k];
            subResults[k] = ok;
            if (ok) rightCount++;
          } else {
            subResults[k] = false;
          }
        }

        const awarded =
          keys.length > 0
            ? Math.round((maxPts * (rightCount / keys.length)) * 100) / 100
            : 0;
        const allCorrect = keys.length > 0 && rightCount === keys.length;
        scoreTrueFalse += awarded;

        answerRowsToInsert.push({
          question_id: q.id,
          submitted_payload: { sub_answers: mergedSubs },
          is_correct: allCorrect,
          sub_results: subResults,
          score_awarded: awarded,
          max_points: maxPts,
          locked_from_attempt_1: false,
          grading_status: "auto_graded",
          ai_feedback_vi: null,
          ai_grading_details: null,
          needs_teacher_review: false,
        });
      } else if (q.question_type === "short_answer") {
        const accepted =
          (q.answer_key as { accepted_answers?: string[] })?.accepted_answers ??
          [];
        const rawText = String(submitted.raw_text ?? "");
        const { isCorrect, normalized } = isShortAnswerCorrect(rawText, accepted);
        const awarded = isCorrect ? maxPts : 0;
        scoreShortAnswer += awarded;

        answerRowsToInsert.push({
          question_id: q.id,
          submitted_payload: { raw_text: rawText, normalized },
          is_correct: isCorrect,
          sub_results: null,
          score_awarded: awarded,
          max_points: maxPts,
          locked_from_attempt_1: false,
          grading_status: "auto_graded",
          ai_feedback_vi: null,
          ai_grading_details: null,
          needs_teacher_review: false,
        });
      } else if (q.question_type === "written") {
        const studentPrefix = `${student.classId}/${student.studentId}/unit-${unitId}/`;
        const validPaths = (submitted.image_paths ?? []).filter((p) =>
          p.startsWith(studentPrefix)
        );

        if (!writtenQuestionsNeedingAi.has(q.id)) {
          answerRowsToInsert.push({
            question_id: q.id,
            submitted_payload: { image_paths: validPaths },
            is_correct: false,
            sub_results: null,
            score_awarded: 0,
            max_points: maxPts,
            locked_from_attempt_1: false,
            grading_status: "auto_graded",
            ai_feedback_vi:
              "Em chưa tải ảnh bài làm tự luận cho câu này. Hãy viết ra giấy rồi chụp ảnh nộp lại nhé.",
            ai_grading_details: null,
            needs_teacher_review: false,
          });
        } else {
          const grade = aiGradesMap.get(q.id);
          if (grade) {
            const awarded = grade.score_awarded;
            const isFullCorrect =
              grade.is_final_answer_correct && awarded >= maxPts * 0.9;
            const needsReview =
              grade.confidence < 0.75 || grade.image_quality !== "clear";
            scoreWritten += awarded;

            answerRowsToInsert.push({
              question_id: q.id,
              submitted_payload: { image_paths: validPaths },
              is_correct: isFullCorrect,
              sub_results: null,
              score_awarded: awarded,
              max_points: maxPts,
              locked_from_attempt_1: false,
              grading_status: "ai_graded",
              ai_feedback_vi:
                attemptNumber === 1
                  ? grade.feedback_for_attempt_1_vi
                  : grade.feedback_final_vi,
              ai_grading_details: grade,
              needs_teacher_review: needsReview,
            });
          } else {
            // AI failed transiently — preserve student's photo & flag for teacher
            answerRowsToInsert.push({
              question_id: q.id,
              submitted_payload: { image_paths: validPaths },
              is_correct: false,
              sub_results: null,
              score_awarded: 0,
              max_points: maxPts,
              locked_from_attempt_1: false,
              grading_status: "ai_failed",
              ai_feedback_vi:
                "Hệ thống AI chấm ảnh đang bận nên chưa chấm ngay được câu này. Ảnh bài làm của em đã được lưu an toàn để thầy/cô chấm hoặc chấm lại.",
              ai_grading_details: { error: aiBatchError ?? "missing_result" },
              needs_teacher_review: true,
            });
          }
        }
      }
    }

    // Cap overall exercise score at maxTotalScore (e.g. 10.0) while preserving English bonus credit inside Part IV
    const rawTotal = scoreMcq + scoreTrueFalse + scoreShortAnswer + scoreWritten;
    const totalScore =
      Math.round(Math.min(maxTotalScore, rawTotal) * 100) / 100;

    // Calculate server-safe duration
    const nowIso = new Date().toISOString();
    const serverElapsed = Math.max(
      1,
      Math.min(
        7200,
        Math.round(
          (Date.now() - new Date(session.started_at).getTime()) / 1000
        )
      )
    );
    const attemptDuration =
      typeof elapsedSeconds === "number" && elapsedSeconds > 0
        ? Math.min(elapsedSeconds, serverElapsed + 30)
        : serverElapsed;

    // 6. Clean up any incomplete orphan attempt for (session_id, attempt_number) before inserting
    await supabase
      .from("exercise_attempts")
      .delete()
      .eq("session_id", session.id)
      .eq("attempt_number", attemptNumber);

    const { data: attemptRow, error: attErr } = await supabase
      .from("exercise_attempts")
      .insert({
        session_id: session.id,
        attempt_number: attemptNumber,
        started_at: session.started_at,
        submitted_at: nowIso,
        duration_seconds: attemptDuration,
        score_mcq: Math.round(scoreMcq * 100) / 100,
        score_true_false: Math.round(scoreTrueFalse * 100) / 100,
        score_short_answer: Math.round(scoreShortAnswer * 100) / 100,
        score_written: Math.round(scoreWritten * 100) / 100,
        total_score: totalScore,
      })
      .select("id")
      .single();

    if (attErr || !attemptRow) {
      console.error("[Insert exercise_attempts error]", attErr);
      return NextResponse.json(
        { error: "Không thể lưu kết quả lượt làm bài." },
        { status: 500 }
      );
    }

    // 7. Insert attempt_answers rows (rollback attempt if answers insert fails)
    const rowsWithAttemptId = answerRowsToInsert.map((r) => ({
      ...r,
      attempt_id: attemptRow.id,
    }));

    const { error: ansErr } = await supabase
      .from("attempt_answers")
      .insert(rowsWithAttemptId);

    if (ansErr) {
      console.error("[Insert attempt_answers error]", ansErr);
      await supabase.from("exercise_attempts").delete().eq("id", attemptRow.id);
      return NextResponse.json(
        { error: "Không thể lưu chi tiết từng câu trả lời." },
        { status: 500 }
      );
    }

    // 8. Lock session on Attempt 2, or if Attempt 1 has ZERO wrong questions overall
    // (When only objective Parts I-III are 100% right on Attempt 1, Parts I-III unlock answers immediately while Part IV remains open for Attempt 2)
    const anyAiFailed = answerRowsToInsert.some(
      (r) => r.grading_status === "ai_failed"
    );
    const allQuestionsCorrect =
      !anyAiFailed &&
      answerRowsToInsert.length > 0 &&
      answerRowsToInsert.every((r) => r.is_correct === true);
    const objectiveQuestionIds = new Set(
      questions.filter((q) => q.question_type !== "written").map((q) => q.id)
    );
    const objectiveAllCorrect =
      objectiveQuestionIds.size > 0 &&
      answerRowsToInsert
        .filter((r) => objectiveQuestionIds.has(String(r.question_id)))
        .every((r) => r.is_correct === true);
    const isNowLocked = attemptNumber === 2 || allQuestionsCorrect;

    const totalDurationSeconds =
      attemptNumber === 1
        ? attemptDuration
        : (session.total_duration_seconds ?? 0) + attemptDuration;

    const { error: sessErr } = await supabase
      .from("exercise_sessions")
      .update({
        attempts_used: attemptNumber,
        is_locked: isNowLocked,
        completed_at: isNowLocked ? nowIso : null,
        total_duration_seconds: totalDurationSeconds,
        ...(attemptNumber === 1
          ? { attempt_1_score: totalScore }
          : { attempt_2_score: totalScore }),
        final_score: totalScore,
        max_score: Math.round(maxTotalScore * 100) / 100,
        updated_at: nowIso,
      })
      .eq("id", session.id);

    if (sessErr) {
      console.error("[Update exercise_sessions error]", sessErr);
    }

    return NextResponse.json({
      ok: true,
      attemptNumber,
      isLocked: isNowLocked,
      objectiveAllCorrect,
      totalScore,
      maxScore: Math.round(maxTotalScore * 100) / 100,
      breakdown: {
        mcq: Math.round(scoreMcq * 100) / 100,
        true_false: Math.round(scoreTrueFalse * 100) / 100,
        short_answer: Math.round(scoreShortAnswer * 100) / 100,
        written: Math.round(scoreWritten * 100) / 100,
      },
    });
  } catch (err) {
    console.error("[POST /api/student/exercises/submit]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi chấm bài." },
      { status: 500 }
    );
  }
}
