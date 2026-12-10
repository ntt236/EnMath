import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Layers,
} from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { Badge } from "@/components/ui/Badge";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedCourseCatalog } from "@/lib/cache/curriculum-cache";

export const dynamic = "force-dynamic";

export default async function CoursesPage() {
  const session = await getStudentSession();
  if (!session) redirect("/");

  const supabase = createSupabaseAdminClient();

  // Cached static curriculum (5 queries -> 0ms cache hit) + ONLY 2 tiny student progress queries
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

  const earnedGameIds = new Set(
    (gameSessions ?? [])
      .filter((g) => g.badge_earned)
      .map((g) => g.game_id)
  );

  const gameByLesson = new Map((games ?? []).map((g) => [g.lesson_id, g]));

  const totalVocab = (vocabItems ?? []).length;
  const totalUnits = (units ?? []).length;
  const completedUnits = (exerciseSessions ?? []).filter(
    (s) => s.is_locked
  ).length;
  const totalBadges = earnedGameIds.size;

  return (
    <>
      <StudentHeader
        studentName={session.fullName}
        className={session.className}
      />

      <main className="mx-auto max-w-5xl px-4 pb-10 pt-3 sm:px-6 sm:pt-4">
        {/* Compact Single-Row Progress Summary Bar */}
        <section
          aria-label="Tổng quan tiến độ học tập"
          className="mb-6 rounded-xl border border-slate-200 bg-white px-5 py-3.5"
        >
          <div className="grid grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            <div className="flex items-center justify-between gap-3 pb-3 sm:justify-start sm:pb-0 sm:pr-5">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <BookOpen className="h-4 w-4" />
              </div>
              <div className="flex min-w-0 flex-1 items-baseline justify-between gap-2 sm:block">
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-base font-semibold tabular-nums text-ink-primary">
                    {totalVocab}
                  </span>
                  <span className="text-xs font-medium text-ink-secondary">
                    từ vựng IPA
                  </span>
                </div>
                <p className="truncate text-[11px] text-ink-muted">
                  Thuật ngữ Anh – Việt · Giọng UK
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 py-3 sm:justify-start sm:px-5 sm:py-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <ClipboardCheck className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-base font-semibold tabular-nums text-ink-primary">
                      {completedUnits}/{totalUnits}
                    </span>
                    <span className="text-xs font-medium text-ink-secondary">
                      bài tập
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                    {totalUnits > 0
                      ? Math.round((completedUnits / totalUnits) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{
                      width: `${totalUnits > 0 ? Math.round((completedUnits / totalUnits) * 100) : 0}%`,
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-3 sm:justify-start sm:pl-5 sm:pt-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-status-success-bg text-accent-teal">
                <Award className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-1.5">
                    <span className="font-mono text-base font-semibold tabular-nums text-ink-primary">
                      {totalBadges}/{Math.max(12, (games ?? []).length)}
                    </span>
                    <span className="text-xs font-medium text-ink-secondary">
                      huy hiệu
                    </span>
                  </div>
                  <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                    {Math.round(
                      (totalBadges / Math.max(12, (games ?? []).length)) * 100
                    )}
                    %
                  </span>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className="h-full rounded-full bg-accent-teal transition-all"
                    style={{
                      width: `${Math.round((totalBadges / Math.max(12, (games ?? []).length)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4 Chapters & 12 Visual Lesson Cards */}
        <div className="space-y-8">
          {(chapters ?? []).map((chapter) => {
            const chapterLessons = (lessons ?? []).filter(
              (l) => l.chapter_id === chapter.id
            );
            const chapterCompletedCount = chapterLessons.filter((l) => {
              const lUnits = (units ?? []).filter((u) => u.lesson_id === l.id);
              const lSessions = lUnits
                .map((u) => sessionByUnit.get(u.id))
                .filter(Boolean);
              return (
                lUnits.length > 0 &&
                lSessions.length === lUnits.length &&
                lSessions.every((s) => s?.is_locked)
              );
            }).length;

            return (
              <section key={chapter.id} className="space-y-4">
                {/* Flat Uniform Chapter Header Card (No thick left bar, no redundant thumbnail) */}
                <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-primary-soft px-2.5 py-0.5 font-mono text-xs font-semibold uppercase tracking-wide text-primary">
                        Chương {chapter.chapter_number}
                      </span>
                      <span className="text-xs font-medium text-ink-muted">
                        {chapterLessons.length} bài học
                      </span>
                    </div>
                    {chapterCompletedCount > 0 && (
                      <Badge variant="teal">
                        <CheckCircle2 className="h-3 w-3" />
                        Hoàn thành {chapterCompletedCount}/{chapterLessons.length} bài
                      </Badge>
                    )}
                  </div>

                  <h2 className="mt-2 text-base font-bold leading-snug tracking-tight text-ink-primary sm:text-lg">
                    {chapter.title_vi}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-muted sm:text-sm">
                    {chapter.title_en}
                  </p>
                </div>

                {/* Lesson Cover Gallery Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {chapterLessons.map((lesson) => {
                    const lessonUnits = (units ?? []).filter(
                      (u) => u.lesson_id === lesson.id
                    );
                    const lessonUnitIds = new Set(lessonUnits.map((u) => u.id));
                    const lessonVocab = (vocabItems ?? []).filter((v) =>
                      lessonUnitIds.has(v.unit_id)
                    );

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
                    const hasBadge = game ? earnedGameIds.has(game.id) : false;

                    return (
                      <Link
                        key={lesson.id}
                        href={`/lessons/${lesson.slug}`}
                        className="group block"
                      >
                        <div className="flex h-full flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors duration-200 hover:border-slate-300">
                          {/* Large Crisp Square Lesson Cover Poster */}
                          <div className="relative aspect-square w-full overflow-hidden border-b border-line bg-surface-subtle">
                            <Image
                              src={
                                lesson.cover_image_url ??
                                `/assets/lessons/lesson-${String(lesson.lesson_number).padStart(2, "0")}.png`
                              }
                              alt={lesson.title_vi}
                              fill
                              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px"
                              className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                            />
                            <div className="absolute right-3 top-3 flex flex-wrap justify-end gap-1.5">
                              {lessonUnits.length > 1 && (
                                <Badge
                                  variant="default"
                                  className="bg-surface/95 shadow-card"
                                >
                                  <Layers className="h-3 w-3" />
                                  {lessonUnits.length} phần
                                </Badge>
                              )}
                              {allDone ? (
                                <Badge
                                  variant="success"
                                  className="shadow-card"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Hoàn thành
                                </Badge>
                              ) : inProgress ? (
                                <Badge
                                  variant="warning"
                                  className="shadow-card"
                                >
                                  Đang làm (1/2)
                                </Badge>
                              ) : null}
                            </div>
                          </div>

                          {/* Card Body */}
                          <div className="flex flex-1 flex-col justify-between p-4">
                            <div>
                              <span className="font-mono text-xs font-semibold text-primary">
                                Bài {lesson.lesson_number}
                              </span>
                              <h3 className="mt-1 line-clamp-2 text-sm font-semibold leading-snug text-ink-primary transition-colors group-hover:text-primary">
                                {lesson.title_vi}
                              </h3>
                              <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                                {lesson.title_en}
                              </p>
                            </div>

                            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-secondary">
                              <div className="flex items-center gap-3">
                                <span className="font-mono tabular-nums">
                                  {lessonVocab.length} từ vựng
                                </span>
                                {hasBadge && (
                                  <span className="inline-flex items-center gap-1 font-medium text-accent-teal">
                                    <Award className="h-3.5 w-3.5" />
                                    Huy hiệu
                                  </span>
                                )}
                              </div>
                              <span className="inline-flex items-center gap-1 font-medium text-primary">
                                Học bài
                                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                              </span>
                            </div>
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </main>
    </>
  );
}
