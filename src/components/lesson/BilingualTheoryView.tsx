"use client";

import * as React from "react";
import Image from "next/image";
import {
  ArrowRight,
  BookOpenCheck,
  Info,
  Lightbulb,
  MessageSquareQuote,
  Target,
  Volume2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { MathText } from "@/components/math/MathText";
import { speakEnglish } from "@/lib/speech/tts";

export interface TheoryUnitClient {
  title_en: string;
  title_vi: string;
  math_objective_vi: string;
  english_objective_vi: string;
  theory_content: {
    key_ideas_en?: string;
    key_ideas_vi?: string;
    note_vi?: string;
    tables?: Array<{ headers: string[]; rows: string[][] }>;
    images?: Array<{ url: string; caption_vi?: string; caption_en?: string }>;
    speaking_frames?: string[];
    worked_example?: {
      prompt_en?: string;
      prompt_vi?: string;
      solution_vi?: string;
      sentence_frame_en?: string;
    };
  };
}

interface BilingualTheoryViewProps {
  unit: TheoryUnitClient;
  onGoToExercises?: () => void;
}

export function BilingualTheoryView({
  unit,
  onGoToExercises,
}: BilingualTheoryViewProps) {
  const { theory_content: theory } = unit;
  const enParagraphs = (theory.key_ideas_en ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const viParagraphs = (theory.key_ideas_vi ?? "")
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <article className="mx-auto max-w-3xl space-y-6">
      {/* Learning Objectives */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <Target className="h-4 w-4" />
            Mục tiêu Toán học
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-primary">
            <MathText text={unit.math_objective_vi} />
          </p>
        </div>

        <div className="rounded-card border border-line bg-surface p-4 shadow-card">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent-teal">
            <BookOpenCheck className="h-4 w-4" />
            Mục tiêu Tiếng Anh
          </div>
          <p className="mt-2 text-sm leading-relaxed text-ink-primary">
            <MathText text={unit.english_objective_vi} />
          </p>
        </div>
      </div>

      {/* Main Bilingual Key Ideas */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line bg-surface-subtle/60 px-4 py-3.5 sm:px-6">
          <div>
            <h2 className="text-sm font-semibold text-ink-primary">
              Lí thuyết trọng tâm · Key Ideas
            </h2>
            <p className="text-xs text-ink-muted">
              Đọc song ngữ Anh – Việt để ghi nhớ cách diễn đạt Toán học
            </p>
          </div>
          {enParagraphs.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => speakEnglish(enParagraphs.join(" "), { accent: "en-GB", rate: 0.9 })}
            >
              <Volume2 className="h-3.5 w-3.5 text-primary" />
              Nghe bản EN
            </Button>
          )}
        </div>

        <div className="space-y-4 p-4 sm:space-y-5 sm:p-6">
          {/* Pair English and Vietnamese paragraphs cleanly */}
          {Math.max(enParagraphs.length, viParagraphs.length) > 0 && (
            <div className="space-y-4">
              {Array.from({
                length: Math.max(enParagraphs.length, viParagraphs.length),
              }).map((_, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-line bg-canvas/70 p-4"
                >
                  {enParagraphs[idx] && (
                    <p className="text-[15px] font-medium leading-relaxed text-ink-primary">
                      <MathText text={enParagraphs[idx]} />
                    </p>
                  )}
                  {viParagraphs[idx] && (
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      <MathText text={viParagraphs[idx]} />
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Reference Tables (e.g. exact trig ratios 30/45/60) */}
          {theory.tables && theory.tables.length > 0 && (
            <div className="space-y-4">
              {theory.tables.map((tbl, tIdx) => (
                <div
                  key={tIdx}
                  className="overflow-x-auto rounded-xl border border-line"
                >
                  <table className="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-line bg-surface-subtle">
                        {tbl.headers.map((h, hIdx) => (
                          <th
                            key={hIdx}
                            className="px-4 py-2.5 text-xs font-semibold text-ink-primary"
                          >
                            <MathText text={h} />
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line bg-surface">
                      {tbl.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-surface-hover/50">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-4 py-2.5 font-mono text-sm text-ink-primary"
                            >
                              <MathText text={cell} />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}

          {/* Embedded Geometry Diagrams */}
          {theory.images && theory.images.length > 0 && (
            <div className="space-y-3">
              {theory.images.map((img, iIdx) => (
                <figure
                  key={iIdx}
                  className="flex flex-col items-center rounded-xl border border-line bg-surface p-4"
                >
                  <div className="relative h-52 w-full max-w-md">
                    <Image
                      src={img.url}
                      alt={img.caption_vi ?? "Hình minh họa"}
                      fill
                      sizes="(max-width: 768px) 100vw, 448px"
                      className="object-contain"
                    />
                  </div>
                  {(img.caption_vi || img.caption_en) && (
                    <figcaption className="mt-2 text-center text-xs text-ink-muted">
                      {img.caption_vi}
                      {img.caption_en ? ` · ${img.caption_en}` : ""}
                    </figcaption>
                  )}
                </figure>
              ))}
            </div>
          )}

          {/* Important Note */}
          {theory.note_vi && (
            <div className="flex items-start gap-3 rounded-xl border border-status-info-border bg-status-info-bg p-4 text-sm text-status-info-text">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide">
                  Lưu ý quan trọng
                </p>
                <p className="mt-1 leading-relaxed">
                  <MathText text={theory.note_vi} />
                </p>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Worked Example */}
      {theory.worked_example &&
        (theory.worked_example.prompt_en ||
          theory.worked_example.prompt_vi) && (
          <Card className="overflow-hidden">
            <div className="flex items-center gap-2 border-b border-line bg-surface-subtle/60 px-4 py-3.5 sm:px-6">
              <Lightbulb className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-ink-primary">
                Ví dụ mẫu · Worked Example
              </h3>
            </div>
            <div className="space-y-4 p-4 sm:p-6">
              <div className="space-y-1.5">
                {theory.worked_example.prompt_en && (
                  <p className="text-[15px] font-medium text-ink-primary">
                    <MathText text={theory.worked_example.prompt_en} />
                  </p>
                )}
                {theory.worked_example.prompt_vi && (
                  <p className="text-sm text-ink-secondary">
                    <MathText text={theory.worked_example.prompt_vi} />
                  </p>
                )}
              </div>

              {theory.worked_example.solution_vi && (
                <div className="rounded-xl border border-line bg-surface-subtle/60 p-4">
                  <span className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                    Cách làm
                  </span>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-primary">
                    <MathText text={theory.worked_example.solution_vi} />
                  </p>
                </div>
              )}

              {theory.worked_example.sentence_frame_en && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-primary/20 bg-primary-soft px-4 py-3">
                  <div>
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                      Mẫu câu tiếng Anh (Sentence Frame)
                    </span>
                    <p className="mt-0.5 text-sm font-medium text-ink-primary">
                      “{theory.worked_example.sentence_frame_en}”
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      speakEnglish(
                        theory.worked_example?.sentence_frame_en ?? "",
                        { accent: "en-GB", rate: 0.9 }
                      )
                    }
                  >
                    <Volume2 className="h-3.5 w-3.5 text-primary" />
                    Nghe mẫu câu
                  </Button>
                </div>
              )}
            </div>
          </Card>
        )}

      {/* Speaking Frames (Chapter 3+) */}
      {theory.speaking_frames && theory.speaking_frames.length > 0 && (
        <Card className="p-4 sm:p-6">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
            <MessageSquareQuote className="h-4 w-4 text-accent-teal" />
            Mẫu câu luyện nói · Speaking Frames
          </div>
          <div className="mt-3 space-y-2.5">
            {theory.speaking_frames.map((frame, idx) => {
              const enOnly = frame.split("/")[0]?.trim() ?? frame;
              return (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm"
                >
                  <span className="text-ink-primary">{frame}</span>
                  <button
                    type="button"
                    onClick={() =>
                      speakEnglish(enOnly.replace(/…/g, "blank"), {
                        accent: "en-GB",
                        rate: 0.9,
                      })
                    }
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-primary hover:bg-primary-soft"
                    aria-label="Nghe mẫu câu"
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Optional Quick Jump to Exercises */}
      {onGoToExercises && (
        <div className="flex justify-end pt-2">
          <Button type="button" variant="secondary" size="md" onClick={onGoToExercises}>
            Chuyển sang Bài tập
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      )}
    </article>
  );
}
