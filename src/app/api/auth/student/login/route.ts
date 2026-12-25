import { NextResponse } from "next/server";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  createStudentSessionToken,
  STUDENT_COOKIE_NAME,
} from "@/lib/auth/student-session";

const LoginSchema = z.object({
  studentId: z.string().uuid("Mã học sinh không hợp lệ."),
  pin: z
    .string()
    .trim()
    .regex(/^[0-9]{4}$/, "Mã PIN phải gồm đúng 4 chữ số (0–9)."),
});

interface VerifyPinRpcRow {
  ok: boolean;
  error_code: string | null;
  student_id: string | null;
  class_id: string | null;
  full_name: string | null;
  class_name: string | null;
  session_version: number | null;
  locked_until: string | null;
}

/**
 * 3-step Student Login: Class -> Student Name -> 4-digit PIN.
 * Calls PostgreSQL `verify_student_pin` RPC with bcrypt verification
 * and automatic 10-minute lockout after 5 consecutive wrong attempts.
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu đăng nhập không hợp lệ." },
        { status: 400 }
      );
    }

    const { studentId, pin } = parsed.data;
    const supabase = createSupabaseAdminClient();

    const { data, error } = await supabase.rpc("verify_student_pin", {
      p_student_id: studentId,
      p_pin: pin,
    });

    if (error) {
      console.error("[POST /api/auth/student/login rpc]", error);
      return NextResponse.json(
        { error: "Không thể xác thực mã PIN lúc này." },
        { status: 500 }
      );
    }

    const result = (Array.isArray(data) ? data[0] : data) as VerifyPinRpcRow | undefined;

    if (!result) {
      return NextResponse.json(
        { error: "Không tìm thấy học sinh trong danh sách lớp." },
        { status: 404 }
      );
    }

    if (!result.ok) {
      if (result.error_code === "STUDENT_NOT_FOUND") {
        return NextResponse.json(
          { error: "Không tìm thấy học sinh trong danh sách lớp đang hoạt động." },
          { status: 404 }
        );
      }

      if (result.error_code === "PIN_LOCKED" || result.locked_until) {
        const lockedMs = result.locked_until
          ? new Date(result.locked_until).getTime()
          : Date.now() + 10 * 60 * 1000;
        const minsLeft = Math.max(1, Math.ceil((lockedMs - Date.now()) / 60000));
        return NextResponse.json(
          {
            error: `Nhập sai mã PIN quá 5 lần. Tài khoản tạm khóa ${minsLeft} phút (hoặc nhờ giáo viên mở khóa ngay).`,
            code: "PIN_LOCKED",
          },
          { status: 429 }
        );
      }

      // Fetch remaining attempts for helpful feedback
      const { data: stuState } = await supabase
        .from("students")
        .select("failed_pin_attempts")
        .eq("id", studentId)
        .maybeSingle();

      const usedFails = Number(stuState?.failed_pin_attempts ?? 1);
      const remaining = Math.max(0, 5 - usedFails);

      return NextResponse.json(
        {
          error:
            remaining > 0
              ? `Mã PIN chưa đúng. Em còn ${remaining} lần thử trước khi bị khóa 10 phút.`
              : "Nhập sai mã PIN quá 5 lần. Tài khoản tạm khóa 10 phút.",
          code: "INVALID_PIN",
        },
        { status: 401 }
      );
    }

    if (!result.student_id || !result.class_id || !result.full_name) {
      return NextResponse.json(
        { error: "Thông tin phiên học sinh không đầy đủ." },
        { status: 500 }
      );
    }

    const token = await createStudentSessionToken({
      role: "student",
      studentId: result.student_id,
      classId: result.class_id,
      fullName: result.full_name,
      className: result.class_name ?? "",
      sessionVersion: Number(result.session_version ?? 1),
    });

    const response = NextResponse.json({
      ok: true,
      student: {
        studentId: result.student_id,
        classId: result.class_id,
        fullName: result.full_name,
        className: result.class_name ?? "",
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
