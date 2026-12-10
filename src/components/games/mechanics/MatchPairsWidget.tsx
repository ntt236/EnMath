"use client";

import * as React from "react";
import { CheckCircle2 } from "lucide-react";
import { gameSound } from "@/lib/audio/game-sound";
import { cn } from "@/lib/utils";

interface MatchPairsWidgetProps {
  pairs: Array<{ left: string; right: string }>;
  disabled: boolean;
  onComplete: (isPerfect: boolean) => void;
}

export function MatchPairsWidget({
  pairs,
  disabled,
  onComplete,
}: MatchPairsWidgetProps) {
  const shuffledRights = React.useMemo(() => {
    // Deterministic shuffled order so left != right on the same row
    const copy = pairs.map((p) => p.right);
    if (copy.length >= 2) {
      return [...copy.slice(1), copy[0]];
    }
    return copy;
  }, [pairs]);

  const [selectedLeft, setSelectedLeft] = React.useState<string | null>(null);
  const [matchedLefts, setMatchedLefts] = React.useState<string[]>([]);
  const [wrongFlash, setWrongFlash] = React.useState<string | null>(null);
  const [hadMistake, setHadMistake] = React.useState(false);

  const handlePickRight = (rightText: string) => {
    if (!selectedLeft || disabled) return;
    const expected = pairs.find((p) => p.left === selectedLeft)?.right;
    if (expected === rightText) {
      gameSound.playMatch();
      const next = [...matchedLefts, selectedLeft];
      setMatchedLefts(next);
      setSelectedLeft(null);
      if (next.length === pairs.length) {
        onComplete(!hadMistake);
      }
    } else {
      gameSound.playWrong();
      setHadMistake(true);
      setWrongFlash(rightText);
      window.setTimeout(() => setWrongFlash(null), 500);
    }
  };

  return (
    <div className="space-y-3">
      <p className="text-xs text-ink-muted">
        Bấm chọn 1 từ tiếng Anh bên trái, sau đó bấm nghĩa tiếng Việt tương ứng bên phải:
      </p>
      <div className="grid grid-cols-2 gap-2 sm:gap-3">
        <div className="space-y-2">
          {pairs.map((p) => {
            const isMatched = matchedLefts.includes(p.left);
            const isSelected = selectedLeft === p.left;
            return (
              <button
                key={p.left}
                type="button"
                disabled={disabled || isMatched}
                onClick={() => {
                  gameSound.playClick();
                  setSelectedLeft(p.left);
                }}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-2.5 py-2.5 text-left text-xs font-medium transition-all sm:px-3.5 sm:py-3 sm:text-sm",
                  isMatched
                    ? "border-status-success-border bg-status-success-bg text-status-success-text"
                    : isSelected
                      ? "border-[1.5px] border-line-active bg-primary-soft text-primary"
                      : "border-line bg-surface text-ink-primary hover:border-line-strong"
                )}
              >
                <span>{p.left}</span>
                {isMatched && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>

        <div className="space-y-2">
          {shuffledRights.map((r) => {
            const matchedPair = pairs.find(
              (p) => p.right === r && matchedLefts.includes(p.left)
            );
            const isWrong = wrongFlash === r;
            return (
              <button
                key={r}
                type="button"
                disabled={disabled || Boolean(matchedPair)}
                onClick={() => handlePickRight(r)}
                className={cn(
                  "flex w-full items-center justify-between rounded-xl border px-2.5 py-2.5 text-left text-xs transition-all sm:px-3.5 sm:py-3 sm:text-sm",
                  matchedPair
                    ? "border-status-success-border bg-status-success-bg text-status-success-text"
                    : isWrong
                      ? "border-status-error-border bg-status-error-bg text-status-error-text"
                      : selectedLeft
                        ? "border-line-strong bg-surface text-ink-primary hover:border-primary hover:bg-primary-soft/50"
                        : "border-line bg-surface-subtle/50 text-ink-secondary"
                )}
              >
                <span>{r}</span>
                {matchedPair && <CheckCircle2 className="h-4 w-4 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
