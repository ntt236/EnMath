import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedCourseCatalog } from "@/lib/cache/curriculum-cache";

export const dynamic = "force-dynamic";

const UpdateStudentSchema = z.object({
  action: z.literal("update_student"),
  fullName: z.string().trim().min(2).max(100),
  studentCode: z.string().trim().max(30).nullable().optional(),
  classId: z.string().uuid().optional(),
});

const ForceLogoutSchema = z.object({
  action: z.literal("force_logout"),
});

const SetPinSchema = z.object({
  action: z.literal("set_pin"),
  pin: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, "Mã PIN phải gồm đúng 4 chữ số (0–9)."),
});

const UnlockPinSchema = z.object({
  action: z.literal("unlock_pin"),
});

const ResetUnitSchema = z.object({
  action: z.literal("reset_unit_session"),
  unitId: z.number().int().positive(),
});

const ReopenAttempt2Schema = z.object({
  action: z.literal("reopen_attempt_2"),
  unitId: z.number().int().positive(),
});

const MarkUnitCompletedSchema = z.object({
  action: z.literal("mark_unit_completed"),
  unitId: z.number().int().positive(),
  score: z.number().min(0).max(10).optional(),
});

const UnlockUpToLessonSchema = z.object({
  action: z.literal("unlock_up_to_lesson"),
  lessonNumber: z.number().int().min(1).max(12),
});

const ResetAllProgressSchema = z.object({
  action: z.literal("reset_all_progress"),
});

const ManageSchema = z.discriminatedUnion("action", [
  UpdateStudentSchema,
  ForceLogoutSchema,
  SetPinSchema,
  UnlockPinSchema,
  ResetUnitSchema,
  ReopenAttempt2Schema,
  MarkUnitCompletedSchema,
  UnlockUpToLessonSchema,
  ResetAllProgressSchema,
]);

export async function POST(
  request: Request,
  context: { params: Promise<{ studentId: string }> }
) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const { studentId } = await context.params;
    const body = await request.json();
    const parsed = ManageSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Yêu cầu quản trị không hợp lệ." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();

    // Ownership verification
    const { data: student } = await supabase
      .from("students")
      .select("id, full_name, student_code, class_id, session_version, classes!inner(id, name, teacher_id)")
      .eq("id", studentId)
      .maybeSingle();

    const clsInfo = (
      student as unknown as {
        classes?: { id: string; name: string; teacher_id: string };
      }
    )?.classes;

    if (!student || (clsInfo?.teacher_id !== teacher.id && teacher.role !== "admin")) {
      return NextResponse.json(
        { error: "Bạn không có quyền thao tác với học sinh này." },
        { status: 403 }
      );
    }

    const payload = parsed.data;
    const nowIso = new Date().toISOString();

    if (payload.action === "update_student") {
      let targetClassId = student.class_id;
      if (payload.classId && payload.classId !== student.class_id) {
        const { data: targetClass } = await supabase
          .from("classes")
          .select("id")
          .eq("id", payload.classId)
          .eq("teacher_id", teacher.id)
          .eq("is_active", true)
          .maybeSingle();

        if (!targetClass) {
          return NextResponse.json(
            { error: "Lớp đích không tồn tại hoặc không thuộc quyền quản lý của bạn." },
            { status: 403 }
          );
        }
        targetClassId = targetClass.id;
      }

      const { error: updErr } = await supabase
        .from("students")
        .update({
          full_name: payload.fullName,
          student_code: payload.studentCode?.trim() ? payload.studentCode.trim() : null,
          class_id: targetClassId,
          updated_at: nowIso,
        })
        .eq("id", studentId);

      if (updErr) {
        return NextResponse.json(
          { error: `Không thể cập nhật thông tin học sinh: ${updErr.message}` },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        message: `Đã cập nhật thông tin cho học sinh ${payload.fullName}.`,
      });
    }

    if (payload.action === "force_logout") {
      const nextVersion = Number(student.session_version ?? 1) + 1;
      await supabase
        .from("students")
        .update({ session_version: nextVersion, updated_at: nowIso })
        .eq("id", studentId);

      return NextResponse.json({
        ok: true,
        message: `Đã đăng xuất phiên thiết bị cũ của ${student.full_name} (Phiên v${nextVersion}).`,
      });
    }

    if (payload.action === "set_pin") {
      const { error: pinErr } = await supabase.rpc("upsert_student_with_pin", {
        p_class_id: student.class_id,
        p_full_name: student.full_name,
        p_pin: payload.pin,
        p_student_code: student.student_code ?? null,
        p_pin_hint: null,
      });
      if (pinErr) {
        return NextResponse.json(
          { error: `Không thể đặt mã PIN: ${pinErr.message}` },
          { status: 400 }
        );
      }
      return NextResponse.json({
        ok: true,
        message: `Đã đặt mã PIN mới (${payload.pin}) cho học sinh ${student.full_name} và mở khóa các lần nhập sai trước đó.`,
      });
    }

    if (payload.action === "unlock_pin") {
      await supabase
        .from("students")
        .update({
          failed_pin_attempts: 0,
          pin_locked_until: null,
          updated_at: nowIso,
        })
        .eq("id", studentId);

      return NextResponse.json({
        ok: true,
        message: `Đã mở khóa nhập mã PIN cho học sinh ${student.full_name}.`,
      });
    }

    if (payload.action === "reset_unit_session") {
      const { error: delErr } = await supabase
        .from("exercise_sessions")
        .delete()
        .eq("student_id", studentId)
        .eq("unit_id", payload.unitId);

      if (delErr) {
        return NextResponse.json({ error: delErr.message }, { status: 500 });
      }
      return NextResponse.json({
        ok: true,
        message: "Đã reset bài làm về trạng thái mới (0/2) để học sinh làm lại từ đầu.",
      });
    }

    if (payload.action === "reopen_attempt_2") {
      const { data: sess } = await supabase
        .from("exercise_sessions")
        .select("id, attempts_used, attempt_1_score, total_duration_seconds")
        .eq("student_id", studentId)
        .eq("unit_id", payload.unitId)
        .maybeSingle();

      if (!sess || (sess.attempts_used ?? 0) === 0) {
        return NextResponse.json(
          { error: "Học sinh chưa nộp Lượt 1 cho phần này. Dùng Reset về 0/2 nếu cần." },
          { status: 400 }
        );
      }

      // Delete Attempt 2 rows if any
      await supabase
        .from("exercise_attempts")
        .delete()
        .eq("session_id", sess.id)
        .gte("attempt_number", 2);

      const att1Score = sess.attempt_1_score !== null ? Number(sess.attempt_1_score) : null;
      await supabase
        .from("exercise_sessions")
        .update({
          attempts_used: 1,
          is_locked: false,
          completed_at: null,
          attempt_2_score: null,
          final_score: att1Score,
          started_at: nowIso,
          updated_at: nowIso,
        })
        .eq("id", sess.id);

      return NextResponse.json({
        ok: true,
        message: "Đã mở khóa Lượt 2 — học sinh có thể vào làm lại Lượt 2 ngay.",
      });
    }

    if (payload.action === "mark_unit_completed") {
      const { data: existing } = await supabase
        .from("exercise_sessions")
        .select("id, attempts_used, attempt_1_score, final_score")
        .eq("student_id", studentId)
        .eq("unit_id", payload.unitId)
        .maybeSingle();

      if (existing) {
        const finalScore =
          payload.score !== undefined
            ? payload.score
            : existing.final_score ?? existing.attempt_1_score ?? 10;
        await supabase
          .from("exercise_sessions")
          .update({
            attempts_used: Math.max(1, Number(existing.attempts_used ?? 0)),
            is_locked: true,
            completed_at: nowIso,
            final_score: finalScore,
            updated_at: nowIso,
          })
          .eq("id", existing.id);
      } else {
        const score = payload.score ?? 10;
        await supabase.from("exercise_sessions").insert({
          student_id: studentId,
          unit_id: payload.unitId,
          attempts_used: 1,
          is_locked: true,
          started_at: nowIso,
          completed_at: nowIso,
          total_duration_seconds: 60,
          attempt_1_score: score,
          final_score: score,
          max_score: 10.0,
        });
      }

      return NextResponse.json({
        ok: true,
        message: "Đã đánh dấu hoàn thành phần học để mở khóa tiến độ cho học sinh.",
      });
    }

    if (payload.action === "unlock_up_to_lesson") {
      const catalog = await getCachedCourseCatalog();
      const targetUnits = catalog.units.filter((u) => {
        const lesson = catalog.lessons.find((l) => l.id === u.lesson_id);
        return lesson && lesson.lesson_number < payload.lessonNumber;
      });

      if (targetUnits.length > 0) {
        const targetUnitIds = targetUnits.map((u) => u.id);
        const { data: existingSessions } = await supabase
          .from("exercise_sessions")
          .select("id, unit_id, is_locked, attempts_used, final_score")
          .eq("student_id", studentId)
          .in("unit_id", targetUnitIds);

        const existingMap = new Map(
          (existingSessions ?? []).map((s) => [Number(s.unit_id), s])
        );

        const inserts: Array<Record<string, unknown>> = [];
        const updateIds: string[] = [];

        for (const u of targetUnits) {
          const ex = existingMap.get(u.id);
          if (!ex) {
            inserts.push({
              student_id: studentId,
              unit_id: u.id,
              attempts_used: 1,
              is_locked: true,
              started_at: nowIso,
              completed_at: nowIso,
              total_duration_seconds: 60,
              attempt_1_score: 10.0,
              final_score: 10.0,
              max_score: 10.0,
            });
          } else if (!ex.is_locked) {
            updateIds.push(ex.id);
          }
        }

        if (inserts.length > 0) {
          await supabase.from("exercise_sessions").insert(inserts);
        }
        if (updateIds.length > 0) {
          await supabase
            .from("exercise_sessions")
            .update({
              attempts_used: 1,
              is_locked: true,
              completed_at: nowIso,
              updated_at: nowIso,
            })
            .in("id", updateIds);
        }
      }

      return NextResponse.json({
        ok: true,
        message: `Đã mở khóa lộ trình cho ${student.full_name} đến hết Bài ${payload.lessonNumber}.`,
      });
    }

    if (payload.action === "reset_all_progress") {
      await Promise.all([
        supabase.from("exercise_sessions").delete().eq("student_id", studentId),
        supabase.from("game_sessions").delete().eq("student_id", studentId),
        supabase.from("student_vocab_progress").delete().eq("student_id", studentId),
        supabase.from("ai_student_evaluations").delete().eq("student_id", studentId),
      ]);

      return NextResponse.json({
        ok: true,
        message: `Đã xóa toàn bộ tiến độ bài tập, game và đánh giá của ${student.full_name} để làm mới từ Bài 1.`,
      });
    }

    return NextResponse.json({ error: "Hành động không hỗ trợ." }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/teacher/students/[studentId]/manage]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
