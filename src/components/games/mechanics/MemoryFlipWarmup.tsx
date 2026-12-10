"use client";

import * as React from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { gameSound } from "@/lib/audio/game-sound";
import { cn } from "@/lib/utils";

interface MemoryCard {
  id: string;
  pairId: string;
  label: string;
  sub: string;
}

const BASE_CARDS: MemoryCard[] = [
  { id: "c1", pairId: "p5", label: "25", sub: "√25" },
  { id: "c2", pairId: "p5", label: "5", sub: "5² = 25" },
  { id: "c3", pairId: "p7", label: "49", sub: "√49" },
  { id: "c4", pairId: "p7", label: "7", sub: "7² = 49" },
  { id: "c5", pairId: "p8", label: "64", sub: "√64" },
  { id: "c6", pairId: "p8", label: "8", sub: "8² = 64" },
  { id: "c7", pairId: "p9", label: "81", sub: "√81" },
  { id: "c8", pairId: "p9", label: "9", sub: "9² = 81" },
];

// Deterministic non-adjacent shuffle (can also shuffle on mount)
function shuffleCards(): MemoryCard[] {
  const arr = [...BASE_CARDS];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

interface MemoryFlipWarmupProps {
  onComplete: (bonusPoints: number) => void;
}

/**
 * Game 7 (Square Root Memory):
 * 4 memory card pairs: 25–5; 49–7; 64–8; 81–9 (+10 pts per pair),
 * real 3D flip animation + congratulation toast per matched pair.
 */
export function MemoryFlipWarmup({ onComplete }: MemoryFlipWarmupProps) {
  const [cards] = React.useState<MemoryCard[]>(() => shuffleCards());
  const [flippedIds, setFlippedIds] = React.useState<string[]>([]);
  const [matchedPairs, setMatchedPairs] = React.useState<string[]>([]);
  const [lastMatchedMsg, setLastMatchedMsg] = React.useState<string | null>(null);
  const [locking, setLocking] = React.useState(false);

  const allMatched = matchedPairs.length === 4;

  const handleFlip = (card: MemoryCard) => {
    if (
      locking ||
      flippedIds.includes(card.id) ||
      matchedPairs.includes(card.pairId)
    ) {
      return;
    }

    gameSound.playFlip();
    const nextFlipped = [...flippedIds, card.id];
    setFlippedIds(nextFlipped);

    if (nextFlipped.length === 2) {
      const [firstId, secondId] = nextFlipped;
      const c1 = cards.find((c) => c.id === firstId);
      const c2 = cards.find((c) => c.id === secondId);
      setLocking(true);

      if (c1 && c2 && c1.pairId === c2.pairId) {
        window.setTimeout(() => {
          gameSound.playMatch();
          setMatchedPairs((prev) => [...prev, c1.pairId]);
          setLastMatchedMsg(
            `Chúc mừng! Khớp cặp ${c1.label} ↔ ${c2.label} (+10 điểm)`
          );
          setFlippedIds([]);
          setLocking(false);
        }, 420);
      } else {
        window.setTimeout(() => {
          gameSound.playWrong();
          setFlippedIds([]);
          setLocking(false);
        }, 780);
      }
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-ink-primary">
            Vòng 1: Lật thẻ ghi nhớ căn bậc hai (4 cặp)
          </h3>
          <p className="text-xs text-ink-muted">
            Lật các thẻ tìm 4 cặp số – căn bậc hai tương ứng (25–5, 49–7, 64–8, 81–9). Mỗi cặp đúng +10 điểm!
          </p>
        </div>
        <span className="rounded-full bg-primary-soft px-3 py-1 font-mono text-xs font-semibold text-primary">
          +{matchedPairs.length * 10} / 40 điểm
        </span>
      </div>

      <div className="grid grid-cols-4 gap-2 sm:gap-3">
        {cards.map((card) => {
          const isMatched = matchedPairs.includes(card.pairId);
          const isVisible = isMatched || flippedIds.includes(card.id);
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleFlip(card)}
              className="perspective-1000 h-20 w-full text-center focus-visible:outline-none sm:h-24"
              aria-label={isVisible ? card.label : "Lật thẻ"}
            >
              <div
                className={cn(
                  "preserve-3d relative h-full w-full transition-transform duration-500",
                  isVisible && "rotate-y-180"
                )}
              >
                {/* Card Back (?) */}
                <div className="backface-hidden absolute inset-0 flex flex-col items-center justify-center rounded-xl border border-line bg-surface-subtle text-ink-muted shadow-card hover:border-line-active hover:bg-primary-soft/40">
                  <span className="font-mono text-xl font-bold text-primary/70">
                    ?
                  </span>
                  <span className="mt-0.5 text-[10px]">Lật thẻ</span>
                </div>

                {/* Card Front (Number / Root) */}
                <div
                  className={cn(
                    "backface-hidden rotate-y-180 absolute inset-0 flex flex-col items-center justify-center rounded-xl border font-mono shadow-card",
                    isMatched
                      ? "border-status-success-border bg-status-success-bg text-status-success-text"
                      : "border-[1.5px] border-line-active bg-primary-soft text-primary"
                  )}
                >
                  <span className="text-xl font-bold">{card.label}</span>
                  <span className="text-[10px] opacity-80">{card.sub}</span>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {lastMatchedMsg && !allMatched && (
        <div className="flex items-center gap-2 rounded-xl border border-status-success-border bg-status-success-bg px-3.5 py-2 text-xs font-medium text-status-success-text">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          {lastMatchedMsg}
        </div>
      )}

      {allMatched && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-success-border bg-status-success-bg px-4 py-3 text-xs text-status-success-text">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            Chúc mừng! Em đã tìm đủ 4 cặp thẻ (+40 điểm thưởng).
          </span>
          <Button type="button" size="sm" onClick={() => onComplete(40)}>
            <Sparkles className="h-3.5 w-3.5" />
            Tiếp tục 8 câu trắc nghiệm →
          </Button>
        </div>
      )}
    </div>
  );
}
