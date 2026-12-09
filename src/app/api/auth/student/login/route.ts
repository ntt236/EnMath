import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  createStudentSessionToken,
  STUDENT_COOKIE_NAME,
} from "@/lib/auth/student-session";

const LoginSchema = z.object({
  studentId: z.string().uuid("Mã học sinh không hợp lệ."),
});

/**
 * Zero-Friction 2-step Student Login: Class -> Pre-populated Name (no PIN required).
 * Still restricts login strictly to active students in teacher-managed rosters.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const { studentId } = parsed.data;
    const supabase = createSupabaseAdminClient();

    const { data: student, error } = await supabase
      .from("students")
      .select("id, class_id, full_name, session_version, is_active, classes!inner(name, is_active)")
      .eq("id", studentId)
      .eq("is_active", true)
      .maybeSingle();

    const cls = (
      student as unknown as { classes?: { name?: string; is_active?: boolean } }
    )?.classes;

    if (error || !student || !cls?.is_active) {
      return NextResponse.json(
        { error: "Không tìm thấy học sinh trong danh sách lớp đang hoạt động." },
        { status: 404 }
      );
    }

    await supabase
      .from("students")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", student.id);

    const token = await createStudentSessionToken({
      role: "student",
      studentId: student.id,
      classId: student.class_id,
      fullName: student.full_name,
      className: cls.name ?? "",
      sessionVersion: Number(student.session_version ?? 1),
    });

    const response = NextResponse.json({
      ok: true,
      student: {
        studentId: student.id,
        classId: student.class_id,
        fullName: student.full_name,
        className: cls.name ?? "",
      },
    });

    response.cookies.set(STUDENT_COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch (err) {
    console.error("[POST /api/auth/student/login]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi đăng nhập." },
      { status: 500 }
    );
  }
}
