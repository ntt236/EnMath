"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ClipboardEdit,
  FileText,
  Gamepad2,
  Lock,
  LogOut,
  Trophy,
} from "lucide-react";
import {
  VocabFlashcardDeck,
  type VocabItemClient,
} from "@/components/lesson/VocabFlashcardDeck";
import {
  BilingualTheoryView,
  type TheoryUnitClient,
} from "@/components/lesson/BilingualTheoryView";
import { ExerciseWorkspace } from "@/components/lesson/exercise/ExerciseWorkspace";
import type { ExercisePayload } from "@/lib/exercises/load-unit-exercise";
import { GameShell } from "@/components/games/GameShell";
import type { LessonGameClient } from "@/components/games/types";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

export interface LessonUnitBundle extends TheoryUnitClient {
  id: number;
  unit_order: number;
  vocabulary: VocabItemClient[];
  questionCount: number;
  attemptsUsed: number;
  isLocked: boolean;
  initialExerciseData?: ExercisePayload | null;
}

interface LessonWorkspaceProps {
  studentName: string;
  className: string;
  chapterNumber: number;
  chapterTitleVi?: string;
  lessonNumber: number;
  lessonTitleVi: string;
  lessonTitleEn: string;
  lessonCoverUrl: string;
  units: LessonUnitBundle[];
  game: LessonGameClient | null;
  nextLesson?: {
    slug: string;
    lesson_number: number;
    title_vi: string;
    chapter_number: number;
  } | null;
}

type TabKey = "vocab" | "theory" | "exercise" | "game";

const LESSON_CHAPTER_BACKDROPS: Record<
  number,
  { bgColor: string; gridRgba: string; gradient: string }
> = {
  1: {
    bgColor: "#E4EEFD",
    gridRgba: "rgba(59, 115, 232, 0.085)",
    gradient:
      "linear-gradient(135deg, #FBF6DC 0%, #E5EEFC 52%, #E6E2FA 100%)",
  },
  2: {
    bgColor: "#DFF7EC",
    gridRgba: "rgba(30, 158, 118, 0.09)",
    gradient:
      "linear-gradient(135deg, #FBF6DC 0%, #DCF5EA 52%, #DCF2F4 100%)",
  },
  3: {
    bgColor: "#FDF2D6",
    gridRgba: "rgba(212, 136, 40, 0.095)",
    gradient:
      "linear-gradient(135deg, #FBF2CC 0%, #FBEED9 52%, #F9E5D8 100%)",
  },
  4: {
    bgColor: "#EFE5FB",
    gridRgba: "rgba(139, 79, 217, 0.09)",
    gradient:
      "linear-gradient(135deg, #FBF5DF 0%, #EFE5FB 52%, #F8E3F2 100%)",
  },
};

const TABS: Array<{
  key: TabKey;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: "vocab", label: "Từ vựng", icon: BookOpen },
  { key: "theory", label: "Lý thuyết", icon: FileText },
  { key: "exercise", label: "Bài tập", icon: ClipboardEdit },
  { key: "game", label: "Game", icon: Gamepad2 },
];

function toReadableTitle(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (trimmed === trimmed.toUpperCase() && trimmed !== trimmed.toLowerCase()) {
    const lower = trimmed.toLocaleLowerCase("vi-VN");
    return lower.charAt(0).toLocaleUpperCase("vi-VN") + lower.slice(1);
  }
  return trimmed;
}

export function LessonWorkspace({
  studentName,
  className,
  chapterNumber,
  lessonNumber,
  lessonTitleVi,
  lessonTitleEn,
  lessonCoverUrl,
  units,
  game,
  nextLesson = null,
}: LessonWorkspaceProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = React.useState<TabKey>("vocab");
  const [activeUnitIdx, setActiveUnitIdx] = React.useState(0);
  const [mountedExerciseUnitIds, setMountedExerciseUnitIds] = React.useState<
    number[]
  >([]);
  const [exerciseFocusLocked, setExerciseFocusLocked] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);
  const [lockedUnitIds, setLockedUnitIds] = React.useState<Set<number>>(
    () => new Set(units.filter((u) => u.isLocked).map((u) => u.id))
  );

  const handleUnitLocked = React.useCallback((uid: number) => {
    setLockedUnitIds((prev) => {
      if (prev.has(uid)) return prev;
      const next = new Set(prev);
      next.add(uid);
      return next;
    });
  }, []);

  const isLessonCompleted =
    units.length > 0 && units.every((u) => lockedUnitIds.has(u.id));
  const nextIncompleteUnitIdx = units.findIndex(
    (u) => !lockedUnitIds.has(u.id)
  );

  const currentUnit = units[activeUnitIdx] ?? units[0];
  const displayTitleVi = toReadableTitle(currentUnit?.title_vi || lessonTitleVi);
  const displayTitleEn = currentUnit?.title_en || lessonTitleEn;

  // Auto-open exercise tab if student refreshed while mid-attempt in Focus Mode
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    for (let idx = 0; idx < units.length; idx++) {
      const uid = units[idx].id;
      if (window.sessionStorage.getItem(`math9_ex_focus_u${uid}`)) {
        setActiveUnitIdx(idx);
        setActiveTab("exercise");
        setMountedExerciseUnitIds((prev) =>
          prev.includes(uid) ? prev : [...prev, uid]
        );
        break;
      }
    }
  }, [units]);

  React.useEffect(() => {
    if (activeTab === "exercise" && currentUnit) {
      setMountedExerciseUnitIds((prev) =>
        prev.includes(currentUnit.id) ? prev : [...prev, currentUnit.id]
      );
    }
  }, [activeTab, currentUnit]);

  const handleTabClick = (key: TabKey) => {
    if (exerciseFocusLocked && key !== "exercise") return;
    setActiveTab(key);
  };

  const handleUnitSwitch = (idx: number) => {
    if (exerciseFocusLocked) return;
    setActiveUnitIdx(idx);
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/student/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  const chapterBackdrop =
    LESSON_CHAPTER_BACKDROPS[chapterNumber] ?? LESSON_CHAPTER_BACKDROPS[1];

  return (
    <div
      className="relative min-h-screen"
      style={{
        backgroundColor: chapterBackdrop.bgColor,
        backgroundImage: `
          linear-gradient(to right, ${chapterBackdrop.gridRgba} 1px, transparent 1px),
          linear-gradient(to bottom, ${chapterBackdrop.gridRgba} 1px, transparent 1px),
          ${chapterBackdrop.gradient}
        `,
        backgroundSize: "32px 32px, 32px 32px, 100% 100%",
      }}
    >
      {/* Harmonized Pop-EdTech Sticky Lesson Topbar */}
      <header
        className="sticky top-0 z-30 border-b-2 border-slate-900 text-white shadow-sm"
        style={{
          backgroundImage:
            "linear-gradient(90deg, #1D4ED8 0%, #4338CA 50%, #7E22CE 100%)",
        }}
      >
        <div className="mx-auto flex min-h-[3.75rem] max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
          {/* Left: Back to Chapter + Compact Bilingual Lesson Title */}
          <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
            {exerciseFocusLocked ? (
              <span
                title="Đang làm bài tập — Nộp bài để rời khỏi trang"
                className="inline-flex shrink-0 cursor-not-allowed items-center gap-1 rounded-xl border-2 border-slate-900 bg-[#FDE047] px-2.5 py-1 text-xs font-extrabold text-slate-950 shadow-[2px_2px_0px_#0F172A]"
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đang làm bài</span>
              </span>
            ) : (
              <Link
                href={`/courses?chapter=${chapterNumber}`}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-slate-900 bg-[#FACC15] px-2.5 py-1 text-xs font-extrabold text-slate-950 shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#FDE047] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Chương {chapterNumber}</span>
              </Link>
            )}

            <span className="hidden h-5 w-px shrink-0 bg-white/30 sm:block" />

            <div className="min-w-0 flex-1 leading-tight">
              <h1 className="truncate text-sm font-extrabold text-white sm:text-base">
                <span className="text-[#FDE047]">Bài {lessonNumber}:</span>{" "}
                {displayTitleVi}
              </h1>
              <p className="hidden truncate text-xs font-medium text-indigo-100/90 sm:block">
                {displayTitleEn}
              </p>
            </div>
          </div>

          {/* Right: Student Pill + Logout */}
          <div className="flex shrink-0 items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:px-3 sm:text-xs">
              <span className="shrink-0 font-extrabold text-[#1D4ED8]">
                Lớp {className}
              </span>
              <span className="text-slate-300">•</span>
              <span className="max-w-[76px] truncate sm:max-w-[160px]">
                {studentName}
              </span>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut || exerciseFocusLocked}
              title={
                exerciseFocusLocked
                  ? "Hãy nộp bài tập trước khi đăng xuất"
                  : "Thoát khỏi tài khoản"
              }
              aria-label="Thoát"
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#9333EA] px-2.5 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#EF4444] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40"
            >
              <span className="hidden sm:inline">Thoát</span>
              <LogOut className="h-3.5 w-3.5 shrink-0" />
            </button>
          </div>
        </div>
      </header>

      {/* Pop-EdTech 4-Tab Bar aligned strictly with <main> */}
      <div className="relative z-10 mx-auto max-w-5xl px-4 pt-4 sm:px-6">
        <nav
          aria-label="Các phần bài học"
          className="grid grid-cols-4 gap-1.5 rounded-2xl border-2 border-slate-900 bg-white p-1.5 shadow-[4px_4px_0px_#0F172A]"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            const isBlocked = exerciseFocusLocked && tab.key !== "exercise";
            return (
              <button
                key={tab.key}
                type="button"
                disabled={isBlocked}
                title={
                  isBlocked
                    ? "Đang làm bài tập — Hãy nộp bài để chuyển sang tab khác"
                    : undefined
                }
                onClick={() => handleTabClick(tab.key)}
                className={cn(
                  "inline-flex flex-col items-center justify-center gap-1 rounded-xl px-1.5 py-2 text-[11px] font-bold transition-all sm:flex-row sm:gap-2 sm:px-4 sm:py-2.5 sm:text-sm",
                  isActive
                    ? "border-2 border-slate-900 bg-[#2563EB] text-white shadow-[2px_2px_0px_#0F172A]"
                    : isBlocked
                      ? "cursor-not-allowed border-2 border-transparent text-slate-400 opacity-60"
                      : "border-2 border-transparent text-slate-700 hover:bg-slate-100 hover:text-slate-950"
                )}
              >
                {isBlocked ? (
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <Icon className="h-4 w-4 shrink-0" />
                )}
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Main Workspace Area */}
      <main className="relative z-10 mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {/* Direct Next-Lesson Unlock Banner once all exercise units of this lesson are completed */}
        {isLessonCompleted && !exerciseFocusLocked && (
          <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-slate-900 bg-[#ECFDF5] px-4 py-3.5 shadow-[4px_4px_0px_#0F172A] sm:flex-row sm:items-center sm:px-5">
            <div className="flex items-center gap-3">
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-slate-900 bg-[#10B981] text-white">
                {nextLesson ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <Trophy className="h-5 w-5" />
                )}
              </span>
              <div className="leading-snug">
                <p className="text-sm font-extrabold text-slate-900">
                  {nextLesson
                    ? nextLesson.chapter_number > chapterNumber
                      ? `Xuất sắc! Em đã hoàn thành Chương ${chapterNumber} và mở khóa Chương ${nextLesson.chapter_number}!`
                      : `Chúc mừng! Em đã hoàn thành Bài ${lessonNumber} và mở khóa Bài ${nextLesson.lesson_number}!`
                    : "Tuyệt vời! Em đã hoàn thành toàn bộ chương trình Toán 9 Song Ngữ!"}
                </p>
                <p className="text-xs font-medium text-emerald-800">
                  {nextLesson
                    ? "Em có thể tiếp tục sang bài tiếp theo ngay hoặc chơi Mini-Game củng cố."
                    : "Em có thể ôn tập lại bài bất kỳ hoặc xem lại thành tích trên trang Chương."}
                </p>
              </div>
            </div>

            {nextLesson ? (
              <Link
                href={`/lessons/${nextLesson.slug}`}
                className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#FACC15] px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#FDE047] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:w-auto sm:text-sm"
              >
                <span>
                  {nextLesson.chapter_number > chapterNumber
                    ? `Sang Chương ${nextLesson.chapter_number} — Bài ${nextLesson.lesson_number}`
                    : `Sang Bài ${nextLesson.lesson_number}: ${toReadableTitle(nextLesson.title_vi)}`}
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            ) : (
              <Link
                href="/courses"
                className="inline-flex w-full shrink-0 items-center justify-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#FACC15] px-4 py-2 text-xs font-extrabold text-slate-950 shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#FDE047] sm:w-auto sm:text-sm"
              >
                <span>Về trang Chương</span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </Link>
            )}
          </div>
        )}

        {/* Helpful nudge on 2-part lessons when current part is completed but the other part is still pending */}
        {!isLessonCompleted &&
          !exerciseFocusLocked &&
          units.length > 1 &&
          currentUnit &&
          lockedUnitIds.has(currentUnit.id) &&
          nextIncompleteUnitIdx !== -1 && (
            <div className="mb-5 flex flex-col items-start justify-between gap-3 rounded-2xl border-2 border-slate-900 bg-[#FEF9C3] px-4 py-3 shadow-[3px_3px_0px_#0F172A] sm:flex-row sm:items-center sm:px-5">
              <p className="text-xs font-bold text-slate-900 sm:text-sm">
                Em đã hoàn thành Phần {currentUnit.unit_order}. Hãy hoàn thành nốt{" "}
                <span className="underline">
                  Phần {units[nextIncompleteUnitIdx].unit_order}
                </span>{" "}
                để mở khóa Bài {lessonNumber + 1} nhé!
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveUnitIdx(nextIncompleteUnitIdx);
                  setActiveTab("exercise");
                }}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#2563EB] px-3.5 py-1.5 text-xs font-extrabold text-white shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#1D4ED8]"
              >
                <span>
                  Làm tiếp Phần {units[nextIncompleteUnitIdx].unit_order}
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

        {/* Compact Part Switcher for Theory & Exercise tabs (Vocab integrates it directly into its top control row) */}
        {units.length > 1 && activeTab !== "game" && activeTab !== "vocab" && (
          <div className="mb-5 flex justify-center">
            <div className="grid w-full grid-cols-1 gap-1 rounded-lg border border-line bg-surface-subtle p-1 sm:inline-flex sm:w-auto">
              {units.map((u, idx) => (
                <button
                  key={u.id}
                  type="button"
                  disabled={exerciseFocusLocked && idx !== activeUnitIdx}
                  onClick={() => handleUnitSwitch(idx)}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-left text-xs font-medium transition-colors sm:text-center",
                    idx === activeUnitIdx
                      ? "bg-surface font-semibold text-primary"
                      : exerciseFocusLocked
                        ? "cursor-not-allowed text-ink-disabled opacity-50"
                        : "text-ink-secondary hover:text-ink-primary"
                  )}
                >
                  Phần {u.unit_order}: {u.title_en}
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === "vocab" && currentUnit && (
          <VocabFlashcardDeck
            items={currentUnit.vocabulary}
            unitTabs={
              units.length > 1
                ? units.map((u, idx) => ({
                    order: u.unit_order,
                    title: u.title_en,
                    active: idx === activeUnitIdx,
                    disabled: exerciseFocusLocked && idx !== activeUnitIdx,
                    onClick: () => handleUnitSwitch(idx),
                  }))
                : undefined
            }
            onGoToTheory={() => setActiveTab("theory")}
          />
        )}

        {activeTab === "theory" && currentUnit && (
          <BilingualTheoryView
            unit={currentUnit}
            onGoToExercises={() => setActiveTab("exercise")}
          />
        )}

        {currentUnit &&
          mountedExerciseUnitIds.map((uid) => {
            const targetUnit = units.find((u) => u.id === uid);
            return (
              <div
                key={uid}
                className={
                  activeTab === "exercise" && currentUnit.id === uid
                    ? "block"
                    : "hidden"
                }
              >
                <ExerciseWorkspace
                  unitId={uid}
                  initialData={targetUnit?.initialExerciseData ?? null}
                  onFocusModeChange={
                    currentUnit.id === uid ? setExerciseFocusLocked : undefined
                  }
                  onUnitLocked={handleUnitLocked}
                />
              </div>
            );
          })}

        {activeTab === "game" &&
          (game ? (
            <GameShell
              game={game}
              lessonCoverUrl={lessonCoverUrl}
              isLessonCompleted={isLessonCompleted}
              nextLesson={nextLesson}
              currentChapterNumber={chapterNumber}
            />
          ) : (
            <Card className="mx-auto max-w-2xl p-8 text-center text-sm text-ink-muted">
              Chưa có trò chơi cho bài học này.
            </Card>
          ))}
      </main>
    </div>
  );
}
