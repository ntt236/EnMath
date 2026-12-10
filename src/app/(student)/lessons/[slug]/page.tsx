import { notFound, redirect } from "next/navigation";
import {
  LessonWorkspace,
  type LessonUnitBundle,
} from "@/components/lesson/LessonWorkspace";
import type { LessonGameClient } from "@/components/games/types";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { loadUnitsExerciseData } from "@/lib/exercises/load-unit-exercise";
import {
  getCachedCourseCatalog,
  getCachedLessonBundle,
} from "@/lib/cache/curriculum-cache";
import { computeSequentialProgress } from "@/lib/curriculum/progression";

export const dynamic = "force-dynamic";

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await getStudentSession();
  if (!session) redirect("/");

  const { slug } = await params;
  const supabase = createSupabaseAdminClient();

  // 1. Load static lesson curriculum + catalog + student's locked units in 1 PARALLEL round-trip
  const [bundle, catalog, lockedSessionsRes] = await Promise.all([
    getCachedLessonBundle(slug),
    getCachedCourseCatalog(),
    supabase
      .from("exercise_sessions")
      .select("unit_id")
      .eq("student_id", session.studentId)
      .eq("is_locked", true),
  ]);

  if (!bundle) {
    notFound();
  }

  // Enforce sequential progression server-side (cannot bypass locked lessons/chapters via URL)
  const lockedUnitIds = new Set(
    (lockedSessionsRes.data ?? []).map((row) => Number(row.unit_id))
  );
  const progression = computeSequentialProgress(
    catalog.chapters,
    catalog.lessons,
    catalog.units,
    lockedUnitIds
  );
  const lessonProgress = progression.bySlug.get(slug);
  if (lessonProgress && !lessonProgress.isUnlocked) {
    const activeChapter = progression.activeUnlockedLesson?.chapter_number ?? 1;
    redirect(
      `/courses?chapter=${activeChapter}&locked=${bundle.lesson.lesson_number}`
    );
  }

  const { lesson, chapter, units, game, vocabRows, questionRows } = bundle;
  const unitIds = units.map((u) => u.id);

  // 2. Fetch ONLY student-specific state (exercise progress + game history) in 1 PARALLEL round-trip
  const [exerciseMap, gameHistoryRes] = await Promise.all([
    loadUnitsExerciseData(supabase, session.studentId, unitIds, questionRows),
    game
      ? supabase
          .from("game_sessions")
          .select(
            "score, max_score, correct_count, total_questions, duration_seconds, badge_earned, played_at"
          )
          .eq("student_id", session.studentId)
          .eq("game_id", game.id)
          .order("played_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const unitBundles: LessonUnitBundle[] = (units ?? []).map((u) => {
    const unitVocab = (vocabRows ?? [])
      .filter((v) => v.unit_id === u.id)
      .map((v) => ({
        id: v.id,
        term_en: v.term_en,
        ipa_uk: v.ipa_uk,
        meaning_vi: v.meaning_vi,
        example_math_latex: v.example_math_latex,
        illustration_url: v.illustration_url ?? lesson.cover_image_url,
      }));

    const initialExerciseData = exerciseMap.get(u.id) ?? null;

    return {
      id: u.id,
      unit_order: u.unit_order,
      title_en: u.title_en,
      title_vi: u.title_vi,
      math_objective_vi: u.math_objective_vi,
      english_objective_vi: u.english_objective_vi,
      theory_content: (u.theory_content ?? {}) as LessonUnitBundle["theory_content"],
      vocabulary: unitVocab,
      questionCount: initialExerciseData?.questions.length ?? 0,
      attemptsUsed: initialExerciseData?.session?.attempts_used ?? 0,
      isLocked: initialExerciseData?.session?.is_locked ?? false,
      initialExerciseData,
    };
  });

  let gameBundle: LessonGameClient | null = null;
  if (game) {
    const gameHistory = gameHistoryRes.data ?? [];
    const firstSession = gameHistory.length > 0 ? gameHistory[0] : null;
    const scores = gameHistory.map((g) => Number(g.score ?? 0));
    gameBundle = {
      id: game.id,
      lesson_id: game.lesson_id,
      title_en: game.title_en,
      title_vi: game.title_vi,
      mechanic: game.mechanic as LessonGameClient["mechanic"],
      badge_name: game.badge_name,
      instructions_vi: game.instructions_vi,
      points_per_question: Number(game.points_per_question ?? 10),
      game_config: game.game_config as LessonGameClient["game_config"],
      bestScore: scores.length > 0 ? Math.max(...scores) : null,
      everEarnedBadge: gameHistory.some((g) => Boolean(g.badge_earned)),
      playsCount: gameHistory.length,
      completedSession: firstSession
        ? {
            score: Number(firstSession.score ?? 0),
            maxScore: Number(firstSession.max_score ?? 80),
            correctCount: Number(firstSession.correct_count ?? 0),
            totalQuestions: Number(firstSession.total_questions ?? 8),
            durationSeconds: Number(firstSession.duration_seconds ?? 0),
            badgeEarned: Boolean(firstSession.badge_earned),
            playedAt: firstSession.played_at,
          }
        : null,
    };
  }

  return (
    <LessonWorkspace
      studentName={session.fullName}
      className={session.className}
      chapterNumber={chapter?.chapter_number ?? 1}
      chapterTitleVi={chapter?.title_vi ?? ""}
      lessonNumber={lesson.lesson_number}
      lessonTitleVi={lesson.title_vi}
      lessonTitleEn={lesson.title_en}
      lessonCoverUrl={
        lesson.cover_image_url ??
        `/assets/lessons/lesson-${String(lesson.lesson_number).padStart(2, "0")}.png`
      }
      units={unitBundles}
      game={gameBundle}
      nextLesson={lessonProgress?.nextLesson ?? null}
    />
  );
}
