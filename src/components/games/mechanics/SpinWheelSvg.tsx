"use client";

import * as React from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { gameSound } from "@/lib/audio/game-sound";

interface SpinWheelSvgProps {
  mode: "cube" | "trig";
  remainingIndices: number[];
  totalSlices: number;
  onSpinResult: (questionIndex: number) => void;
  disabled?: boolean;
}

/**
 * Exact 4 topics mapped to each of the 8 questions in Game 11 (Trigonometry Wheel):
 * Q1 Vocabulary | Q2–Q4 Choose formula | Q5–Q6 Calculate | Q7 Identify sides | Q8 Calculate
 */
const TRIG_LABELS = [
  "Vocabulary",
  "Choose formula",
  "Choose formula",
  "Choose formula",
  "Calculate",
  "Calculate",
  "Identify sides",
  "Calculate",
];

const SLICE_FILLS = [
  "#EFF6FF",
  "#F5F3FF",
  "#ECFDF5",
  "#FFFBEB",
  "#EFF6FF",
  "#F5F3FF",
  "#ECFDF5",
  "#FFFBEB",
];

export function SpinWheelSvg({
  mode,
  remainingIndices,
  totalSlices,
  onSpinResult,
  disabled = false,
}: SpinWheelSvgProps) {
  const [rotation, setRotation] = React.useState(0);
  const [spinning, setSpinning] = React.useState(false);

  const sliceAngle = 360 / totalSlices;

  const handleSpin = () => {
    if (spinning || disabled || remainingIndices.length === 0) return;

    // Pick strictly from remainingIndices -> ZERO duplicate questions in a play session
    const picked =
      remainingIndices[Math.floor(Math.random() * remainingIndices.length)];

    const targetSliceCenter = (picked + 0.5) * sliceAngle;
    const extraTurns = 4 * 360;
    const normalizedCurrent = rotation % 360;
    const neededOffset =
      (360 - targetSliceCenter - normalizedCurrent + 360) % 360;
    const nextRotation = rotation + extraTurns + neededOffset;

    setSpinning(true);
    setRotation(nextRotation);
    gameSound.playWheelSpin(1220);

    window.setTimeout(() => {
      setSpinning(false);
      onSpinResult(picked);
    }, 1250);
  };

  const cx = 150;
  const cy = 150;
  const r = 132;

  const polarToCartesian = (angleDeg: number) => {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };

  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-line bg-surface-subtle/60 p-5">
      <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-ink-secondary">
          {mode === "cube"
            ? "Vòng quay 8 ô Căn bậc ba (mỗi câu chỉ xuất hiện 1 lần)"
            : "Vòng quay 4 chủ đề: Vocabulary · Identify sides · Choose formula · Calculate"}
        </span>
        <span className="font-mono font-semibold text-primary">
          Còn {remainingIndices.length}/{totalSlices} ô
        </span>
      </div>

      <div className="relative flex items-center justify-center">
        {/* Top Pointer */}
        <div className="absolute -top-2 z-10 h-0 w-0 border-x-[10px] border-t-[18px] border-x-transparent border-t-primary" />

        <svg
          viewBox="0 0 300 300"
          className="h-60 w-60 sm:h-64 sm:w-64"
          style={{
            transform: `rotate(${rotation}deg)`,
            transition: spinning
              ? "transform 1.2s cubic-bezier(0.18, 0.88, 0.22, 1)"
              : "none",
          }}
        >
          {Array.from({ length: totalSlices }).map((_, i) => {
            const start = polarToCartesian(i * sliceAngle);
            const end = polarToCartesian((i + 1) * sliceAngle);
            const d = `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 0 1 ${end.x} ${end.y} Z`;
            const isRemaining = remainingIndices.includes(i);
            const midAngle = (i + 0.5) * sliceAngle;
            const textRad = ((midAngle - 90) * Math.PI) / 180;
            const tx = cx + r * 0.64 * Math.cos(textRad);
            const ty = cy + r * 0.64 * Math.sin(textRad);
            const label =
              mode === "trig"
                ? TRIG_LABELS[i % TRIG_LABELS.length]
                : `Ô ${i + 1}`;

            return (
              <g key={i}>
                <path
                  d={d}
                  fill={
                    isRemaining ? SLICE_FILLS[i % SLICE_FILLS.length] : "#E2E8F0"
                  }
                  stroke="#CBD5E1"
                  strokeWidth={1.5}
                />
                <text
                  x={tx}
                  y={ty}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={mode === "trig" ? 9 : 12}
                  fontWeight="700"
                  fill={isRemaining ? "#1E293B" : "#94A3B8"}
                  transform={`rotate(${midAngle}, ${tx}, ${ty})`}
                >
                  {isRemaining ? label : "✓"}
                </text>
              </g>
            );
          })}
          <circle
            cx={cx}
            cy={cy}
            r={24}
            fill="#FFFFFF"
            stroke="#2563EB"
            strokeWidth={2.5}
          />
          <text
            x={cx}
            y={cy + 4}
            textAnchor="middle"
            fontSize={11}
            fontWeight="700"
            fill="#2563EB"
          >
            SPIN
          </text>
        </svg>
      </div>

      <Button
        type="button"
        size="md"
        disabled={spinning || disabled || remainingIndices.length === 0}
        onClick={handleSpin}
      >
        <RotateCw className={`h-4 w-4 ${spinning ? "animate-spin" : ""}`} />
        {spinning ? "Đang quay vòng..." : "Quay vòng chọn thử thách"}
      </Button>
    </div>
  );
}

/**
 * Dynamic Isometric Cube SVG for Game 10 (Cube Root Challenge):
 * Adapts volume V and edge length a labels to the active question (Q1–Q8).
 */
const CUBE_QUESTION_META: Record<
  number,
  { topLabel: string; edgeLabel: string; caption: string; isNegative?: boolean }
> = {
  1: { topLabel: "V = 8", edgeLabel: "a = ?", caption: "Khối lập phương thể tích V = 8 → cạnh a = ∛8" },
  2: { topLabel: "V = 27", edgeLabel: "a = ?", caption: "Khối lập phương thể tích V = 27 → cạnh a = ∛27" },
  3: { topLabel: "a³ = −8", edgeLabel: "a = ?", caption: "Lập phương của số âm: tìm a biết a³ = −8", isNegative: true },
  4: { topLabel: "V = 64", edgeLabel: "a = ?", caption: "Khối lập phương thể tích V = 64 → cạnh a = ∛64" },
  5: { topLabel: "V = ?", edgeLabel: "a = 5", caption: "Khối lập phương có cạnh a = 5 → thể tích V = 5³" },
  6: { topLabel: "a³ = −27", edgeLabel: "a = ?", caption: "Lập phương của số âm: tìm a biết a³ = −27", isNegative: true },
  7: { topLabel: "V = 1000", edgeLabel: "a = ?", caption: "Khối lập phương thể tích V = 1000 → cạnh a = ∛1000" },
  8: { topLabel: "∛(−x)", edgeLabel: "x ∈ ℝ", caption: "Khối lập phương & tính chất căn bậc ba của số âm trong ℝ", isNegative: true },
};

export function CubeIllustrationSvg({
  questionNumber = 1,
}: {
  questionNumber?: number;
}) {
  const meta = CUBE_QUESTION_META[questionNumber] ?? CUBE_QUESTION_META[1];
  const strokeColor = meta.isNegative ? "#0D9488" : "#2563EB";
  const topFill = meta.isNegative ? "#F0FDFA" : "#EFF6FF";

  return (
    <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 px-4 py-3">
      <span className="mb-1 text-xs font-medium text-ink-secondary">
        {meta.caption}
      </span>
      <svg
        viewBox="0 0 220 116"
        className="h-28 w-48"
        aria-label="Hình khối lập phương minh họa căn bậc ba"
      >
        {/* Top face */}
        <polygon
          points="110,14 166,38 110,62 54,38"
          fill={topFill}
          stroke={strokeColor}
          strokeWidth={1.8}
        />
        {/* Left face */}
        <polygon
          points="54,38 110,62 110,104 54,80"
          fill="#FFFFFF"
          stroke={strokeColor}
          strokeWidth={1.8}
        />
        {/* Right face */}
        <polygon
          points="166,38 110,62 110,104 166,80"
          fill="#F1F5F9"
          stroke={strokeColor}
          strokeWidth={1.8}
        />
        <text
          x="110"
          y="42"
          textAnchor="middle"
          fontSize="11.5"
          fontFamily="monospace"
          fontWeight="700"
          fill="#1E293B"
        >
          {meta.topLabel}
        </text>
        <text
          x="176"
          y="64"
          fontSize="11.5"
          fontFamily="monospace"
          fontWeight="700"
          fill={strokeColor}
        >
          {meta.edgeLabel}
        </text>
      </svg>
    </div>
  );
}
