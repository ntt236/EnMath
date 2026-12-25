import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedAnalyticsCurriculum } from "@/lib/cache/curriculum-cache";
import { aiGateway } from "@/lib/ai/gateway";
import { regradeWrittenAnswerWithAI } from "@/lib/teacher/recovery";
import { compareVietnameseStudentName } from "@/lib/utils";

export const dynamic = "force-dynamic";

const IncidentPostSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("check_ai_health") }),
  z.object({
    action: z.literal("regrade_answer"),
    answerId: z.string().uuid(),
  }),
  z.object({ action: z.literal("regrade_all_failed") }),
  z.object({
    action: z.literal("reset_stale_session"),
    sessionId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("bulk_reset_stale_unsubmitted"),
  }),
]);

function countKeys(raw: string | undefined): number {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 10 && !s.includes("your_")).length;
}

export async function GET() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const supabase = createSupabaseAdminClient();

    const [{ data: classes }, curriculum] = await Promise.all([
      supabase
        .from("classes")
        .select("id, name, academic_year")
        .eq("teacher_id", teacher.id)
        .eq("is_active", true)
        .order("name", { ascending: true }),
      getCachedAnalyticsCurriculum(),
    ]);

    const classList = classes ?? [];
    const teacherClassIds = classList.map((c) => c.id);
    const classNameMap = new Map(classList.map((c) => [c.id, c.name]));

    const unitMap = new Map(curriculum.units.map((u) => [u.id, u]));
    const lessonMap = new Map(curriculum.lessons.map((l) => [l.id, l]));

    const aiConfig = {
      primaryModel: process.env.AI_PRIMARY_MODEL ?? "gemini-3-flash-preview",
      fallbackModel: process.env.AI_FALLBACK_MODEL ?? "gemini-3.1-flash-lite-preview",
      vertexKeyCount: countKeys(process.env.VERTEX_API_KEYS),
      geminiKeyCount: countKeys(process.env.GEMINI_API_KEYS),
      maxConcurrency: Number(process.env.AI_MAX_CONCURRENCY ?? 6),
    };

    if (teacherClassIds.length === 0) {
      return NextResponse.json({
        summary: {
          aiFailedCount: 0,
          pendingReviewCount: 0,
          staleSessionCount: 0,
          totalClasses: 0,
          totalStudents: 0,
        },
        aiIssues: [],
        staleSessions: [],
        students: [],
        lessons: curriculum.lessons,
        units: curriculum.units,
        aiConfig,
      });
    }

    const { data: students } = await supabase
      .from("students")
      .select(
        "id, class_id, full_name, student_code, last_login_at, failed_pin_attempts, pin_locked_until"
      )
      .in("class_id", teacherClassIds)
      .eq("is_active", true);

    const studentList = [...(students ?? [])].sort((a, b) =>
      compareVietnameseStudentName(a.full_name, b.full_name)
    );
    const studentMap = new Map(studentList.map((s) => [s.id, s]));
    const studentIds = studentList.map((s) => s.id);

    if (studentIds.length === 0) {
      return NextResponse.json({
        summary: {
          aiFailedCount: 0,
          pendingReviewCount: 0,
          staleSessionCount: 0,
          totalClasses: classList.length,
          totalStudents: 0,
        },
        aiIssues: [],
        staleSessions: [],
        students: [],
        lessons: curriculum.lessons,
        units: curriculum.units,
        aiConfig,
      });
    }

    const { data: sessions } = await supabase
      .from("exercise_sessions")
      .select(
        "id, student_id, unit_id, attempts_used, is_locked, started_at, updated_at, total_duration_seconds, final_score"
      )
      .in("student_id", studentIds)
      .order("updated_at", { ascending: false });

    const sessionList = sessions ?? [];
    const sessionIds = sessionList.map((s) => s.id);
    const sessionMap = new Map(sessionList.map((s) => [s.id, s]));

    const nowMs = Date.now();
    const TWO_HOURS_MS = 2 * 3600 * 1000;

    // Identify stale / abnormal sessions:
    // 1. Opened at Attempt 0 > 2 hours ago and never submitted (phantom 2h+ timer)
    // 2. Duration hit cap (>= 7200s) while still unlocked
    const staleSessions: Array<{
      sessionId: string;
      studentId: string;
      studentName: string;
      studentCode: string;
      className: string;
      unitId: number;
      lessonNumber: number;
      unitOrder: number;
      unitTitleVi: string;
      attemptsUsed: number;
      isLocked: boolean;
      totalDurationSeconds: number;
      idleMinutes: number;
      startedAt: string;
      reason: string;
    }> = [];

    for (const s of sessionList) {
      if (s.is_locked) continue;
      const startMs = new Date(s.started_at).getTime();
      const idleMs = Number.isFinite(startMs) ? nowMs - startMs : 0;
      const isUnsubmittedOld = (s.attempts_used ?? 0) === 0 && idleMs > TWO_HOURS_MS;
      const isExcessDuration = Number(s.total_duration_seconds ?? 0) >= 7200;

      if (!isUnsubmittedOld && !isExcessDuration) continue;

      const stu = studentMap.get(s.student_id);
      const unit = unitMap.get(s.unit_id);
      const lesson = unit ? lessonMap.get(unit.lesson_id) : undefined;
      if (!stu || !unit || !lesson) continue;

      staleSessions.push({
        sessionId: s.id,
        studentId: stu.id,
        studentName: stu.full_name,
        studentCode: stu.student_code ?? "",
        className: classNameMap.get(stu.class_id) ?? "",
        unitId: unit.id,
        lessonNumber: lesson.lesson_number,
        unitOrder: unit.unit_order,
        unitTitleVi: unit.title_vi,
        attemptsUsed: Number(s.attempts_used ?? 0),
        isLocked: Boolean(s.is_locked),
        totalDurationSeconds: Number(s.total_duration_seconds ?? 0),
        idleMinutes: Math.max(0, Math.round(idleMs / 60000)),
        startedAt: s.started_at,
        reason: isUnsubmittedOld
          ? `Mở đề chưa nộp cách đây ${Math.max(2, Math.round(idleMs / 3600000))} giờ`
          : "Thời gian lưu đạt mức trần (>= 120 phút)",
      });
    }

    // Fetch AI-failed or teacher-review-pending written answers
    const aiIssues: Array<{
      answerId: string;
      studentId: string;
      studentName: string;
      className: string;
      lessonNumber: number;
      unitOrder: number;
      unitTitleVi: string;
      attemptNumber: number;
      questionNumber: number;
      gradingStatus: string;
      needsTeacherReview: boolean;
      scoreAwarded: number;
      maxPoints: number;
      imageCount: number;
      aiFeedbackVi: string | null;
      submittedAt: string;
    }> = [];

    if (sessionIds.length > 0) {
      const { data: flaggedAnswers } = await supabase
        .from("attempt_answers")
        .select(
          "id, grading_status, needs_teacher_review, score_awarded, max_points, ai_feedback_vi, submitted_payload, created_at, teacher_reviewed_at, exercise_questions!inner(question_number, question_type), exercise_attempts!inner(session_id, attempt_number, submitted_at)"
        )
        .in("exercise_attempts.session_id", sessionIds)
        .or("grading_status.eq.ai_failed,and(needs_teacher_review.eq.true,teacher_reviewed_at.is.null)");

      for (const row of flaggedAnswers ?? []) {
        const att = row.exercise_attempts as unknown as {
          session_id: string;
          attempt_number: number;
          submitted_at: string;
        };
        const q = row.exercise_questions as unknown as {
          question_number: number;
          question_type: string;
        };
        const sess = sessionMap.get(att.session_id);
        const stu = sess ? studentMap.get(sess.student_id) : undefined;
        const unit = sess ? unitMap.get(sess.unit_id) : undefined;
        const lesson = unit ? lessonMap.get(unit.lesson_id) : undefined;
        if (!sess || !stu || !unit || !lesson) continue;

        const payload = (row.submitted_payload ?? {}) as { image_paths?: string[] };
        const imgCount = Array.isArray(payload.image_paths) ? payload.image_paths.length : 0;

        aiIssues.push({
          answerId: row.id,
          studentId: stu.id,
          studentName: stu.full_name,
          className: classNameMap.get(stu.class_id) ?? "",
          lessonNumber: lesson.lesson_number,
          unitOrder: unit.unit_order,
          unitTitleVi: unit.title_vi,
          attemptNumber: att.attempt_number,
          questionNumber: q.question_number,
          gradingStatus: String(row.grading_status),
          needsTeacherReview: Boolean(row.needs_teacher_review),
          scoreAwarded: Number(row.score_awarded ?? 0),
          maxPoints: Number(row.max_points ?? 1.5),
          imageCount: imgCount,
          aiFeedbackVi: row.ai_feedback_vi,
          submittedAt: att.submitted_at ?? row.created_at,
        });
      }

      aiIssues.sort((a, b) => {
        if (a.gradingStatus === "ai_failed" && b.gradingStatus !== "ai_failed") return -1;
        if (b.gradingStatus === "ai_failed" && a.gradingStatus !== "ai_failed") return 1;
        return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      });
    }

    const aiFailedCount = aiIssues.filter((i) => i.gradingStatus === "ai_failed").length;
    const pendingReviewCount = aiIssues.filter(
      (i) => i.gradingStatus !== "ai_failed" && i.needsTeacherReview
    ).length;

    const pinLockedStudents = studentList
      .filter((s) => {
        const lockedUntil = s.pin_locked_until
          ? new Date(s.pin_locked_until).getTime()
          : 0;
        return lockedUntil > nowMs || Number(s.failed_pin_attempts ?? 0) >= 5;
      })
      .map((s) => ({
        studentId: s.id,
        fullName: s.full_name,
        studentCode: s.student_code ?? "",
        className: classNameMap.get(s.class_id) ?? "",
        failedAttempts: Number(s.failed_pin_attempts ?? 0),
        lockedUntil: s.pin_locked_until,
      }));

    return NextResponse.json({
      summary: {
        aiFailedCount,
        pendingReviewCount,
        staleSessionCount: staleSessions.length,
        pinLockedCount: pinLockedStudents.length,
        totalClasses: classList.length,
        totalStudents: studentList.length,
      },
      aiIssues,
      staleSessions,
      pinLockedStudents,
      students: studentList.map((s) => ({
        id: s.id,
        fullName: s.full_name,
        studentCode: s.student_code ?? "",
        classId: s.class_id,
        className: classNameMap.get(s.class_id) ?? "",
        lastLoginAt: s.last_login_at,
      })),
      lessons: curriculum.lessons,
      units: curriculum.units,
      aiConfig,
    });
  } catch (err) {
    console.error("[GET /api/teacher/incidents]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi quét trạng thái hệ thống." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = IncidentPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const payload = parsed.data;

    if (payload.action === "check_ai_health") {
      const dbStart = Date.now();
      const { error: dbErr } = await supabase.from("chapters").select("id").limit(1);
      const dbLatencyMs = Date.now() - dbStart;

      const aiStart = Date.now();
      try {
        const { result, modelUsed, slotId } = await aiGateway.execute(
          async (client, model) => {
            const resp = await client.models.generateContent({
              model,
              contents: [{ role: "user", parts: [{ text: "Reply OK only." }] }],
              config: { temperature: 0, maxOutputTokens: 16 },
            });
            return resp.text?.trim() || "OK";
          }
        );
        return NextResponse.json({
          ok: true,
          dbOk: !dbErr,
          dbLatencyMs,
          aiOk: true,
          aiLatencyMs: Date.now() - aiStart,
          modelUsed,
          slotId,
          sampleReply: result,
        });
      } catch (aiErr) {
        return NextResponse.json({
          ok: false,
          dbOk: !dbErr,
          dbLatencyMs,
          aiOk: false,
          aiLatencyMs: Date.now() - aiStart,
          error: aiErr instanceof Error ? aiErr.message : "AI Gateway unavailable",
        });
      }
    }

    if (payload.action === "regrade_answer") {
      try {
        const res = await regradeWrittenAnswerWithAI(
          supabase,
          teacher.id,
          payload.answerId
        );
        return NextResponse.json({
          ok: true,
          scoreAwarded: res.grade.score_awarded,
          newAttemptTotal: res.newAttemptTotal,
          modelUsed: res.modelUsed,
        });
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Không thể chấm lại bằng AI.";
        const status = msg === "FORBIDDEN" ? 403 : 400;
        return NextResponse.json({ error: msg }, { status });
      }
    }

    if (payload.action === "regrade_all_failed") {
      const { data: classes } = await supabase
        .from("classes")
        .select("id")
        .eq("teacher_id", teacher.id)
        .eq("is_active", true);
      const classIds = (classes ?? []).map((c) => c.id);
      if (classIds.length === 0) {
        return NextResponse.json({ ok: true, succeeded: 0, failed: 0 });
      }

      const { data: students } = await supabase
        .from("students")
        .select("id")
        .in("class_id", classIds);
      const studentIds = (students ?? []).map((s) => s.id);
      if (studentIds.length === 0) {
        return NextResponse.json({ ok: true, succeeded: 0, failed: 0 });
      }

      const { data: sessions } = await supabase
        .from("exercise_sessions")
        .select("id")
        .in("student_id", studentIds);
      const sessionIds = (sessions ?? []).map((s) => s.id);
      if (sessionIds.length === 0) {
        return NextResponse.json({ ok: true, succeeded: 0, failed: 0 });
      }

      const { data: failedRows } = await supabase
        .from("attempt_answers")
        .select("id, submitted_payload, exercise_attempts!inner(session_id)")
        .in("exercise_attempts.session_id", sessionIds)
        .eq("grading_status", "ai_failed")
        .limit(10);

      let succeeded = 0;
      let failed = 0;
      for (const row of failedRows ?? []) {
        const p = (row.submitted_payload ?? {}) as { image_paths?: string[] };
        if (!Array.isArray(p.image_paths) || p.image_paths.length === 0) continue;
        try {
          await regradeWrittenAnswerWithAI(supabase, teacher.id, row.id);
          succeeded++;
        } catch {
          failed++;
        }
      }

      return NextResponse.json({
        ok: true,
        succeeded,
        failed,
        message: `Đã chấm lại AI: ${succeeded} thành công${failed > 0 ? `, ${failed} vẫn lỗi` : ""}.`,
      });
    }

    if (payload.action === "reset_stale_session") {
      const { data: sess } = await supabase
        .from("exercise_sessions")
        .select("id, students!inner(class_id, classes!inner(teacher_id))")
        .eq("id", payload.sessionId)
        .maybeSingle();

      const owner = (
        sess as unknown as {
          students?: { classes?: { teacher_id?: string } };
        }
      )?.students?.classes?.teacher_id;

      if (!sess || (owner !== teacher.id && teacher.role !== "admin")) {
        return NextResponse.json(
          { error: "Không có quyền thao tác phiên này." },
          { status: 403 }
        );
      }

      await supabase.from("exercise_sessions").delete().eq("id", payload.sessionId);
      return NextResponse.json({
        ok: true,
        message: "Đã xóa phiên bị treo để học sinh làm lại sạch từ đầu.",
      });
    }

    if (payload.action === "bulk_reset_stale_unsubmitted") {
      const { data: classes } = await supabase
        .from("classes")
        .select("id")
        .eq("teacher_id", teacher.id)
        .eq("is_active", true);
      const classIds = (classes ?? []).map((c) => c.id);
      if (classIds.length === 0) {
        return NextResponse.json({ ok: true, cleared: 0 });
      }
      const { data: students } = await supabase
        .from("students")
        .select("id")
        .in("class_id", classIds);
      const studentIds = (students ?? []).map((s) => s.id);
      if (studentIds.length === 0) {
        return NextResponse.json({ ok: true, cleared: 0 });
      }

      const cutoffIso = new Date(Date.now() - 2 * 3600 * 1000).toISOString();
      const { data: deleted } = await supabase
        .from("exercise_sessions")
        .delete()
        .in("student_id", studentIds)
        .eq("attempts_used", 0)
        .eq("is_locked", false)
        .lt("started_at", cutoffIso)
        .select("id");

      return NextResponse.json({
        ok: true,
        cleared: deleted?.length ?? 0,
        message: `Đã dọn ${deleted?.length ?? 0} phiên mở đề quá 2 giờ chưa nộp.`,
      });
    }

    return NextResponse.json({ error: "Hành động không hỗ trợ." }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/teacher/incidents]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
