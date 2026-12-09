import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { invalidateCurriculumCache } from "@/lib/cache/curriculum-cache";

export const dynamic = "force-dynamic";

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

const CreateChapterSchema = z.object({
  action: z.literal("create_chapter"),
  titleVi: z.string().trim().min(2).max(200),
  titleEn: z.string().trim().min(2).max(200),
  descriptionVi: z.string().trim().max(400).optional(),
  coverImageUrl: z.string().trim().optional(),
});

const CreateLessonSchema = z.object({
  action: z.literal("create_lesson"),
  chapterId: z.number().int().positive(),
  titleVi: z.string().trim().min(2).max(200),
  titleEn: z.string().trim().min(2).max(200),
  mathObjectiveVi: z.string().trim().min(2).max(400),
  englishObjectiveVi: z.string().trim().min(2).max(400),
  coverImageUrl: z.string().trim().optional(),
});

const CreateUnitSchema = z.object({
  action: z.literal("create_unit"),
  lessonId: z.number().int().positive(),
  titleVi: z.string().trim().min(2).max(200),
  titleEn: z.string().trim().min(2).max(200),
  mathObjectiveVi: z.string().trim().min(2).max(400),
  englishObjectiveVi: z.string().trim().min(2).max(400),
  keyIdeasEn: z.string().trim().optional(),
  keyIdeasVi: z.string().trim().optional(),
  noteVi: z.string().trim().optional(),
});

const UpdateTheorySchema = z.object({
  action: z.literal("update_theory"),
  unitId: z.number().int().positive(),
  mathObjectiveVi: z.string().trim().min(2).max(400),
  englishObjectiveVi: z.string().trim().min(2).max(400),
  keyIdeasEn: z.string().trim(),
  keyIdeasVi: z.string().trim(),
  noteVi: z.string().trim(),
});

const AddVocabSchema = z.object({
  action: z.literal("add_vocab"),
  unitId: z.number().int().positive(),
  termEn: z.string().trim().min(1).max(120),
  ipaUk: z.string().trim().min(1).max(120),
  meaningVi: z.string().trim().min(1).max(200),
  exampleMathLatex: z.string().trim().max(300).optional(),
});

const AddQuestionSchema = z.object({
  action: z.literal("add_question"),
  unitId: z.number().int().positive(),
  questionType: z.enum(["mcq", "true_false", "short_answer", "written"]),
  promptEn: z.string().trim().min(2),
  promptVi: z.string().trim().min(2),
  points: z.number().min(0.25).max(10).default(1),
  explanationVi: z.string().trim().default(""),
  // MCQ
  options: z.array(z.object({ key: z.string(), text: z.string() })).optional(),
  correctKey: z.string().optional(),
  // True/False 4 items
  subItems: z
    .array(z.object({ key: z.string(), text_en: z.string(), text_vi: z.string() }))
    .optional(),
  subAnswers: z.record(z.string(), z.boolean()).optional(),
  // Short answer
  acceptedAnswers: z.array(z.string()).optional(),
  // Written
  referenceSolutionVi: z.string().optional(),
  sampleEnglishSentence: z.string().optional(),
});

const CurriculumActionSchema = z.discriminatedUnion("action", [
  CreateChapterSchema,
  CreateLessonSchema,
  CreateUnitSchema,
  UpdateTheorySchema,
  AddVocabSchema,
  AddQuestionSchema,
]);

export async function GET() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    return NextResponse.json({ error: "Chưa đăng nhập Giáo viên." }, { status: 401 });
  }

  const supabase = createSupabaseAdminClient();
  const [
    { data: chapters },
    { data: lessons },
    { data: units },
    { data: vocab },
    { data: questions },
  ] = await Promise.all([
    supabase
      .from("chapters")
      .select("id, chapter_number, title_vi, title_en")
      .order("order_index", { ascending: true }),
    supabase
      .from("lessons")
      .select("id, chapter_id, lesson_number, slug, title_vi, title_en")
      .order("order_index", { ascending: true }),
    supabase
      .from("lesson_units")
      .select(
        "id, lesson_id, unit_order, title_vi, title_en, math_objective_vi, english_objective_vi, theory_content"
      )
      .order("lesson_id", { ascending: true })
      .order("unit_order", { ascending: true }),
    supabase
      .from("vocabulary_items")
      .select("id, unit_id, term_en, ipa_uk, meaning_vi, order_index")
      .order("order_index", { ascending: true }),
    supabase
      .from("exercise_questions")
      .select("id, unit_id, part_number, question_number, question_type, prompt_vi, points")
      .order("part_number", { ascending: true })
      .order("question_number", { ascending: true }),
  ]);

  return NextResponse.json({
    chapters: chapters ?? [],
    lessons: lessons ?? [],
    units: (units ?? []).map((u) => ({
      ...u,
      vocab: (vocab ?? []).filter((v) => v.unit_id === u.id),
      questions: (questions ?? []).filter((q) => q.unit_id === u.id),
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
    const parsed = CurriculumActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const supabase = createSupabaseAdminClient();
    const data = parsed.data;

    if (data.action === "create_chapter") {
      const { data: latest } = await supabase
        .from("chapters")
        .select("chapter_number, order_index")
        .order("chapter_number", { ascending: false })
        .limit(1);

      const nextNum = (latest?.[0]?.chapter_number ?? 0) + 1;
      const nextOrder = (latest?.[0]?.order_index ?? 0) + 1;
      const slug = `chapter-${nextNum}-${slugify(data.titleEn || data.titleVi) || Date.now()}`;

      const { data: created, error } = await supabase
        .from("chapters")
        .insert({
          chapter_number: nextNum,
          slug,
          title_vi: data.titleVi,
          title_en: data.titleEn,
          description_vi: data.descriptionVi || null,
          cover_image_url: data.coverImageUrl || "/assets/logos/school-logo.jpg",
          order_index: nextOrder,
        })
        .select("id, chapter_number, title_vi, title_en")
        .single();

      if (error) {
        return NextResponse.json(
          {
            error: error.message.includes("chapters_chapter_number_check")
              ? "Cần chạy file SQL 0005_unlock_chapter_lesson_limits.sql trên Supabase để mở khóa tạo Chương 5+."
              : error.message,
          },
          { status: 400 }
        );
      }
      invalidateCurriculumCache();
      return NextResponse.json({ ok: true, chapter: created });
    }

    if (data.action === "create_lesson") {
      const { data: latest } = await supabase
        .from("lessons")
        .select("lesson_number, order_index")
        .order("lesson_number", { ascending: false })
        .limit(1);

      const nextNum = (latest?.[0]?.lesson_number ?? 0) + 1;
      const nextOrder = (latest?.[0]?.order_index ?? 0) + 1;
      const slug = `lesson-${String(nextNum).padStart(2, "0")}-${slugify(data.titleEn || data.titleVi) || Date.now()}`;

      const { data: createdLesson, error: lessonErr } = await supabase
        .from("lessons")
        .insert({
          chapter_id: data.chapterId,
          lesson_number: nextNum,
          slug,
          title_vi: data.titleVi,
          title_en: data.titleEn,
          cover_image_url: data.coverImageUrl || "/assets/logos/school-logo.jpg",
          order_index: nextOrder,
        })
        .select("id, lesson_number, slug, title_vi")
        .single();

      if (lessonErr || !createdLesson) {
        return NextResponse.json(
          {
            error: lessonErr?.message.includes("lessons_lesson_number_check")
              ? "Cần chạy file SQL 0005_unlock_chapter_lesson_limits.sql trên Supabase để mở khóa tạo Bài 13+."
              : lessonErr?.message ?? "Không thể tạo bài học mới.",
          },
          { status: 400 }
        );
      }

      // Automatically create Unit 1 so teacher can immediately author Theory, Vocab & Exercises
      const { data: createdUnit, error: unitErr } = await supabase
        .from("lesson_units")
        .insert({
          lesson_id: createdLesson.id,
          unit_order: 1,
          title_vi: data.titleVi,
          title_en: data.titleEn,
          math_objective_vi: data.mathObjectiveVi,
          english_objective_vi: data.englishObjectiveVi,
          theory_content: {
            key_ideas_en: "",
            key_ideas_vi: "",
            note_vi: "",
            tables: [],
            images: [],
            worked_example: {},
          },
          max_score: 10.0,
        })
        .select("id")
        .single();

      if (unitErr) {
        return NextResponse.json({ error: unitErr.message }, { status: 400 });
      }

      invalidateCurriculumCache();
      return NextResponse.json({
        ok: true,
        lesson: createdLesson,
        unit: createdUnit,
      });
    }

    if (data.action === "create_unit") {
      const { data: existingUnits } = await supabase
        .from("lesson_units")
        .select("unit_order")
        .eq("lesson_id", data.lessonId)
        .order("unit_order", { ascending: false })
        .limit(1);

      const nextOrder = (existingUnits?.[0]?.unit_order ?? 0) + 1;

      const { data: created, error } = await supabase
        .from("lesson_units")
        .insert({
          lesson_id: data.lessonId,
          unit_order: nextOrder,
          title_vi: data.titleVi,
          title_en: data.titleEn,
          math_objective_vi: data.mathObjectiveVi,
          english_objective_vi: data.englishObjectiveVi,
          theory_content: {
            key_ideas_en: data.keyIdeasEn ?? "",
            key_ideas_vi: data.keyIdeasVi ?? "",
            note_vi: data.noteVi ?? "",
            tables: [],
            images: [],
            worked_example: {},
          },
          max_score: 10.0,
        })
        .select("id, unit_order")
        .single();

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      invalidateCurriculumCache();
      return NextResponse.json({ ok: true, unit: created });
    }

    if (data.action === "update_theory") {
      const { data: unitRow } = await supabase
        .from("lesson_units")
        .select("theory_content")
        .eq("id", data.unitId)
        .single();

      const existingTheory =
        (unitRow?.theory_content as Record<string, unknown>) ?? {};

      const { error } = await supabase
        .from("lesson_units")
        .update({
          math_objective_vi: data.mathObjectiveVi,
          english_objective_vi: data.englishObjectiveVi,
          theory_content: {
            ...existingTheory,
            key_ideas_en: data.keyIdeasEn,
            key_ideas_vi: data.keyIdeasVi,
            note_vi: data.noteVi,
          },
        })
        .eq("id", data.unitId);

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      invalidateCurriculumCache();
      return NextResponse.json({ ok: true });
    }

    if (data.action === "add_vocab") {
      const { data: existing } = await supabase
        .from("vocabulary_items")
        .select("order_index")
        .eq("unit_id", data.unitId)
        .order("order_index", { ascending: false })
        .limit(1);

      const nextIdx = (existing?.[0]?.order_index ?? 0) + 1;

      const { error } = await supabase.from("vocabulary_items").upsert(
        {
          unit_id: data.unitId,
          term_en: data.termEn,
          ipa_uk: data.ipaUk,
          meaning_vi: data.meaningVi,
          example_math_latex: data.exampleMathLatex || null,
          order_index: nextIdx,
        },
        { onConflict: "unit_id,term_en" }
      );

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      invalidateCurriculumCache();
      return NextResponse.json({ ok: true });
    }

    if (data.action === "add_question") {
      const partMap: Record<typeof data.questionType, number> = {
        mcq: 1,
        true_false: 2,
        short_answer: 3,
        written: 4,
      };
      const partNumber = partMap[data.questionType];

      const { data: existingQ } = await supabase
        .from("exercise_questions")
        .select("question_number")
        .eq("unit_id", data.unitId)
        .order("question_number", { ascending: false })
        .limit(1);

      const nextQNum = (existingQ?.[0]?.question_number ?? 0) + 1;

      let questionPayload: Record<string, unknown> = {};
      let answerKey: Record<string, unknown> = {};

      if (data.questionType === "mcq") {
        questionPayload = { options: data.options ?? [] };
        answerKey = { correct_key: (data.correctKey ?? "A").toUpperCase() };
      } else if (data.questionType === "true_false") {
        questionPayload = { sub_items: data.subItems ?? [] };
        answerKey = { sub_answers: data.subAnswers ?? {} };
      } else if (data.questionType === "short_answer") {
        questionPayload = { input_placeholder: "Nhập đáp án ngắn..." };
        answerKey = { accepted_answers: data.acceptedAnswers ?? [] };
      } else {
        questionPayload = { require_english_sentence: false, allow_max_images: 3 };
        answerKey = {
          reference_solution_vi: data.referenceSolutionVi ?? data.explanationVi,
          sample_english_sentence: data.sampleEnglishSentence ?? "",
        };
      }

      const { error } = await supabase.from("exercise_questions").insert({
        unit_id: data.unitId,
        part_number: partNumber,
        question_number: nextQNum,
        question_type: data.questionType,
        prompt_en: data.promptEn,
        prompt_vi: data.promptVi,
        points: data.points,
        question_payload: questionPayload,
        answer_key: answerKey,
        explanation_vi: data.explanationVi,
      });

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
      invalidateCurriculumCache();
      return NextResponse.json({ ok: true, questionNumber: nextQNum });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/teacher/curriculum]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
