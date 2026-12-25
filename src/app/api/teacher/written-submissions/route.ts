import { NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedAnalyticsCurriculum } from "@/lib/cache/curriculum-cache";

export const dynamic = "force-dynamic";

export interface WrittenSubmissionItem {
  answerId: string;
  studentId: string;
  studentName: string;
  classId: string;
  className: string;
  sessionId: string;
  lessonId: number;
  lessonNumber: number;
  lessonTitleVi: string;
  unitId: number;
  unitOrder: number;
  unitTitleVi: string;
  attemptId: string;
  attemptNumber: number;
  attemptsUsed: number;
  isLatestAttempt: boolean;
  isSessionLocked: boolean;
  attemptTotalScore: number;
  sessionFinalScore: number | null;
  sessionMaxScore: number;
  submittedAt: string;
  questionNumber: number;
  promptEn: string;
  promptVi: string;
  referenceSolutionVi: string;
  sampleEnglishSentence: string | null;
  imagePaths: string[];
  imageUrls: string[];
  aiScore: number;
  effectiveScore: number;
  maxPoints: number;
  isCorrect: boolean | null;
  gradingStatus: string;
  needsTeacherReview: boolean;
  aiFeedbackVi: string | null;
  aiGradingDetails: {
    transcribed_work?: string;
    extracted_final_answer?: string;
    english_bonus_awarded?: boolean;
    english_bonus_points?: number;
    confidence?: number;
    detected_language?: string;
    image_quality?: string;
    feedback_final_vi?: string;
    step_checks?: Array<{ step_name: string; passed: boolean; note_vi: string }>;
  } | null;
  teacherOverrideScore: number | null;
  teacherComment: string | null;
  teacherReviewedAt: string | null;
}

export async function GET(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json(
      { error: "Chưa đăng nhập Giáo viên." },
      { status: 401 }
    );
  }

  try {
    const url = new URL(request.url);
    const classIdFilter = url.searchParams.get("classId") || "all";
    const lessonIdFilter = url.searchParams.get("lessonId") || "all";
    const statusFilter = url.searchParams.get("status") || "all";
    const onlyLatest = url.searchParams.get("onlyLatest") !== "false";
    const searchQ = (url.searchParams.get("q") || "").trim().toLowerCase();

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
    const lessonList = curriculum.lessons;

    if (classList.length === 0) {
      return NextResponse.json({
        classes: [],
        lessons: lessonList,
        summary: {
          total: 0,
          withPhotos: 0,
          needsReview: 0,
          lowScore: 0,
          overridden: 0,
        },
        items: [],
      });
    }

    const teacherClassIds = classList.map((c) => c.id);
    const activeClassIds =
      classIdFilter !== "all" && teacherClassIds.includes(classIdFilter)
        ? [classIdFilter]
        : teacherClassIds;

    const { data: students } = await supabase
      .from("students")
      .select("id, full_name, class_id")
      .in("class_id", activeClassIds);

    const studentMap = new Map<string, { fullName: string; classId: string; className: string }>();
    const classNameById = new Map(classList.map((c) => [c.id, c.name]));
    for (const st of students ?? []) {
      studentMap.set(st.id, {
        fullName: st.full_name,
        classId: st.class_id,
        className: classNameById.get(st.class_id) ?? "",
      });
    }

    const studentIds = Array.from(studentMap.keys());
    if (studentIds.length === 0) {
      return NextResponse.json({
        classes: classList,
        lessons: lessonList,
        summary: {
          total: 0,
          withPhotos: 0,
          needsReview: 0,
          lowScore: 0,
          overridden: 0,
        },
        items: [],
      });
    }

    const { data: sessions } = await supabase
      .from("exercise_sessions")
      .select(
        "id, student_id, unit_id, attempts_used, is_locked, final_score, max_score, lesson_units!inner(id, unit_order, title_vi, lesson_id, lessons!inner(id, lesson_number, title_vi))"
      )
      .in("student_id", studentIds)
      .gt("attempts_used", 0);

    const filteredSessions = (sessions ?? []).filter((s) => {
      if (lessonIdFilter === "all") return true;
      const unitInfo = s.lesson_units as unknown as {
        lesson_id: number;
      };
      return String(unitInfo.lesson_id) === lessonIdFilter;
    });

    const sessionIds = filteredSessions.map((s) => s.id);
    if (sessionIds.length === 0) {
      return NextResponse.json({
        classes: classList,
        lessons: lessonList,
        summary: {
          total: 0,
          withPhotos: 0,
          needsReview: 0,
          lowScore: 0,
          overridden: 0,
        },
        items: [],
      });
    }

    const sessionMap = new Map(filteredSessions.map((s) => [s.id, s]));

    const { data: attempts } = await supabase
      .from("exercise_attempts")
      .select("id, session_id, attempt_number, submitted_at, total_score")
      .in("session_id", sessionIds)
      .order("attempt_number", { ascending: false });

    const attemptMap = new Map((attempts ?? []).map((a) => [a.id, a]));
    const latestAttemptNumBySession = new Map<string, number>();
    for (const a of attempts ?? []) {
      const prev = latestAttemptNumBySession.get(a.session_id) ?? 0;
      if (a.attempt_number > prev) {
        latestAttemptNumBySession.set(a.session_id, a.attempt_number);
      }
    }

    const attemptIds = (attempts ?? []).map((a) => a.id);
    if (attemptIds.length === 0) {
      return NextResponse.json({
        classes: classList,
        lessons: lessonList,
        summary: {
          total: 0,
          withPhotos: 0,
          needsReview: 0,
          lowScore: 0,
          overridden: 0,
        },
        items: [],
      });
    }

    const { data: writtenRows } = await supabase
      .from("attempt_answers")
      .select(
        "id, attempt_id, submitted_payload, is_correct, score_awarded, max_points, grading_status, ai_feedback_vi, ai_grading_details, needs_teacher_review, teacher_override_score, teacher_comment, teacher_reviewed_at, created_at, exercise_questions!inner(question_number, question_type, prompt_en, prompt_vi, answer_key, explanation_vi)"
      )
      .in("attempt_id", attemptIds)
      .eq("exercise_questions.question_type", "written");

    // Collect image paths for batch signing
    const allPaths: string[] = [];
    for (const row of writtenRows ?? []) {
      const payload = (row.submitted_payload ?? {}) as { image_paths?: string[] };
      if (Array.isArray(payload.image_paths)) {
        for (const p of payload.image_paths) {
          if (typeof p === "string" && p.length > 0) allPaths.push(p);
        }
      }
    }

    const signedUrlMap = new Map<string, string>();
    if (allPaths.length > 0) {
      const { data: signed } = await supabase.storage
        .from("student-submissions")
        .createSignedUrls(allPaths, 900);
      for (const item of signed ?? []) {
        if (item.path && item.signedUrl) {
          signedUrlMap.set(item.path, item.signedUrl);
        }
      }
    }

    const allItems: WrittenSubmissionItem[] = [];

    for (const row of writtenRows ?? []) {
      const att = attemptMap.get(row.attempt_id);
      if (!att) continue;
      const sess = sessionMap.get(att.session_id);
      if (!sess) continue;
      const stu = studentMap.get(sess.student_id);
      if (!stu) continue;

      const isLatestAttempt =
        att.attempt_number === (latestAttemptNumBySession.get(sess.id) ?? att.attempt_number);

      if (onlyLatest && !isLatestAttempt) continue;

      const q = row.exercise_questions as unknown as {
        question_number: number;
        prompt_en: string;
        prompt_vi: string;
        answer_key: Record<string, unknown> | null;
        explanation_vi: string | null;
      };
      const unitInfo = sess.lesson_units as unknown as {
        id: number;
        unit_order: number;
        title_vi: string;
        lesson_id: number;
        lessons: { id: number; lesson_number: number; title_vi: string };
      };
      const payload = (row.submitted_payload ?? {}) as { image_paths?: string[] };
      const imagePaths = Array.isArray(payload.image_paths)
        ? payload.image_paths.filter((p): p is string => typeof p === "string" && p.length > 0)
        : [];
      const imageUrls = imagePaths
        .map((p) => signedUrlMap.get(p) ?? "")
        .filter(Boolean);

      const aiScore = Number(row.score_awarded ?? 0);
      const teacherOverride =
        row.teacher_override_score !== null ? Number(row.teacher_override_score) : null;
      const effectiveScore = teacherOverride ?? aiScore;
      const maxPoints = Number(row.max_points ?? 1.5);

      allItems.push({
        answerId: row.id,
        studentId: sess.student_id,
        studentName: stu.fullName,
        classId: stu.classId,
        className: stu.className,
        sessionId: sess.id,
        lessonId: unitInfo.lessons.id,
        lessonNumber: unitInfo.lessons.lesson_number,
        lessonTitleVi: unitInfo.lessons.title_vi,
        unitId: unitInfo.id,
        unitOrder: unitInfo.unit_order,
        unitTitleVi: unitInfo.title_vi,
        attemptId: att.id,
        attemptNumber: att.attempt_number,
        attemptsUsed: Number(sess.attempts_used ?? 1),
        isLatestAttempt,
        isSessionLocked: Boolean(sess.is_locked),
        attemptTotalScore: Number(att.total_score ?? 0),
        sessionFinalScore:
          sess.final_score !== null ? Number(sess.final_score) : null,
        sessionMaxScore: Number(sess.max_score ?? 10),
        submittedAt: String(att.submitted_at ?? row.created_at),
        questionNumber: q.question_number,
        promptEn: q.prompt_en ?? "",
        promptVi: q.prompt_vi ?? "",
        referenceSolutionVi:
          (q.answer_key?.reference_solution_vi as string) ?? q.explanation_vi ?? "",
        sampleEnglishSentence:
          (q.answer_key?.sample_english_sentence as string) ?? null,
        imagePaths,
        imageUrls,
        aiScore,
        effectiveScore,
        maxPoints,
        isCorrect: row.is_correct,
        gradingStatus: String(row.grading_status ?? "ai_graded"),
        needsTeacherReview: Boolean(row.needs_teacher_review),
        aiFeedbackVi: row.ai_feedback_vi,
        aiGradingDetails: (row.ai_grading_details ?? null) as WrittenSubmissionItem["aiGradingDetails"],
        teacherOverrideScore: teacherOverride,
        teacherComment: row.teacher_comment,
        teacherReviewedAt: row.teacher_reviewed_at,
      });
    }

    // Search filter (applies before summary or after? Compute summary over class/lesson/latest scope so KPI counters remain useful!)
    const summary = {
      total: allItems.length,
      withPhotos: allItems.filter((i) => i.imageUrls.length > 0).length,
      needsReview: allItems.filter((i) => i.needsTeacherReview).length,
      aiFailed: allItems.filter((i) => i.gradingStatus === "ai_failed").length,
      lowScore: allItems.filter(
        (i) =>
          i.imageUrls.length > 0 &&
          i.effectiveScore < i.maxPoints * 0.9 &&
          i.gradingStatus !== "teacher_overridden"
      ).length,
      overridden: allItems.filter((i) => i.gradingStatus === "teacher_overridden")
        .length,
    };

    const filteredItems = allItems
      .filter((item) => {
        if (searchQ) {
          const matchName = item.studentName.toLowerCase().includes(searchQ);
          const matchLesson = `bài ${item.lessonNumber} ${item.lessonTitleVi}`
            .toLowerCase()
            .includes(searchQ);
          if (!matchName && !matchLesson) return false;
        }
        if (statusFilter === "ai_failed") return item.gradingStatus === "ai_failed";
        if (statusFilter === "needs_review") return item.needsTeacherReview;
        if (statusFilter === "with_photos") return item.imageUrls.length > 0;
        if (statusFilter === "low_score") {
          return (
            item.imageUrls.length > 0 &&
            item.effectiveScore < item.maxPoints * 0.9 &&
            item.gradingStatus !== "teacher_overridden"
          );
        }
        if (statusFilter === "teacher_overridden") {
          return item.gradingStatus === "teacher_overridden";
        }
        if (statusFilter === "ai_graded") {
          return (
            item.imageUrls.length > 0 &&
            item.gradingStatus !== "teacher_overridden"
          );
        }
        return true;
      })
      .sort((a, b) => {
        // Needs review first, then newest submitted_at
        if (a.needsTeacherReview !== b.needsTeacherReview) {
          return a.needsTeacherReview ? -1 : 1;
        }
        return new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime();
      });

    return NextResponse.json({
      classes: classList,
      lessons: lessonList,
      summary,
      items: filteredItems,
    });
  } catch (err) {
    console.error("[GET /api/teacher/written-submissions]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải danh sách bài nộp ảnh." },
      { status: 500 }
    );
  }
}
