import { NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedAnalyticsCurriculum } from "@/lib/cache/curriculum-cache";
import { compareVietnameseStudentName } from "@/lib/utils";

export const dynamic = "force-dynamic";

function compareStudentsNatural(
  a: { student_code: string | null; full_name: string },
  b: { student_code: string | null; full_name: string }
): number {
  const byName = compareVietnameseStudentName(a.full_name, b.full_name);
  if (byName !== 0) return byName;
  return (a.student_code ?? "").localeCompare(b.student_code ?? "", "vi", {
    numeric: true,
    sensitivity: "base",
  });
}

export async function GET(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const rawClassParam = searchParams.get("classId") ?? "";
    const rawUnitParam = searchParams.get("unitId") ?? "";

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

    const { chapters, lessons, units } = curriculum;

    const classList = classes ?? [];
    const teacherClassIds = classList.map((c) => c.id);
    const unitList = units ?? [];

    if (teacherClassIds.length === 0) {
      return NextResponse.json({
        classes: [],
        totalAllStudents: 0,
        units: [],
        selectedClassId: "",
        selectedUnitId: 0,
        kpis: {
          totalStudents: 0,
          completionRate: 0,
          avgFinalScore: 0,
          avgImprovement: 0,
          avgStudyMinutes: 0,
          pendingWrittenReviews: 0,
        },
        rows: [],
      });
    }

    // Fetch all active students across teacher's classes once so Class Tabs always show exact student counts
    const { data: allTeacherStudents } = await supabase
      .from("students")
      .select("id, class_id, full_name, student_code, last_login_at")
      .in("class_id", teacherClassIds)
      .eq("is_active", true);

    const allStudentsList = allTeacherStudents ?? [];
    const countByClassId = new Map<string, number>();
    for (const st of allStudentsList) {
      countByClassId.set(st.class_id, (countByClassId.get(st.class_id) ?? 0) + 1);
    }

    // Resolve class filter: "default" selects first class; "" or "all" shows all classes
    let resolvedClassId = "";
    if (rawClassParam === "default") {
      resolvedClassId = classList[0]?.id ?? "";
    } else if (rawClassParam && rawClassParam !== "all" && teacherClassIds.includes(rawClassParam)) {
      resolvedClassId = rawClassParam;
    }

    const activeClassIds = resolvedClassId ? [resolvedClassId] : teacherClassIds;

    // Sort active students naturally by student_code (01 -> 42)
    const students = allStudentsList
      .filter((s) => activeClassIds.includes(s.class_id))
      .sort(compareStudentsNatural);

    const studentIds = students.map((s) => s.id);

    // Resolve unit filter: "default" picks most recently active unit (falling back to first unit); "0" or "all" or "" -> aggregate mode (0)
    let unitIdFilter = 0;
    if (rawUnitParam === "default") {
      if (studentIds.length > 0) {
        const { data: latestSess } = await supabase
          .from("exercise_sessions")
          .select("unit_id")
          .in("student_id", studentIds)
          .gt("attempts_used", 0)
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        unitIdFilter = Number(latestSess?.unit_id ?? unitList[0]?.id ?? 0);
      } else {
        unitIdFilter = Number(unitList[0]?.id ?? 0);
      }
    } else if (rawUnitParam && rawUnitParam !== "all" && rawUnitParam !== "0") {
      const parsedUnit = Number(rawUnitParam);
      if (Number.isFinite(parsedUnit) && parsedUnit > 0) {
        unitIdFilter = parsedUnit;
      }
    }

    const classNameMap = new Map(classList.map((c) => [c.id, c.name]));
    const chapterNumMap = new Map((chapters ?? []).map((ch) => [ch.id, ch.chapter_number]));
    const lessonMap = new Map((lessons ?? []).map((l) => [l.id, l]));
    const unitCountByLesson = new Map<number, number>();
    for (const u of unitList) {
      unitCountByLesson.set(u.lesson_id, (unitCountByLesson.get(u.lesson_id) ?? 0) + 1);
    }

    const [{ data: sessions }, { data: gameSessions }, { data: aiEvals }] =
      await Promise.all([
        studentIds.length
          ? (() => {
              let q = supabase
                .from("exercise_sessions")
                .select(
                  "id, student_id, unit_id, attempts_used, is_locked, attempt_1_score, attempt_2_score, final_score, total_duration_seconds"
                )
                .in("student_id", studentIds);
              if (unitIdFilter > 0) q = q.eq("unit_id", unitIdFilter);
              return q;
            })()
          : Promise.resolve({ data: [] }),
        studentIds.length
          ? supabase
              .from("game_sessions")
              .select("student_id, badge_earned")
              .in("student_id", studentIds)
              .eq("badge_earned", true)
          : Promise.resolve({ data: [] }),
        studentIds.length
          ? supabase
              .from("ai_student_evaluations")
              .select("student_id")
              .in("student_id", studentIds)
          : Promise.resolve({ data: [] }),
      ]);

    const sessionIds = (sessions ?? []).map((s) => s.id);
    const pendingReviewCountByStudent = new Map<string, number>();
    const aiFailedCountByStudent = new Map<string, number>();
    let totalPendingReviews = 0;
    let totalAiFailed = 0;

    // Single joined query (replaces 2 sequential queries exercise_attempts -> attempt_answers)
    if (sessionIds.length > 0) {
      const sessionToStudent = new Map(
        (sessions ?? []).map((s) => [s.id, s.student_id])
      );
      const { data: flagged } = await supabase
        .from("attempt_answers")
        .select("id, grading_status, needs_teacher_review, teacher_reviewed_at, exercise_attempts!inner(session_id)")
        .in("exercise_attempts.session_id", sessionIds)
        .or("grading_status.eq.ai_failed,and(needs_teacher_review.eq.true,teacher_reviewed_at.is.null)");

      for (const f of flagged ?? []) {
        const sessId = (
          f.exercise_attempts as unknown as { session_id?: string }
        )?.session_id;
        const sid = sessId ? sessionToStudent.get(sessId) : undefined;
        if (!sid) continue;

        if (f.grading_status === "ai_failed") {
          aiFailedCountByStudent.set(sid, (aiFailedCountByStudent.get(sid) ?? 0) + 1);
          totalAiFailed++;
        }
        if (f.needs_teacher_review && !f.teacher_reviewed_at) {
          pendingReviewCountByStudent.set(
            sid,
            (pendingReviewCountByStudent.get(sid) ?? 0) + 1
          );
          totalPendingReviews++;
        }
      }
    }

    const rows = students.map((stu) => {
      const stuSessions = (sessions ?? []).filter(
        (s) => s.student_id === stu.id
      );
      const attemptedSessions = stuSessions.filter(
        (s) => (s.attempts_used ?? 0) > 0
      );
      const completedSessions = stuSessions.filter((s) => s.is_locked);

      const avgAtt1 =
        attemptedSessions.length > 0
          ? Math.round(
              (attemptedSessions.reduce(
                (acc, s) => acc + Number(s.attempt_1_score ?? 0),
                0
              ) /
                attemptedSessions.length) *
                100
            ) / 100
          : null;

      const avgFinal =
        attemptedSessions.length > 0
          ? Math.round(
              (attemptedSessions.reduce(
                (acc, s) => acc + Number(s.final_score ?? 0),
                0
              ) /
                attemptedSessions.length) *
                100
            ) / 100
          : null;

      const improvedSessions = stuSessions.filter(
        (s) => s.attempt_2_score !== null && s.attempt_1_score !== null
      );
      const avgImprovement =
        improvedSessions.length > 0
          ? Math.round(
              (improvedSessions.reduce(
                (acc, s) =>
                  acc +
                  (Number(s.attempt_2_score) - Number(s.attempt_1_score)),
                0
              ) /
                improvedSessions.length) *
                100
            ) / 100
          : 0;

      const totalSec = stuSessions.reduce(
        (acc, s) => acc + Number(s.total_duration_seconds ?? 0),
        0
      );

      const singleUnitAttempts =
        unitIdFilter > 0 ? Number(stuSessions[0]?.attempts_used ?? 0) : 0;

      const badgesCount = (gameSessions ?? []).filter(
        (g) => g.student_id === stu.id && g.badge_earned
      ).length;

      const hasAiEval = (aiEvals ?? []).some((e) => e.student_id === stu.id);

      return {
        studentId: stu.id,
        fullName: stu.full_name,
        studentCode: stu.student_code ?? "",
        classId: stu.class_id,
        className: classNameMap.get(stu.class_id) ?? "",
        unitsAttempted: attemptedSessions.length,
        unitsCompleted: completedSessions.length,
        attemptsUsed: singleUnitAttempts,
        attemptsDisplay:
          unitIdFilter > 0
            ? `${singleUnitAttempts}/2`
            : `${completedSessions.length}/${unitList.length} bài`,
        attempt1Score: avgAtt1,
        finalScore: avgFinal,
        improvement: avgImprovement,
        totalMinutes: Math.round((totalSec / 60) * 10) / 10,
        badgesEarned: badgesCount,
        pendingWrittenReviews: pendingReviewCountByStudent.get(stu.id) ?? 0,
        aiFailedCount: aiFailedCountByStudent.get(stu.id) ?? 0,
        hasAiEval,
        lastLoginAt: stu.last_login_at,
      };
    });

    const activeRows = rows.filter((r) => r.finalScore !== null);
    const completionRate =
      rows.length > 0
        ? Math.round(
            (rows.filter((r) => r.unitsAttempted > 0).length / rows.length) *
              100
          )
        : 0;
    const avgFinalScore =
      activeRows.length > 0
        ? Math.round(
            (activeRows.reduce((a, r) => a + (r.finalScore ?? 0), 0) /
              activeRows.length) *
              100
          ) / 100
        : 0;
    const avgImprovement =
      activeRows.length > 0
        ? Math.round(
            (activeRows.reduce((a, r) => a + r.improvement, 0) /
              activeRows.length) *
              100
          ) / 100
        : 0;
    const avgStudyMinutes =
      activeRows.length > 0
        ? Math.round(
            (activeRows.reduce((a, r) => a + r.totalMinutes, 0) /
              activeRows.length) *
              10
          ) / 10
        : 0;

    return NextResponse.json({
      classes: classList.map((c) => ({
        id: c.id,
        name: c.name,
        academic_year: c.academic_year,
        studentCount: countByClassId.get(c.id) ?? 0,
      })),
      totalAllStudents: allStudentsList.length,
      selectedClassId: resolvedClassId,
      selectedUnitId: unitIdFilter,
      units: unitList.map((u) => {
        const l = lessonMap.get(u.lesson_id);
        const chNum = l ? chapterNumMap.get(l.chapter_id) : undefined;
        const hasMultiParts = (unitCountByLesson.get(u.lesson_id) ?? 1) > 1;
        const prefix = chNum ? `Chương ${chNum} - Bài ${l?.lesson_number ?? ""}` : `Bài ${l?.lesson_number ?? ""}`;
        const partSuffix = hasMultiParts ? ` (Phần ${u.unit_order})` : "";
        return {
          id: u.id,
          label: `${prefix}${partSuffix}: ${u.title_vi}`,
        };
      }),
      kpis: {
        totalStudents: rows.length,
        completionRate,
        avgFinalScore,
        avgImprovement,
        avgStudyMinutes,
        pendingWrittenReviews: totalPendingReviews,
        aiFailedCount: totalAiFailed,
      },
      rows,
    });
  } catch (err) {
    console.error("[GET /api/teacher/analytics]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải thống kê." },
      { status: 500 }
    );
  }
}
