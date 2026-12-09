"use client";

import * as React from "react";
import { CheckCircle2, Info, XCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MathText } from "@/components/math/MathText";
import { cn } from "@/lib/utils";
import type {
  DraftAnswerState,
  ExerciseQuestionClient,
  GradedAnswerRecord,
} from "./types";

const MATH_SYMBOLS = ["−", "√", "≥", "≤", "°", "±", "/"];

interface ShortAnswerPartProps {
  questions: ExerciseQuestionClient[];
  drafts: Record<string, DraftAnswerState>;
  graded: Record<string, GradedAnswerRecord>;
  isSessionLocked: boolean;
  attemptsUsed: number;
  onChangeText: (questionId: string, value: string) => void;
}

export function ShortAnswerPart({
  questions,
  drafts,
  graded,
  isSessionLocked,
  attemptsUsed,
  onChangeText,
}: ShortAnswerPartProps) {
  if (questions.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-ink-primary">
            III. Trả lời ngắn · Short Answer
          </h3>
          <p className="text-xs text-ink-muted">
            Nhập kết quả số, phân số (vd 11/12) hoặc biểu thức ngắn gọn
          </p>
        </div>
        <Badge variant="default">{questions.length} câu</Badge>
      </div>

      <div className="space-y-4">
        {questions.map((q) => {
          const prevGrade = graded[q.id];
          const isCorrectFromPrev =
            attemptsUsed >= 1 && prevGrade?.is_correct === true;
          const isWrongAfterAtt1 =
            attemptsUsed === 1 &&
            !isSessionLocked &&
            prevGrade?.is_correct === false;
          // Do NOT lock correct answers after Attempt 1 — only lock once session is finalized
          const disabled = isSessionLocked;

          const value = isSessionLocked
            ? prevGrade?.submitted_payload?.raw_text ?? ""
            : drafts[q.id]?.raw_text ?? "";
          const accepted = q.answer_key?.accepted_answers ?? [];

          return (
            <Card
              key={q.id}
              id={`ex-q-${q.id}`}
              className={cn(
                "scroll-mt-36 p-4 sm:p-5",
                isCorrectFromPrev &&
                  "border-status-success-border bg-status-success-bg/30",
                isWrongAfterAtt1 && "border-status-error-border"
              )}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    Câu {q.question_number}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    ({q.points}đ)
                  </span>
                  {isCorrectFromPrev && (
                    <Badge variant="success" className="py-0 text-[11px]">
                      <CheckCircle2 className="h-3 w-3" />
                      Đúng
                    </Badge>
                  )}
                  {isWrongAfterAtt1 && (
                    <Badge variant="error" className="py-0 text-[11px]">
                      <XCircle className="h-3 w-3" />
                      Sai · Nhập lại ở Lần 2
                    </Badge>
                  )}
                  {isSessionLocked && prevGrade && !isCorrectFromPrev && (
                    <Badge variant="error" className="py-0 text-[11px]">
                      Chưa đúng (0/{q.points}đ)
                    </Badge>
                  )}
                </div>

                <p className="text-[15px] font-medium text-ink-primary">
                  <MathText text={q.prompt_en} />
                </p>
                {q.prompt_vi && (
                  <p className="text-sm text-ink-secondary">
                    <MathText text={q.prompt_vi} />
                  </p>
                )}
              </div>

              <div className="mt-4 space-y-2">
                <input
                  type="text"
                  value={value}
                  disabled={disabled}
                  onChange={(e) => onChangeText(q.id, e.target.value)}
                  placeholder={
                    q.question_payload.input_placeholder ??
                    "Nhập đáp án ngắn..."
                  }
                  className={cn(
                    "h-11 w-full rounded-xl border px-3.5 font-mono text-base transition-all sm:text-sm",
                    "placeholder:font-sans placeholder:text-ink-disabled",
                    !disabled &&
                      "border-line bg-surface text-ink-primary hover:border-line-strong focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25",
                    isCorrectFromPrev &&
                      "border-status-success-border bg-status-success-bg text-status-success-text",
                    isWrongAfterAtt1 &&
                      "border-status-error-border bg-surface text-ink-primary",
                    disabled &&
                      !isCorrectFromPrev &&
                      "cursor-not-allowed border-line bg-surface-subtle text-ink-disabled"
                  )}
                />

                {!disabled && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] text-ink-muted">
                      Ký hiệu nhanh:
                    </span>
                    {MATH_SYMBOLS.map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => onChangeText(q.id, value + sym)}
                        className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-line bg-surface-subtle px-2.5 font-mono text-sm text-ink-secondary transition-colors hover:border-line-strong hover:bg-surface hover:text-ink-primary active:bg-primary-soft sm:min-h-[28px] sm:min-w-[28px] sm:px-2 sm:text-xs"
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {isSessionLocked && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-status-info-border bg-status-info-bg px-3.5 py-3 text-xs text-status-info-text">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="space-y-0.5">
                    <p>
                      <span className="font-semibold">Đáp án chuẩn:</span>{" "}
                      <span className="rounded bg-surface/80 px-1.5 py-0.5 font-mono font-semibold text-ink-primary">
                        {accepted.join(" / ")}
                      </span>
                    </p>
                    {q.explanation_vi && (
                      <p className="text-status-info-text/90">
                        <span className="font-medium">Giải thích:</span>{" "}
                        <MathText text={q.explanation_vi} />
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </section>
  );
}
