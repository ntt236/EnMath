"use client";

import * as React from "react";
import { BookOpen, CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { MathText } from "@/components/math/MathText";
import { gameSound } from "@/lib/audio/game-sound";
import { cn } from "@/lib/utils";

interface ClassifyItem {
  id: string;
  label: string;
  group: "simplified" | "unsimplified";
}

const ITEMS: ClassifyItem[] = [
  { id: "i1", label: "√50", group: "unsimplified" },
  { id: "i2", label: "5√2", group: "simplified" },
  { id: "i3", label: "√12", group: "unsimplified" },
  { id: "i4", label: "2√3", group: "simplified" },
  { id: "i5", label: "√75", group: "unsimplified" },
  { id: "i6", label: "5√3", group: "simplified" },
];

interface DragClassifyWarmupProps {
  onComplete: () => void;
}

export function DragClassifyWarmup({ onComplete }: DragClassifyWarmupProps) {
  const [placed, setPlaced] = React.useState<
    Record<string, "simplified" | "unsimplified">
  >({});
  const [selectedId, setSelectedId] = React.useState<string | null>(ITEMS[0].id);
  const [wrongMsg, setWrongMsg] = React.useState<string | null>(null);

  const remaining = ITEMS.filter((it) => !placed[it.id]);
  const allDone = remaining.length === 0;

  const assignToGroup = (
    itemId: string,
    targetGroup: "simplified" | "unsimplified"
  ) => {
    const item = ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    if (item.group === targetGroup) {
      gameSound.playMatch();
      const next = { ...placed, [itemId]: targetGroup };
      setPlaced(next);
      setWrongMsg(null);
      const nextRem = ITEMS.find((i) => !next[i.id]);
      setSelectedId(nextRem?.id ?? null);
    } else {
      gameSound.playWrong();
      setWrongMsg(
        targetGroup === "simplified"
          ? `${item.label} vẫn còn chứa thừa số chính phương trong dấu căn — chưa rút gọn tối giản!`
          : `${item.label} đã đưa hết thừa số chính phương ra ngoài dấu căn rồi!`
      );
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div>
        <h3 className="text-sm font-semibold text-ink-primary">
          Vòng 1: Kéo thả phân loại biểu thức Đã rút gọn &amp; Chưa rút gọn
        </h3>
        <p className="text-xs text-ink-muted">
          Kéo (hoặc bấm chọn) từng biểu thức vào đúng nhóm bên dưới để mở khóa 8 câu thử thách
        </p>
      </div>

      {/* Formula quick note required by docx */}
      <div className="grid grid-cols-1 gap-2.5 rounded-xl border border-status-info-border bg-status-info-bg/70 p-3 text-xs text-status-info-text sm:grid-cols-2">
        <div className="flex items-start gap-2">
          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <strong>Đưa thừa số ra ngoài dấu căn:</strong>{" "}
            <MathText text="$\sqrt{a^2 b} = a\sqrt{b}$ ($a \ge 0, b \ge 0$)" />
          </span>
        </div>
        <div className="flex items-start gap-2">
          <BookOpen className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <strong>Thu gọn căn thức đồng dạng:</strong>{" "}
            <MathText text="$m\sqrt{a} + n\sqrt{a} = (m + n)\sqrt{a}$" />
          </span>
        </div>
      </div>

      {/* Unplaced chips */}
      {!allDone && (
        <div className="flex flex-wrap gap-2">
          {remaining.map((it) => (
            <button
              key={it.id}
              type="button"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", it.id);
                setSelectedId(it.id);
              }}
              onClick={() => setSelectedId(it.id)}
              className={cn(
                "cursor-grab rounded-xl border px-3.5 py-2 font-mono text-sm font-semibold transition-all active:cursor-grabbing",
                selectedId === it.id
                  ? "border-[1.5px] border-line-active bg-primary-soft text-primary"
                  : "border-line bg-surface-subtle text-ink-primary hover:border-line-strong"
              )}
            >
              {it.label}
            </button>
          ))}
        </div>
      )}

      {/* Two Buckets */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(
          [
            {
              key: "simplified",
              title: "Đã rút gọn (Simplified)",
              hint: "Không còn thừa số chính phương trong dấu căn",
            },
            {
              key: "unsimplified",
              title: "Chưa rút gọn (Not simplified)",
              hint: "Có thể đưa thừa số ra ngoài dấu căn",
            },
          ] as const
        ).map((bucket) => {
          const itemsInBucket = ITEMS.filter((i) => placed[i.id] === bucket.key);
          return (
            <div
              key={bucket.key}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData("text/plain") || selectedId;
                if (id) assignToGroup(id, bucket.key);
              }}
              onClick={() => {
                if (selectedId) assignToGroup(selectedId, bucket.key);
              }}
              className="min-h-[112px] cursor-pointer rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 p-3.5 transition-colors hover:border-primary hover:bg-primary-soft/30"
            >
              <p className="text-xs font-semibold text-ink-primary">
                {bucket.title}
              </p>
              <p className="text-[11px] text-ink-muted">{bucket.hint}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {itemsInBucket.map((it) => (
                  <span
                    key={it.id}
                    className="rounded-lg border border-status-success-border bg-status-success-bg px-2.5 py-1 font-mono text-xs font-semibold text-status-success-text"
                  >
                    {it.label}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {wrongMsg && (
        <p className="rounded-xl border border-status-error-border bg-status-error-bg px-3.5 py-2 text-xs text-status-error-text">
          {wrongMsg}
        </p>
      )}

      {allDone && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-success-border bg-status-success-bg px-4 py-3 text-xs text-status-success-text">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            Hoàn thành phân loại! Sẵn sàng chinh phục 8 câu rút gọn căn thức.
          </span>
          <Button type="button" size="sm" onClick={onComplete}>
            <Sparkles className="h-3.5 w-3.5" />
            Vào 8 thử thách →
          </Button>
        </div>
      )}
    </div>
  );
}
