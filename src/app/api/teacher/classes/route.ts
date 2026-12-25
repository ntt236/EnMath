import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { compareVietnameseStudentName } from "@/lib/utils";

export const dynamic = "force-dynamic";

const CreateClassSchema = z.object({
  action: z.literal("create_class"),
  name: z.string().trim().min(1).max(30),
  academicYear: z.string().trim().min(4).max(20).optional(),
});

const UpsertStudentSchema = z.object({
  action: z.literal("upsert_student"),
  classId: z.string().uuid(),
  fullName: z.string().trim().min(2).max(100),
  pin: z.string().regex(/^[0-9]{4}$/).optional(),
  studentCode: z.string().trim().max(30).optional(),
});

const UnlockPinSchema = z.object({
  action: z.literal("unlock_student"),
  studentId: z.string().uuid(),
});

const DeleteStudentSchema = z.object({
  action: z.literal("deactivate_student"),
  studentId: z.string().uuid(),
});

const DeleteClassSchema = z.object({
  action: z.literal("delete_class"),
  classId: z.string().uuid(),
});

const RenameClassSchema = z.object({
  action: z.literal("rename_class"),
  classId: z.string().uuid(),
  name: z.string().trim().min(1).max(30),
  academicYear: z.string().trim().min(4).max(20).optional(),
});

const BulkSetPinSchema = z.object({
  action: z.literal("bulk_set_pin"),
  pin: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, "Mã PIN chung phải gồm đúng 4 chữ số (0–9)."),
  scope: z.enum(["class", "all"]),
  classId: z.string().uuid().optional(),
});

const ActionSchema = z.discriminatedUnion("action", [
  CreateClassSchema,
  UpsertStudentSchema,
  UnlockPinSchema,
  DeleteStudentSchema,
  DeleteClassSchema,
  RenameClassSchema,
  BulkSetPinSchema,
]);

export async function GET() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();
  const { data: classes, error: cErr } = await supabase
    .from("classes")
    .select("id, name, academic_year, is_active, created_at")
    .eq("teacher_id", teacher.id)
    .eq("is_active", true)
    .order("name", { ascending: true });

  if (cErr) {
    return NextResponse.json({ error: cErr.message }, { status: 500 });
  }

  const classIds = (classes ?? []).map((c) => c.id);
  let students: Array<Record<string, unknown>> = [];

  if (classIds.length > 0) {
    const { data: stuRows } = await supabase
      .from("students")
      .select(
        "id, class_id, student_code, full_name, is_active, failed_pin_attempts, pin_locked_until, last_login_at"
      )
      .in("class_id", classIds)
      .eq("is_active", true)
      .order("full_name", { ascending: true });
    students = (stuRows ?? []) as Array<Record<string, unknown>>;
  }

  return NextResponse.json({
    classes: (classes ?? []).map((cls) => ({
      ...cls,
      students: students
        .filter((s) => s.class_id === cls.id)
        .sort((a, b) =>
          compareVietnameseStudentName(
            String(a.full_name ?? ""),
            String(b.full_name ?? "")
          )
        ),
    })),
  });
}

export async function POST(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = ActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const payload = parsed.data;

    if (payload.action === "create_class") {
      const { data, error } = await supabase
        .from("classes")
        .insert({
          teacher_id: teacher.id,
          name: payload.name,
          academic_year: payload.academicYear ?? "2026-2027",
          is_active: true,
        })
        .select("id, name, academic_year")
        .single();

      if (error) {
        return NextResponse.json(
          { error: `Không thể tạo lớp: ${error.message}` },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true, class: data });
    }

    if (payload.action === "upsert_student") {
      // Verify teacher owns classId
      const { data: cls } = await supabase
        .from("classes")
        .select("id")
        .eq("id", payload.classId)
        .eq("teacher_id", teacher.id)
        .maybeSingle();

      if (!cls) {
        return NextResponse.json(
          { error: "Bạn không có quyền quản lý lớp này." },
          { status: 403 }
        );
      }

      const { data: studentId, error } = await supabase.rpc(
        "upsert_student_with_pin",
        {
          p_class_id: payload.classId,
          p_full_name: payload.fullName,
          p_pin: payload.pin ?? "0000",
          p_student_code: payload.studentCode ?? null,
          p_pin_hint: null,
        }
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      return NextResponse.json({ ok: true, studentId });
    }

    if (payload.action === "rename_class") {
      const { error: renErr } = await supabase
        .from("classes")
        .update({
          name: payload.name,
          ...(payload.academicYear ? { academic_year: payload.academicYear } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", payload.classId)
        .eq("teacher_id", teacher.id);

      if (renErr) {
        return NextResponse.json(
          { error: `Không thể đổi tên lớp: ${renErr.message}` },
          { status: 400 }
        );
      }
      return NextResponse.json({ ok: true });
    }

    if (payload.action === "bulk_set_pin") {
      let targetClassIds: string[] = [];
      let scopeLabel = "tất cả các lớp";

      if (payload.scope === "class") {
        if (!payload.classId) {
          return NextResponse.json(
            { error: "Thiếu classId của lớp cần đặt mã PIN chung." },
            { status: 400 }
          );
        }
        const { data: cls } = await supabase
          .from("classes")
          .select("id, name")
          .eq("id", payload.classId)
          .eq("teacher_id", teacher.id)
          .eq("is_active", true)
          .maybeSingle();

        if (!cls) {
          return NextResponse.json(
            { error: "Không tìm thấy lớp thuộc quyền quản lý của bạn." },
            { status: 403 }
          );
        }
        targetClassIds = [cls.id];
        scopeLabel = `Lớp ${cls.name}`;
      } else {
        const { data: teacherClasses } = await supabase
          .from("classes")
          .select("id")
          .eq("teacher_id", teacher.id)
          .eq("is_active", true);
        targetClassIds = (teacherClasses ?? []).map((c) => c.id);
      }

      if (targetClassIds.length === 0) {
        return NextResponse.json(
          { error: "Chưa có lớp học nào để cập nhật mã PIN." },
          { status: 400 }
        );
      }

      const { data: targetStudents, error: fetchErr } = await supabase
        .from("students")
        .select("id, class_id, full_name, student_code")
        .in("class_id", targetClassIds)
        .eq("is_active", true);

      if (fetchErr) {
        return NextResponse.json(
          { error: `Không thể tải danh sách học sinh: ${fetchErr.message}` },
          { status: 500 }
        );
      }

      const list = targetStudents ?? [];
      if (list.length === 0) {
        return NextResponse.json(
          { error: `Không có học sinh nào trong ${scopeLabel}.` },
          { status: 400 }
        );
      }

      // Apply shared PIN cleanly via parallel chunks using existing bcrypt RPC
      let updatedCount = 0;
      const CHUNK_SIZE = 15;
      for (let i = 0; i < list.length; i += CHUNK_SIZE) {
        const batch = list.slice(i, i + CHUNK_SIZE);
        const results = await Promise.all(
          batch.map((stu) =>
            supabase.rpc("upsert_student_with_pin", {
              p_class_id: stu.class_id,
              p_full_name: stu.full_name,
              p_pin: payload.pin,
              p_student_code: stu.student_code ?? null,
              p_pin_hint: null,
            })
          )
        );
        for (const r of results) {
          if (!r.error) updatedCount++;
        }
      }

      return NextResponse.json({
        ok: true,
        updatedCount,
        message: `Đã đặt chung mã PIN "${payload.pin}" cho ${updatedCount} học sinh thuộc ${scopeLabel} (đồng thời mở khóa mọi tài khoản bị khóa PIN).`,
      });
    }

    if (payload.action === "delete_class") {
      const { data: cls } = await supabase
        .from("classes")
        .select("id, name")
        .eq("id", payload.classId)
        .eq("teacher_id", teacher.id)
        .maybeSingle();

      if (!cls) {
        return NextResponse.json(
          { error: "Không tìm thấy lớp thuộc quyền quản lý của bạn." },
          { status: 403 }
        );
      }

      const { error: delErr } = await supabase
        .from("classes")
        .delete()
        .eq("id", payload.classId)
        .eq("teacher_id", teacher.id);

      if (delErr) {
        return NextResponse.json(
          { error: `Không thể xóa lớp: ${delErr.message}` },
          { status: 400 }
        );
      }

      return NextResponse.json({ ok: true, deletedClassName: cls.name });
    }

    if (payload.action === "unlock_student" || payload.action === "deactivate_student") {
      // Verify ownership via class join
      const { data: stu } = await supabase
        .from("students")
        .select("id, class_id, classes!inner(teacher_id)")
        .eq("id", payload.studentId)
        .maybeSingle();

      const ownerId = (stu as unknown as { classes?: { teacher_id?: string } })?.classes
        ?.teacher_id;
      if (!stu || ownerId !== teacher.id) {
        return NextResponse.json(
          { error: "Không tìm thấy học sinh thuộc lớp bạn phụ trách." },
          { status: 403 }
        );
      }

      if (payload.action === "unlock_student") {
        await supabase
          .from("students")
          .update({ failed_pin_attempts: 0, pin_locked_until: null })
          .eq("id", payload.studentId);
      } else {
        await supabase
          .from("students")
          .update({ is_active: false })
          .eq("id", payload.studentId);
      }

      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Hành động không hỗ trợ." }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/teacher/classes]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
