import { NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") ?? "unit_diagram");
    const unitId = Number(formData.get("unitId") ?? 0);
    const captionVi = String(formData.get("captionVi") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Thiếu tệp ảnh tải lên." },
        { status: 400 }
      );
    }
    if (mode !== "cover" && (!Number.isInteger(unitId) || unitId <= 0)) {
      return NextResponse.json(
        { error: "Thiếu tiểu mục bài học cần đính kèm ảnh." },
        { status: 400 }
      );
    }
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ ảnh minh họa JPG, PNG hoặc WebP." },
        { status: 400 }
      );
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { error: "Tệp vượt quá 5MB." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const ext =
      file.type === "image/png"
        ? "png"
        : file.type === "image/webp"
          ? "webp"
          : "jpg";
    const storagePath =
      mode === "cover"
        ? `teacher-covers/cover_${Date.now()}.${ext}`
        : `teacher-uploads/unit-${unitId}_${Date.now()}.${ext}`;

    const buffer = Buffer.from(await file.arrayBuffer());
    const { error: upErr } = await supabase.storage
      .from("lesson-assets")
      .upload(storagePath, buffer, { contentType: file.type, upsert: true });

    if (upErr) {
      return NextResponse.json({ error: upErr.message }, { status: 500 });
    }

    const { data: pub } = supabase.storage
      .from("lesson-assets")
      .getPublicUrl(storagePath);

    if (mode === "cover") {
      return NextResponse.json({ ok: true, url: pub.publicUrl });
    }

    // Append image to unit's theory_content.images
    const { data: unitRow } = await supabase
      .from("lesson_units")
      .select("theory_content")
      .eq("id", unitId)
      .single();

    const theory = (unitRow?.theory_content as Record<string, unknown>) ?? {};
    const existingImages = Array.isArray(theory.images) ? theory.images : [];

    await supabase
      .from("lesson_units")
      .update({
        theory_content: {
          ...theory,
          images: [
            ...existingImages,
            {
              url: pub.publicUrl,
              caption_vi: captionVi || "Tài liệu / Hình minh họa bổ sung",
            },
          ],
        },
      })
      .eq("id", unitId);

    return NextResponse.json({ ok: true, url: pub.publicUrl });
  } catch (err) {
    console.error("[POST /api/teacher/curriculum/upload-asset]", err);
    return NextResponse.json({ error: "Lỗi máy chủ khi tải ảnh." }, { status: 500 });
  }
}
