import { NextResponse } from "next/server";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { parseLessonDocxBuffer } from "@/lib/curriculum/docx-parser";
import { invalidateCurriculumCache } from "@/lib/cache/curriculum-cache";

const MAX_DOCX_BYTES = 10 * 1024 * 1024; // 10MB

function slugify(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export async function POST(request: Request) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const mode = String(formData.get("mode") ?? "preview");
    const targetMode = String(formData.get("targetMode") ?? "new_lesson");
    const chapterId = Number(formData.get("chapterId") ?? 0);
    const existingLessonId = Number(formData.get("lessonId") ?? 0);
    const coverImageUrl = String(formData.get("coverImageUrl") ?? "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "Vui lòng chọn tệp bài học định dạng .docx." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".docx")) {
      return NextResponse.json(
        { error: "Chỉ hỗ trợ định dạng Microsoft Word (.docx)." },
        { status: 400 }
      );
    }

    if (file.size > MAX_DOCX_BYTES) {
      return NextResponse.json(
        { error: "Tệp .docx vượt quá 10MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const parsed = await parseLessonDocxBuffer(buffer);

    if (parsed.units.length === 0) {
      return NextResponse.json(
        {
          error:
            "Không nhận diện được cấu trúc bài học trong tệp .docx. Hãy đảm bảo tệp có cấu trúc chuẩn (Từ vựng / Lí thuyết / I–IV / Đáp án).",
        },
        { status: 400 }
      );
    }

    const previewSummary = {
      title_vi: parsed.title_vi,
      title_en: parsed.title_en,
      media_count: parsed.media.length,
      warnings: parsed.warnings,
      units: parsed.units.map((u) => ({
        unit_order: u.unit_order,
        title_vi: u.title_vi,
        title_en: u.title_en,
        vocab_count: u.vocabulary.length,
        vocab_preview: u.vocabulary.slice(0, 6).map((v) => `${v.term_en} (${v.ipa_uk})`),
        part1_count: u.questions.filter((q) => q.part_number === 1).length,
        part2_count: u.questions.filter((q) => q.part_number === 2).length,
        part3_count: u.questions.filter((q) => q.part_number === 3).length,
        part4_count: u.questions.filter((q) => q.part_number === 4).length,
        total_questions: u.questions.length,
        has_theory:
          Boolean(u.theory_content.key_ideas_en) ||
          Boolean(u.theory_content.key_ideas_vi),
        tables_count: u.theory_content.tables.length,
      })),
    };

    if (mode === "preview") {
      return NextResponse.json({ ok: true, preview: previewSummary });
    }

    // COMMIT MODE -> Upload embedded diagrams + insert/upsert into Supabase
    const supabase = createSupabaseAdminClient();

    const uploadedMediaUrls: string[] = [];
    for (let i = 0; i < parsed.media.length; i++) {
      const m = parsed.media[i];
      const ext = m.filename.split(".").pop() || "png";
      const storagePath = `docx-diagrams/import_${Date.now()}_${i + 1}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("lesson-assets")
        .upload(storagePath, m.data, {
          contentType: m.contentType,
          upsert: true,
        });
      if (!upErr) {
        const { data: pub } = supabase.storage
          .from("lesson-assets")
          .getPublicUrl(storagePath);
        uploadedMediaUrls.push(pub.publicUrl);
      }
    }

    let lessonId = existingLessonId;
    let lessonNumber = 0;
    let lessonCover = coverImageUrl || "/assets/logos/school-logo.jpg";

    if (targetMode === "new_lesson") {
      if (!Number.isInteger(chapterId) || chapterId <= 0) {
        return NextResponse.json(
          { error: "Vui lòng chọn Chương cho bài học mới." },
          { status: 400 }
        );
      }

      const { data: latest } = await supabase
        .from("lessons")
        .select("lesson_number, order_index")
        .order("lesson_number", { ascending: false })
        .limit(1);

      lessonNumber = (latest?.[0]?.lesson_number ?? 0) + 1;
      const nextOrder = (latest?.[0]?.order_index ?? 0) + 1;
      const slug = `lesson-${String(lessonNumber).padStart(2, "0")}-${slugify(parsed.title_en || parsed.title_vi) || Date.now()}`;

      const { data: createdLesson, error: lErr } = await supabase
        .from("lessons")
        .insert({
          chapter_id: chapterId,
          lesson_number: lessonNumber,
          slug,
          title_vi: parsed.title_vi,
          title_en: parsed.title_en,
          cover_image_url: lessonCover,
          order_index: nextOrder,
        })
        .select("id, lesson_number, cover_image_url")
        .single();

      if (lErr || !createdLesson) {
        return NextResponse.json(
          {
            error: lErr?.message.includes("lessons_lesson_number_check")
              ? "Cần chạy file SQL 0005_unlock_chapter_lesson_limits.sql trên Supabase để mở khóa tạo Bài 13+."
              : lErr?.message ?? "Không thể tạo bài học mới.",
          },
          { status: 400 }
        );
      }

      lessonId = createdLesson.id;
      lessonCover = createdLesson.cover_image_url ?? lessonCover;
    } else {
      if (!Number.isInteger(lessonId) || lessonId <= 0) {
        return NextResponse.json(
          { error: "Vui lòng chọn Bài học cần cập nhật." },
          { status: 400 }
        );
      }
      const { data: existingL } = await supabase
        .from("lessons")
        .select("id, lesson_number, cover_image_url")
        .eq("id", lessonId)
        .single();
      if (!existingL) {
        return NextResponse.json({ error: "Không tìm thấy bài học." }, { status: 404 });
      }
      lessonNumber = existingL.lesson_number;
      lessonCover = existingL.cover_image_url ?? lessonCover;
    }

    let unitsSaved = 0;
    let vocabSaved = 0;
    let questionsSaved = 0;
    let firstUnitId = 0;

    for (const unit of parsed.units) {
      const theory = structuredClone(unit.theory_content);
      if (unit.unit_order === 1 && uploadedMediaUrls.length > 0) {
        theory.images = uploadedMediaUrls.map((url, idx) => ({
          url,
          caption_vi: `Hình minh họa ${idx + 1} (tự động trích từ .docx)`,
        }));
      }

      const { data: unitRow, error: uErr } = await supabase
        .from("lesson_units")
        .upsert(
          {
            lesson_id: lessonId,
            unit_order: unit.unit_order,
            title_en: unit.title_en,
            title_vi: unit.title_vi,
            math_objective_vi: unit.math_objective_vi,
            english_objective_vi: unit.english_objective_vi,
            theory_content: theory,
            max_score: 10.0,
          },
          { onConflict: "lesson_id,unit_order" }
        )
        .select("id")
        .single();

      if (uErr || !unitRow) {
        return NextResponse.json(
          { error: `Lỗi lưu Phần ${unit.unit_order}: ${uErr?.message}` },
          { status: 500 }
        );
      }

      if (!firstUnitId) firstUnitId = unitRow.id;
      unitsSaved++;

      if (unit.vocabulary.length > 0) {
        const vRows = unit.vocabulary.map((v) => ({
          unit_id: unitRow.id,
          term_en: v.term_en,
          ipa_uk: v.ipa_uk,
          meaning_vi: v.meaning_vi,
          illustration_url: lessonCover,
          order_index: v.order_index,
        }));
        const { error: vErr } = await supabase
          .from("vocabulary_items")
          .upsert(vRows, { onConflict: "unit_id,term_en" });
        if (!vErr) vocabSaved += vRows.length;
      }

      if (unit.questions.length > 0) {
        const qRows = unit.questions.map((q) => ({
          unit_id: unitRow.id,
          part_number: q.part_number,
          question_number: q.question_number,
          question_type: q.question_type,
          prompt_en: q.prompt_en,
          prompt_vi: q.prompt_vi,
          points: q.points,
          question_payload: q.question_payload,
          answer_key: q.answer_key,
          explanation_vi: q.explanation_vi,
        }));
        const { error: qErr } = await supabase
          .from("exercise_questions")
          .upsert(qRows, { onConflict: "unit_id,part_number,question_number" });
        if (!qErr) questionsSaved += qRows.length;
      }
    }

    invalidateCurriculumCache();

    return NextResponse.json({
      ok: true,
      lessonId,
      lessonNumber,
      firstUnitId,
      unitsSaved,
      vocabSaved,
      questionsSaved,
      imagesUploaded: uploadedMediaUrls.length,
    });
  } catch (err) {
    console.error("[POST /api/teacher/curriculum/import-docx]", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Lỗi khi phân tích hoặc nhập tệp .docx.",
      },
      { status: 500 }
    );
  }
}
