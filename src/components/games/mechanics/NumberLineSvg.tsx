"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface NumberLineSpec {
  endpoint: number;
  inclusive: boolean;
  direction: "right" | "left";
  label: string;
}

const QUESTION_SPECS: Record<number, NumberLineSpec> = {
  1: {
    endpoint: 3,
    inclusive: false,
    direction: "right",
    label: "x > 3 (chấm rỗng ○ tại 3, mũi tên sang phải)",
  },
  2: {
    endpoint: 4,
    inclusive: false,
    direction: "left",
    label: "x < 4 (chấm rỗng ○ tại 4, mũi tên sang trái)",
  },
  3: {
    endpoint: 5,
    inclusive: true,
    direction: "left",
    label: "x ≤ 5 (chấm đặc ● tại 5, mũi tên sang trái)",
  },
  4: {
    endpoint: -3,
    inclusive: false,
    direction: "left",
    label: "x < −3 (chấm rỗng ○ tại −3, mũi tên sang trái)",
  },
  6: {
    endpoint: 4,
    inclusive: false,
    direction: "left",
    label: "x < 4 (chấm rỗng ○ tại 4 — số 3 nằm trong vùng nghiệm)",
  },
  7: {
    endpoint: 2,
    inclusive: true,
    direction: "right",
    label: "x ≥ 2 (chấm đặc ● tại 2, mũi tên sang phải)",
  },
  8: {
    endpoint: 3,
    inclusive: true,
    direction: "left",
    label: "x ≤ 3 (chấm đặc ● tại 3, mũi tên sang trái)",
  },
};

interface NumberLineSvgProps {
  questionNumber: number;
  revealed: boolean;
}

/**
 * Interactive Number Line for Game 6 (Number Line Race):
 * - Before answering: students can test placing an open/closed circle & left/right ray on ticks.
 * - After answering: displays the exact solution ray with clear distinction between open ○ & closed ● circle.
 * - Q5: displays inequality symbols legend (<, >, =, ≤).
 */
export function NumberLineSvg({ questionNumber, revealed }: NumberLineSvgProps) {
  const spec = QUESTION_SPECS[questionNumber];

  const [draftPoint, setDraftPoint] = React.useState<number | null>(null);
  const [draftInclusive, setDraftInclusive] = React.useState(false);
  const [draftDirection, setDraftDirection] = React.useState<"left" | "right">(
    "right"
  );

  React.useEffect(() => {
    setDraftPoint(null);
    setDraftInclusive(false);
    setDraftDirection("right");
  }, [questionNumber]);

  // Q5: Symbol comparison visual reference (without spoiling the answer before selection)
  if (!spec) {
    return (
      <div className="rounded-xl border border-line bg-surface-subtle/70 p-4">
        <p className="mb-2 text-xs font-semibold text-ink-secondary">
          Ký hiệu bất đẳng thức trên trục số (Inequality Symbols)
        </p>
        <div className="grid grid-cols-4 gap-2 text-center font-mono text-sm">
          {["<", ">", "=", "≤"].map((sym) => (
            <div
              key={sym}
              className={cn(
                "rounded-lg border px-2 py-2 font-bold",
                revealed && sym === ">"
                  ? "border-status-success-border bg-status-success-bg text-status-success-text"
                  : "border-line bg-surface text-ink-primary"
              )}
            >
              {sym}
            </div>
          ))}
        </div>
        {revealed && (
          <p className="mt-2 text-center text-xs font-medium text-primary">
            &gt; : Greater than (Lớn hơn) · &lt; : Less than (Nhỏ hơn) · ≤ : Less than or equal
          </p>
        )}
      </div>
    );
  }

  const minTick = Math.min(-5, spec.endpoint - 3);
  const maxTick = Math.max(6, spec.endpoint + 3);
  const ticks: number[] = [];
  for (let t = minTick; t <= maxTick; t++) ticks.push(t);

  const width = 560;
  const padX = 44;
  const axisY = 62;
  const toX = (val: number) =>
    padX + ((val - minTick) / (maxTick - minTick)) * (width - padX * 2);

  const shownPoint = revealed ? spec.endpoint : draftPoint;
  const shownInclusive = revealed ? spec.inclusive : draftInclusive;
  const shownDirection = revealed ? spec.direction : draftDirection;
  const shownX = shownPoint !== null ? toX(shownPoint) : null;

  return (
    <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-ink-secondary">
          Trục số tương tác (Number Line)
        </span>
        <span className="font-mono text-[11px] font-medium text-primary">
          {revealed
            ? spec.label
            : "Bấm vào số trên trục để thử đặt điểm & vùng nghiệm"}
        </span>
      </div>

      {/* Interactive endpoint & direction toggles before submitting */}
      {!revealed && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <button
            type="button"
            onClick={() => setDraftInclusive(false)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors",
              !draftInclusive
                ? "border-primary bg-primary-soft text-primary"
                : "border-line bg-surface text-ink-secondary"
            )}
          >
            <span className="h-2.5 w-2.5 rounded-full border-2 border-current bg-white" />
            Chấm rỗng ○ (&lt;, &gt;)
          </button>
          <button
            type="button"
            onClick={() => setDraftInclusive(true)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-medium transition-colors",
              draftInclusive
                ? "border-primary bg-primary-soft text-primary"
                : "border-line bg-surface text-ink-secondary"
            )}
          >
            <span className="h-2.5 w-2.5 rounded-full bg-current" />
            Chấm đặc ● (≤, ≥)
          </button>
          <button
            type="button"
            onClick={() =>
              setDraftDirection((d) => (d === "left" ? "right" : "left"))
            }
            className="rounded-lg border border-line bg-surface px-2.5 py-1 font-medium text-ink-secondary hover:border-primary hover:text-primary"
          >
            Hướng vùng nghiệm: {draftDirection === "right" ? "Sang phải →" : "← Sang trái"}
          </button>
        </div>
      )}

      <svg
        viewBox={`0 0 ${width} 102`}
        className="h-auto w-full select-none"
        role="img"
        aria-label="Trục số minh họa tập nghiệm"
      >
        {/* Main Axis */}
        <line
          x1={22}
          y1={axisY}
          x2={width - 22}
          y2={axisY}
          stroke="#94A3B8"
          strokeWidth={2}
        />
        <polygon
          points={`${width - 16},${axisY} ${width - 26},${axisY - 5} ${width - 26},${axisY + 5}`}
          fill="#94A3B8"
        />
        <polygon
          points={`16,${axisY} 26,${axisY - 5} 26,${axisY + 5}`}
          fill="#94A3B8"
        />

        {/* Ticks & Clickable Targets */}
        {ticks.map((t) => {
          const x = toX(t);
          const isZero = t === 0;
          const isSelectedTick = shownPoint === t;
          return (
            <g
              key={t}
              className={revealed ? undefined : "cursor-pointer"}
              onClick={() => {
                if (!revealed) setDraftPoint(t);
              }}
            >
              {/* Larger invisible hit area */}
              <rect x={x - 16} y={axisY - 18} width={32} height={46} fill="transparent" />
              <line
                x1={x}
                y1={axisY - (isZero ? 8 : 5)}
                x2={x}
                y2={axisY + (isZero ? 8 : 5)}
                stroke={isZero ? "#475569" : "#94A3B8"}
                strokeWidth={isZero ? 2 : 1.5}
              />
              <text
                x={x}
                y={axisY + 25}
                textAnchor="middle"
                fontSize={12}
                fontFamily="monospace"
                fill={isSelectedTick ? "#2563EB" : "#475569"}
                fontWeight={isSelectedTick ? "700" : "400"}
              >
                {t}
              </text>
            </g>
          );
        })}

        {/* Active Solution Ray (Draft in teal-dashed or Official Revealed in solid blue) */}
        {shownX !== null && (
          <g>
            <line
              x1={shownX}
              y1={axisY}
              x2={shownDirection === "right" ? width - 26 : 26}
              y2={axisY}
              stroke={revealed ? "#2563EB" : "#0D9488"}
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={revealed ? undefined : "8 5"}
            />
            {shownDirection === "right" ? (
              <polygon
                points={`${width - 14},${axisY} ${width - 28},${axisY - 7} ${width - 28},${axisY + 7}`}
                fill={revealed ? "#2563EB" : "#0D9488"}
              />
            ) : (
              <polygon
                points={`14,${axisY} 28,${axisY - 7} 28,${axisY + 7}`}
                fill={revealed ? "#2563EB" : "#0D9488"}
              />
            )}
            <circle
              cx={shownX}
              cy={axisY}
              r={7.5}
              fill={
                shownInclusive
                  ? revealed
                    ? "#2563EB"
                    : "#0D9488"
                  : "#FFFFFF"
              }
              stroke={revealed ? "#2563EB" : "#0D9488"}
              strokeWidth={3}
            />
            <text
              x={shownX}
              y={24}
              textAnchor="middle"
              fontSize={11}
              fontWeight="600"
              fill={revealed ? "#2563EB" : "#0D9488"}
            >
              {revealed
                ? shownInclusive
                  ? "Chấm đặc ● (Lấy dấu =)"
                  : "Chấm rỗng ○ (Không lấy =)"
                : `Đang thử tại ${shownPoint}`}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}
