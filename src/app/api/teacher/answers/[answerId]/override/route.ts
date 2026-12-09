import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const OverrideSchema = z.object({
  score: z.number().min(0).max(10).optional(),
  comment: z.string().trim().max(500).optional(),
  action: z.enum(["override", "approve"]).optional(),
});

export async function POST(
  request: Request,
  context: { params: Promise<{ answerId: string }> }
) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const { answerId } = await context.params;
    const body = await request.json();
    const parsed = OverrideSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Dữ liệu chấm lại không hợp lệ." }, { status: 400 });
    }

    const action = parsed.data.action ?? "override";
    if (action === "override" && typeof parsed.data.score !== "number") {
      return NextResponse.json({ error: "Vui lòng nhập điểm chấm lại hợp lệ." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();

    // Load answer + attempt + session + ownership check
    const { data: ans } = await supabase
      .from("attempt_answers")
      .select(
        "id, attempt_id, max_points, score_awarded, teacher_override_score, exercise_attempts!inner(id, session_id, attempt_number, total_score, exercise_sessions!inner(id, student_id, attempts_used, attempt_1_score, attempt_2_score, max_score, students!inner(class_id, classes!inner(teacher_id))))"
      )
      .eq("id", answerId)
      .maybeSingle();

    const attInfo = (
      ans as unknown as {
        exercise_attempts?: {
          id: string;
          session_id: string;
          attempt_number: number;
          total_score: number;
          exercise_sessions: {
            id: string;
            attempts_used: number;
            attempt_1_score: number | null;
            attempt_2_score: number | null;
            max_score: number;
            students: { classes: { teacher_id: string } };
          };
        };
      }
    )?.exercise_attempts;

    if (!ans || attInfo?.exercise_sessions.students.classes.teacher_id !== teacher.id) {
      return NextResponse.json(
        { error: "Không có quyền chấm lại bài này." },
        { status: 403 }
      );
    }

    const maxPts = Number(ans.max_points ?? 1.5);
    const nowIso = new Date().toISOString();

    if (action === "approve") {
      await supabase
        .from("attempt_answers")
        .update({
          needs_teacher_review: false,
          teacher_reviewed_at: nowIso,
          ...(parsed.data.comment !== undefined
            ? { teacher_comment: parsed.data.comment || null }
            : {}),
        })
        .eq("id", answerId);

      const effectiveScore = Number(
        ans.teacher_override_score ?? ans.score_awarded ?? 0
      );
      return NextResponse.json({
        ok: true,
        action: "approve",
        newQuestionScore: effectiveScore,
        newAttemptTotal: Number(attInfo.total_score ?? 0),
      });
    }

    // Allow up to maxPts + 0.25 if teacher grants English bonus manually
    const clampedScore =
      Math.round(Math.max(0, Math.min(parsed.data.score as number, maxPts + 0.25)) * 100) /
      100;

    // 1. Update attempt_answers
    await supabase
      .from("attempt_answers")
      .update({
        teacher_override_score: clampedScore,
        teacher_comment: parsed.data.comment?.trim() ? parsed.data.comment.trim() : null,
        teacher_reviewed_at: nowIso,
        grading_status: "teacher_overridden",
        needs_teacher_review: false,
        is_correct: clampedScore >= maxPts * 0.9,
      })
      .eq("id", answerId);

    // 2. Recalculate attempt totals cleanly from all answers in this attempt
    const { data: allAnswers } = await supabase
      .from("attempt_answers")
      .select("score_awarded, teacher_override_score, exercise_questions!inner(part_number)")
      .eq("attempt_id", attInfo.id);

    let s1 = 0;
    let s2 = 0;
    let s3 = 0;
    let s4 = 0;
    for (const a of allAnswers ?? []) {
      const pts = Number(a.teacher_override_score ?? a.score_awarded ?? 0);
      const part = (a.exercise_questions as unknown as { part_number: number })
        .part_number;
      if (part === 1) s1 += pts;
      else if (part === 2) s2 += pts;
      else if (part === 3) s3 += pts;
      else s4 += pts;
    }

    const maxSessScore = Number(attInfo.exercise_sessions.max_score ?? 10);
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
      .eq("id", attInfo.id);

    // 3. Update parent exercise_sessions scores without overwriting Attempt 2 final_score if editing Attempt 1
    const sess = attInfo.exercise_sessions;
    const nextAtt1 =
      attInfo.attempt_number === 1
        ? newTotal
        : sess.attempt_1_score !== null
          ? Number(sess.attempt_1_score)
          : null;
    const nextAtt2 =
      attInfo.attempt_number >= 2
        ? newTotal
        : sess.attempt_2_score !== null
          ? Number(sess.attempt_2_score)
          : null;
    const nextFinal = nextAtt2 ?? nextAtt1 ?? newTotal;

    const sessUpdate: Record<string, unknown> = {
      attempt_1_score: nextAtt1,
      attempt_2_score: nextAtt2,
      final_score: nextFinal,
      updated_at: nowIso,
    };

    await supabase
      .from("exercise_sessions")
      .update(sessUpdate)
      .eq("id", attInfo.session_id);

    return NextResponse.json({
      ok: true,
      action: "override",
      newQuestionScore: clampedScore,
      newAttemptTotal: newTotal,
      newFinalScore: nextFinal,
    });
  } catch (err) {
    console.error("[POST /api/teacher/answers/[answerId]/override]", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi lưu điểm." }, { status: 500 });
  }
}
