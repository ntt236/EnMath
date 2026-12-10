"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Gamepad2,
  HelpCircle,
  Lock,
  Music,
  Play,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
} from "lucide-react";
import { gameSound } from "@/lib/audio/game-sound";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MathText } from "@/components/math/MathText";
import { cn } from "@/lib/utils";
import type {
  CompletedGameSession,
  GameQuestionClient,
  LessonGameClient,
} from "./types";
import { NumberLineSvg } from "./mechanics/NumberLineSvg";
import { FourDoorsBanner, TreasureMapSvg } from "./mechanics/TreasureMapSvg";
import { CubeIllustrationSvg, SpinWheelSvg } from "./mechanics/SpinWheelSvg";
import { GeometrySceneSvg } from "./mechanics/GeometrySceneSvg";
import { MatchPairsWidget } from "./mechanics/MatchPairsWidget";
import { MemoryFlipWarmup } from "./mechanics/MemoryFlipWarmup";
import { DragClassifyWarmup } from "./mechanics/DragClassifyWarmup";
import { RealLifeSceneSvg } from "./mechanics/RealLifeSceneSvg";
import { EquationPuzzleWidget } from "./mechanics/EquationPuzzleWidget";
import { TrigSideMatchWarmup } from "./mechanics/TrigSideMatchWarmup";

type ScreenState = "intro" | "guide" | "warmup" | "play" | "summary";

interface GameShellProps {
  game: LessonGameClient;
  lessonCoverUrl: string;
  isLessonCompleted?: boolean;
  nextLesson?: {
    slug: string;
    lesson_number: number;
    title_vi: string;
    chapter_number: number;
  } | null;
  currentChapterNumber?: number;
}

function buildFallbackExplanation(q: GameQuestionClient): string {
  if (q.explanation_vi && q.explanation_vi.trim().length > 0) {
    return q.explanation_vi;
  }
  if (q.question_type === "match") {
    return "Các cặp thuật ngữ tiếng Anh và nghĩa tiếng Việt đã khớp chính xác.";
  }
  if (q.question_type === "true_false") {
    return `Nhận định này là ${q.correct_answer === "TRUE" ? "ĐÚNG (TRUE)" : "SAI (FALSE)"}.`;
  }
  const opt = q.options?.find((o) => o.key === q.correct_answer);
  return opt
    ? `Đáp án đúng là ${opt.key}. ${opt.text}.`
    : `Đáp án đúng là ${q.correct_answer}.`;
}

function getRemarkByPct(pct: number): string {
  if (pct >= 90) {
    return "Xuất sắc! Em nắm rất vững kiến thức Toán và thuật ngữ tiếng Anh của bài học này.";
  }
  if (pct >= 75) {
    return "Làm tốt lắm! Em đã vượt qua thử thách và đạt được huy hiệu bài học.";
  }
  if (pct >= 50) {
    return "Khá tốt! Hãy xem lại các phần kiến thức còn nhầm lẫn để củng cố thêm nhé.";
  }
  return "Cố gắng lên! Em hãy ôn lại Từ vựng và Lý thuyết song ngữ của bài học này nhé.";
}

export function GameShell({
  game,
  lessonCoverUrl,
  isLessonCompleted = false,
  nextLesson = null,
  currentChapterNumber = 1,
}: GameShellProps) {
  const questions = game.game_config?.questions ?? [];
  const keywords = game.game_config?.keywords ?? [];
  const totalQuestions = questions.length;
  const ptsPerQ = game.points_per_question || 10;

  const isWheelGame =
    game.mechanic === "spin_wheel_cube" || game.mechanic === "spin_wheel_trig";
  const hasWarmup =
    game.mechanic === "memory_flip" ||
    game.mechanic === "drag_classify" ||
    game.mechanic === "spin_wheel_trig";

  const [completedSession, setCompletedSession] =
    React.useState<CompletedGameSession | null>(game.completedSession ?? null);

  const [screen, setScreen] = React.useState<ScreenState>(
    game.completedSession ? "summary" : "intro"
  );
  const [bonusScore, setBonusScore] = React.useState(0);
  const [currentIdx, setCurrentIdx] = React.useState(0);

  // For wheel games: strictly track unspun indices so ZERO questions repeat
  const [remainingWheelIndices, setRemainingWheelIndices] = React.useState<
    number[]
  >(() => questions.map((_, i) => i));
  const [activeWheelQuestionIdx, setActiveWheelQuestionIdx] = React.useState<
    number | null
  >(null);

  const [answers, setAnswers] = React.useState<
    Record<number, { selected: string; isCorrect: boolean }>
  >({});
  const [startedAtMs, setStartedAtMs] = React.useState<number>(Date.now());
  const [savingScore, setSavingScore] = React.useState(false);
  const [streak, setStreak] = React.useState(0);
  const [sfxOn, setSfxOn] = React.useState(true);
  const [bgmOn, setBgmOn] = React.useState(true);

  React.useEffect(() => {
    const prefs = gameSound.getPrefs();
    setSfxOn(prefs.sfx);
    setBgmOn(prefs.bgm);
    return () => {
      gameSound.stopBgm();
      gameSound.clearWheelTimers();
    };
  }, []);

  // Automatically play/stop dramatic BGM loop based on active game screen
  React.useEffect(() => {
    if ((screen === "warmup" || screen === "play") && bgmOn) {
      gameSound.startBgm();
    } else {
      gameSound.stopBgm();
    }
  }, [screen, bgmOn]);

  const toggleSfx = () => {
    const next = !sfxOn;
    setSfxOn(next);
    gameSound.setSfxEnabled(next);
  };

  const toggleBgm = () => {
    const next = !bgmOn;
    setBgmOn(next);
    gameSound.setBgmEnabled(next, screen === "warmup" || screen === "play");
  };

  const answeredCount = Object.keys(answers).length;
  const correctCount = Object.values(answers).filter((a) => a.isCorrect).length;
  const totalScore = correctCount * ptsPerQ + bonusScore;
  const maxScore =
    totalQuestions * ptsPerQ + (game.mechanic === "memory_flip" ? 40 : 0);

  // Game 2 (door_mission) unlocks MISSION COMPLETED when all 8/8 are correct per spec
  const badgeThreshold =
    game.mechanic === "door_mission"
      ? totalQuestions
      : Math.ceil(totalQuestions * 0.75);

  const startSingleAttempt = () => {
    if (completedSession) {
      setScreen("summary");
      return;
    }
    setBonusScore(0);
    setCurrentIdx(0);
    setRemainingWheelIndices(questions.map((_, i) => i));
    setActiveWheelQuestionIdx(null);
    setAnswers({});
    setStreak(0);
    setStartedAtMs(Date.now());
    gameSound.playStart();
    if (bgmOn) {
      gameSound.startBgm();
    }

    if (hasWarmup) {
      setScreen("warmup");
    } else {
      setScreen("play");
    }
  };

  const finishAndSave = React.useCallback(
    async (
      finalAnswers: Record<number, { selected: string; isCorrect: boolean }>
    ) => {
      setScreen("summary");
      const finalCorrect = Object.values(finalAnswers).filter(
        (a) => a.isCorrect
      ).length;
      const finalScore = finalCorrect * ptsPerQ + bonusScore;
      const earned = finalCorrect >= badgeThreshold;
      gameSound.stopBgm();
      if (earned) {
        gameSound.playVictory();
      } else {
        gameSound.playComplete();
      }
      const durationSec = Math.max(
        1,
        Math.round((Date.now() - startedAtMs) / 1000)
      );

      // Optimistically lock immediately on client
      const localSession: CompletedGameSession = {
        score: finalScore,
        maxScore,
        correctCount: finalCorrect,
        totalQuestions,
        durationSeconds: durationSec,
        badgeEarned: earned,
        playedAt: new Date().toISOString(),
      };
      setCompletedSession(localSession);

      setSavingScore(true);
      try {
        const res = await fetch("/api/student/games/score", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            gameId: game.id,
            score: finalScore,
            maxScore,
            correctCount: finalCorrect,
            totalQuestions,
            durationSeconds: durationSec,
            badgeEarned: earned,
          }),
        });
        const json = await res.json();
        if (json?.completedSession) {
          setCompletedSession(json.completedSession as CompletedGameSession);
        }
      } catch {
        // Keep local locked summary visible even on transient network issue
      } finally {
        setSavingScore(false);
      }
    },
    [
      ptsPerQ,
      bonusScore,
      badgeThreshold,
      startedAtMs,
      game.id,
      maxScore,
      totalQuestions,
    ]
  );

  const activeQuestionIndex = isWheelGame ? activeWheelQuestionIdx : currentIdx;
  const activeQuestion =
    activeQuestionIndex !== null ? questions[activeQuestionIndex] ?? null : null;
  const activeAnswer =
    activeQuestionIndex !== null ? answers[activeQuestionIndex] : undefined;

  const handleSelectAnswer = (selectedKey: string) => {
    if (activeQuestionIndex === null || !activeQuestion || activeAnswer) return;
    const isCorrect =
      selectedKey.toUpperCase() === activeQuestion.correct_answer.toUpperCase();
    if (isCorrect) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      gameSound.playCorrect(nextStreak);
    } else {
      setStreak(0);
      gameSound.playWrong();
    }
    setAnswers((prev) => ({
      ...prev,
      [activeQuestionIndex]: { selected: selectedKey, isCorrect },
    }));
  };

  const handleMatchComplete = () => {
    if (activeQuestionIndex === null || activeAnswer) return;
    const nextStreak = streak + 1;
    setStreak(nextStreak);
    gameSound.playCorrect(nextStreak);
    setAnswers((prev) => ({
      ...prev,
      [activeQuestionIndex]: {
        selected: "MATCH_ALL",
        isCorrect: true,
      },
    }));
  };

  const handleNext = () => {
    gameSound.playClick();
    if (isWheelGame) {
      if (activeQuestionIndex !== null) {
        const nextRemaining = remainingWheelIndices.filter(
          (i) => i !== activeQuestionIndex
        );
        setRemainingWheelIndices(nextRemaining);
        setActiveWheelQuestionIdx(null);
        if (nextRemaining.length === 0) {
          void finishAndSave(answers);
        }
      }
      return;
    }

    if (currentIdx + 1 >= totalQuestions) {
      void finishAndSave(answers);
    } else {
      setCurrentIdx((i) => i + 1);
    }
  };

  const handleBack = () => {
    if (isWheelGame) {
      // Do not allow backing out of a spun question to prevent dodging/re-spinning
      return;
    }
    if (currentIdx > 0) {
      setCurrentIdx((i) => i - 1);
    } else if (answeredCount === 0) {
      setScreen("intro");
    }
  };

  if (totalQuestions === 0) {
    return (
      <Card className="mx-auto max-w-2xl p-8 text-center text-sm text-ink-muted">
        Chưa có dữ liệu câu hỏi cho trò chơi này.
      </Card>
    );
  }

  // =========================================================================
  // LOCKED SUMMARY SCREEN (Shown immediately if student already played 1 time)
  // =========================================================================
  if (screen === "summary" || completedSession) {
    const s = completedSession ?? {
      score: totalScore,
      maxScore,
      correctCount,
      totalQuestions,
      durationSeconds: 0,
      badgeEarned: correctCount >= badgeThreshold,
      playedAt: new Date().toISOString(),
    };
    const pct = Math.round(
      (s.correctCount / Math.max(1, s.totalQuestions)) * 100
    );
    const allCorrect = s.correctCount >= s.totalQuestions;
    const remark = getRemarkByPct(pct);

    return (
      <Card className="mx-auto max-w-2xl overflow-hidden rounded-2xl border-t-[3px] border-t-accent-teal p-6 text-center sm:p-8">
        <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-teal/30 bg-accent-teal/10 text-accent-teal">
          <Trophy className="h-8 w-8" />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant={s.badgeEarned ? "teal" : "warning"}>
            <Award className="h-3.5 w-3.5" />
            {s.badgeEarned
              ? `ĐÃ ĐẠT HUY HIỆU: ${game.badge_name}`
              : "ĐÃ HOÀN THÀNH LƯỢT CHƠI"}
          </Badge>
          <Badge variant="default">
            <Lock className="h-3 w-3" />
            1 lượt duy nhất
          </Badge>
        </div>

        <h2 className="mt-3 text-2xl font-bold text-ink-primary">
          {game.mechanic === "door_mission" && allCorrect
            ? "MISSION COMPLETED!"
            : game.mechanic === "treasure_hunt" && s.badgeEarned
              ? "MỞ RƯƠNG KHO BÁU · RADICAL MASTER!"
              : `${s.score} / ${s.maxScore} điểm`}
        </h2>

        {(game.mechanic === "door_mission" && allCorrect) ||
        (game.mechanic === "treasure_hunt" && s.badgeEarned) ? (
          <p className="mt-1 font-mono text-base font-semibold text-primary">
            Tổng điểm: {s.score} / {s.maxScore} điểm
          </p>
        ) : null}

        <div className="mx-auto mt-4 grid max-w-md grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-line bg-surface-subtle/70 px-3 py-2.5">
            <p className="text-[11px] text-ink-muted">Số câu đúng</p>
            <p className="mt-0.5 font-mono text-base font-bold text-status-success-text">
              {s.correctCount}/{s.totalQuestions}
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-subtle/70 px-3 py-2.5">
            <p className="text-[11px] text-ink-muted">Tỉ lệ chính xác</p>
            <p className="mt-0.5 font-mono text-base font-bold text-primary">
              {pct}%
            </p>
          </div>
          <div className="rounded-xl border border-line bg-surface-subtle/70 px-3 py-2.5">
            <p className="text-[11px] text-ink-muted">Thời gian</p>
            <p className="mt-0.5 font-mono text-base font-bold text-ink-primary">
              {s.durationSeconds > 0 ? `${s.durationSeconds}s` : "Đã lưu"}
            </p>
          </div>
        </div>

        <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-ink-secondary">
          {remark}
        </p>

        <div className="mx-auto mt-5 flex max-w-md items-center justify-center gap-2 rounded-xl border border-status-info-border bg-status-info-bg px-4 py-2.5 text-xs text-status-info-text">
          <Lock className="h-3.5 w-3.5 shrink-0" />
          <span>
            {savingScore
              ? "Đang lưu kết quả lên hệ thống..."
              : "Em đã hoàn thành lượt chơi duy nhất cho mini-game này. Điểm số và huy hiệu đã được chốt trong hồ sơ học sinh."}
          </span>
        </div>

        {isLessonCompleted && nextLesson && (
          <div className="mt-5 flex justify-center">
            <Link
              href={`/lessons/${nextLesson.slug}`}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-slate-900 bg-[#FACC15] px-5 py-2.5 text-sm font-extrabold text-slate-950 shadow-[3px_3px_0px_#0F172A] transition-all hover:bg-[#FDE047] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              <span>
                {nextLesson.chapter_number > currentChapterNumber
                  ? `Sang Chương ${nextLesson.chapter_number} — Bài ${nextLesson.lesson_number}`
                  : `Sang Bài ${nextLesson.lesson_number}: ${nextLesson.title_vi}`}
              </span>
              <ArrowRight className="h-4 w-4 shrink-0" />
            </Link>
          </div>
        )}
      </Card>
    );
  }

  // =========================================================================
  // 1. INTRO SCREEN
  // =========================================================================
  if (screen === "intro") {
    return (
      <Card className="mx-auto max-w-2xl overflow-hidden rounded-2xl border-t-[3px] border-t-accent-teal p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 h-24 w-24 overflow-hidden rounded-2xl border border-line bg-surface-subtle shadow-card">
            <Image
              src={lessonCoverUrl}
              alt={game.title_vi}
              fill
              sizes="96px"
              className="object-cover"
            />
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Badge variant="teal">
              <Gamepad2 className="h-3.5 w-3.5" />
              Mini-Game Tương Tác
            </Badge>
            <Badge variant="primary">
              {totalQuestions} thử thách · +{ptsPerQ}đ/câu
            </Badge>
            <Badge variant="warning">
              <Lock className="h-3 w-3" />
              Chơi 1 lượt duy nhất
            </Badge>
          </div>

          <h2 className="mt-3 text-2xl font-bold tracking-tight text-ink-primary">
            {game.title_en}
          </h2>
          <p className="mt-1 text-sm font-medium text-primary">
            {game.title_vi}
          </p>
          <p className="mt-3 max-w-lg text-sm leading-relaxed text-ink-secondary">
            {game.instructions_vi}
          </p>

          {/* Bilingual Keywords Preview (English + Vietnamese meaning) */}
          {keywords.length > 0 && (
            <div className="mt-4 w-full rounded-xl border border-line bg-surface-subtle/60 p-3.5 text-left">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink-muted">
                Từ khóa tiếng Anh trong trò chơi
              </p>
              <div className="flex flex-wrap gap-1.5">
                {keywords.map((kw) => (
                  <span
                    key={kw.en}
                    className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface px-2.5 py-1 text-xs"
                  >
                    <strong className="font-semibold text-primary">
                      {kw.en}
                    </strong>
                    <span className="text-ink-muted">· {kw.vi}</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              size="lg"
              className="px-8"
              onClick={startSingleAttempt}
            >
              <Play className="h-4 w-4" />
              START
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => setScreen("guide")}
            >
              <HelpCircle className="h-4 w-4" />
              Hướng dẫn
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  // =========================================================================
  // 2. GUIDE SCREEN
  // =========================================================================
  if (screen === "guide") {
    return (
      <Card className="mx-auto max-w-2xl rounded-2xl p-6 sm:p-8">
        <div className="flex items-center gap-2 text-primary">
          <BookOpen className="h-5 w-5" />
          <h2 className="text-lg font-semibold text-ink-primary">
            Hướng dẫn chơi · {game.title_en}
          </h2>
        </div>

        <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-ink-secondary">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <span>
              Trò chơi gồm <strong>{totalQuestions} thử thách</strong> không trùng lặp. Mỗi câu trả lời đúng được cộng{" "}
              <strong className="font-mono text-primary">+{ptsPerQ} điểm</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <span>
              Mỗi câu đều có thuật ngữ tiếng Anh kèm nghĩa tiếng Việt. Sau khi trả lời, hệ thống thông báo{" "}
              <strong className="text-status-success-text">CORRECT!</strong> hoặc{" "}
              <strong className="text-status-error-text">TRY AGAIN!</strong> kèm giải thích ngắn bằng tiếng Việt.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent-teal" />
            <span>
              Đạt từ <strong>{badgeThreshold}/{totalQuestions} câu đúng</strong> trở lên để nhận huy hiệu{" "}
              <strong className="text-accent-teal">{game.badge_name}</strong>.
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-status-warning-text" />
            <span>
              <strong>Lưu ý:</strong> Mỗi học sinh chỉ được chơi{" "}
              <strong>1 lượt duy nhất</strong>; điểm số sẽ được lưu cố định sau khi hoàn thành.
            </span>
          </li>
          {game.game_config.special_note_vi && (
            <li className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
              <span>{game.game_config.special_note_vi}</span>
            </li>
          )}
        </ul>

        <div className="mt-6 flex items-center justify-between border-t border-line pt-4">
          <Button
            type="button"
            variant="secondary"
            onClick={() => setScreen("intro")}
          >
            <ArrowLeft className="h-4 w-4" />
            BACK
          </Button>
          <Button type="button" onClick={startSingleAttempt}>
            <Play className="h-4 w-4" />
            START
          </Button>
        </div>
      </Card>
    );
  }

  // =========================================================================
  // 2.5 WARMUP SCREEN (Game 7 Memory Flip / Game 9 Drag Classify / Game 11 Trig Side Match)
  // =========================================================================
  if (screen === "warmup") {
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={toggleBgm}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
              bgmOn
                ? "border-primary/40 bg-primary-soft text-primary"
                : "border-line bg-surface text-ink-muted"
            )}
          >
            <Music className="h-3.5 w-3.5" />
            <span>{bgmOn ? "Nhạc nền: Bật" : "Nhạc nền: Tắt"}</span>
          </button>
          <button
            type="button"
            onClick={toggleSfx}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors",
              sfxOn
                ? "border-primary/40 bg-primary-soft text-primary"
                : "border-line bg-surface text-ink-muted"
            )}
          >
            {sfxOn ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{sfxOn ? "Âm thanh: Bật" : "Âm thanh: Tắt"}</span>
          </button>
        </div>

        {game.mechanic === "memory_flip" && (
          <MemoryFlipWarmup
            onComplete={(pts) => {
              gameSound.playStart();
              setBonusScore(pts);
              setScreen("play");
            }}
          />
        )}
        {game.mechanic === "drag_classify" && (
          <DragClassifyWarmup
            onComplete={() => {
              gameSound.playStart();
              setScreen("play");
            }}
          />
        )}
        {game.mechanic === "spin_wheel_trig" && (
          <TrigSideMatchWarmup
            onComplete={() => {
              gameSound.playStart();
              setScreen("play");
            }}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // 3. PLAY SCREEN
  // =========================================================================
  const completedStationIndices = Object.entries(answers)
    .filter(([, a]) => a.isCorrect)
    .map(([idx]) => Number(idx));

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Top Game HUD */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <Badge variant="primary" className="font-mono">
              Câu {Math.min(answeredCount + (activeAnswer ? 0 : 1), totalQuestions)}/{totalQuestions}
            </Badge>
            <span className="font-semibold text-ink-primary">
              {game.title_en}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono tabular-nums">
            <button
              type="button"
              onClick={toggleBgm}
              title={bgmOn ? "Tắt nhạc nền" : "Bật nhạc nền kịch tính"}
              aria-label={bgmOn ? "Tắt nhạc nền" : "Bật nhạc nền"}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-sans text-[11px] font-semibold transition-colors",
                bgmOn
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "border-line bg-surface-subtle text-ink-muted"
              )}
            >
              <Music className="h-3.5 w-3.5 shrink-0" />
              <span className="hidden sm:inline">{bgmOn ? "Nhạc" : "Tắt nhạc"}</span>
            </button>
            <button
              type="button"
              onClick={toggleSfx}
              title={sfxOn ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"}
              aria-label={sfxOn ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"}
              className={cn(
                "inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-sans text-[11px] font-semibold transition-colors",
                sfxOn
                  ? "border-primary/40 bg-primary-soft text-primary"
                  : "border-line bg-surface-subtle text-ink-muted"
              )}
            >
              {sfxOn ? (
                <Volume2 className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="hidden sm:inline">{sfxOn ? "SFX" : "Tắt SFX"}</span>
            </button>
            {streak >= 2 && (
              <span className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-700">
                🔥 x{streak}
              </span>
            )}
            <span className="text-status-success-text">
              Đúng: {correctCount}
            </span>
            <span className="rounded-lg border border-status-warning-border bg-status-warning-bg px-2.5 py-0.5 font-semibold text-status-warning-text">
              {totalScore} điểm
            </span>
          </div>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div
            className="h-full rounded-full bg-primary transition-all duration-300"
            style={{
              width: `${Math.round((answeredCount / totalQuestions) * 100)}%`,
            }}
          />
        </div>

        {/* Compact Bilingual Keywords Strip for Game 5 (and all games) */}
        {keywords.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-line pt-2.5">
            {keywords.map((kw) => (
              <span
                key={kw.en}
                className="rounded-md bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary"
              >
                <strong className="text-ink-primary">{kw.en}</strong>: {kw.vi}
              </span>
            ))}
          </div>
        )}
      </Card>

      {/* Mechanic-specific Progress / Visual Header */}
      {game.mechanic === "door_mission" && (
        <FourDoorsBanner
          answeredCount={answeredCount}
          answeredCorrectCount={correctCount}
        />
      )}
      {game.mechanic === "treasure_hunt" && (
        <TreasureMapSvg
          totalStations={totalQuestions}
          currentStation={currentIdx}
          completedStations={completedStationIndices}
        />
      )}

      {/* Wheel Selection View for Game 10 & Game 11 */}
      {isWheelGame && activeQuestionIndex === null ? (
        <SpinWheelSvg
          mode={game.mechanic === "spin_wheel_cube" ? "cube" : "trig"}
          remainingIndices={remainingWheelIndices}
          totalSlices={totalQuestions}
          onSpinResult={(pickedIdx) => setActiveWheelQuestionIdx(pickedIdx)}
        />
      ) : activeQuestion ? (
        <Card className="space-y-4 p-4 sm:space-y-5 sm:p-6">
          {/* Visual Diagrams specific to Game 3, 6, 10, 11, 12 */}
          {game.mechanic === "real_life_quiz" && (
            <RealLifeSceneSvg questionNumber={activeQuestion.question_number} />
          )}
          {game.mechanic === "number_line_race" && (
            <NumberLineSvg
              questionNumber={activeQuestion.question_number}
              revealed={Boolean(activeAnswer)}
            />
          )}
          {game.mechanic === "spin_wheel_cube" && (
            <CubeIllustrationSvg
              questionNumber={activeQuestion.question_number}
            />
          )}
          {(game.mechanic === "spin_wheel_trig" ||
            game.mechanic === "geometry_explorer") && (
            <GeometrySceneSvg
              gameType={
                game.mechanic === "spin_wheel_trig" ? "trig_wheel" : "explorer"
              }
              questionNumber={activeQuestion.question_number}
            />
          )}

          {/* Question Prompt + Vietnamese Translation */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-primary">
                Câu {activeQuestion.question_number}/{totalQuestions}
              </span>
              {activeQuestion.tag_vi && (
                <Badge variant="teal" className="py-0 text-[10px]">
                  <Sparkles className="h-3 w-3" />
                  {activeQuestion.tag_vi}
                </Badge>
              )}
            </div>
            <h3 className="text-base font-semibold leading-snug text-ink-primary sm:text-lg">
              <MathText text={activeQuestion.prompt} />
            </h3>
            {activeQuestion.prompt_vi && (
              <p className="text-sm leading-relaxed text-ink-secondary">
                <MathText text={activeQuestion.prompt_vi} />
              </p>
            )}
          </div>

          {/* Game 4 Special Interactive Puzzle for Q2 (Step Order) & Q4 (Spot Mistake) */}
          {game.mechanic === "step_puzzle" &&
            (activeQuestion.question_number === 2 ||
              activeQuestion.question_number === 4) && (
              <EquationPuzzleWidget
                questionNumber={activeQuestion.question_number}
                disabled={Boolean(activeAnswer)}
              />
            )}

          {/* Interactive Answer Controls */}
          {activeQuestion.question_type === "match" && activeQuestion.pairs ? (
            <MatchPairsWidget
              pairs={activeQuestion.pairs}
              disabled={Boolean(activeAnswer)}
              onComplete={handleMatchComplete}
            />
          ) : game.mechanic === "true_false_light" ? (
            <div className="grid grid-cols-2 gap-3.5">
              {(["TRUE", "FALSE"] as const).map((key) => {
                const isSelected = activeAnswer?.selected === key;
                const isCorrectKey = activeQuestion.correct_answer === key;
                const showCorrect = Boolean(activeAnswer) && isCorrectKey;
                const showWrong =
                  Boolean(activeAnswer) && isSelected && !isCorrectKey;

                // Signal light turns bright green for TRUE or bright red for FALSE only after selection
                const lightLit = Boolean(activeAnswer) && (isSelected || isCorrectKey);

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={Boolean(activeAnswer)}
                    onClick={() => handleSelectAnswer(key)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2 rounded-2xl border py-6 text-center transition-all duration-300",
                      !activeAnswer &&
                        "border-line bg-surface hover:border-line-active hover:bg-primary-soft/30",
                      showCorrect &&
                        "border-status-success-border bg-status-success-bg text-status-success-text shadow-card",
                      showWrong &&
                        "border-status-error-border bg-status-error-bg text-status-error-text",
                      activeAnswer &&
                        !showCorrect &&
                        !showWrong &&
                        "border-line bg-surface-subtle/50 text-ink-disabled"
                    )}
                  >
                    {/* Traffic-signal indicator lamp: neutral before click so answer is NEVER leaked */}
                    <span
                      className={cn(
                        "h-6 w-6 rounded-full border-2 transition-all duration-300",
                        !activeAnswer &&
                          "border-line-strong bg-surface-subtle",
                        lightLit &&
                          key === "TRUE" &&
                          "border-emerald-600 bg-emerald-500 shadow-[0_0_16px_rgba(16,185,129,0.65)]",
                        lightLit &&
                          key === "FALSE" &&
                          "border-rose-600 bg-rose-500 shadow-[0_0_16px_rgba(244,63,94,0.65)]",
                        activeAnswer &&
                          !lightLit &&
                          "border-line bg-surface-subtle opacity-50"
                      )}
                    />
                    <span className="font-mono text-lg font-bold">{key}</span>
                    <span className="text-xs text-ink-muted">
                      {key === "TRUE" ? "Đúng · Đèn xanh" : "Sai · Đèn đỏ"}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {(activeQuestion.options ?? []).map((opt) => {
                const isSelected = activeAnswer?.selected === opt.key;
                const isCorrectKey =
                  activeQuestion.correct_answer.toUpperCase() ===
                  opt.key.toUpperCase();
                const showCorrect = Boolean(activeAnswer) && isCorrectKey;
                const showWrong =
                  Boolean(activeAnswer) && isSelected && !isCorrectKey;

                return (
                  <button
                    key={opt.key}
                    type="button"
                    disabled={Boolean(activeAnswer)}
                    onClick={() => handleSelectAnswer(opt.key)}
                    className={cn(
                      "flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all",
                      !activeAnswer &&
                        "border-line bg-surface text-ink-primary hover:border-line-active hover:bg-primary-soft/50",
                      showCorrect &&
                        "border-status-success-border bg-status-success-bg text-status-success-text",
                      showWrong &&
                        "border-status-error-border bg-status-error-bg text-status-error-text",
                      activeAnswer &&
                        !showCorrect &&
                        !showWrong &&
                        "border-line bg-surface-subtle/40 text-ink-disabled"
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold",
                        showCorrect
                          ? "border-status-success-text bg-status-success-text text-white"
                          : showWrong
                            ? "border-status-error-text bg-status-error-text text-white"
                            : "border-line bg-surface-subtle text-ink-secondary"
                      )}
                    >
                      {opt.key}
                    </span>
                    <span className="flex-1 leading-snug">
                      <MathText text={opt.text} />
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Instant Feedback Banner: CORRECT! / TRY AGAIN! + Vietnamese formula explanation */}
          {activeAnswer && (
            <div
              className={cn(
                "flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
                activeAnswer.isCorrect
                  ? "border-status-success-border bg-status-success-bg text-status-success-text"
                  : "border-status-error-border bg-status-error-bg text-status-error-text"
              )}
            >
              {activeAnswer.isCorrect ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs font-bold uppercase tracking-wide">
                  {activeAnswer.isCorrect
                    ? `CORRECT! (+${ptsPerQ} điểm)`
                    : "TRY AGAIN!"}
                </p>
                <div className="mt-1 text-xs leading-relaxed">
                  <MathText text={buildFallbackExplanation(activeQuestion)} />
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation: BACK / NEXT */}
          <div className="flex items-center justify-between border-t border-line pt-4">
            {!isWheelGame && (currentIdx > 0 || answeredCount === 0) ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleBack}
              >
                <ArrowLeft className="h-4 w-4" />
                BACK
              </Button>
            ) : (
              <span className="text-[11px] text-ink-muted">
                {isWheelGame
                  ? "Hoàn thành câu này để quay ô tiếp theo"
                  : ""}
              </span>
            )}

            <Button
              type="button"
              size="sm"
              disabled={!activeAnswer}
              onClick={handleNext}
            >
              {isWheelGame
                ? remainingWheelIndices.length <= 1
                  ? "Xem tổng kết"
                  : "Quay ô tiếp theo"
                : currentIdx + 1 >= totalQuestions
                  ? "Xem tổng kết"
                  : "NEXT"}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </Card>
      ) : null}
    </div>
  );
}
