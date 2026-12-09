import { NextResponse } from "next/server";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 3 * 1024 * 1024; // 3MB

export async function POST(request: Request) {
  try {
    const student = await getStudentSession();
    if (!student) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const unitId = Number(formData.get("unitId"));
    const questionNumber = Number(formData.get("questionNumber"));

    if (
      !(file instanceof File) ||
      !Number.isInteger(unitId) ||
      unitId <= 0 ||
      !Number.isInteger(questionNumber)
    ) {
      return NextResponse.json(
        { error: "Thiếu tệp ảnh hoặc thông tin câu hỏi." },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WebP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Ảnh vượt quá 3MB. Vui lòng chọn ảnh nhẹ hơn." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();

    // Verify student has not locked this unit yet
    const { data: session } = await supabase
      .from("exercise_sessions")
      .select("attempts_used, is_locked")
      .eq("student_id", student.studentId)
      .eq("unit_id", unitId)
      .maybeSingle();

    if (session?.is_locked || (session?.attempts_used ?? 0) >= 2) {
      return NextResponse.json(
        { error: "Bài tập đã khóa sau 2 lượt làm, không thể tải thêm ảnh." },
        { status: 403 }
      );
    }

    const nextAttempt = (session?.attempts_used ?? 0) + 1;
    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
    const storagePath = `${student.classId}/${student.studentId}/unit-${unitId}/attempt-${nextAttempt}_q-${questionNumber}_${Date.now()}.${ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await supabase.storage
      .from("student-submissions")
      .upload(storagePath, buffer, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadErr) {
      console.error("[upload-written storage error]", uploadErr);
      return NextResponse.json(
        { error: "Không thể lưu ảnh lên hệ thống." },
        { status: 500 }
      );
    }

    const { data: signed } = await supabase.storage
      .from("student-submissions")
      .createSignedUrl(storagePath, 900);

    return NextResponse.json({
      ok: true,
      path: storagePath,
      previewUrl: signed?.signedUrl ?? "",
    });
  } catch (err) {
    console.error("[POST /api/student/exercises/upload-written]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải ảnh tự luận." },
      { status: 500 }
    );
  }
}
