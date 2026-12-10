"use client";

import * as React from "react";

type FloatStyle = React.CSSProperties & {
  "--d-rot"?: string;
};

interface DoodleSlot {
  id: string;
  posClass: string;
  sizeClass: string;
  rotDeg: number;
  duration: string;
  delay: string;
  anim: "doodle-float-a" | "doodle-float-b";
}

// Asymmetric Peripheral Scatter / Margin Framing slots (7 left + 7 right)
const PERIPHERAL_SLOTS: DoodleSlot[] = [
  // Left Margin — staggered inward/outward, alternating sizes
  { id: "L1", posClass: "left-[2.2%] top-[10%]", sizeClass: "w-11", rotDeg: -10, duration: "5.8s", delay: "-0.7s", anim: "doodle-float-a" },
  { id: "L2", posClass: "left-[4.2%] top-[22%]", sizeClass: "w-11", rotDeg: 11, duration: "6.6s", delay: "-2.1s", anim: "doodle-float-b" },
  { id: "L3", posClass: "left-[0.8%] top-[34%]", sizeClass: "w-14", rotDeg: -22, duration: "7.1s", delay: "-1.2s", anim: "doodle-float-a" },
  { id: "L4", posClass: "left-[3.0%] top-[51%]", sizeClass: "w-12", rotDeg: -10, duration: "5.2s", delay: "-3.0s", anim: "doodle-float-b" },
  { id: "L5", posClass: "left-[1.2%] top-[67%]", sizeClass: "w-11", rotDeg: 8, duration: "6.3s", delay: "-1.8s", anim: "doodle-float-a" },
  { id: "L6", posClass: "left-[4.0%] top-[78%]", sizeClass: "w-11", rotDeg: -14, duration: "4.9s", delay: "-2.6s", anim: "doodle-float-b" },
  { id: "L7", posClass: "left-[1.6%] top-[88%]", sizeClass: "w-11", rotDeg: 7, duration: "6.9s", delay: "-0.4s", anim: "doodle-float-a" },

  // Right Margin — staggered asymmetrically opposite the left
  { id: "R1", posClass: "right-[2.6%] top-[11%]", sizeClass: "w-11", rotDeg: 10, duration: "6.1s", delay: "-1.5s", anim: "doodle-float-b" },
  { id: "R2", posClass: "right-[1.0%] top-[24%]", sizeClass: "w-12", rotDeg: -9, duration: "5.4s", delay: "-2.9s", anim: "doodle-float-a" },
  { id: "R3", posClass: "right-[3.8%] top-[36%]", sizeClass: "w-11", rotDeg: 12, duration: "7.3s", delay: "-0.9s", anim: "doodle-float-b" },
  { id: "R4", posClass: "right-[1.4%] top-[52%]", sizeClass: "w-12", rotDeg: -8, duration: "5.7s", delay: "-3.3s", anim: "doodle-float-a" },
  { id: "R5", posClass: "right-[3.6%] top-[69%]", sizeClass: "w-10", rotDeg: 14, duration: "4.6s", delay: "-1.1s", anim: "doodle-float-b" },
  { id: "R6", posClass: "right-[1.8%] top-[81%]", sizeClass: "w-12", rotDeg: -11, duration: "6.5s", delay: "-2.4s", anim: "doodle-float-a" },
  { id: "R7", posClass: "right-[4.2%] top-[90%]", sizeClass: "w-10", rotDeg: 9, duration: "5.0s", delay: "-0.3s", anim: "doodle-float-b" },
];

// Ambient confetti accents scattered between the main doodles
const AMBIENT_CONFETTI = [
  { pos: "left-[1.4%] top-[26%]", rot: "20deg", dur: "4.4s", delay: "-1.1s", color: "#FACC15", shape: "pill" as const },
  { pos: "left-[5.4%] top-[44%]", rot: "-18deg", dur: "5.6s", delay: "-2.3s", color: "#A78BFA", shape: "wave" as const },
  { pos: "left-[1.0%] top-[47%]", rot: "28deg", dur: "4.8s", delay: "-0.5s", color: "#FB7185", shape: "pill" as const },
  { pos: "left-[5.2%] top-[61%]", rot: "-15deg", dur: "5.1s", delay: "-2.8s", color: "#34D399", shape: "pill" as const },
  { pos: "left-[0.8%] top-[76%]", rot: "16deg", dur: "6.0s", delay: "-1.9s", color: "#FBBF24", shape: "wave" as const },
  { pos: "right-[4.8%] top-[28%]", rot: "-22deg", dur: "4.7s", delay: "-0.8s", color: "#38BDF8", shape: "pill" as const },
  { pos: "right-[5.0%] top-[46%]", rot: "24deg", dur: "5.3s", delay: "-2.1s", color: "#C084FC", shape: "pill" as const },
  { pos: "right-[4.4%] top-[61%]", rot: "-14deg", dur: "5.9s", delay: "-3.1s", color: "#FB923C", shape: "wave" as const },
  { pos: "right-[1.0%] top-[73%]", rot: "18deg", dur: "4.5s", delay: "-1.4s", color: "#34D399", shape: "pill" as const },
];

type IconId =
  | "pi"
  | "compass"
  | "ruler"
  | "protractor"
  | "calculator"
  | "pencil"
  | "trophy"
  | "percent"
  | "plusMinus"
  | "sqrt"
  | "star"
  | "sparkle"
  | "cap"
  | "book"
  | "aPlus"
  | "gamepad"
  | "medal"
  | "rocket";

const ALL_ICON_IDS: IconId[] = [
  "pi",
  "compass",
  "ruler",
  "protractor",
  "calculator",
  "pencil",
  "trophy",
  "percent",
  "plusMinus",
  "sqrt",
  "star",
  "sparkle",
  "cap",
  "book",
  "aPlus",
  "gamepad",
  "medal",
  "rocket",
];

// Deterministic seeded shuffle (SSR-safe & chapter-aware)
function seededPickIcons(seed: number, count: number): IconId[] {
  const arr = [...ALL_ICON_IDS];
  let s = (seed * 9301 + 49297) % 233280;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr.slice(0, count);
}

function renderDoodleSvg(icon: IconId): React.ReactNode {
  switch (icon) {
    case "pi":
      return (
        <svg viewBox="0 0 56 56" fill="none" className="h-auto w-full">
          <path
            d="M8 14C8 11.8 9.8 10 12 10H44C46.2 10 48 11.8 48 14C48 16.2 46.2 18 44 18H36V36C36 39.5 38 41 40.5 41C42.5 41 44 42.5 44 44.5C44 46.5 42.2 48 39.5 48C33.5 48 28 43.5 28 36V18H21V36C21 43 17 47.5 11.5 47.5C9.5 47.5 8 46 8 44C8 42 9.5 40.5 11.2 40.2C13 39.8 13.5 38 13.5 35.5V18H12C9.8 18 8 16.2 8 14Z"
            fill="#60A5FA"
            stroke="#0F172A"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "compass":
      return (
        <svg viewBox="0 0 60 68" fill="none" className="h-auto w-full">
          <path d="M26 20L14 60M34 20L46 60" stroke="#0F172A" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M26 20L14 60M34 20L46 60" stroke="#93C5FD" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M18 42H42" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="30" cy="15" r="7" fill="#FDE047" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M30 4V8" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case "ruler":
      return (
        <svg viewBox="0 0 72 34" fill="none" className="h-auto w-full">
          <rect x="3" y="5" width="66" height="24" rx="5" fill="#FCD34D" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M14 5v8M23 5v11M32 5v8M41 5v11M50 5v8M59 5v8" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "protractor":
      return (
        <svg viewBox="0 0 68 44" fill="none" className="h-auto w-full">
          <path d="M6 38 A28 28 0 0 1 62 38 Z" fill="#FCD34D" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M20 38 A14 14 0 0 1 48 38 Z" fill="#FEF9C3" stroke="#0F172A" strokeWidth="2.2" />
          <path d="M34 10v6M19 16l3 4M49 16l-3 4" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "calculator":
      return (
        <svg viewBox="0 0 56 56" fill="none" className="h-auto w-full">
          <rect x="6" y="6" width="44" height="44" rx="9" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.6" />
          <rect x="10" y="10" width="16" height="16" rx="4" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
          <rect x="30" y="10" width="16" height="16" rx="4" fill="#FB923C" stroke="#0F172A" strokeWidth="2" />
          <rect x="10" y="30" width="16" height="16" rx="4" fill="#60A5FA" stroke="#0F172A" strokeWidth="2" />
          <rect x="30" y="30" width="16" height="16" rx="4" fill="#34D399" stroke="#0F172A" strokeWidth="2" />
          <path d="M18 14v8M14 18h8M34 18h8M15 35l6 6M21 35l-6 6M34 38h8" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    case "pencil":
      return (
        <svg viewBox="0 0 64 32" fill="none" className="h-auto w-full">
          <path d="M6 16L18 8V24L6 16Z" fill="#FDE68A" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M6 16L11 13V19L6 16Z" fill="#0F172A" />
          <rect x="18" y="8" width="30" height="16" fill="#FACC15" stroke="#0F172A" strokeWidth="2.4" />
          <rect x="48" y="8" width="10" height="16" rx="3" fill="#FB7185" stroke="#0F172A" strokeWidth="2.4" />
        </svg>
      );
    case "trophy":
      return (
        <svg viewBox="0 0 60 60" fill="none" className="h-auto w-full">
          <path d="M16 12H44V26C44 34 38 40 30 40C22 40 16 34 16 26V12Z" fill="#FCD34D" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M16 16H9C9 24 12 28 16 29M44 16H51C51 24 48 28 44 29" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" />
          <path d="M30 40V49M20 49H40" stroke="#0F172A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case "percent":
      return (
        <svg viewBox="0 0 56 56" fill="none" className="h-auto w-full">
          <circle cx="17" cy="17" r="7.5" fill="#F87171" stroke="#0F172A" strokeWidth="2.6" />
          <circle cx="39" cy="39" r="7.5" fill="#F87171" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M41 13L15 43" stroke="#0F172A" strokeWidth="7.5" strokeLinecap="round" />
          <path d="M41 13L15 43" stroke="#F87171" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
      );
    case "plusMinus":
      return (
        <svg viewBox="0 0 60 44" fill="none" className="h-auto w-full">
          <path d="M15 8H21V17H30V23H21V32H15V23H6V17H15V8Z" fill="#C084FC" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M42 8H48V15H55V21H48V28H42V21H35V15H42V8Z" fill="#2DD4BF" stroke="#0F172A" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="35" y="31" width="20" height="6" rx="2" fill="#2DD4BF" stroke="#0F172A" strokeWidth="2.2" />
        </svg>
      );
    case "sqrt":
      return (
        <svg viewBox="0 0 56 48" fill="none" className="h-auto w-full">
          <path d="M6 26L17 40L28 10H50" stroke="#0F172A" strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M6 26L17 40L28 10H50" stroke="#60A5FA" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "star":
      return (
        <svg viewBox="0 0 52 52" fill="none" className="h-auto w-full">
          <path
            d="M26 5L32.2 17.6L46 19.6L36 29.3L38.4 43L26 36.5L13.6 43L16 29.3L6 19.6L19.8 17.6L26 5Z"
            fill="#FCD34D"
            stroke="#0F172A"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "sparkle":
      return (
        <svg viewBox="0 0 56 56" fill="none" className="h-auto w-full">
          <path
            d="M26 6L30.5 21.5L46 26L30.5 30.5L26 46L21.5 30.5L6 26L21.5 21.5L26 6Z"
            fill="#FEF08A"
            stroke="#0F172A"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="44" cy="12" r="3.5" fill="#F97316" />
          <circle cx="12" cy="44" r="3" fill="#38BDF8" />
        </svg>
      );
    case "cap":
      return (
        <svg viewBox="0 0 64 52" fill="none" className="h-auto w-full">
          <path d="M32 6L6 20L32 34L58 20L32 6Z" fill="#8B5CF6" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M16 26V39C16 43 23 46 32 46C41 46 48 43 48 39V26" fill="#A78BFA" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M54 22V38" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          <circle cx="54" cy="40" r="4" fill="#FACC15" stroke="#0F172A" strokeWidth="2.2" />
        </svg>
      );
    case "book":
      return (
        <svg viewBox="0 0 68 52" fill="none" className="h-auto w-full">
          <path d="M8 12C17 9 27 11 34 16V46C27 41 17 39 8 42V12Z" fill="#FEF3C7" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M60 12C51 9 41 11 34 16V46C41 41 51 39 60 42V12Z" fill="#DBEAFE" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M15 21H27M15 28H26M41 21H53M41 28H52" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "aPlus":
      return (
        <svg viewBox="0 0 56 44" fill="none" className="h-auto w-full">
          <rect x="4" y="4" width="48" height="36" rx="11" fill="#34D399" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M16 29L21 15L26 29M17.8 25H24.2M36 17V27M31 22H41" stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case "gamepad":
      return (
        <svg viewBox="0 0 68 48" fill="none" className="h-auto w-full">
          <rect x="6" y="10" width="56" height="30" rx="15" fill="#C084FC" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M22 19V31M16 25H28" stroke="#0F172A" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="46" cy="22" r="3" fill="#FDE047" stroke="#0F172A" strokeWidth="2" />
          <circle cx="52" cy="28" r="3" fill="#38BDF8" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    case "medal":
      return (
        <svg viewBox="0 0 56 64" fill="none" className="h-auto w-full">
          <path d="M18 36L13 58L25 52L28 58V36M38 36L43 58L31 52L28 58V36" fill="#FB7185" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <circle cx="28" cy="24" r="16" fill="#FDE047" stroke="#0F172A" strokeWidth="2.6" />
          <path d="M28 15L30.8 20.6L37 21.5L32.5 25.8L33.6 32L28 29L22.4 32L23.5 25.8L19 21.5L25.2 20.6L28 15Z" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case "rocket":
      return (
        <svg viewBox="0 0 60 60" fill="none" className="h-auto w-full">
          <path d="M44 10C34 12 26 19 21 28L32 39C41 34 48 26 50 16L44 10Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M44 10L50 16C51 12 50 10 48 9C46 8 44 9 44 10Z" fill="#EF4444" stroke="#0F172A" strokeWidth="2.4" />
          <circle cx="36" cy="24" r="4.5" fill="#38BDF8" stroke="#0F172A" strokeWidth="2.4" />
          <path d="M21 28L12 31L17 37M32 39L29 48L23 43" fill="#F97316" stroke="#0F172A" strokeWidth="2.4" strokeLinejoin="round" />
          <path d="M16 36C11 40 9 45 8 50C13 49 18 47 22 42" fill="#FACC15" stroke="#EA580C" strokeWidth="2.2" />
        </svg>
      );
  }
}

interface CoursesStudyBackgroundProps {
  chapterNumber?: number;
  seedKey?: string | number;
  subtle?: boolean;
  frameClassName?: string;
  visibilityClassName?: string;
}

function hashSeed(key: string | number): number {
  const str = String(key);
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) % 233280;
}

export function CoursesStudyBackground({
  chapterNumber = 1,
  seedKey,
  subtle = false,
  frameClassName = "max-w-[1440px]",
  visibilityClassName = "hidden lg:block",
}: CoursesStudyBackgroundProps) {
  const effectiveKey = seedKey ?? chapterNumber;

  // SSR-deterministic initial pick, randomized fresh on client mount & whenever seedKey/chapter changes
  const [slotIcons, setSlotIcons] = React.useState<IconId[]>(() =>
    seededPickIcons(hashSeed(effectiveKey) + 3, PERIPHERAL_SLOTS.length)
  );
  const [jitterOffsets, setJitterOffsets] = React.useState<
    Array<{ rot: number }>
  >(() => PERIPHERAL_SLOTS.map((s) => ({ rot: s.rotDeg })));

  React.useEffect(() => {
    const randomSeed =
      Math.floor(Math.random() * 100000) + hashSeed(effectiveKey);
    setSlotIcons(seededPickIcons(randomSeed, PERIPHERAL_SLOTS.length));
    setJitterOffsets(
      PERIPHERAL_SLOTS.map((slot) => ({
        rot: slot.rotDeg + Math.round((Math.random() - 0.5) * 14),
      }))
    );
  }, [effectiveKey]);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 top-16 z-0 overflow-hidden select-none ${visibilityClassName} ${
        subtle ? "opacity-85" : "opacity-100"
      }`}
    >
      {/* Margin Framing / Peripheral Scatter ambient decorative layer */}
      <div className={`relative mx-auto h-full w-full ${frameClassName}`}>
        {/* Ambient tiny confetti specks & mini waves */}
        {AMBIENT_CONFETTI.map((c, idx) => (
          <div
            key={idx}
            className={`doodle-float-a absolute ${c.pos} opacity-90`}
            style={
              {
                "--d-rot": c.rot,
                animationDuration: c.dur,
                animationDelay: c.delay,
              } as FloatStyle
            }
          >
            {c.shape === "wave" ? (
              <svg className="h-4 w-7" viewBox="0 0 36 18" fill="none">
                <path
                  d="M3 10C7 4 12 4 16 10C20 16 25 16 29 10"
                  stroke="#0F172A"
                  strokeWidth="5.2"
                  strokeLinecap="round"
                />
                <path
                  d="M3 10C7 4 12 4 16 10C20 16 25 16 29 10"
                  stroke={c.color}
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg className="h-3.5 w-5" viewBox="0 0 24 14" fill="none">
                <rect
                  x="2"
                  y="2"
                  width="20"
                  height="10"
                  rx="2.5"
                  fill={c.color}
                  stroke="#0F172A"
                  strokeWidth="2"
                />
              </svg>
            )}
          </div>
        ))}

        {/* 14 Randomized Die-Cut Floating Doodles with subtle white sticker outline */}
        {PERIPHERAL_SLOTS.map((slot, idx) => {
          const iconId = slotIcons[idx] ?? ALL_ICON_IDS[idx % ALL_ICON_IDS.length];
          const rot = jitterOffsets[idx]?.rot ?? slot.rotDeg;
          return (
            <div
              key={slot.id}
              data-doodle-slot={slot.id}
              data-doodle-icon={iconId}
              className={`${slot.anim} absolute ${slot.posClass} ${slot.sizeClass}`}
              style={
                {
                  "--d-rot": `${rot}deg`,
                  animationDuration: slot.duration,
                  animationDelay: slot.delay,
                  filter:
                    "drop-shadow(0 0 1.5px rgba(255,255,255,0.95)) drop-shadow(0 2px 3px rgba(15,23,42,0.12))",
                } as FloatStyle
              }
            >
              {renderDoodleSvg(iconId)}
            </div>
          );
        })}
      </div>
    </div>
  );
}
