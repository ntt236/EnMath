"use client";

import * as React from "react";
import { CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { gameSound } from "@/lib/audio/game-sound";
import { cn } from "@/lib/utils";

type SideKey = "hypotenuse" | "opposite" | "adjacent";

interface SideTerm {
  key: SideKey;
  en: string;
  vi: string;
}

const SIDE_TERMS: SideTerm[] = [
  { key: "hypotenuse", en: "Hypotenuse", vi: "Cạnh huyền" },
  { key: "opposite", en: "Opposite", vi: "Cạnh đối góc α" },
  { key: "adjacent", en: "Adjacent", vi: "Cạnh kề góc α" },
];

interface TrigSideMatchWarmupProps {
  onComplete: () => void;
}

/**
 * Interactive side-matching activity required by Game 11 (Trigonometry Wheel):
 * "Yêu cầu vẽ tam giác vuông chính xác, có ký hiệu góc α, cạnh đối, cạnh kề và cạnh huyền.
 *  Có phần ghép từ vựng tiếng Anh với vị trí cạnh."
 */
export function TrigSideMatchWarmup({ onComplete }: TrigSideMatchWarmupProps) {
  const [selectedTerm, setSelectedTerm] = React.useState<SideKey | null>("hypotenuse");
  const [matched, setMatched] = React.useState<Record<SideKey, boolean>>({
    hypotenuse: false,
    opposite: false,
    adjacent: false,
  });
  const [wrongMsg, setWrongMsg] = React.useState<string | null>(null);

  const allMatched = matched.hypotenuse && matched.opposite && matched.adjacent;

  const handleAssignSlot = (slot: SideKey) => {
    if (!selectedTerm || matched[slot]) return;
    if (selectedTerm === slot) {
      gameSound.playMatch();
      const next = { ...matched, [slot]: true };
      setMatched(next);
      setWrongMsg(null);
      const nextUnmatched = SIDE_TERMS.find((t) => !next[t.key]);
      setSelectedTerm(nextUnmatched?.key ?? null);
    } else {
      gameSound.playWrong();
      const term = SIDE_TERMS.find((t) => t.key === selectedTerm);
      setWrongMsg(
        `Chưa đúng vị trí của ${term?.en} (${term?.vi})! Hãy quan sát góc vuông và góc nhọn α trên hình.`
      );
    }
  };

  return (
    <div className="space-y-4 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <div>
        <h3 className="text-sm font-semibold text-ink-primary">
          Khởi động: Ghép từ vựng tiếng Anh với đúng vị trí 3 cạnh tam giác vuông
        </h3>
        <p className="text-xs text-ink-muted">
          Chọn một thuật ngữ bên dưới rồi bấm vào ô vị trí cạnh tương ứng trên hình tam giác vuông
        </p>
      </div>

      {/* Term chips */}
      {!allMatched && (
        <div className="flex flex-wrap gap-2">
          {SIDE_TERMS.map((t) => {
            const isDone = matched[t.key];
            const isSel = selectedTerm === t.key;
            return (
              <button
                key={t.key}
                type="button"
                disabled={isDone}
                onClick={() => setSelectedTerm(t.key)}
                className={cn(
                  "rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all",
                  isDone
                    ? "border-status-success-border bg-status-success-bg text-status-success-text"
                    : isSel
                      ? "border-[1.5px] border-line-active bg-primary-soft text-primary"
                      : "border-line bg-surface-subtle text-ink-primary hover:border-line-strong"
                )}
              >
                {t.en} <span className="font-normal text-ink-muted">({t.vi})</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Interactive Right Triangle Diagram with clickable side slots */}
      <div className="relative flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <svg viewBox="0 0 380 210" className="h-52 w-full max-w-md">
          {/* Right Triangle */}
          <polygon
            points="110,34 110,164 310,164"
            fill="#FFFFFF"
            stroke="#2563EB"
            strokeWidth={2.4}
          />
          {/* Right angle square */}
          <rect
            x="110"
            y="148"
            width="16"
            height="16"
            fill="none"
            stroke="#475569"
            strokeWidth={1.8}
          />
          {/* Angle α arc */}
          <path
            d="M 268 164 A 42 42 0 0 1 275 142"
            fill="none"
            stroke="#0D9488"
            strokeWidth={2.2}
          />
          <text x="252" y="155" fontSize="15" fontWeight="700" fill="#0D9488">
            α
          </text>

          {/* Slot 1: Opposite (Left vertical side) */}
          <g
            className="cursor-pointer"
            onClick={() => handleAssignSlot("opposite")}
          >
            <rect
              x="6"
              y="82"
              width="94"
              height="36"
              rx="8"
              fill={matched.opposite ? "#ECFDF5" : "#EFF6FF"}
              stroke={matched.opposite ? "#059669" : "#2563EB"}
              strokeWidth={1.6}
              strokeDasharray={matched.opposite ? undefined : "4 3"}
            />
            <text
              x="53"
              y="98"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={matched.opposite ? "#065F46" : "#1D4ED8"}
            >
              {matched.opposite ? "Opposite ✓" : "Vị trí 1 (?)"}
            </text>
            <text
              x="53"
              y="111"
              textAnchor="middle"
              fontSize="9.5"
              fill={matched.opposite ? "#065F46" : "#64748B"}
            >
              {matched.opposite ? "Cạnh đối" : "Bấm để gán"}
            </text>
          </g>

          {/* Slot 2: Hypotenuse (Slanted longest side) */}
          <g
            className="cursor-pointer"
            onClick={() => handleAssignSlot("hypotenuse")}
          >
            <rect
              x="218"
              y="46"
              width="116"
              height="36"
              rx="8"
              fill={matched.hypotenuse ? "#ECFDF5" : "#EFF6FF"}
              stroke={matched.hypotenuse ? "#059669" : "#2563EB"}
              strokeWidth={1.6}
              strokeDasharray={matched.hypotenuse ? undefined : "4 3"}
            />
            <text
              x="276"
              y="62"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={matched.hypotenuse ? "#065F46" : "#1D4ED8"}
            >
              {matched.hypotenuse ? "Hypotenuse ✓" : "Vị trí 2 (?)"}
            </text>
            <text
              x="276"
              y="75"
              textAnchor="middle"
              fontSize="9.5"
              fill={matched.hypotenuse ? "#065F46" : "#64748B"}
            >
              {matched.hypotenuse ? "Cạnh huyền" : "Cạnh dài nhất"}
            </text>
          </g>

          {/* Slot 3: Adjacent (Bottom horizontal side) */}
          <g
            className="cursor-pointer"
            onClick={() => handleAssignSlot("adjacent")}
          >
            <rect
              x="152"
              y="172"
              width="114"
              height="34"
              rx="8"
              fill={matched.adjacent ? "#ECFDF5" : "#EFF6FF"}
              stroke={matched.adjacent ? "#059669" : "#2563EB"}
              strokeWidth={1.6}
              strokeDasharray={matched.adjacent ? undefined : "4 3"}
            />
            <text
              x="209"
              y="188"
              textAnchor="middle"
              fontSize="11"
              fontWeight="700"
              fill={matched.adjacent ? "#065F46" : "#1D4ED8"}
            >
              {matched.adjacent ? "Adjacent ✓" : "Vị trí 3 (?)"}
            </text>
            <text
              x="209"
              y="200"
              textAnchor="middle"
              fontSize="9.5"
              fill={matched.adjacent ? "#065F46" : "#64748B"}
            >
              {matched.adjacent ? "Cạnh kề" : "Kề góc α"}
            </text>
          </g>
        </svg>
      </div>

      {wrongMsg && (
        <p className="rounded-xl border border-status-error-border bg-status-error-bg px-3.5 py-2 text-xs text-status-error-text">
          {wrongMsg}
        </p>
      )}

      {allMatched && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-status-success-border bg-status-success-bg px-4 py-3 text-xs text-status-success-text">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <CheckCircle2 className="h-4 w-4" />
            Tuyệt vời! Em đã nhận diện đúng cả 3 cạnh của tam giác vuông.
          </span>
          <Button type="button" size="sm" onClick={onComplete}>
            <Sparkles className="h-3.5 w-3.5" />
            Vào Vòng quay Lượng giác →
          </Button>
        </div>
      )}
    </div>
  );
}
