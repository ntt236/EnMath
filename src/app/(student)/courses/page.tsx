import { redirect } from "next/navigation";
import {
  CoursesDashboardClient,
  type DashboardChapterItem,
} from "@/components/courses/CoursesDashboardClient";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedCourseCatalog } from "@/lib/cache/curriculum-cache";
import { computeSequentialProgress } from "@/lib/curriculum/progression";

export const dynamic = "force-dynamic";

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<{ chapter?: string; locked?: string }>;
}) {
  const session = await getStudentSession();
  if (!session) redirect("/");

  const resolvedParams = await searchParams;
  const requestedChapterNumber = Number(resolvedParams.chapter ?? 0) || undefined;
  const lockedLessonNumber = Number(resolvedParams.locked ?? 0) || undefined;

  const supabase = createSupabaseAdminClient();

  // Cached static curriculum (0ms on cache hit) + ONLY 2 tiny student progress queries
  const [catalog, { data: exerciseSessions }, { data: gameSessions }] =
    await Promise.all([
      getCachedCourseCatalog(),
      supabase
        .from("exercise_sessions")
        .select("unit_id, attempts_used, is_locked, final_score")
        .eq("student_id", session.studentId),
      supabase
        .from("game_sessions")
        .select("game_id, badge_earned, score")
        .eq("student_id", session.studentId),
    ]);

  const { chapters, lessons, units, vocabItems, games } = catalog;

  const sessionByUnit = new Map(
    (exerciseSessions ?? []).map((s) => [s.unit_id, s])
  );

  const playedGameIds = new Set(
    (gameSessions ?? []).map((g) => g.game_id)
  );

  const earnedGameIds = new Set(
    (gameSessions ?? [])
      .filter((g) => g.badge_earned)
      .map((g) => g.game_id)
  );

  const gameByLesson = new Map((games ?? []).map((g) => [g.lesson_id, g]));

  const totalVocab = (vocabItems ?? []).length;
  const totalUnits = (units ?? []).length;
  const lockedUnitIds = new Set(
    (exerciseSessions ?? [])
      .filter((s) => s.is_locked)
      .map((s) => Number(s.unit_id))
  );
  const completedUnits = lockedUnitIds.size;
  const totalBadges = earnedGameIds.size;

  const progression = computeSequentialProgress(
    chapters ?? [],
    lessons ?? [],
    units ?? [],
    lockedUnitIds
  );

  const initialChapterNumber =
    requestedChapterNumber ??
    progression.activeUnlockedLesson?.chapter_number ??
    chapters?.[0]?.chapter_number ??
    1;

  const dashboardChapters: DashboardChapterItem[] = (chapters ?? []).map(
    (chapter) => {
      const chProg = progression.byChapterId.get(chapter.id);
      const chapterLessons = (lessons ?? [])
        .filter((l) => l.chapter_id === chapter.id)
        .map((lesson) => {
          const lessonUnits = (units ?? []).filter(
            (u) => u.lesson_id === lesson.id
          );
          const lessonUnitIds = new Set(lessonUnits.map((u) => u.id));
          const lessonVocabCount = (vocabItems ?? []).filter((v) =>
            lessonUnitIds.has(v.unit_id)
          ).length;

          const unitSessions = lessonUnits
            .map((u) => sessionByUnit.get(u.id))
            .filter(Boolean);
          const allDone =
            lessonUnits.length > 0 &&
            unitSessions.length === lessonUnits.length &&
            unitSessions.every((s) => s?.is_locked);
          const inProgress =
            !allDone &&
            unitSessions.some((s) => (s?.attempts_used ?? 0) > 0);

          const game = gameByLesson.get(lesson.id);
          const lessonProg = progression.byLessonId.get(lesson.id);

          return {
            id: lesson.id,
            lesson_number: lesson.lesson_number,
            slug: lesson.slug,
            title_vi: lesson.title_vi,
            title_en: lesson.title_en,
            cover_image_url:
              `/images/lessons/lesson-${String(lesson.lesson_number).padStart(2, "0")}.png`,
            unitCount: lessonUnits.length,
            vocabCount: lessonVocabCount,
            exerciseStatus: (allDone
              ? "done"
              : inProgress
                ? "in_progress"
                : "not_started") as "done" | "in_progress" | "not_started",
            gamePlayed: game ? playedGameIds.has(game.id) : false,
            hasBadge: game ? earnedGameIds.has(game.id) : false,
            isUnlocked: lessonProg?.isUnlocked ?? true,
            prerequisiteLessonNumber:
              lessonProg?.prerequisiteLesson?.lesson_number ?? null,
            prerequisiteChapterNumber:
              lessonProg?.prerequisiteLesson?.chapter_number ?? null,
          };
        });

      return {
        id: chapter.id,
        chapter_number: chapter.chapter_number,
        title_vi: chapter.title_vi,
        title_en: chapter.title_en,
        cover_image_url: `/images/chapters/chapter-${chapter.chapter_number}.png`,
        isUnlocked: chProg?.isUnlocked ?? true,
        prerequisiteChapterNumber: chProg?.prerequisiteChapterNumber ?? null,
        lessons: chapterLessons,
      };
    }
  );

  return (
    <CoursesDashboardClient
      studentName={session.fullName}
      className={session.className}
      totalVocab={totalVocab}
      completedUnits={completedUnits}
      totalUnits={totalUnits}
      totalBadges={totalBadges}
      totalGames={(games ?? []).length}
      chapters={dashboardChapters}
      initialChapterNumber={initialChapterNumber}
      activeUnlockedLesson={progression.activeUnlockedLesson}
      lockedLessonNumber={lockedLessonNumber}
    />
  );
}
