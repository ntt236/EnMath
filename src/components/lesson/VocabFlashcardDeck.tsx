"use client";

import * as React from "react";
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Snail,
  Volume2,
  XCircle,
} from "lucide-react";
import { MathText } from "@/components/math/MathText";
import { speakEnglish, warmupVoices } from "@/lib/speech/tts";
import { cn } from "@/lib/utils";

export interface VocabItemClient {
  id: number;
  term_en: string;
  ipa_uk: string;
  meaning_vi: string;
  example_math_latex: string | null;
  illustration_url: string | null;
  status?: "unseen" | "needs_review" | "mastered";
}

export interface VocabUnitTabOption {
  order: number;
  title: string;
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
}

interface VocabFlashcardDeckProps {
  items: VocabItemClient[];
  unitTabs?: VocabUnitTabOption[];
  onGoToTheory?: () => void;
}

type LocalMastery = "needs_review" | "mastered";

function cleanTermForSpeech(term: string): string {
  return term
    .replace(/\((?:n|v|adj|adv|prep|pl)\)/gi, "")
    .replace(/\((LHS|RHS)\)/g, "")
    .replace(/\(([^)]+)\)/g, " $1 ")
    .replace(/\s*\/\s*/g, ", ")
    .replace(/[…]+|\.{3,}/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim();
}

export function VocabFlashcardDeck({
  items,
  unitTabs,
  onGoToTheory,
}: VocabFlashcardDeckProps) {
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [isFlipped, setIsFlipped] = React.useState(false);
  const [speakingState, setSpeakingState] = React.useState<{
    id: number;
    slow: boolean;
  } | null>(null);
  const [masteryMap, setMasteryMap] = React.useState<
    Record<number, LocalMastery>
  >({});

  React.useEffect(() => {
    warmupVoices();
  }, []);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("math9_vocab_mastery_v1");
      if (raw) {
        setMasteryMap(JSON.parse(raw) as Record<number, LocalMastery>);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  React.useEffect(() => {
    setCurrentIndex(0);
    setIsFlipped(false);
  }, [items]);

  const currentItem = items[currentIndex] ?? null;

  const progressPct =
    items.length > 0 ? Math.round(((currentIndex + 1) / items.length) * 100) : 0;

  const handleMarkStatus = (id: number, status: LocalMastery) => {
    setMasteryMap((prev) => {
      const next = { ...prev, [id]: status };
      if (typeof window !== "undefined") {
        try {
          window.localStorage.setItem(
            "math9_vocab_mastery_v1",
            JSON.stringify(next)
          );
        } catch {
          // Ignore quota error
        }
      }
      return next;
    });
    if (currentIndex < items.length - 1) {
      setIsFlipped(false);
      setCurrentIndex((prev) => prev + 1);
    }
  };

  const handleSpeak = React.useCallback(
    (item: VocabItemClient, slow = false, e?: React.MouseEvent) => {
      e?.stopPropagation();
      const spoken = cleanTermForSpeech(item.term_en) || item.term_en;
      speakEnglish(spoken, {
        accent: "en-GB",
        slow,
        onStart: () => setSpeakingState({ id: item.id, slow }),
        onEnd: () => setSpeakingState(null),
      });
    },
    []
  );

  const goPrev = React.useCallback(() => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : items.length - 1));
  }, [items.length]);

  const goNext = React.useCallback(() => {
    setIsFlipped(false);
    setCurrentIndex((prev) => (prev + 1) % items.length);
  }, [items.length]);

  // Keyboard shortcuts: Space to flip, Left/Right arrows to navigate
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((f) => !f);
      } else if (e.key === "ArrowLeft") {
        goPrev();
      } else if (e.key === "ArrowRight") {
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goPrev, goNext]);

  if (!currentItem) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-line bg-surface p-8 text-center text-sm text-ink-muted">
        Chưa có từ vựng cho tiểu mục này.
      </div>
    );
  }

  const currentStatus = masteryMap[currentItem.id];

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Unified Single-Row Top Controls: Part Tabs + UK/US + Counter */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Left: Compact Part 1 / Part 2 Switcher (or label when single part) */}
          <div className="flex items-center gap-2">
            {unitTabs && unitTabs.length > 1 ? (
              <div className="inline-flex rounded-lg border border-line bg-surface-subtle p-0.5 text-xs">
                {unitTabs.map((tab) => (
                  <button
                    key={tab.order}
                    type="button"
                    disabled={tab.disabled}
                    title={`Phần ${tab.order}: ${tab.title}`}
                    onClick={tab.onClick}
                    className={cn(
                      "rounded-md px-3 py-1 font-medium transition-colors",
                      tab.active
                        ? "bg-surface font-semibold text-primary"
                        : tab.disabled
                          ? "cursor-not-allowed text-ink-disabled opacity-50"
                          : "text-ink-secondary hover:text-ink-primary"
                    )}
                  >
                    Phần {tab.order}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-xs font-medium text-ink-secondary">
                Flashcard từ vựng
              </span>
            )}
          </div>

          {/* Right: Standard British UK Badge + Counter */}
          <div className="flex items-center gap-2.5">
            <span className="inline-flex items-center rounded-md border border-line bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-primary">
              Giọng UK
            </span>

            <span className="font-mono text-xs font-semibold tabular-nums text-ink-primary">
              {currentIndex + 1} / {items.length}
            </span>
          </div>
        </div>

        {/* Crisp 4px Progress Bar */}
        <div className="h-1 w-full overflow-hidden rounded-sm bg-surface-subtle">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Central Flat Crisp 3D Flashcard (rounded-xl, 1px solid border, zero heavy shadow) */}
      <div
        className="perspective-1000 cursor-pointer select-none"
        onClick={() => setIsFlipped((f) => !f)}
        role="button"
        tabIndex={0}
        aria-label="Lật thẻ từ vựng"
        onKeyDown={(e) => {
          if (e.key === "Enter") setIsFlipped((f) => !f);
        }}
      >
        <div
          className={cn(
            "preserve-3d grid w-full transition-transform duration-500",
            isFlipped && "rotate-y-180"
          )}
        >
          {/* FRONT FACE */}
          <div
            className={cn(
              "backface-hidden col-start-1 row-start-1 flex min-h-[300px] flex-col justify-between rounded-xl border border-line bg-surface p-4 sm:min-h-[330px] sm:p-7",
              isFlipped && "pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                THUẬT NGỮ
              </span>
              <span className="font-mono text-xs text-ink-muted">
                #{currentIndex + 1}
              </span>
            </div>

            <div className="my-auto flex flex-col items-center py-4 text-center">
              <h2 className="break-words text-2xl font-bold tracking-tight text-ink-primary sm:text-4xl">
                {currentItem.term_en}
              </h2>
              <p className="mt-2.5 break-words font-ipa text-sm font-normal text-ink-muted sm:text-lg">
                {currentItem.ipa_uk}
              </p>

              {/* Crisp Rectangular-Rounded UK Audio Buttons (Normal + Slow) */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={(e) => handleSpeak(currentItem, false, e)}
                  className={cn(
                    "inline-flex items-center gap-2 rounded-lg border border-primary/30 bg-primary-soft px-3.5 py-2 text-xs font-semibold text-primary transition-colors hover:bg-primary hover:text-primary-foreground sm:text-sm",
                    speakingState?.id === currentItem.id &&
                    !speakingState.slow &&
                    "border-primary bg-primary text-primary-foreground"
                  )}
                >
                  <Volume2 className="h-4 w-4" />
                  Đọc bình thường
                </button>
                <button
                  type="button"
                  onClick={(e) => handleSpeak(currentItem, true, e)}
                  title="Đọc chậm giọng Anh – Anh (UK)"
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-xs font-medium text-ink-secondary transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary sm:text-sm",
                    speakingState?.id === currentItem.id &&
                    speakingState.slow &&
                    "border-primary bg-primary-soft text-primary"
                  )}
                >
                  <Snail className="h-4 w-4" />
                  Đọc chậm
                </button>
              </div>
            </div>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5 text-center text-xs text-ink-muted">
              <RotateCcw className="h-3.5 w-3.5 shrink-0" />
              <span>Chạm vào thẻ hoặc nhấn</span>
              <kbd className="rounded border border-line bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px]">
                Space
              </kbd>
              <span>để lật xem nghĩa</span>
            </div>
          </div>

          {/* BACK FACE */}
          <div
            className={cn(
              "backface-hidden rotate-y-180 col-start-1 row-start-1 flex min-h-[300px] flex-col justify-between rounded-xl border border-primary/40 bg-surface p-4 sm:min-h-[330px] sm:p-7",
              !isFlipped && "pointer-events-none"
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-semibold uppercase tracking-wider text-primary">
                NGHĨA TIẾNG VIỆT
              </span>
              <div className="flex min-w-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={(e) => handleSpeak(currentItem, false, e)}
                  className="inline-flex max-w-[155px] items-center gap-1.5 rounded-lg border border-primary/25 bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary hover:bg-primary hover:text-primary-foreground sm:max-w-[280px]"
                >
                  <Volume2 className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{currentItem.term_en}</span>
                </button>
                <button
                  type="button"
                  onClick={(e) => handleSpeak(currentItem, true, e)}
                  title="Nghe chậm 0.5x"
                  className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-secondary hover:border-primary hover:text-primary"
                >
                  <Snail className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="my-auto flex flex-col items-center py-4 text-center">
              <p className="break-words text-xl font-bold text-ink-primary sm:text-3xl">
                {currentItem.meaning_vi}
              </p>
              <p className="mt-2 break-words text-xs text-ink-muted sm:text-sm">
                <span className="font-medium text-ink-secondary">
                  {currentItem.term_en}
                </span>{" "}
                ·{" "}
                <span className="font-ipa text-[13px] text-ink-muted sm:text-[15px]">
                  {currentItem.ipa_uk}
                </span>
              </p>

              {currentItem.example_math_latex && (
                <div className="mt-3.5 w-full rounded-lg border border-line bg-surface-subtle px-3.5 py-2.5 text-left text-xs text-ink-primary sm:mt-4 sm:px-4 sm:text-sm">
                  <span className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                    Ví dụ (Example)
                  </span>
                  <MathText text={currentItem.example_math_latex} />
                </div>
              )}
            </div>

            <p className="mt-2 text-center text-xs text-ink-muted">
              Chạm lại vào thẻ để quay về mặt tiếng Anh
            </p>
          </div>
        </div>
      </div>

      {/* ForumFlash Navigation & Self-Rating Row: [← Trước] | [Chưa thuộc] [Đã nhớ ✓] | [Tiếp →] */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {/* Center self-rating buttons appear first on mobile for thumb ergonomics, centered on desktop */}
        <div className="order-1 grid grid-cols-2 gap-2 sm:order-2 sm:flex sm:items-center">
          <button
            type="button"
            onClick={() => handleMarkStatus(currentItem.id, "needs_review")}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 text-xs font-semibold text-[#991B1B] transition-colors hover:brightness-[0.97] sm:text-sm",
              currentStatus === "needs_review" && "ring-2 ring-[#FECACA]"
            )}
          >
            Chưa thuộc
          </button>
          <button
            type="button"
            onClick={() => handleMarkStatus(currentItem.id, "mastered")}
            className={cn(
              "inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-4 text-xs font-semibold text-[#065F46] transition-colors hover:brightness-[0.97] sm:text-sm",
              currentStatus === "mastered" && "ring-2 ring-[#A7F3D0]"
            )}
          >
            Đã nhớ
            <Check className="h-4 w-4" />
          </button>
        </div>

        <div className="order-2 grid grid-cols-2 gap-2 sm:order-1 sm:contents">
          <button
            type="button"
            onClick={goPrev}
            className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-xs font-medium text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface-subtle hover:text-ink-primary sm:order-1 sm:text-sm"
          >
            <ChevronLeft className="h-4 w-4" />
            Trước
          </button>

          {currentIndex === items.length - 1 && onGoToTheory ? (
            <button
              type="button"
              onClick={onGoToTheory}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-primary bg-primary px-3.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary-hover sm:order-3 sm:text-sm"
            >
              Lý thuyết
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={goNext}
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 text-xs font-medium text-ink-primary transition-colors hover:border-line-strong hover:bg-surface-subtle sm:order-3 sm:text-sm"
            >
              Tiếp
              <ChevronRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Synced Reference Word List Table (rounded-lg) */}
      <div className="overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line bg-surface-subtle px-4 py-2.5 text-xs font-semibold text-ink-secondary">
          <span>Bảng từ vựng trong phần này ({items.length} từ)</span>
          <span className="font-mono text-[11px] font-medium text-ink-muted">
            Đã nhớ: {items.filter((i) => masteryMap[i.id] === "mastered").length}/
            {items.length}
          </span>
        </div>
        <div className="divide-y divide-line">
          {items.map((item, idx) => {
            const st = masteryMap[item.id];
            return (
              <div
                key={item.id}
                onClick={() => {
                  setCurrentIndex(idx);
                  setIsFlipped(false);
                }}
                className={cn(
                  "flex cursor-pointer items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-surface-hover/50",
                  idx === currentIndex && "bg-primary-soft/50"
                )}
              >
                <div className="flex min-w-0 flex-1 items-start gap-2.5">
                  <span className="mt-0.5 shrink-0" aria-hidden="true">
                    {st === "mastered" ? (
                      <CheckCircle2 className="h-4 w-4 text-[#065F46]" />
                    ) : st === "needs_review" ? (
                      <XCircle className="h-4 w-4 text-[#991B1B]" />
                    ) : (
                      <span className="mt-1 block h-2.5 w-2.5 rounded-full border border-line-strong" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-semibold text-ink-primary">
                        {item.term_en}
                      </span>
                      <span className="font-ipa text-[13px] text-ink-muted">
                        {item.ipa_uk}
                      </span>
                      {st === "mastered" && (
                        <span className="rounded-md bg-[#ECFDF5] px-1.5 py-0.5 text-[10px] font-semibold text-[#065F46]">
                          Đã nhớ
                        </span>
                      )}
                      {st === "needs_review" && (
                        <span className="rounded-md bg-[#FEF2F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#991B1B]">
                          Chưa thuộc
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      {item.meaning_vi}
                    </p>
                    {item.example_math_latex && (
                      <p className="mt-1 text-xs text-ink-muted">
                        <span className="mr-1 font-medium text-ink-secondary">
                          VD:
                        </span>
                        <MathText text={item.example_math_latex} />
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => handleSpeak(item, false, e)}
                    aria-label={`Phát âm ${item.term_en}`}
                    title="Đọc bình thường (UK)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface text-primary transition-colors hover:border-line-active hover:bg-primary-soft"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => handleSpeak(item, true, e)}
                    aria-label={`Đọc chậm ${item.term_en}`}
                    title="Đọc chậm (UK)"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-subtle text-ink-secondary transition-colors hover:border-primary hover:text-primary"
                  >
                    <Snail className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
