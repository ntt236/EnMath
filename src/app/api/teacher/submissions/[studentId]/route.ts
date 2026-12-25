import { NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const { studentId } = await context.params;
    const supabase = createSupabaseAdminClient();

    // Verify student belongs to this teacher
    const { data: student } = await supabase
      .from("students")
      .select("id, full_name, student_code, class_id, classes!inner(name, teacher_id)")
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

    const { data: sessions } = await supabase
      .from("exercise_sessions")
      .select("*, lesson_units!inner(id, unit_order, title_vi, lesson_id, lessons!inner(lesson_number, title_vi))")
      .eq("student_id", studentId)
      .order("updated_at", { ascending: false });

    const sessionIds = (sessions ?? []).map((s) => s.id);
    if (sessionIds.length === 0) {
      return NextResponse.json({
        student: {
          id: student.id,
          fullName: student.full_name,
          className: clsInfo?.name ?? "",
        },
        sessions: [],
      });
    }

    const { data: attempts } = await supabase
      .from("exercise_attempts")
      .select("*")
      .in("session_id", sessionIds)
      .order("attempt_number", { ascending: true });

    const attemptIds = (attempts ?? []).map((a) => a.id);
    const { data: answers } = attemptIds.length
      ? await supabase
          .from("attempt_answers")
          .select(
            "*, exercise_questions!inner(part_number, question_number, question_type, prompt_en, prompt_vi, answer_key, explanation_vi)"
          )
          .in("attempt_id", attemptIds)
      : { data: [] };

    // Create 15-minute signed URLs for all written photo paths
    const allPaths: string[] = [];
    for (const ans of answers ?? []) {
      const payload = ans.submitted_payload as { image_paths?: string[] } | null;
      if (Array.isArray(payload?.image_paths)) {
        allPaths.push(...payload.image_paths);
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

    const formattedSessions = (sessions ?? []).map((sess) => {
      const unitInfo = sess.lesson_units as unknown as {
        id: number;
        unit_order: number;
        title_vi: string;
        lessons: { lesson_number: number; title_vi: string };
      };

      const sessAttempts = (attempts ?? [])
        .filter((a) => a.session_id === sess.id)
        .map((att) => {
          const attAnswers = (answers ?? [])
            .filter((an) => an.attempt_id === att.id)
            .map((an) => {
              const q = an.exercise_questions as unknown as {
                part_number: number;
                question_number: number;
                question_type: string;
                prompt_en: string;
                prompt_vi: string;
                answer_key: Record<string, unknown>;
                explanation_vi: string;
              };
              const payload = (an.submitted_payload ?? {}) as {
                image_paths?: string[];
                selected_key?: string;
                raw_text?: string;
                sub_answers?: Record<string, boolean>;
              };
              return {
                id: an.id,
                part_number: q.part_number,
                question_number: q.question_number,
                question_type: q.question_type,
                prompt_en: q.prompt_en,
                prompt_vi: q.prompt_vi,
                reference_solution:
                  (q.answer_key?.reference_solution_vi as string) ??
                  q.explanation_vi ??
                  "",
                submitted_payload: payload,
                image_urls: (payload.image_paths ?? [])
                  .map((p) => signedUrlMap.get(p) ?? "")
                  .filter(Boolean),
                is_correct: an.is_correct,
                score_awarded: Number(an.score_awarded ?? 0),
                max_points: Number(an.max_points ?? 1),
                grading_status: an.grading_status,
                ai_feedback_vi: an.ai_feedback_vi,
                ai_grading_details: an.ai_grading_details,
                needs_teacher_review: Boolean(an.needs_teacher_review),
                teacher_override_score:
                  an.teacher_override_score !== null
                    ? Number(an.teacher_override_score)
                    : null,
                teacher_comment: an.teacher_comment,
                teacher_reviewed_at: an.teacher_reviewed_at,
              };
            })
            .sort((a, b) => a.question_number - b.question_number);

          return {
            id: att.id,
            attempt_number: att.attempt_number,
            submitted_at: att.submitted_at,
            duration_seconds: Number(att.duration_seconds ?? 0),
            score_mcq: Number(att.score_mcq ?? 0),
            score_true_false: Number(att.score_true_false ?? 0),
            score_short_answer: Number(att.score_short_answer ?? 0),
            score_written: Number(att.score_written ?? 0),
            total_score: Number(att.total_score ?? 0),
            answers: attAnswers,
          };
        });

      return {
        id: sess.id,
        unitId: unitInfo.id,
        lessonNumber: unitInfo.lessons.lesson_number,
        unitOrder: unitInfo.unit_order,
        unitTitleVi: unitInfo.title_vi,
        attemptsUsed: sess.attempts_used,
        isLocked: sess.is_locked,
        startedAt: sess.started_at,
        updatedAt: sess.updated_at,
        totalDurationSeconds: sess.total_duration_seconds,
        attempt1Score:
          sess.attempt_1_score !== null ? Number(sess.attempt_1_score) : null,
        attempt2Score:
          sess.attempt_2_score !== null ? Number(sess.attempt_2_score) : null,
        finalScore: sess.final_score !== null ? Number(sess.final_score) : null,
        maxScore: Number(sess.max_score ?? 10),
        attempts: sessAttempts,
      };
    });

    return NextResponse.json({
      student: {
        id: student.id,
        fullName: student.full_name,
        studentCode: student.student_code ?? null,
        classId: student.class_id,
        className: clsInfo?.name ?? "",
      },
      sessions: formattedSessions,
    });
  } catch (err) {
    console.error("[GET /api/teacher/submissions/[studentId]]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải bài làm học sinh." },
      { status: 500 }
    );
  }
}
