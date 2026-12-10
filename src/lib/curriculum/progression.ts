/**
 * Shared sequential progression rules across all 4 Chapters & 12 Lessons:
 * - Lesson 1 is always unlocked.
 * - Lesson k (k > 1) unlocks strictly after ALL preceding lessons 1..(k-1) have
 *   all of their exercise units locked (completed).
 * - Chapter c (c > 1) unlocks strictly after ALL lessons of Chapter (c-1) are completed.
 */

export interface ProgressionChapterInput {
  id: number;
  chapter_number: number;
  title_vi: string;
}

export interface ProgressionLessonInput {
  id: number;
  chapter_id: number;
  lesson_number: number;
  slug: string;
  title_vi: string;
}

export interface ProgressionUnitInput {
  id: number;
  lesson_id: number;
}

export interface NextLessonLinkInfo {
  id: number;
  slug: string;
  lesson_number: number;
  title_vi: string;
  chapter_number: number;
}

export interface LessonProgressState {
  lessonId: number;
  slug: string;
  lessonNumber: number;
  chapterId: number;
  chapterNumber: number;
  isCompleted: boolean;
  isUnlocked: boolean;
  prerequisiteLesson: NextLessonLinkInfo | null;
  nextLesson: NextLessonLinkInfo | null;
}

export interface ChapterProgressState {
  chapterId: number;
  chapterNumber: number;
  isCompleted: boolean;
  isUnlocked: boolean;
  prerequisiteChapterNumber: number | null;
}

export interface SequentialProgressSummary {
  byLessonId: Map<number, LessonProgressState>;
  bySlug: Map<string, LessonProgressState>;
  byChapterId: Map<number, ChapterProgressState>;
  activeUnlockedLesson: NextLessonLinkInfo | null;
}

export function computeSequentialProgress(
  chapters: ProgressionChapterInput[],
  lessons: ProgressionLessonInput[],
  units: ProgressionUnitInput[],
  lockedUnitIds: Set<number>
): SequentialProgressSummary {
  const unitsByLesson = new Map<number, number[]>();
  for (const u of units) {
    const arr = unitsByLesson.get(u.lesson_id) ?? [];
    arr.push(u.id);
    unitsByLesson.set(u.lesson_id, arr);
  }

  const chapterNumById = new Map<number, number>();
  for (const ch of chapters) {
    chapterNumById.set(ch.id, ch.chapter_number);
  }

  // Order strictly by chapter order -> lesson order (matching curriculum sequence)
  const orderedLessons: Array<{
    lesson: ProgressionLessonInput;
    chapterNumber: number;
  }> = [];

  for (const ch of chapters) {
    const chLessons = lessons.filter((l) => l.chapter_id === ch.id);
    for (const l of chLessons) {
      orderedLessons.push({ lesson: l, chapterNumber: ch.chapter_number });
    }
  }

  const byLessonId = new Map<number, LessonProgressState>();
  const bySlug = new Map<string, LessonProgressState>();
  let allPreviousCompleted = true;
  let firstIncompleteInfo: NextLessonLinkInfo | null = null;
  let activeUnlockedLesson: NextLessonLinkInfo | null = null;

  for (let i = 0; i < orderedLessons.length; i++) {
    const { lesson, chapterNumber } = orderedLessons[i];
    const lessonUnitIds = unitsByLesson.get(lesson.id) ?? [];
    const isCompleted =
      lessonUnitIds.length > 0 &&
      lessonUnitIds.every((uid) => lockedUnitIds.has(uid));

    const isUnlocked = i === 0 || allPreviousCompleted;

    const nextEntry = orderedLessons[i + 1];
    const nextLesson: NextLessonLinkInfo | null = nextEntry
      ? {
          id: nextEntry.lesson.id,
          slug: nextEntry.lesson.slug,
          lesson_number: nextEntry.lesson.lesson_number,
          title_vi: nextEntry.lesson.title_vi,
          chapter_number: nextEntry.chapterNumber,
        }
      : null;

    const currentInfo: NextLessonLinkInfo = {
      id: lesson.id,
      slug: lesson.slug,
      lesson_number: lesson.lesson_number,
      title_vi: lesson.title_vi,
      chapter_number: chapterNumber,
    };

    const state: LessonProgressState = {
      lessonId: lesson.id,
      slug: lesson.slug,
      lessonNumber: lesson.lesson_number,
      chapterId: lesson.chapter_id,
      chapterNumber,
      isCompleted,
      isUnlocked,
      prerequisiteLesson: isUnlocked ? null : firstIncompleteInfo,
      nextLesson,
    };

    byLessonId.set(lesson.id, state);
    bySlug.set(lesson.slug, state);

    if (isUnlocked && !isCompleted && !activeUnlockedLesson) {
      activeUnlockedLesson = currentInfo;
    }

    if (!isCompleted && !firstIncompleteInfo) {
      firstIncompleteInfo = currentInfo;
    }
    if (!isCompleted) {
      allPreviousCompleted = false;
    }
  }

  if (!activeUnlockedLesson && orderedLessons.length > 0) {
    const last = orderedLessons[orderedLessons.length - 1];
    activeUnlockedLesson = {
      id: last.lesson.id,
      slug: last.lesson.slug,
      lesson_number: last.lesson.lesson_number,
      title_vi: last.lesson.title_vi,
      chapter_number: last.chapterNumber,
    };
  }

  const byChapterId = new Map<number, ChapterProgressState>();
  for (let idx = 0; idx < chapters.length; idx++) {
    const ch = chapters[idx];
    const chLessons = orderedLessons
      .filter((x) => x.lesson.chapter_id === ch.id)
      .map((x) => byLessonId.get(x.lesson.id)!);

    const isCompleted =
      chLessons.length > 0 && chLessons.every((st) => st.isCompleted);
    const isUnlocked =
      idx === 0 || (chLessons.length > 0 ? chLessons[0].isUnlocked : false);

    byChapterId.set(ch.id, {
      chapterId: ch.id,
      chapterNumber: ch.chapter_number,
      isCompleted,
      isUnlocked,
      prerequisiteChapterNumber:
        idx > 0 && !isUnlocked ? chapters[idx - 1].chapter_number : null,
    });
  }

  return {
    byLessonId,
    bySlug,
    byChapterId,
    activeUnlockedLesson,
  };
}
