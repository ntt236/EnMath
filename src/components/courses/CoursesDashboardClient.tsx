"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ClipboardCheck,
  FileText,
  Gamepad2,
  Lock,
  Zap,
} from "lucide-react";
import { StudentHeader } from "@/components/layout/StudentHeader";
import { CoursesStudyBackground } from "@/components/courses/CoursesStudyBackground";
import { cn } from "@/lib/utils";

export interface DashboardLessonItem {
  id: number;
  lesson_number: number;
  slug: string;
  title_vi: string;
  title_en: string;
  cover_image_url: string;
  unitCount: number;
  vocabCount: number;
  exerciseStatus: "done" | "in_progress" | "not_started";
  gamePlayed: boolean;
  hasBadge: boolean;
  isUnlocked: boolean;
  prerequisiteLessonNumber: number | null;
  prerequisiteChapterNumber: number | null;
}

export interface DashboardChapterItem {
  id: number;
  chapter_number: number;
  title_vi: string;
  title_en: string;
  cover_image_url: string;
  isUnlocked: boolean;
  prerequisiteChapterNumber: number | null;
  lessons: DashboardLessonItem[];
}

interface CoursesDashboardClientProps {
  studentName: string;
  className: string;
  totalVocab: number;
  completedUnits: number;
  totalUnits: number;
  totalBadges: number;
  totalGames: number;
  chapters: DashboardChapterItem[];
  initialChapterNumber?: number;
  activeUnlockedLesson?: {
    slug: string;
    lesson_number: number;
    title_vi: string;
    chapter_number: number;
  } | null;
  lockedLessonNumber?: number;
}

const ROMAN_CHAPTER: Record<number, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
};

// Softened, balanced eye-comfortable chapter palettes synchronized with the 4 chapters on /
const CHAPTER_THEMES: Record<
  number,
  {
    pageBgColor: string;
    pageGridRgba: string;
    pageGradient: string;
    bannerGradient: string;
    defaultStripBg: string;
    defaultStripText: string;
    defaultBtnClass: string;
  }
> = {
  // Chương 1 — Xanh Dương dịu mắt (khớp Chương I trang chủ)
  1: {
    pageBgColor: "#E4EEFD",
    pageGridRgba: "rgba(59, 115, 232, 0.09)",
    pageGradient:
      "linear-gradient(135deg, #FBF6DC 0%, #E5EEFC 52%, #E6E2FA 100%)",
    bannerGradient: "linear-gradient(120deg, #356CE0 0%, #4C7FE8 100%)",
    defaultStripBg: "bg-[#3B73E8]",
    defaultStripText: "text-white",
    defaultBtnClass: "bg-[#3B73E8] hover:bg-[#2F64D4] text-white",
  },
  // Chương 2 — Xanh Ngọc dịu mắt (khớp Chương II trang chủ)
  2: {
    pageBgColor: "#DFF7EC",
    pageGridRgba: "rgba(30, 158, 118, 0.095)",
    pageGradient:
      "linear-gradient(135deg, #FBF6DC 0%, #DCF5EA 52%, #DCF2F4 100%)",
    bannerGradient: "linear-gradient(120deg, #1E9871 0%, #30B086 100%)",
    defaultStripBg: "bg-[#22A078]",
    defaultStripText: "text-white",
    defaultBtnClass: "bg-[#22A078] hover:bg-[#1B8A66] text-white",
  },
  // Chương 3 — Vàng Cam dịu mắt (khớp Chương III trang chủ)
  3: {
    pageBgColor: "#FDF2D6",
    pageGridRgba: "rgba(212, 136, 40, 0.1)",
    pageGradient:
      "linear-gradient(135deg, #FBF2CC 0%, #FBEED9 52%, #F9E5D8 100%)",
    bannerGradient: "linear-gradient(120deg, #D5872A 0%, #E39B3E 100%)",
    defaultStripBg: "bg-[#DC9030]",
    defaultStripText: "text-slate-950",
    defaultBtnClass: "bg-[#E29A38] hover:bg-[#D18928] text-slate-950",
  },
  // Chương 4 — Tím Hồng dịu mắt (khớp Chương IV trang chủ)
  4: {
    pageBgColor: "#EFE5FB",
    pageGridRgba: "rgba(139, 79, 217, 0.095)",
    pageGradient:
      "linear-gradient(135deg, #FBF5DF 0%, #EFE5FB 52%, #F8E3F2 100%)",
    bannerGradient: "linear-gradient(120deg, #844BD2 0%, #9E63E4 100%)",
    defaultStripBg: "bg-[#8B52D6]",
    defaultStripText: "text-white",
    defaultBtnClass: "bg-[#8B52D6] hover:bg-[#7A42C4] text-white",
  },
};

function toCleanTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase()) {
    const lower = trimmed.toLocaleLowerCase("vi-VN");
    return lower.charAt(0).toLocaleUpperCase("vi-VN") + lower.slice(1);
  }
  return trimmed;
}

export function CoursesDashboardClient({
  studentName,
  className,
  totalVocab,
  completedUnits,
  totalUnits,
  totalBadges,
  totalGames,
  chapters,
  initialChapterNumber,
  activeUnlockedLesson = null,
  lockedLessonNumber,
}: CoursesDashboardClientProps) {
  const [selectedChapterNum, setSelectedChapterNum] = React.useState<number>(
    () => {
      if (
        initialChapterNumber &&
        chapters.some((c) => c.chapter_number === initialChapterNumber)
      ) {
        return initialChapterNumber;
      }
      return chapters[0]?.chapter_number ?? 1;
    }
  );

  const activeChapter =
    chapters.find((c) => c.chapter_number === selectedChapterNum) ??
    chapters[0] ??
    null;

  const activeTheme =
    CHAPTER_THEMES[activeChapter?.chapter_number ?? 1] ?? CHAPTER_THEMES[1];

  const romanNum =
    ROMAN_CHAPTER[activeChapter?.chapter_number ?? 1] ??
    String(activeChapter?.chapter_number ?? 1);

  const chapterLessonsDone = activeChapter
    ? activeChapter.lessons.filter((l) => l.exerciseStatus === "done").length
    : 0;
  const chapterLessonsTotal = activeChapter?.lessons.length ?? 0;
  const chapterPct =
    chapterLessonsTotal > 0
      ? Math.round((chapterLessonsDone / chapterLessonsTotal) * 100)
      : 0;

  // Smart quick-resume lesson button: prioritize unlocked in-progress lesson, then first unlocked not-started, else first unlocked
  const nextLesson = React.useMemo(() => {
    if (!activeChapter || activeChapter.lessons.length === 0) return null;
    const unlockedLessons = activeChapter.lessons.filter((l) => l.isUnlocked);
    if (unlockedLessons.length === 0) return null;
    return (
      unlockedLessons.find((l) => l.exerciseStatus === "in_progress") ??
      unlockedLessons.find((l) => l.exerciseStatus === "not_started") ??
      unlockedLessons[0]
    );
  }, [activeChapter]);

  return (
    <div
      className="relative min-h-screen transition-[background-color] duration-300"
      style={{
        backgroundColor: activeTheme.pageBgColor,
        backgroundImage: `
          linear-gradient(to right, ${activeTheme.pageGridRgba} 1px, transparent 1px),
          linear-gradient(to bottom, ${activeTheme.pageGridRgba} 1px, transparent 1px),
          ${activeTheme.pageGradient}
        `,
        backgroundSize: "32px 32px, 32px 32px, 100% 100%",
      }}
    >
      <CoursesStudyBackground
        chapterNumber={activeChapter?.chapter_number ?? 1}
      />
      <StudentHeader studentName={studentName} className={className} />

      <main className="relative z-10 mx-auto w-full max-w-4xl px-4 pb-16 pt-5 xl:max-w-6xl">
        {/* Redirect Lock Notice if student tried to jump ahead via URL */}
        {lockedLessonNumber && activeUnlockedLesson && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-slate-900 bg-[#FEF9C3] px-4 py-2.5 text-xs font-bold text-slate-900 shadow-[3px_3px_0px_#0F172A] sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-amber-700" />
              <span>
                Bài {lockedLessonNumber} hiện đang khóa. Em hãy hoàn thành{" "}
                <strong>Bài {activeUnlockedLesson.lesson_number}</strong> theo
                đúng thứ tự để mở khóa nhé!
              </span>
            </span>
            <Link
              href={`/lessons/${activeUnlockedLesson.slug}`}
              className="inline-flex items-center gap-1 rounded-lg border-2 border-slate-900 bg-white px-3 py-1 text-xs font-extrabold text-slate-900 hover:bg-slate-50"
            >
              <span>Vào Bài {activeUnlockedLesson.lesson_number}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}

        {/* ================================================================
            1. SEPARATED TOP UTILITY ROW: 4 CHAPTER TABS (1 ROW) + 3 STAT PILLS (1 ROW)
        ================================================================ */}
        <div className="flex flex-col justify-between gap-2 sm:gap-3 lg:flex-row lg:items-center">
          <div
            role="tablist"
            aria-label="Chọn chương học"
            className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2"
          >
            {chapters.map((ch) => {
              const isSelected =
                ch.chapter_number === activeChapter?.chapter_number;
              const isChLocked = !ch.isUnlocked;
              return (
                <button
                  key={ch.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedChapterNum(ch.chapter_number)}
                  className={cn(
                    "inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border-2 border-slate-900 px-1.5 py-1.5 text-center text-[11px] font-extrabold transition-all sm:px-4 sm:text-sm",
                    isSelected
                      ? isChLocked
                        ? "bg-slate-200 text-slate-800 shadow-[2px_2px_0px_#0F172A]"
                        : "bg-[#FCD34D] text-slate-950 shadow-[2px_2px_0px_#0F172A]"
                      : isChLocked
                        ? "bg-slate-100/90 text-slate-500 hover:bg-slate-200/80"
                        : "bg-white/95 text-slate-800 hover:-translate-y-0.5 hover:bg-white"
                  )}
                >
                  {isChLocked && (
                    <Lock className="h-3 w-3 shrink-0 text-slate-500 sm:h-3.5 sm:w-3.5" />
                  )}
                  <span>Chương {ch.chapter_number}</span>
                </button>
              );
            })}
          </div>

          {/* 3 Compact Pastel Stat Pills on 1 clean row */}
          <div className="grid grid-cols-3 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
            <span className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 border-slate-900 bg-[#EAF2FF] px-1.5 py-1 text-[10.5px] font-extrabold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:gap-1.5 sm:px-3 sm:text-xs">
              <BookOpen className="h-3 w-3 shrink-0 text-[#356CE0] sm:h-3.5 sm:w-3.5" />
              <span className="font-mono tabular-nums">{totalVocab}</span>
              <span>từ IPA</span>
            </span>
            <span className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 border-slate-900 bg-[#FEF6D6] px-1.5 py-1 text-[10.5px] font-extrabold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:gap-1.5 sm:px-3 sm:text-xs">
              <ClipboardCheck className="h-3 w-3 shrink-0 text-[#C87F24] sm:h-3.5 sm:w-3.5" />
              <span className="font-mono tabular-nums">
                {completedUnits}/{totalUnits}
              </span>
              <span>bài tập</span>
            </span>
            <span className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 border-slate-900 bg-[#F3E8FF] px-1.5 py-1 text-[10.5px] font-extrabold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:gap-1.5 sm:px-3 sm:text-xs">
              <Award className="h-3 w-3 shrink-0 text-[#844BD2] sm:h-3.5 sm:w-3.5" />
              <span className="font-mono tabular-nums">
                {totalBadges}/{Math.max(12, totalGames)}
              </span>
              <span>huy hiệu</span>
            </span>
          </div>
        </div>

        {/* ================================================================
            2. SEPARATED SOFTENED CHAPTER BANNER WITH LARGE CHAPTER LOGO
        ================================================================ */}
        {activeChapter && (
          <section
            aria-label="Thông tin chương đang chọn"
            className="mt-4 flex flex-col items-start justify-between gap-5 rounded-3xl border-2 border-slate-900 px-5 py-5 text-white shadow-[5px_5px_0px_#0F172A] sm:px-7 md:flex-row md:items-center"
            style={{ backgroundImage: activeTheme.bannerGradient }}
          >
            {/* Left: Large Round Chapter Logo (112x112 on sm+, compact 68px on mobile) + Bilingual Chapter Title */}
            <div className="flex items-center gap-3.5 sm:gap-5">
              <div className="relative flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-full border-[3px] border-slate-900 bg-white p-1 shadow-[3px_3px_0px_#0F172A] sm:h-28 sm:w-28">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/images/chapters/chapter-${activeChapter.chapter_number}.png?v=4`}
                  alt={`Chương ${romanNum}`}
                  className="h-full w-full rounded-full object-contain"
                />
              </div>

              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wider text-white/85">
                  CHƯƠNG {romanNum}:
                </p>
                <h1 className="mt-0.5 text-lg font-black uppercase leading-snug tracking-tight text-white sm:text-2xl">
                  {activeChapter.title_vi}
                </h1>
                <p className="mt-1 text-xs font-medium text-white/90 sm:text-sm">
                  {activeChapter.title_en}
                </p>
                <p className="mt-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-white/80">
                  {chapterLessonsTotal} BÀI HỌC
                </p>
              </div>
            </div>

            {/* Right: Soft Yellow Quick-Continue CTA (or Jump-to-Active if Chapter Locked) + Chapter Progress Card */}
            <div className="flex w-full shrink-0 flex-col gap-2.5 md:w-64">
              {!activeChapter.isUnlocked && activeUnlockedLesson ? (
                <Link
                  href={`/lessons/${activeUnlockedLesson.slug}`}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#FCD34D] px-4 text-xs font-extrabold text-slate-950 shadow-[3px_3px_0px_#0F172A] transition-all hover:bg-[#FDE047] sm:text-sm"
                >
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    Làm tiếp Bài{" "}
                    {String(activeUnlockedLesson.lesson_number).padStart(
                      2,
                      "0"
                    )}
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </Link>
              ) : nextLesson ? (
                <Link
                  href={`/lessons/${nextLesson.slug}`}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#FCD34D] px-4 text-sm font-extrabold text-slate-950 shadow-[3px_3px_0px_#0F172A] transition-all hover:bg-[#FDE047] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
                >
                  <span>
                    {nextLesson.exerciseStatus === "in_progress"
                      ? `Tiếp tục Bài ${String(nextLesson.lesson_number).padStart(2, "0")}`
                      : nextLesson.exerciseStatus === "done"
                        ? `Ôn tập Bài ${String(nextLesson.lesson_number).padStart(2, "0")}`
                        : `Bắt đầu Bài ${String(nextLesson.lesson_number).padStart(2, "0")}`}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : null}

              <div className="rounded-xl border-2 border-slate-900/80 bg-slate-950/20 px-3.5 py-2.5 backdrop-blur-sm">
                <div className="flex items-center justify-between text-xs font-bold text-white">
                  <span>
                    {activeChapter.isUnlocked
                      ? "Tiến độ chương này:"
                      : `Khóa · Xong Chương ${activeChapter.prerequisiteChapterNumber ?? activeChapter.chapter_number - 1}`}
                  </span>
                  <span className="font-mono text-[#FEF08A] tabular-nums">
                    {chapterLessonsDone}/{chapterLessonsTotal} bài
                  </span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-black/25">
                  <div
                    className="h-full rounded-full bg-[#FCD34D] transition-all duration-500"
                    style={{ width: `${chapterPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Explicit Lock Explanation Banner when previewing a locked Chapter */}
        {activeChapter && !activeChapter.isUnlocked && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-slate-900 bg-white/95 px-4 py-3 text-xs font-bold text-slate-800 shadow-[3px_3px_0px_#0F172A] sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <Lock className="h-4 w-4 shrink-0 text-slate-600" />
              <span>
                Chương {activeChapter.chapter_number} chưa mở khóa — Em cần hoàn
                thành toàn bộ các bài học ở{" "}
                <strong>
                  Chương{" "}
                  {activeChapter.prerequisiteChapterNumber ??
                    activeChapter.chapter_number - 1}
                </strong>{" "}
                trước khi sang chương mới.
              </span>
            </span>
            {activeUnlockedLesson && (
              <button
                type="button"
                onClick={() =>
                  setSelectedChapterNum(activeUnlockedLesson.chapter_number)
                }
                className="inline-flex items-center gap-1 rounded-xl border-2 border-slate-900 bg-[#FCD34D] px-3 py-1 text-xs font-extrabold text-slate-950 hover:bg-[#FDE047]"
              >
                <span>
                  Về Chương {activeUnlockedLesson.chapter_number}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}

        {/* ================================================================
            3. LESSON CARDS WITH LARGE CENTERED LESSON ARTWORK & SOFT TONES
        ================================================================ */}
        {activeChapter && (
          <section className="mt-6">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {activeChapter.lessons.map((lesson) => {
                const isLessonLocked = !lesson.isUnlocked;
                const isDone = !isLessonLocked && lesson.exerciseStatus === "done";
                const isInProgress =
                  !isLessonLocked && lesson.exerciseStatus === "in_progress";
                const hasStarted = isDone || isInProgress || lesson.gamePlayed;

                const cardSurface = isLessonLocked
                  ? "bg-slate-100/95"
                  : isDone
                    ? "bg-[#F4FCF8]"
                    : isInProgress
                      ? "bg-[#FFFDF4]"
                      : "bg-[#FFFEFA]";

                const headerStripClass = isLessonLocked
                  ? "bg-slate-400 text-white"
                  : isDone
                    ? "bg-[#22A078] text-white"
                    : isInProgress
                      ? "bg-[#F3B942] text-slate-950"
                      : cn(activeTheme.defaultStripBg, activeTheme.defaultStripText);

                const statusBadge = isLessonLocked
                  ? {
                      label: "Chưa mở khóa",
                      cls: "bg-slate-700/85 text-white border-white/25",
                    }
                  : isDone
                    ? {
                        label: "Hoàn thành ✓",
                        cls: "bg-white text-[#146C4F] border-slate-900/20",
                      }
                    : isInProgress
                      ? {
                          label: "Đang học (1/2)",
                          cls: "bg-white text-[#9A5B13] border-slate-900/20",
                        }
                      : {
                          label: "Sẵn sàng học",
                          cls: "bg-white/95 text-slate-800 border-slate-900/20",
                        };

                const ctaConfig = isDone
                  ? {
                      label: "Ôn tập lại",
                      cls: "bg-[#EEF4FF] hover:bg-[#E1ECFF] text-slate-900",
                    }
                  : isInProgress
                    ? {
                        label: "Tiếp tục làm bài",
                        cls: "bg-[#FCD34D] hover:bg-[#FDE047] text-slate-950",
                      }
                    : {
                        label: "Bắt đầu học",
                        cls: activeTheme.defaultBtnClass,
                      };

                const moduleChips = [
                  {
                    label: `${lesson.vocabCount} từ vựng`,
                    icon: BookOpen,
                    state: hasStarted ? ("done" as const) : ("idle" as const),
                  },
                  {
                    label: "Lý thuyết",
                    icon: FileText,
                    state: hasStarted ? ("done" as const) : ("idle" as const),
                  },
                  {
                    label: isDone
                      ? "Bài tập"
                      : isInProgress
                        ? "Bài tập: Còn 1/2"
                        : "Bài tập",
                    icon: isInProgress ? Zap : ClipboardCheck,
                    state: isDone
                      ? ("done" as const)
                      : isInProgress
                        ? ("active" as const)
                        : ("idle" as const),
                  },
                  {
                    label: lesson.hasBadge ? "Huy hiệu ✓" : "Mini-Game",
                    icon: Gamepad2,
                    state:
                      lesson.hasBadge || lesson.gamePlayed
                        ? ("done" as const)
                        : ("idle" as const),
                  },
                ];

                return (
                  <article
                    key={lesson.id}
                    className={cn(
                      "group flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_#0F172A] transition-transform duration-200",
                      !isLessonLocked && "hover:-translate-y-1",
                      isLessonLocked && "opacity-90",
                      cardSurface
                    )}
                  >
                    {/* Top Status/Chapter Ribbon */}
                    <div
                      className={cn(
                        "flex items-center justify-between gap-2 border-b-2 border-slate-900 px-4 py-2",
                        headerStripClass
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-black uppercase tracking-wider">
                        {isLessonLocked && <Lock className="h-3.5 w-3.5" />}
                        BÀI {String(lesson.lesson_number).padStart(2, "0")}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold",
                          statusBadge.cls
                        )}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    {/* FULL-BLEED Edge-to-Edge Lesson Illustration */}
                    <div className="relative aspect-square w-full overflow-hidden border-b-2 border-slate-900 bg-white">
                      <Image
                        src={lesson.cover_image_url}
                        alt={`Bài ${lesson.lesson_number}: ${lesson.title_vi}`}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 360px"
                        className={cn(
                          "object-cover transition-transform duration-300",
                          isLessonLocked
                            ? "opacity-65 grayscale-[55%]"
                            : "group-hover:scale-105"
                        )}
                      />
                      {isLessonLocked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/20">
                          <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-white/95 px-3.5 py-2 text-xs font-extrabold text-slate-900 shadow-[3px_3px_0px_#0F172A]">
                            <Lock className="h-4 w-4 text-slate-700" />
                            <span>
                              Hoàn thành Bài{" "}
                              {lesson.prerequisiteLessonNumber ??
                                Math.max(1, lesson.lesson_number - 1)}{" "}
                              để mở
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Card Body */}
                    <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                      <div>
                        {/* Bilingual Lesson Title */}
                        <div className="min-h-[58px]">
                          <h2 className="line-clamp-2 text-[15px] font-extrabold leading-snug text-slate-900">
                            {toCleanTitle(lesson.title_vi)}
                          </h2>
                          <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-500">
                            {lesson.title_en}
                          </p>
                        </div>

                        {/* 2x2 Study Module Chips */}
                        <div className="mt-3 grid grid-cols-2 gap-2">
                          {moduleChips.map((chip) => {
                            const Icon = chip.icon;
                            return (
                              <div
                                key={chip.label}
                                className={cn(
                                  "flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold",
                                  chip.state === "done"
                                    ? "border-emerald-200 bg-[#E6F7EE] text-[#146C4F]"
                                    : chip.state === "active"
                                      ? "border-amber-300 bg-[#FEF4CC] text-[#9A5B13]"
                                      : "border-slate-200/90 bg-white/90 text-slate-700"
                                )}
                              >
                                {chip.state === "done" ? (
                                  <Check className="h-3.5 w-3.5 shrink-0 stroke-[2.8] text-emerald-600" />
                                ) : (
                                  <Icon
                                    className={cn(
                                      "h-3.5 w-3.5 shrink-0",
                                      chip.state === "active"
                                        ? "text-amber-600"
                                        : "text-slate-500"
                                    )}
                                  />
                                )}
                                <span className="truncate">{chip.label}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Softened 3D Action Button (or Locked Disabled State) */}
                      <div className="mt-4">
                        {isLessonLocked ? (
                          <button
                            type="button"
                            disabled
                            className="inline-flex h-11 w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-xl border-2 border-slate-400 bg-slate-200 px-3 text-xs font-extrabold text-slate-500 sm:text-sm"
                          >
                            <Lock className="h-4 w-4 shrink-0" />
                            <span>
                              Hoàn thành Bài{" "}
                              {lesson.prerequisiteLessonNumber ??
                                Math.max(1, lesson.lesson_number - 1)}{" "}
                              trước
                            </span>
                          </button>
                        ) : (
                          <Link
                            href={`/lessons/${lesson.slug}`}
                            className={cn(
                              "inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 text-sm font-extrabold shadow-[2px_2px_0px_#0F172A] transition-all active:translate-x-[1px] active:translate-y-[1px] active:shadow-none",
                              ctaConfig.cls
                            )}
                          >
                            <span>{ctaConfig.label}</span>
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                          </Link>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
