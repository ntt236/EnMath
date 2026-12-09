import { revalidateTag, unstable_cache } from "next/cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const CURRICULUM_CACHE_TAG = "curriculum";
const CURRICULUM_TTL_SECONDS = 300; // 5 minutes, invalidated immediately on teacher edits

export function invalidateCurriculumCache(): void {
  try {
    revalidateTag(CURRICULUM_CACHE_TAG);
  } catch {
    // Safe fallback outside Next.js request context (e.g. CLI scripts)
  }
}

export interface CachedLandingChapter {
  id: number;
  chapter_number: number;
  title_vi: string;
  title_en: string;
  lesson_count: number;
}

export const getCachedLandingChapters = unstable_cache(
  async (): Promise<CachedLandingChapter[]> => {
    const supabase = createSupabaseAdminClient();
    const [{ data: chapters }, { data: lessons }] = await Promise.all([
      supabase
        .from("chapters")
        .select("id, chapter_number, title_vi, title_en")
        .order("order_index", { ascending: true }),
      supabase.from("lessons").select("id, chapter_id"),
    ]);

    const countByChapter = new Map<number, number>();
    for (const l of lessons ?? []) {
      countByChapter.set(
        l.chapter_id,
        (countByChapter.get(l.chapter_id) ?? 0) + 1
      );
    }

    return (chapters ?? []).map((ch) => ({
      id: ch.id,
      chapter_number: ch.chapter_number,
      title_vi: ch.title_vi,
      title_en: ch.title_en,
      lesson_count: countByChapter.get(ch.id) ?? 0,
    }));
  },
  ["landing-chapters-v1"],
  { revalidate: CURRICULUM_TTL_SECONDS, tags: [CURRICULUM_CACHE_TAG] }
);

export const getCachedCourseCatalog = unstable_cache(
  async () => {
    const supabase = createSupabaseAdminClient();
    const [
      { data: chapters },
      { data: lessons },
      { data: units },
      { data: vocabItems },
      { data: games },
    ] = await Promise.all([
      supabase
        .from("chapters")
        .select("id, chapter_number, slug, title_en, title_vi, cover_image_url")
        .order("order_index", { ascending: true }),
      supabase
        .from("lessons")
        .select(
          "id, chapter_id, lesson_number, slug, title_en, title_vi, cover_image_url"
        )
        .order("order_index", { ascending: true }),
      supabase
        .from("lesson_units")
        .select("id, lesson_id, unit_order")
        .order("unit_order", { ascending: true }),
      supabase.from("vocabulary_items").select("id, unit_id"),
      supabase.from("lesson_games").select("id, lesson_id, badge_name"),
    ]);

    return {
      chapters: chapters ?? [],
      lessons: lessons ?? [],
      units: units ?? [],
      vocabItems: vocabItems ?? [],
      games: games ?? [],
    };
  },
  ["course-catalog-v1"],
  { revalidate: CURRICULUM_TTL_SECONDS, tags: [CURRICULUM_CACHE_TAG] }
);

export const getCachedAnalyticsCurriculum = unstable_cache(
  async () => {
    const supabase = createSupabaseAdminClient();
    const [{ data: chapters }, { data: lessons }, { data: units }] =
      await Promise.all([
        supabase
          .from("chapters")
          .select("id, chapter_number")
          .order("order_index", { ascending: true }),
        supabase
          .from("lessons")
          .select("id, lesson_number, title_vi, chapter_id")
          .order("lesson_number", { ascending: true }),
        supabase
          .from("lesson_units")
          .select("id, lesson_id, unit_order, title_vi")
          .order("lesson_id", { ascending: true })
          .order("unit_order", { ascending: true }),
      ]);

    return {
      chapters: chapters ?? [],
      lessons: lessons ?? [],
      units: units ?? [],
    };
  },
  ["analytics-curriculum-v1"],
  { revalidate: CURRICULUM_TTL_SECONDS, tags: [CURRICULUM_CACHE_TAG] }
);

export async function getCachedLessonBundle(slug: string) {
  const fetcher = unstable_cache(
    async () => {
      const supabase = createSupabaseAdminClient();
      const { data: lesson } = await supabase
        .from("lessons")
        .select(
          "id, chapter_id, lesson_number, slug, title_en, title_vi, cover_image_url"
        )
        .eq("slug", slug)
        .maybeSingle();

      if (!lesson) return null;

      const [{ data: chapter }, { data: units }, { data: game }] =
        await Promise.all([
          supabase
            .from("chapters")
            .select("chapter_number, title_vi")
            .eq("id", lesson.chapter_id)
            .single(),
          supabase
            .from("lesson_units")
            .select(
              "id, unit_order, title_en, title_vi, math_objective_vi, english_objective_vi, theory_content"
            )
            .eq("lesson_id", lesson.id)
            .order("unit_order", { ascending: true }),
          supabase
            .from("lesson_games")
            .select(
              "id, lesson_id, title_en, title_vi, mechanic, badge_name, instructions_vi, points_per_question, game_config"
            )
            .eq("lesson_id", lesson.id)
            .maybeSingle(),
        ]);

      const unitList = units ?? [];
      const unitIds = unitList.map((u) => u.id);

      const [{ data: vocabRows }, { data: questionRows }] =
        unitIds.length > 0
          ? await Promise.all([
              supabase
                .from("vocabulary_items")
                .select(
                  "id, unit_id, term_en, ipa_uk, meaning_vi, example_math_latex, illustration_url, order_index"
                )
                .in("unit_id", unitIds)
                .order("order_index", { ascending: true }),
              supabase
                .from("exercise_questions")
                .select(
                  "id, unit_id, part_number, question_number, question_type, prompt_en, prompt_vi, image_url, points, question_payload, answer_key, explanation_vi"
                )
                .in("unit_id", unitIds)
                .order("part_number", { ascending: true })
                .order("question_number", { ascending: true }),
            ])
          : [{ data: [] }, { data: [] }];

      return {
        lesson,
        chapter: chapter ?? null,
        units: unitList,
        game: game ?? null,
        vocabRows: vocabRows ?? [],
        questionRows: (questionRows ?? []) as Array<Record<string, unknown>>,
      };
    },
    ["lesson-bundle-v1", slug],
    { revalidate: CURRICULUM_TTL_SECONDS, tags: [CURRICULUM_CACHE_TAG] }
  );

  return fetcher();
}
