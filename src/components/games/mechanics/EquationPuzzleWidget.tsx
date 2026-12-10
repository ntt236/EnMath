"use client";

import * as React from "react";
import { AlertCircle, ArrowUpDown, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { gameSound } from "@/lib/audio/game-sound";
import { cn } from "@/lib/utils";

interface EquationPuzzleWidgetProps {
  questionNumber: 2 | 4;
  disabled: boolean;
  onUnlockOptions?: () => void;
}

/**
 * Interactive puzzle mechanics required by Game 4 (Equation Puzzle Challenge):
 *  - Q2: Arrange the 3 solving steps of 3(x + 2) = 12 in order before selecting the first step.
 *  - Q4: Click directly on the erroneous term in 2(x + 3) = 2x + 3 to spot the mistake.
 */
export function EquationPuzzleWidget({
  questionNumber,
  disabled,
}: EquationPuzzleWidgetProps) {
  if (questionNumber === 2) {
    return <StepOrderPuzzle disabled={disabled} />;
  }
  return <SpotMistakePuzzle disabled={disabled} />;
}

interface StepCard {
  id: string;
  order: number;
  text: string;
  noteVi: string;
}

const Q2_STEPS: StepCard[] = [
  { id: "s3", order: 3, text: "x = 2", noteVi: "Chia hai vế cho 3" },
  { id: "s1", order: 1, text: "3x + 6 = 12", noteVi: "Nhân phân phối 3 vào (x + 2)" },
  { id: "s2", order: 2, text: "3x = 6", noteVi: "Chuyển +6 sang vế phải" },
];

function StepOrderPuzzle({ disabled }: { disabled: boolean }) {
  const [pickedIds, setPickedIds] = React.useState<string[]>([]);
  const [feedback, setFeedback] = React.useState<"idle" | "ok" | "wrong">("idle");

  const pickedSteps = pickedIds
    .map((id) => Q2_STEPS.find((s) => s.id === id))
    .filter((s): s is StepCard => Boolean(s));
  const remaining = Q2_STEPS.filter((s) => !pickedIds.includes(s.id));

  const handlePick = (id: string) => {
    if (disabled || feedback === "ok") return;
    gameSound.playClick();
    const next = [...pickedIds, id];
    setPickedIds(next);
    setFeedback("idle");

    if (next.length === Q2_STEPS.length) {
      const isCorrectOrder = next.every(
        (stepId, idx) => Q2_STEPS.find((s) => s.id === stepId)?.order === idx + 1
      );
      if (isCorrectOrder) {
        gameSound.playMatch();
      } else {
        gameSound.playWrong();
      }
      setFeedback(isCorrectOrder ? "ok" : "wrong");
    }
  };

  const resetOrder = () => {
    setPickedIds([]);
    setFeedback("idle");
  };

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface-subtle/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
          <ArrowUpDown className="h-3.5 w-3.5" />
          Tương tác sắp xếp 3 bước giải phương trình 3(x + 2) = 12
        </span>
        {pickedIds.length > 0 && feedback !== "ok" && (
          <button
            type="button"
            onClick={resetOrder}
            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-primary"
          >
            <RotateCcw className="h-3 w-3" />
            Xếp lại
          </button>
        )}
      </div>

      {/* Ordered slots */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {[1, 2, 3].map((slotNum) => {
          const step = pickedSteps[slotNum - 1];
          return (
            <div
              key={slotNum}
              className={cn(
                "rounded-xl border border-dashed px-3 py-2.5 text-xs transition-all",
                step
                  ? feedback === "ok"
                    ? "border-solid border-status-success-border bg-status-success-bg text-status-success-text"
                    : feedback === "wrong"
                      ? "border-solid border-status-error-border bg-status-error-bg text-status-error-text"
                      : "border-solid border-primary/40 bg-surface text-ink-primary"
                  : "border-line-strong bg-surface/60 text-ink-muted"
              )}
            >
              <span className="font-mono text-[10px] font-semibold uppercase text-ink-muted">
                Bước {slotNum}
              </span>
              <p className="mt-0.5 font-mono text-sm font-semibold">
                {step ? step.text : "— Chờ chọn —"}
              </p>
            </div>
          );
        })}
      </div>

      {/* Unpicked step chips */}
      {remaining.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {remaining.map((step) => (
            <button
              key={step.id}
              type="button"
              disabled={disabled}
              onClick={() => handlePick(step.id)}
              className="rounded-xl border border-line bg-surface px-3.5 py-2 text-left transition-all hover:border-line-active hover:bg-primary-soft/50"
            >
              <span className="block font-mono text-sm font-semibold text-ink-primary">
                {step.text}
              </span>
              <span className="block text-[11px] text-ink-muted">
                {step.noteVi}
              </span>
            </button>
          ))}
        </div>
      )}

      {feedback === "ok" && (
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-success-text">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Chuẩn xác! Bước 1 là 3x + 6 = 12 → Bước 2: 3x = 6 → Bước 3: x = 2. Chọn đáp án bên dưới!
        </p>
      )}
      {feedback === "wrong" && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-status-error-text">
          <span className="inline-flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 shrink-0" />
            Thứ tự bước chưa đúng — hãy nhân phân phối bỏ ngoặc trước nhé!
          </span>
          <Button type="button" size="sm" variant="secondary" onClick={resetOrder}>
            Xếp lại
          </Button>
        </div>
      )}
    </div>
  );
}

const Q4_TOKENS = [
  { id: "lhs", text: "2(x + 3)", isBug: false },
  { id: "eq", text: "=", isBug: false },
  { id: "t1", text: "2x", isBug: false },
  { id: "t2", text: "+ 3", isBug: true },
];

function SpotMistakePuzzle({ disabled }: { disabled: boolean }) {
  const [clickedId, setClickedId] = React.useState<string | null>(null);
  const foundBug = clickedId === "t2";

  return (
    <div className="space-y-3 rounded-xl border border-line bg-surface-subtle/70 p-4">
      <p className="text-xs font-semibold text-primary">
        Tương tác tìm lỗi sai: Bấm vào phần bị viết sai trong phép khai triển dưới đây
      </p>

      <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 py-4">
        {Q4_TOKENS.map((tok) => {
          const isPicked = clickedId === tok.id;
          return (
            <button
              key={tok.id}
              type="button"
              disabled={disabled || foundBug}
              onClick={() => {
                setClickedId(tok.id);
                if (tok.isBug) {
                  gameSound.playMatch();
                } else {
                  gameSound.playWrong();
                }
              }}
              className={cn(
                "rounded-lg border px-3.5 py-2 font-mono text-base font-bold transition-all",
                foundBug && tok.isBug
                  ? "border-status-error-border bg-status-error-bg text-status-error-text ring-2 ring-status-error-border"
                  : isPicked && !tok.isBug
                    ? "border-status-warning-border bg-status-warning-bg text-status-warning-text"
                    : "border-line bg-surface-subtle/60 text-ink-primary hover:border-line-active hover:bg-primary-soft/50"
              )}
            >
              {tok.text}
            </button>
          );
        })}
      </div>

      {foundBug ? (
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-status-success-text">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Chính xác! Lỗi ở &quot;+ 3&quot; vì quên nhân 2 × 3 = 6 (đúng phải là 2x + 6). Chọn đáp án tương ứng bên dưới!
        </p>
      ) : clickedId ? (
        <p className="text-xs text-status-warning-text">
          Phần này không sai — hãy kiểm tra phép nhân phân phối số 2 với từng số hạng trong ngoặc (x + 3).
        </p>
      ) : (
        <p className="text-xs text-ink-muted">
          Gợi ý: So sánh 2 · x và 2 · 3 khi mở ngoặc.
        </p>
      )}
    </div>
  );
}
