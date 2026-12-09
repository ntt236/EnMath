import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  generateStudentAiEvaluation,
  type StudentMetricsSnapshot,
} from "@/lib/ai/student-evaluator";

export const dynamic = "force-dynamic";

const EvalRequestSchema = z.object({
  studentId: z.string().uuid(),
  forceRegenerate: z.boolean().optional(),
});

export async function GET(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const studentId = searchParams.get("studentId");
  if (!studentId) {
    return NextResponse.json({ error: "Thiếu studentId." }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const { data } = await supabase
    .from("ai_student_evaluations")
    .select("*")
    .eq("teacher_id", teacher.id)
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return NextResponse.json({ evaluation: data ?? null });
}

export async function POST(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = EvalRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Thiếu studentId hợp lệ." }, { status: 400 });
    }

    const { studentId, forceRegenerate } = parsed.data;
    const supabase = createSupabaseAdminClient();

    // Verify ownership
    const { data: student } = await supabase
      .from("students")
      .select("id, full_name, class_id, classes!inner(name, teacher_id)")
      .eq("id", studentId)
      .maybeSingle();

    const clsInfo = (
      student as unknown as { classes?: { name?: string; teacher_id?: string } }
    )?.classes;

    if (!student || clsInfo?.teacher_id !== teacher.id) {
      return NextResponse.json(
        { error: "Không tìm thấy học sinh thuộc lớp bạn phụ trách." },
        { status: 403 }
      );
    }

    if (!forceRegenerate) {
      const { data: cached } = await supabase
        .from("ai_student_evaluations")
        .select("*")
        .eq("teacher_id", teacher.id)
        .eq("student_id", studentId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (cached) {
        return NextResponse.json({ evaluation: cached, fromCache: true });
      }
    }

    // Aggregate real learning metrics from Supabase
    const [
      { count: totalUnitsCount },
      { data: sessions },
      { data: vocabProgress },
      { data: gameSessions },
    ] = await Promise.all([
      supabase.from("lesson_units").select("id", { count: "exact", head: true }),
      supabase
        .from("exercise_sessions")
        .select(
          "*, lesson_units!inner(title_vi, lessons!inner(lesson_number, chapters!inner(title_vi)))"
        )
        .eq("student_id", studentId),
      supabase
        .from("student_vocab_progress")
        .select("status, vocabulary_items!inner(term_en)")
        .eq("student_id", studentId),
      supabase
        .from("game_sessions")
        .select("badge_earned")
        .eq("student_id", studentId),
    ]);

    const sessionIds = (sessions ?? []).map((s) => s.id);
    const { data: attempts } = sessionIds.length
      ? await supabase
          .from("exercise_attempts")
          .select("*")
          .in("session_id", sessionIds)
          .order("attempt_number", { ascending: false })
      : { data: [] };

    const latestAttemptBySession = new Map<string, Record<string, unknown>>();
    for (const a of attempts ?? []) {
      if (!latestAttemptBySession.has(a.session_id)) {
        latestAttemptBySession.set(a.session_id, a as Record<string, unknown>);
      }
    }

    const latestAttemptIds = Array.from(latestAttemptBySession.values()).map((a) =>
      String(a.id)
    );
    const { data: writtenAnswers } = latestAttemptIds.length
      ? await supabase
          .from("attempt_answers")
          .select("attempt_id, ai_feedback_vi, teacher_comment")
          .in("attempt_id", latestAttemptIds)
          .not("ai_feedback_vi", "is", null)
      : { data: [] };

    const attemptedSessions = (sessions ?? []).filter(
      (s) => (s.attempts_used ?? 0) > 0
    );
    const completedSessions = (sessions ?? []).filter((s) => s.is_locked);
    const totalSec = (sessions ?? []).reduce(
      (acc, s) => acc + Number(s.total_duration_seconds ?? 0),
      0
    );

    const avgFinal =
      attemptedSessions.length > 0
        ? Math.round(
            (attemptedSessions.reduce(
              (a, s) => a + Number(s.final_score ?? 0),
              0
            ) /
              attemptedSessions.length) *
              100
          ) / 100
        : 0;

    const avgAtt1 =
      attemptedSessions.length > 0
        ? Math.round(
            (attemptedSessions.reduce(
              (a, s) => a + Number(s.attempt_1_score ?? 0),
              0
            ) /
              attemptedSessions.length) *
              100
          ) / 100
        : 0;

    const improved = attemptedSessions.filter(
      (s) => s.attempt_2_score !== null && s.attempt_1_score !== null
    );
    const avgImp =
      improved.length > 0
        ? Math.round(
            (improved.reduce(
              (a, s) =>
                a + (Number(s.attempt_2_score) - Number(s.attempt_1_score)),
              0
            ) /
              improved.length) *
              100
          ) / 100
        : 0;

    const masteredVocab = (vocabProgress ?? []).filter(
      (v) => v.status === "mastered"
    ).length;
    const needsReviewTerms = (vocabProgress ?? [])
      .filter((v) => v.status === "needs_review")
      .map(
        (v) =>
          (v.vocabulary_items as unknown as { term_en: string }).term_en
      );

    const badgesEarned = (gameSessions ?? []).filter(
      (g) => g.badge_earned
    ).length;

    const unitDetails = attemptedSessions.map((s) => {
      const lu = s.lesson_units as unknown as {
        title_vi: string;
        lessons: { lesson_number: number; chapters: { title_vi: string } };
      };
      const latestAtt = latestAttemptBySession.get(s.id);
      const notes = latestAtt
        ? (writtenAnswers ?? [])
            .filter((w) => w.attempt_id === String(latestAtt.id))
            .map((w) => w.teacher_comment || w.ai_feedback_vi || "")
            .filter(Boolean)
        : [];

      return {
        chapter_title: lu.lessons.chapters.title_vi,
        lesson_number: lu.lessons.lesson_number,
        unit_title: lu.title_vi,
        attempts_used: s.attempts_used,
        attempt_1_score:
          s.attempt_1_score !== null ? Number(s.attempt_1_score) : null,
        attempt_2_score:
          s.attempt_2_score !== null ? Number(s.attempt_2_score) : null,
        final_score: s.final_score !== null ? Number(s.final_score) : null,
        duration_minutes:
          Math.round((Number(s.total_duration_seconds ?? 0) / 60) * 10) / 10,
        part_scores: latestAtt
          ? {
              mcq: Number(latestAtt.score_mcq ?? 0),
              true_false: Number(latestAtt.score_true_false ?? 0),
              short_answer: Number(latestAtt.score_short_answer ?? 0),
              written: Number(latestAtt.score_written ?? 0),
            }
          : undefined,
        written_notes: notes,
      };
    });

    const snapshot: StudentMetricsSnapshot = {
      student_name: student.full_name,
      class_name: clsInfo?.name ?? "",
      units_attempted: attemptedSessions.length,
      units_completed: completedSessions.length,
      total_units: totalUnitsCount ?? 16,
      avg_final_score: avgFinal,
      avg_attempt_1_score: avgAtt1,
      avg_score_improvement: avgImp,
      total_study_minutes: Math.round((totalSec / 60) * 10) / 10,
      vocab_mastered_count: masteredVocab,
      vocab_needs_review_terms: needsReviewTerms,
      game_badges_earned: badgesEarned,
      unit_details: unitDetails,
    };

    const { report, modelUsed } = await generateStudentAiEvaluation(snapshot);

    const { data: saved, error: saveErr } = await supabase
      .from("ai_student_evaluations")
      .insert({
        teacher_id: teacher.id,
        student_id: studentId,
        class_id: student.class_id,
        scope: "overall",
        summary_vi: report.summary_vi,
        strengths: report.strengths,
        weaknesses: report.weaknesses,
        english_math_vocab_gap: report.english_math_vocab_gap,
        action_plan: report.action_plan,
        parent_message_draft_vi: report.parent_message_draft_vi,
        metrics_snapshot: {
          ...snapshot,
          overall_level: report.overall_level,
          math_competency_analysis: report.math_competency_analysis,
          behavior_insights_vi: report.behavior_insights_vi,
        },
        model_used: modelUsed,
      })
      .select("*")
      .single();

    if (saveErr) {
      console.error("[Save ai_student_evaluations error]", saveErr);
      return NextResponse.json(
        { error: "Đã tạo đánh giá nhưng không lưu được vào DB." },
        { status: 500 }
      );
    }

    return NextResponse.json({ evaluation: saved, fromCache: false });
  } catch (err) {
    console.error("[POST /api/teacher/ai-evaluate]", err);
    return NextResponse.json(
      { error: "Không thể tạo đánh giá AI lúc này. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
