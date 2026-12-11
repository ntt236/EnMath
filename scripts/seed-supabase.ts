import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { config as loadDotenv } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";
import type {
  ChapterSeed,
  LessonGameSeed,
  LessonSeed,
} from "../src/types/curriculum";

loadDotenv({ path: path.resolve(process.cwd(), ".env.local") });

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local"
  );
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: WebSocket as unknown as typeof globalThis.WebSocket },
});

const ASSETS_DIR = path.resolve(process.cwd(), "public/assets");
const DATA_DIR = path.resolve(process.cwd(), "scripts/data");

async function uploadAsset(relativePath: string): Promise<string> {
  const fullPath = path.join(ASSETS_DIR, relativePath);
  if (!fs.existsSync(fullPath)) {
    return `/assets/${relativePath}`;
  }
  const fileBuffer = fs.readFileSync(fullPath);
  const ext = path.extname(relativePath).toLowerCase();
  const contentType =
    ext === ".jpg" || ext === ".jpeg"
      ? "image/jpeg"
      : ext === ".webp"
        ? "image/webp"
        : "image/png";

  const { error } = await supabase.storage
    .from("lesson-assets")
    .upload(relativePath, fileBuffer, { contentType, upsert: true });

  if (error) {
    console.warn(`Warning: Could not upload ${relativePath}: ${error.message}`);
    return `/assets/${relativePath}`;
  }

  const { data } = supabase.storage
    .from("lesson-assets")
    .getPublicUrl(relativePath);
  return data.publicUrl;
}

async function main() {
  console.log("Checking Supabase schema readiness...");
  const { error: pingError } = await supabase
    .from("chapters")
    .select("id")
    .limit(1);

  if (pingError) {
    console.error("\nDatabase schema is not initialized yet.");
    console.error(`Supabase returned: ${pingError.message}`);
    console.error(
      "Please run supabase/RUN_ALL_IN_SQL_EDITOR.sql in your Supabase Dashboard -> SQL Editor first, then re-run: npm run seed:supabase\n"
    );
    process.exit(1);
  }

  const chapters: ChapterSeed[] = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "chapters.json"), "utf-8")
  );
  const lessons: LessonSeed[] = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "lessons.json"), "utf-8")
  );
  const games: LessonGameSeed[] = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "games.json"), "utf-8")
  );

  // Upload school logo
  await uploadAsset("logos/school-logo.jpg");

  // 1. Seed Chapters
  console.log(`Seeding ${chapters.length} chapters...`);
  const chapterIdMap = new Map<number, number>();
  for (const ch of chapters) {
    const coverUrl = await uploadAsset(ch.cover_image_storage_path);
    const { data, error } = await supabase
      .from("chapters")
      .upsert(
        {
          chapter_number: ch.chapter_number,
          slug: ch.slug,
          title_en: ch.title_en,
          title_vi: ch.title_vi,
          cover_image_url: coverUrl,
          order_index: ch.chapter_number,
        },
        { onConflict: "chapter_number" }
      )
      .select("id")
      .single();

    if (error || !data) throw new Error(`Chapter ${ch.chapter_number}: ${error?.message}`);
    chapterIdMap.set(ch.chapter_number, data.id);
  }

  // 2. Seed Lessons, Units, Vocabulary, and Exercise Questions
  console.log(`Seeding ${lessons.length} lessons...`);
  const lessonIdMap = new Map<number, number>();
  let unitCount = 0;
  let vocabCount = 0;
  let questionCount = 0;

  for (const lesson of lessons) {
    const chapterId = chapterIdMap.get(lesson.chapter_number);
    if (!chapterId) throw new Error(`Missing chapter ${lesson.chapter_number}`);
    const coverUrl = await uploadAsset(lesson.cover_image_storage_path);

    const { data: lessonRow, error: lessonErr } = await supabase
      .from("lessons")
      .upsert(
        {
          chapter_id: chapterId,
          lesson_number: lesson.lesson_number,
          slug: lesson.slug,
          title_en: lesson.title_en,
          title_vi: lesson.title_vi,
          cover_image_url: coverUrl,
          order_index: lesson.lesson_number,
        },
        { onConflict: "lesson_number" }
      )
      .select("id")
      .single();

    if (lessonErr || !lessonRow) {
      throw new Error(`Lesson ${lesson.lesson_number}: ${lessonErr?.message}`);
    }
    lessonIdMap.set(lesson.lesson_number, lessonRow.id);

    for (const unit of lesson.units) {
      // Upload any diagram images referenced in theory_content
      const theory = structuredClone(unit.theory_content);
      if (theory.images?.length) {
        for (const img of theory.images) {
          if (img.url.startsWith("/assets/")) {
            const rel = img.url.replace(/^\/assets\//, "");
            img.url = await uploadAsset(rel);
          }
        }
      }

      const { data: unitRow, error: unitErr } = await supabase
        .from("lesson_units")
        .upsert(
          {
            lesson_id: lessonRow.id,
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

      if (unitErr || !unitRow) {
        throw new Error(
          `Lesson ${lesson.lesson_number} Unit ${unit.unit_order}: ${unitErr?.message}`
        );
      }
      unitCount++;

      // Vocabulary items
      if (unit.vocabulary.length > 0) {
        const vocabPayload = unit.vocabulary.map((v) => ({
          unit_id: unitRow.id,
          term_en: v.term_en,
          ipa_uk: v.ipa_uk,
          meaning_vi: v.meaning_vi,
          example_math_latex: v.example_math_latex ?? null,
          illustration_url: coverUrl,
          order_index: v.order_index,
        }));
        const { error: vErr } = await supabase
          .from("vocabulary_items")
          .upsert(vocabPayload, { onConflict: "unit_id,term_en" });
        if (vErr) throw new Error(`Vocab L${lesson.lesson_number}U${unit.unit_order}: ${vErr.message}`);
        vocabCount += vocabPayload.length;
      }

      // Exercise questions
      if (unit.questions.length > 0) {
        const qPayload = unit.questions.map((q) => ({
          unit_id: unitRow.id,
          part_number: q.part_number,
          question_number: q.question_number,
          question_type: q.question_type,
          prompt_en: q.prompt_en,
          prompt_vi: q.prompt_vi,
          image_url: q.image_url ?? null,
          points: q.points,
          question_payload: q.question_payload,
          answer_key: q.answer_key,
          explanation_vi: q.explanation_vi,
        }));
        const { error: qErr } = await supabase
          .from("exercise_questions")
          .upsert(qPayload, {
            onConflict: "unit_id,part_number,question_number",
          });
        if (qErr) throw new Error(`Questions L${lesson.lesson_number}U${unit.unit_order}: ${qErr.message}`);
        questionCount += qPayload.length;
      }
    }
  }

  // 3. Seed 12 Mini-Games
  console.log(`Seeding ${games.length} interactive games...`);
  for (const game of games) {
    const lessonId = lessonIdMap.get(game.lesson_number);
    if (!lessonId) throw new Error(`Missing lesson ${game.lesson_number} for game`);

    const { error: gErr } = await supabase.from("lesson_games").upsert(
      {
        lesson_id: lessonId,
        title_en: game.title_en,
        title_vi: game.title_vi,
        mechanic: game.mechanic,
        badge_name: game.badge_name,
        instructions_vi: game.instructions_vi,
        points_per_question: game.points_per_question,
        game_config: {
          special_note_vi: game.special_note_vi,
          keywords: game.keywords ?? [],
          questions: game.questions,
        },
      },
      { onConflict: "lesson_id" }
    );
    if (gErr) throw new Error(`Game L${game.lesson_number}: ${gErr.message}`);
  }

  console.log("\n=== SUPABASE SEED COMPLETED ===");
  console.log(`Chapters:  ${chapters.length}`);
  console.log(`Lessons:   ${lessons.length}`);
  console.log(`Units:     ${unitCount}`);
  console.log(`Vocab:     ${vocabCount}`);
  console.log(`Questions: ${questionCount}`);
  console.log(`Games:     ${games.length}`);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
