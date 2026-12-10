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

interface MultipleChoicePartProps {
  questions: ExerciseQuestionClient[];
  drafts: Record<string, DraftAnswerState>;
  graded: Record<string, GradedAnswerRecord>;
  isSessionLocked: boolean;
  attemptsUsed: number;
  onSelect: (questionId: string, optionKey: string) => void;
}

export function MultipleChoicePart({
  questions,
  drafts,
  graded,
  isSessionLocked,
  attemptsUsed,
  onSelect,
}: MultipleChoicePartProps) {
  if (questions.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-ink-primary">
            I. Trắc nghiệm nhiều lựa chọn · Multiple Choice
          </h3>
          <p className="text-xs text-ink-muted">
            Chọn 1 đáp án đúng nhất cho mỗi câu hỏi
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
            attemptsUsed === 1 && !isSessionLocked && prevGrade?.is_correct === false;
          // Do NOT lock correct answers after Attempt 1 — only lock once session is finalized
          const disabled = isSessionLocked;

          const prevSelectedKey = isSessionLocked
            ? prevGrade?.submitted_payload?.selected_key ?? ""
            : "";
          const selectedKey = isSessionLocked
            ? prevSelectedKey
            : drafts[q.id]?.selected_key ?? "";
          const correctKey = q.answer_key?.correct_key;

          return (
            <Card
              key={q.id}
              id={`ex-q-${q.id}`}
              className={cn(
                "scroll-mt-36 p-4 transition-colors sm:p-5",
                isCorrectFromPrev && "border-status-success-border bg-status-success-bg/30",
                isWrongAfterAtt1 && "border-status-error-border"
              )}
            >
              <div className="flex items-start justify-between gap-3">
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
                        Sai · Chọn lại ở Lần 2
                      </Badge>
                    )}
                    {isSessionLocked && prevGrade && !isCorrectFromPrev && (
                      <Badge variant="error" className="py-0 text-[11px]">
                        <XCircle className="h-3 w-3" />
                        Chưa đúng ({prevGrade.score_awarded}/{q.points}đ)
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
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {(q.question_payload.options ?? []).map((opt) => {
                  const isSelected = selectedKey === opt.key;
                  const isOfficialRight =
                    isSessionLocked && correctKey === opt.key;
                  const isKeptCorrectAtt1 =
                    isSessionLocked &&
                    isCorrectFromPrev &&
                    isSelected;
                  const isWrongSelected =
                    isSessionLocked &&
                    isSelected &&
                    prevGrade?.is_correct === false &&
                    correctKey !== opt.key;

                  return (
                    <button
                      key={opt.key}
                      type="button"
                      disabled={disabled}
                      onClick={() => onSelect(q.id, opt.key)}
                      className={cn(
                        "flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition-all",
                        "focus-visible:outline-none focus-visible:shadow-focus",
                        !disabled &&
                          !isSelected &&
                          "border-line bg-surface hover:border-line-strong hover:bg-surface-hover/50",
                        isSelected &&
                          !isKeptCorrectAtt1 &&
                          !isWrongSelected &&
                          !isOfficialRight &&
                          "border-[1.5px] border-line-active bg-primary-soft text-ink-primary",
                        (isOfficialRight || isKeptCorrectAtt1) &&
                          "border-status-success-border bg-status-success-bg text-status-success-text",
                        isWrongSelected &&
                          "border-status-error-border bg-status-error-bg text-status-error-text",
                        disabled &&
                          !isSelected &&
                          !isOfficialRight &&
                          "cursor-not-allowed border-line bg-surface-subtle/40 text-ink-disabled"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-xs font-semibold",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-line bg-surface-subtle text-ink-secondary",
                          (isOfficialRight || isKeptCorrectAtt1) &&
                            "border-status-success-text bg-status-success-text text-white",
                          isWrongSelected &&
                            "border-status-error-text bg-status-error-text text-white"
                        )}
                      >
                        {opt.key}
                      </span>
                      <span className="flex-1 leading-snug">
                        <MathText text={opt.text} />
                      </span>
                      {(isOfficialRight || isKeptCorrectAtt1) && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success-text" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Official Explanation unlocked immediately when all objective questions are correct, or after Attempt 2 */}
              {isSessionLocked && (q.explanation_vi || correctKey) && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-status-info-border bg-status-info-bg px-3.5 py-3 text-xs text-status-info-text">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <div>
                    <span className="font-semibold">
                      Đáp án đúng: {correctKey}.
                    </span>{" "}
                    {q.explanation_vi && <MathText text={q.explanation_vi} />}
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
