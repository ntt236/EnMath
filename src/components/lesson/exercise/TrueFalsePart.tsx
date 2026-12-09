"use client";

import * as React from "react";
import { Check, Info, X } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MathText } from "@/components/math/MathText";
import { cn } from "@/lib/utils";
import type {
  DraftAnswerState,
  ExerciseQuestionClient,
  GradedAnswerRecord,
} from "./types";

interface TrueFalsePartProps {
  questions: ExerciseQuestionClient[];
  drafts: Record<string, DraftAnswerState>;
  graded: Record<string, GradedAnswerRecord>;
  isSessionLocked: boolean;
  attemptsUsed: number;
  onSelectSub: (questionId: string, subKey: string, value: boolean) => void;
}

export function TrueFalsePart({
  questions,
  drafts,
  graded,
  isSessionLocked,
  attemptsUsed,
  onSelectSub,
}: TrueFalsePartProps) {
  if (questions.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-semibold text-ink-primary">
            II. Đúng – sai · True or False
          </h3>
          <p className="text-xs text-ink-muted">
            Chọn Đúng (True) hoặc Sai (False) độc lập cho từng ý a, b, c, d
          </p>
        </div>
        <Badge variant="default">{questions.length} bài (4 ý/bài)</Badge>
      </div>

      <div className="space-y-4">
        {questions.map((q) => {
          const prevGrade = graded[q.id];
          const prevSubs = prevGrade?.submitted_payload?.sub_answers ?? {};
          const prevSubResults = prevGrade?.sub_results ?? {};
          const officialSubs = q.answer_key?.sub_answers ?? {};
          const draftSubs = drafts[q.id]?.sub_answers ?? {};

          const subTotal = (q.question_payload.sub_items ?? []).length;
          const subWrongCount = Object.values(prevSubResults).filter(
            (v) => v === false
          ).length;

          return (
            <Card
              key={q.id}
              id={`ex-q-${q.id}`}
              className="scroll-mt-36 overflow-hidden"
            >
              <div className="border-b border-line bg-surface-subtle/50 p-4 sm:p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    Câu {q.question_number}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    ({q.points}đ — {subTotal} ý)
                  </span>
                  {prevGrade && !isSessionLocked && (
                    <Badge
                      variant={prevGrade.is_correct ? "success" : "error"}
                      className="py-0 text-[11px]"
                    >
                      {prevGrade.is_correct
                        ? "Đúng"
                        : `Sai ${subWrongCount}/${subTotal} ý · Làm lại ở Lần 2`}
                    </Badge>
                  )}
                  {prevGrade && isSessionLocked && (
                    <Badge
                      variant={prevGrade.is_correct ? "success" : "warning"}
                      className="py-0 text-[11px]"
                    >
                      {prevGrade.score_awarded}/{q.points}đ
                    </Badge>
                  )}
                </div>
                <p className="mt-1.5 text-[15px] font-medium text-ink-primary">
                  <MathText text={q.prompt_en} />
                </p>
                {q.prompt_vi && (
                  <p className="mt-0.5 text-sm text-ink-secondary">
                    <MathText text={q.prompt_vi} />
                  </p>
                )}
              </div>

              <div className="divide-y divide-line">
                {(q.question_payload.sub_items ?? []).map((sub) => {
                  const subRightPrev =
                    attemptsUsed >= 1 && prevSubResults[sub.key] === true;
                  const subWrongAfterAtt1 =
                    attemptsUsed === 1 &&
                    !isSessionLocked &&
                    prevSubResults[sub.key] === false;
                  // Do NOT lock correct sub-items after Attempt 1 — only lock once session is finalized
                  const subDisabled = isSessionLocked;

                  const prevVal = isSessionLocked ? prevSubs[sub.key] : undefined;
                  const currentVal = isSessionLocked
                    ? prevVal
                    : draftSubs[sub.key];
                  const changedInAtt2 = false;
                  const officialVal = officialSubs[sub.key];

                  return (
                    <div
                      key={sub.key}
                      className={cn(
                        "flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center",
                        subRightPrev && !changedInAtt2 && "bg-status-success-bg/35",
                        subWrongAfterAtt1 && !changedInAtt2 && "bg-status-error-bg/35"
                      )}
                    >
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-semibold uppercase text-primary">
                            {sub.key})
                          </span>
                          <span className="text-sm font-medium text-ink-primary">
                            <MathText text={sub.text_en} />
                          </span>
                        </div>
                        {sub.text_vi && (
                          <p className="pl-5 text-xs text-ink-secondary">
                            <MathText text={sub.text_vi} />
                          </p>
                        )}
                        {subRightPrev && !changedInAtt2 && (
                          <p className="flex items-center gap-1 pl-5 pt-1 text-[11px] font-medium text-status-success-text">
                            <Check className="h-3 w-3" />
                            Đúng
                          </p>
                        )}
                        {subWrongAfterAtt1 && (
                          <p className="pl-5 pt-1 text-[11px] font-medium text-status-error-text">
                            {changedInAtt2
                              ? "Đã chọn lại cho Lần 2"
                              : "Sai · Hãy chọn lại ở Lần 2"}
                          </p>
                        )}
                        {isSessionLocked && typeof officialVal === "boolean" && (
                          <p className="pl-5 pt-1 text-[11px] font-medium text-status-info-text">
                            Đáp án đúng: {officialVal ? "Đúng (True)" : "Sai (False)"}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-2 pl-5 sm:pl-0">
                        {[
                          { label: "Đúng", val: true, Icon: Check },
                          { label: "Sai", val: false, Icon: X },
                        ].map(({ label, val, Icon }) => {
                          const isSelected = currentVal === val;
                          return (
                            <button
                              key={label}
                              type="button"
                              disabled={subDisabled}
                              onClick={() => onSelectSub(q.id, sub.key, val)}
                              className={cn(
                                "inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-all",
                                !subDisabled &&
                                  !isSelected &&
                                  "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink-primary",
                                isSelected &&
                                  (changedInAtt2 || (!subRightPrev && !subWrongAfterAtt1)) &&
                                  "border-[1.5px] border-line-active bg-primary-soft text-primary",
                                isSelected &&
                                  subRightPrev &&
                                  !changedInAtt2 &&
                                  "border-status-success-border bg-status-success-bg text-status-success-text",
                                isSelected &&
                                  subWrongAfterAtt1 &&
                                  !changedInAtt2 &&
                                  "border-status-error-border bg-status-error-bg text-status-error-text",
                                subDisabled &&
                                  !isSelected &&
                                  "cursor-not-allowed border-line bg-surface-subtle/50 text-ink-disabled"
                              )}
                            >
                              <Icon className="h-3.5 w-3.5" />
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isSessionLocked && q.explanation_vi && (
                <div className="border-t border-status-info-border bg-status-info-bg px-4 py-3 text-xs text-status-info-text">
                  <div className="flex items-start gap-2">
                    <Info className="mt-0.5 h-4 w-4 shrink-0" />
                    <div className="space-y-1">
                      <p className="font-semibold">Giải thích chi tiết:</p>
                      <p className="leading-relaxed">
                        <MathText text={q.explanation_vi} />
                      </p>
                    </div>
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
