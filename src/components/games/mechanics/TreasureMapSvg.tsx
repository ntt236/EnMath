"use client";

import * as React from "react";
import { DoorOpen, Lock, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Game 2: Mission: Solve the System — 4 Treasure Doors (each door = 2 questions).
 * Shows unlock pulse banner after every 2 questions answered.
 */
export function FourDoorsBanner({
  answeredCount,
  answeredCorrectCount,
}: {
  answeredCount: number;
  answeredCorrectCount: number;
}) {
  const unlockedDoors = Math.floor(answeredCorrectCount / 2);
  const currentDoor = Math.min(4, Math.floor(answeredCount / 2) + 1);
  const justUnlocked =
    answeredCount > 0 && answeredCount % 2 === 0 && unlockedDoors > 0;

  return (
    <div className="space-y-2.5 rounded-xl border border-line bg-surface-subtle/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-ink-secondary">
          Giải mã 4 Cánh Cửa Kho Báu (mỗi cửa 2 câu)
        </span>
        <span className="font-mono font-semibold text-accent-teal">
          Đã mở khóa {unlockedDoors}/4 cửa
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5">
        {[1, 2, 3, 4].map((door) => {
          const isOpen = unlockedDoors >= door;
          const isActive = !isOpen && door === currentDoor;
          return (
            <div
              key={door}
              className={cn(
                "flex flex-col items-center justify-center rounded-xl border py-2.5 text-xs transition-all duration-300",
                isOpen
                  ? "border-status-success-border bg-status-success-bg text-status-success-text shadow-card"
                  : isActive
                    ? "border-primary bg-primary-soft text-primary"
                    : "border-line bg-surface text-ink-muted"
              )}
            >
              {isOpen ? (
                <DoorOpen className="h-5 w-5" />
              ) : (
                <Lock className="h-4 w-4" />
              )}
              <span className="mt-1 font-mono text-[11px] font-semibold">
                Cửa {door}
              </span>
              <span className="text-[10px] opacity-80">
                {isOpen ? "Đã mở!" : `Câu ${door * 2 - 1}–${door * 2}`}
              </span>
            </div>
          );
        })}
      </div>

      {justUnlocked && (
        <div className="flex items-center gap-2 rounded-lg border border-status-success-border bg-status-success-bg px-3 py-1.5 text-xs font-medium text-status-success-text">
          <Sparkles className="h-3.5 w-3.5 shrink-0" />
          <span>
            Mở khóa thành công Cửa {unlockedDoors}!{" "}
            {unlockedDoors === 4
              ? "Cánh cửa kho báu cuối cùng đã mở!"
              : "Tiến tới cánh cửa tiếp theo nào!"}
          </span>
        </div>
      )}
    </div>
  );
}

/**
 * Game 8: Radical Treasure Hunt — Winding SVG Treasure Map with 8 stops,
 * explorer avatar advancing on each correct answer, and opening treasure chest at Stop 8.
 */
const STATION_POINTS = [
  { x: 42, y: 112 },
  { x: 112, y: 54 },
  { x: 184, y: 112 },
  { x: 256, y: 54 },
  { x: 328, y: 112 },
  { x: 400, y: 54 },
  { x: 472, y: 112 },
  { x: 542, y: 62 },
];

export function TreasureMapSvg({
  totalStations,
  currentStation,
  completedStations,
}: {
  totalStations: number;
  currentStation: number;
  completedStations: number[];
}) {
  // Explorer stands at the furthest step reached by correct answers (0..7)
  const explorerIdx = Math.min(
    STATION_POINTS.length - 1,
    Math.max(0, completedStations.length)
  );
  const explorerPos = STATION_POINTS[explorerIdx];
  const chestOpened = completedStations.length >= totalStations;

  const pathD = STATION_POINTS.map((p, idx) =>
    idx === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`
  ).join(" ");

  return (
    <div className="rounded-xl border border-line bg-surface-subtle/70 p-4">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-semibold text-ink-secondary">
          Bản đồ kho báu (8 trạm) · Trả lời đúng để tiến thêm 1 bước
        </span>
        <span className="font-mono text-[11px] font-semibold text-primary">
          Đã vượt {completedStations.length}/{totalStations} trạm
        </span>
      </div>

      <svg
        viewBox="0 0 590 150"
        className="h-auto w-full"
        role="img"
        aria-label="Bản đồ kho báu 8 trạm"
      >
        {/* Parchment-clean minimalist trail backdrop */}
        <rect
          x="6"
          y="8"
          width="578"
          height="134"
          rx="12"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth={1.5}
        />

        {/* Dashed full trail */}
        <path
          d={pathD}
          fill="none"
          stroke="#CBD5E1"
          strokeWidth={4}
          strokeDasharray="7 6"
          strokeLinecap="round"
        />

        {/* Completed progress trail */}
        {completedStations.length > 0 && (
          <path
            d={STATION_POINTS.slice(
              0,
              Math.min(completedStations.length + 1, STATION_POINTS.length)
            )
              .map((p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`))
              .join(" ")}
            fill="none"
            stroke="#0D9488"
            strokeWidth={4}
            strokeLinecap="round"
          />
        )}

        {/* 8 Station Markers */}
        {STATION_POINTS.slice(0, totalStations).map((p, idx) => {
          const isDone = completedStations.includes(idx);
          const isCurrent = idx === currentStation;
          const isChest = idx === totalStations - 1;

          return (
            <g key={idx}>
              <circle
                cx={p.x}
                cy={p.y}
                r={isChest ? 18 : 14}
                fill={
                  isDone
                    ? "#ECFDF5"
                    : isCurrent
                      ? "#EFF6FF"
                      : isChest
                        ? "#FFFBEB"
                        : "#F8FAFC"
                }
                stroke={
                  isDone
                    ? "#059669"
                    : isCurrent
                      ? "#2563EB"
                      : isChest
                        ? "#D97706"
                        : "#94A3B8"
                }
                strokeWidth={isCurrent || isChest ? 2.4 : 1.6}
              />

              {isChest ? (
                /* Treasure Chest Icon */
                <g transform={`translate(${p.x - 10}, ${p.y - 8})`}>
                  <rect
                    x="0"
                    y="5"
                    width="20"
                    height="12"
                    rx="2"
                    fill={chestOpened ? "#F59E0B" : "#D97706"}
                  />
                  <path
                    d={chestOpened ? "M 0 5 L 3 -3 L 17 -3 L 20 5 Z" : "M 0 5 L 2 1 L 18 1 L 20 5 Z"}
                    fill="#FBBF24"
                    stroke="#B45309"
                    strokeWidth={1}
                  />
                  <rect x="8" y="8" width="4" height="5" rx="1" fill="#FFFBEB" />
                </g>
              ) : (
                <text
                  x={p.x}
                  y={p.y + 4}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill={
                    isDone ? "#065F46" : isCurrent ? "#1D4ED8" : "#64748B"
                  }
                >
                  {isDone ? "✓" : idx + 1}
                </text>
              )}

              <text
                x={p.x}
                y={p.y + (isChest ? 30 : 26)}
                textAnchor="middle"
                fontSize="9.5"
                fontWeight="600"
                fill="#64748B"
              >
                {isChest ? "Kho báu" : `Trạm ${idx + 1}`}
              </text>
            </g>
          );
        })}

        {/* Explorer Character Marker */}
        <g
          style={{
            transform: `translate(${explorerPos.x}px, ${explorerPos.y - 24}px)`,
            transition: "transform 450ms ease-out",
          }}
        >
          <circle cx="0" cy="-6" r="8" fill="#2563EB" stroke="#FFFFFF" strokeWidth={2} />
          <circle cx="0" cy="-8" r="2.6" fill="#FFFFFF" />
          <path d="M -4 -2 Q 0 -4 4 -2" stroke="#FFFFFF" strokeWidth={1.6} fill="none" />
          <polygon points="-4,1 4,1 0,7" fill="#2563EB" />
        </g>
      </svg>
    </div>
  );
}
