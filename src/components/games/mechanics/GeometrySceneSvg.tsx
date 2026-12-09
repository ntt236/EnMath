"use client";

import * as React from "react";

interface GeometrySceneSvgProps {
  gameType: "trig_wheel" | "explorer";
  questionNumber: number;
}

/**
 * Accurate scaled SVG illustrations for:
 *  - Game 11 (Trigonometry Wheel): Right triangle with angle α, Opposite, Adjacent, Hypotenuse
 *    plus exact numeric labels for Q5, Q6, Q7, Q8.
 *  - Game 12 (The Geometry Explorer): Q3 (10 cm, 30°), Q4 (6 cm, 60°),
 *    Q5 (Ladder 5m & wall 3m), Q6 (Tree & 6m shadow, 45°), Q8 (Building, 10m, 45° + observer).
 */
export function GeometrySceneSvg({
  gameType,
  questionNumber,
}: GeometrySceneSvgProps) {
  // Game 12 Q3: Right triangle, hypotenuse = 10 cm, angle = 30°, find opposite
  if (gameType === "explorer" && questionNumber === 3) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1 text-xs font-medium text-ink-secondary">
          Minh họa: Tam giác vuông cạnh huyền 10 cm, góc nhọn 30°, tìm cạnh đối
        </span>
        <svg viewBox="0 0 340 175" className="h-40 w-full max-w-sm">
          <polygon points="75,44 75,146 255,146" fill="#FFFFFF" stroke="#2563EB" strokeWidth={2.2} />
          <rect x="75" y="132" width="14" height="14" fill="none" stroke="#475569" strokeWidth={1.6} />
          <path d="M 218 146 A 37 37 0 0 1 224 128" fill="none" stroke="#0D9488" strokeWidth={2} />
          <text x="196" y="138" fontSize="13" fontWeight="700" fill="#0D9488">30°</text>
          <text x="64" y="98" textAnchor="end" fontSize="12" fontWeight="700" fill="#0D9488">Opposite = ?</text>
          <text x="176" y="82" fontSize="12" fontWeight="700" fill="#2563EB">Hypotenuse = 10 cm</text>
          <text x="165" y="164" textAnchor="middle" fontSize="11" fill="#64748B">Adjacent (Cạnh kề)</text>
        </svg>
      </div>
    );
  }

  // Game 12 Q4: Right triangle, adjacent = 6 cm, angle = 60°, find hypotenuse
  if (gameType === "explorer" && questionNumber === 4) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1 text-xs font-medium text-ink-secondary">
          Minh họa: Tam giác vuông cạnh kề 6 cm, góc nhọn 60°, tìm cạnh huyền
        </span>
        <svg viewBox="0 0 340 175" className="h-40 w-full max-w-sm">
          <polygon points="105,24 105,146 210,146" fill="#FFFFFF" stroke="#2563EB" strokeWidth={2.2} />
          <rect x="105" y="132" width="14" height="14" fill="none" stroke="#475569" strokeWidth={1.6} />
          <path d="M 180 146 A 30 30 0 0 1 194 121" fill="none" stroke="#0D9488" strokeWidth={2} />
          <text x="165" y="135" fontSize="13" fontWeight="700" fill="#0D9488">60°</text>
          <text x="158" y="164" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">Adjacent = 6 cm</text>
          <text x="174" y="76" fontSize="12" fontWeight="700" fill="#2563EB">Hypotenuse = ?</text>
          <text x="95" y="88" textAnchor="end" fontSize="11" fill="#64748B">Opposite</text>
        </svg>
      </div>
    );
  }

  // Game 12 Q5: Ladder (5 m) leaning against wall (foot 3 m)
  if (gameType === "explorer" && questionNumber === 5) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1 text-xs font-medium text-ink-secondary">
          Minh họa: Thang dài 5 m dựa tường, chân thang cách tường 3 m
        </span>
        <svg viewBox="0 0 320 175" className="h-40 w-full max-w-sm">
          <rect x="46" y="20" width="14" height="130" fill="#E2E8F0" stroke="#94A3B8" />
          <line x1="30" y1="150" x2="290" y2="150" stroke="#475569" strokeWidth={2} />
          <rect x="60" y="136" width="14" height="14" fill="none" stroke="#2563EB" strokeWidth={1.5} />
          {/* Ladder rails */}
          <line x1="60" y1="34" x2="210" y2="150" stroke="#2563EB" strokeWidth={4} strokeLinecap="round" />
          <line x1="69" y1="34" x2="219" y2="150" stroke="#93C5FD" strokeWidth={2} strokeLinecap="round" />
          <text x="156" y="82" fontSize="12.5" fontWeight="700" fill="#2563EB">
            Thang = 5 m
          </text>
          <text x="135" y="168" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1E293B">
            3 m
          </text>
          <text x="26" y="95" textAnchor="middle" fontSize="12" fontWeight="700" fill="#0D9488">
            h = ?
          </text>
        </svg>
      </div>
    );
  }

  // Game 12 Q6: Tree casting 6m shadow, 45° elevation
  if (gameType === "explorer" && questionNumber === 6) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1 text-xs font-medium text-ink-secondary">
          Minh họa: Cây có bóng dài 6 m, góc nâng tia nắng mặt trời 45°
        </span>
        <svg viewBox="0 0 320 175" className="h-40 w-full max-w-sm">
          <line x1="30" y1="150" x2="290" y2="150" stroke="#475569" strokeWidth={2} />
          {/* Sun icon */}
          <circle cx="42" cy="24" r="10" fill="#FEF3C7" stroke="#F59E0B" strokeWidth={1.8} />
          {/* Tree trunk & crown */}
          <line x1="100" y1="150" x2="100" y2="48" stroke="#0D9488" strokeWidth={5} />
          <circle cx="100" cy="44" r="22" fill="#ECFDF5" stroke="#0D9488" strokeWidth={2} />
          {/* Shadow highlight on ground */}
          <line x1="100" y1="150" x2="210" y2="150" stroke="#0D9488" strokeWidth={4} />
          {/* Sun ray (45° exact slope: dx=110, dy=110) */}
          <line x1="100" y1="40" x2="210" y2="150" stroke="#2563EB" strokeWidth={2} strokeDasharray="5 4" />
          <rect x="100" y="138" width="12" height="12" fill="none" stroke="#475569" strokeWidth={1.5} />
          <path d="M 182 150 A 28 28 0 0 1 190 130" fill="none" stroke="#2563EB" strokeWidth={2} />
          <text x="166" y="142" fontSize="12" fontWeight="700" fill="#2563EB">
            45°
          </text>
          <text x="155" y="168" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1E293B">
            Bóng cây = 6 m
          </text>
          <text x="64" y="102" fontSize="12" fontWeight="700" fill="#0D9488">
            h = ?
          </text>
        </svg>
      </div>
    );
  }

  // Game 12 Q8: Building observed from 10m away, 45° elevation + observer figure
  if (gameType === "explorer" && questionNumber === 8) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1 text-xs font-medium text-ink-secondary">
          Minh họa: Người quan sát tòa nhà từ khoảng cách 10 m, góc nâng 45°
        </span>
        <svg viewBox="0 0 340 175" className="h-40 w-full max-w-sm">
          <line x1="20" y1="150" x2="320" y2="150" stroke="#475569" strokeWidth={2} />
          {/* Building */}
          <rect x="55" y="34" width="52" height="116" fill="#EFF6FF" stroke="#2563EB" strokeWidth={2} />
          {/* Windows */}
          {[48, 72, 96, 120].map((wy) => (
            <React.Fragment key={wy}>
              <rect x="65" y={wy} width="12" height="14" rx="1.5" fill="#FFFFFF" stroke="#93C5FD" />
              <rect x="85" y={wy} width="12" height="14" rx="1.5" fill="#FFFFFF" stroke="#93C5FD" />
            </React.Fragment>
          ))}
          <rect x="107" y="138" width="12" height="12" fill="none" stroke="#475569" strokeWidth={1.5} />
          {/* Line of sight (45°) */}
          <line x1="107" y1="34" x2="223" y2="150" stroke="#2563EB" strokeWidth={2} strokeDasharray="5 4" />
          <path d="M 193 150 A 30 30 0 0 1 202 129" fill="none" stroke="#2563EB" strokeWidth={2} />
          <text x="176" y="142" fontSize="12" fontWeight="700" fill="#2563EB">
            45°
          </text>
          {/* Observer figure */}
          <g transform="translate(232, 124)">
            <circle cx="0" cy="4" r="5" fill="#0D9488" />
            <line x1="0" y1="9" x2="0" y2="20" stroke="#0D9488" strokeWidth={2.2} />
            <line x1="-6" y1="13" x2="6" y2="13" stroke="#0D9488" strokeWidth={2} />
            <line x1="0" y1="20" x2="-5" y2="26" stroke="#0D9488" strokeWidth={2} />
            <line x1="0" y1="20" x2="5" y2="26" stroke="#0D9488" strokeWidth={2} />
            <text x="14" y="18" fontSize="10" fontWeight="600" fill="#0D9488">
              Người quan sát
            </text>
          </g>
          <text x="165" y="168" textAnchor="middle" fontSize="12" fontWeight="600" fill="#1E293B">
            10 m
          </text>
          <text x="34" y="96" fontSize="12" fontWeight="700" fill="#0D9488">
            h = ?
          </text>
        </svg>
      </div>
    );
  }

  // Game 11 specific numeric labels on accurate Right Triangle
  let oppLabel = "Opposite";
  let oppSub = "(Cạnh đối)";
  let adjLabel = "Adjacent (Cạnh kề)";
  let hypLabel = "Hypotenuse";
  let hypSub = "(Cạnh huyền)";
  let angleLabel = "α";

  if (gameType === "trig_wheel" && questionNumber === 5) {
    oppLabel = "Opposite = 3";
    hypLabel = "Hypotenuse = 5";
  } else if (gameType === "trig_wheel" && questionNumber === 6) {
    adjLabel = "Adjacent = ? (cos α = 4/5)";
    hypLabel = "Hypotenuse = 5";
  } else if (gameType === "trig_wheel" && questionNumber === 7) {
    angleLabel = "45°";
    oppSub = "(bằng cạnh kề)";
  } else if (gameType === "trig_wheel" && questionNumber === 8) {
    angleLabel = "α = ?";
    oppLabel = "sin α = 1/2";
  }

  return (
    <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
      <span className="mb-1 text-xs font-medium text-ink-secondary">
        Tam giác vuông · Right Triangle (quan sát góc nhọn α và 3 cạnh)
      </span>
      <svg viewBox="0 0 360 175" className="h-40 w-full max-w-md">
        <polygon
          points="95,34 95,146 275,146"
          fill="#FFFFFF"
          stroke="#2563EB"
          strokeWidth={2.2}
        />
        <rect
          x="95"
          y="132"
          width="14"
          height="14"
          fill="none"
          stroke="#475569"
          strokeWidth={1.6}
        />
        <path
          d="M 235 146 A 40 40 0 0 1 242 126"
          fill="none"
          stroke="#0D9488"
          strokeWidth={2}
        />
        <text x="218" y="138" fontSize="14" fontWeight="700" fill="#0D9488">
          {angleLabel}
        </text>

        <text x="86" y="92" textAnchor="end" fontSize="11.5" fontWeight="700" fill="#1E293B">
          {oppLabel}
        </text>
        <text x="86" y="106" textAnchor="end" fontSize="10" fill="#64748B">
          {oppSub}
        </text>

        <text x="185" y="164" textAnchor="middle" fontSize="11.5" fontWeight="700" fill="#1E293B">
          {adjLabel}
        </text>

        <text x="196" y="74" fontSize="11.5" fontWeight="700" fill="#2563EB">
          {hypLabel}
        </text>
        <text x="196" y="88" fontSize="10" fill="#475569">
          {hypSub}
        </text>
      </svg>
    </div>
  );
}
