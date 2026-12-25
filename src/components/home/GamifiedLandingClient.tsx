"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Gamepad2, GraduationCap, Ruler, Volume2 } from "lucide-react";
import {
  StudentPinGate,
  type PublicClassItem,
} from "@/components/auth/StudentPinGate";
import { cn } from "@/lib/utils";

export interface LandingChapterCard {
  chapter_number: number;
  title_vi: string;
  title_en: string;
  lesson_count: number;
}

interface GamifiedLandingClientProps {
  classes: PublicClassItem[];
  chapters: LandingChapterCard[];
}

const ROMAN_NUMERALS: Record<number, string> = {
  1: "I",
  2: "II",
  3: "III",
  4: "IV",
};

const CHAPTER_THEMES: Record<
  number,
  {
    cardClass: string;
    pillClass: string;
    barBg: string;
    btnClass: string;
  }
> = {
  1: {
    cardClass:
      "bg-[#EFF6FF] border-2 border-[#2563EB] shadow-[5px_5px_0px_#2563EB]",
    pillClass: "bg-[#DBEAFE] text-[#1D4ED8] border border-[#93C5FD]",
    barBg: "bg-[#BFDBFE]",
    btnClass:
      "bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-bold py-2.5 rounded-xl w-full",
  },
  2: {
    cardClass:
      "bg-[#ECFDF5] border-2 border-[#10B981] shadow-[5px_5px_0px_#10B981]",
    pillClass: "bg-[#D1FAE5] text-[#047857] border border-[#6EE7B7]",
    barBg: "bg-[#A7F3D0]",
    btnClass:
      "bg-[#10B981] hover:bg-[#059669] text-white font-bold py-2.5 rounded-xl w-full",
  },
  3: {
    cardClass:
      "bg-[#FFFBEB] border-2 border-[#F59E0B] shadow-[5px_5px_0px_#F59E0B]",
    pillClass: "bg-[#FEF3C7] text-[#B45309] border border-[#FCD34D]",
    barBg: "bg-[#FDE68A]",
    btnClass:
      "bg-[#F59E0B] hover:bg-[#D97706] text-white font-bold py-2.5 rounded-xl w-full",
  },
  4: {
    cardClass:
      "bg-[#FAF5FF] border-2 border-[#9333EA] shadow-[5px_5px_0px_#9333EA]",
    pillClass: "bg-[#F3E8FF] text-[#7E22CE] border border-[#D8B4FE]",
    barBg: "bg-[#E9D5FF]",
    btnClass:
      "bg-[#9333EA] hover:bg-[#7E22CE] text-white font-bold py-2.5 rounded-xl w-full",
  },
};

export function GamifiedLandingClient({
  classes,
  chapters,
}: GamifiedLandingClientProps) {
  const router = useRouter();
  const gateRef = React.useRef<HTMLDivElement>(null);
  const pinInputRef = React.useRef<HTMLInputElement>(null);
  const highlightTimerRef = React.useRef<number | null>(null);

  const [selectedStudentId, setSelectedStudentId] = React.useState("");
  const [enteredPin, setEnteredPin] = React.useState("");
  const [gateHighlighted, setGateHighlighted] = React.useState(false);
  const [chapterHint, setChapterHint] = React.useState<string | null>(null);
  const [quickEnteringChapter, setQuickEnteringChapter] = React.useState<
    number | null
  >(null);

  React.useEffect(() => {
    return () => {
      if (highlightTimerRef.current !== null) {
        window.clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleChapterCardClick = async (ch: LandingChapterCard) => {
    if (selectedStudentId && /^[0-9]{4}$/.test(enteredPin)) {
      setQuickEnteringChapter(ch.chapter_number);
      try {
        const res = await fetch("/api/auth/student/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            studentId: selectedStudentId,
            pin: enteredPin,
          }),
        });
        const data = await res.json();
        if (res.ok) {
          router.push(`/courses?chapter=${ch.chapter_number}`);
          router.refresh();
          return;
        }
        setChapterHint(data.error ?? "Mã PIN chưa đúng. Em kiểm tra lại nhé!");
        setGateHighlighted(true);
        gateRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
        window.setTimeout(() => pinInputRef.current?.focus(), 200);
        return;
      } finally {
        setQuickEnteringChapter(null);
      }
    }

    setChapterHint(
      selectedStudentId
        ? `Em hãy nhập mã PIN 4 số để vào Chương ${ch.chapter_number} nhé!`
        : `Em hãy chọn Lớp, Họ tên và nhập mã PIN để vào Chương ${ch.chapter_number} nhé!`
    );
    setGateHighlighted(true);

    gateRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });

    if (selectedStudentId) {
      window.setTimeout(() => pinInputRef.current?.focus(), 220);
    }

    if (highlightTimerRef.current !== null) {
      window.clearTimeout(highlightTimerRef.current);
    }
    highlightTimerRef.current = window.setTimeout(() => {
      setGateHighlighted(false);
    }, 2600);
  };

  return (
    <main className="relative z-10 mx-auto w-full max-w-4xl flex-1 px-3 pb-10 pt-3.5 sm:px-4 sm:pb-12 sm:pt-5 xl:max-w-6xl">
      {/* ================================================================
          POP-EDTECH HERO BANNER (CUSTOM ILLUSTRATED BACKDROP + 4-TRACK GRID)
      ================================================================ */}
      <section
        className="relative overflow-hidden rounded-2xl border-2 border-slate-900 px-3.5 pb-3 pt-3.5 shadow-[4px_4px_0px_#1E1B4B] sm:rounded-3xl sm:px-5 sm:pb-0 sm:pt-4 sm:shadow-[6px_6px_0px_#1E1B4B] lg:pt-0"
        style={{
          backgroundColor: "#7C3AED",
          backgroundImage: 'url("/images/banner-bg.webp?v=1")',
          backgroundSize: "cover",
          backgroundPosition: "center",
          backgroundRepeat: "no-repeat",
        }}
      >
        {/* Strict 3-track (lg 1024px max-w-4xl) / 4-track (xl max-w-6xl) CSS Grid: guaranteed ZERO overlapping columns */}
        <div className="relative z-10 grid grid-cols-1 items-center gap-2.5 sm:gap-4 lg:grid-cols-[198px_minmax(0,1fr)_268px] lg:gap-4 xl:grid-cols-[262px_minmax(0,1fr)_94px_282px] xl:gap-3.5">
          {/* Track 1: Compact on mobile so login card stays above fold; full Banner height on desktop */}
          <div className="order-2 flex items-end justify-center self-stretch lg:order-1 lg:justify-start">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/hero-students.png?v=4"
              alt="Học sinh THCS Nguyễn Phú Hường học Toán 9 Song Ngữ"
              className="h-auto w-36 object-contain mix-blend-normal drop-shadow-md sm:w-48 lg:-mb-1 lg:-ml-2 lg:w-[206px] lg:max-w-none xl:-ml-2 xl:w-[270px]"
            />
          </div>

          {/* Track 2: Official Digital Curriculum Label + Slogan + Feature Pills */}
          <div className="order-1 min-w-0 space-y-2 py-0.5 text-center sm:space-y-3 sm:py-2 lg:order-2 lg:py-5 lg:text-left">
            <div className="inline-flex items-center rounded-full border border-white/35 bg-white/15 px-3 py-0.5 text-[11px] font-bold tracking-wide text-white backdrop-blur-sm sm:text-xs">
              Website học liệu số “Toán 9 song ngữ”
            </div>

            <h1 className="text-[20px] font-black leading-[1.18] tracking-tight text-white drop-shadow-[0_2px_0_rgba(15,23,42,0.92)] sm:text-[26px] lg:text-[22px] xl:text-[27px]">
              <span>Chinh phục Toán 9 –</span>
              <br />
              <span className="text-[#FDE047]">
                Mở rộng tư duy bằng tiếng Anh{" "}
                <span role="img" aria-label="rocket">
                  🚀
                </span>
              </span>
            </h1>

            <p className="mx-auto max-w-[400px] text-[12px] font-medium leading-snug text-white/95 drop-shadow-[0_1px_2px_rgba(15,23,42,0.45)] sm:text-sm sm:leading-relaxed lg:mx-0">
              Sản phẩm website học liệu số Toán 9 song ngữ · Luyện từ vựng IPA, lý thuyết, bài tập &amp; mini-game củng cố
            </p>

            {/* 3 Pop-EdTech Feature Pills with crisp WCAG dark-stroke Lucide icons */}
            <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5 lg:justify-start xl:flex-nowrap">
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-slate-900 bg-[#93C5FD] px-2 py-0.5 text-[10.5px] font-bold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:py-1 sm:text-[11px]">
                <Volume2 className="h-3 w-3 shrink-0 stroke-[2.4] text-slate-900 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Phát âm IPA
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-slate-900 bg-[#FDE047] px-2 py-0.5 text-[10.5px] font-bold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:py-1 sm:text-[11px]">
                <Ruler className="h-3 w-3 shrink-0 stroke-[2.4] text-slate-900 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Lý thuyết Song ngữ
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border-2 border-slate-900 bg-[#F0ABFC] px-2 py-0.5 text-[10.5px] font-bold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:py-1 sm:text-[11px]">
                <Gamepad2 className="h-3 w-3 shrink-0 stroke-[2.4] text-slate-900 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
                Mini-Game Toán
              </span>
            </div>
          </div>

          {/* Track 3 (xl+ dedicated full-height airy column): Spaced Trophy, Coins & Pencil */}
          <div className="order-3 hidden items-center justify-center self-stretch py-3 xl:flex">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/banner-rewards.png?v=4"
              alt=""
              aria-hidden="true"
              className="pointer-events-none h-[232px] w-auto max-w-[94px] select-none object-contain drop-shadow-md"
            />
          </div>

          {/* Track 4: Coral-Header Neo-Brutalist "Vào lớp học" Card (2-Step, No PIN) */}
          <div className="order-3 mx-auto w-full max-w-[340px] pb-1 pt-0.5 sm:py-4 lg:order-3 lg:mx-0 lg:max-w-none lg:py-5 xl:order-4">
            <div
              ref={gateRef}
              className={cn(
                "overflow-hidden rounded-2xl border-2 border-slate-900 bg-white text-slate-900 shadow-[5px_5px_0px_#0F172A] transition-all duration-300",
                gateHighlighted && "ring-4 ring-[#FDE047]"
              )}
            >
              {/* Coral Orange Header Strip */}
              <div className="flex items-center gap-2 border-b-2 border-slate-900 bg-[#FF5733] px-4 py-2.5 text-white">
                <GraduationCap className="h-5 w-5 shrink-0" />
                <h2 className="text-[15px] font-extrabold tracking-tight">
                  Vào lớp học
                </h2>
              </div>

              <div className="p-4">
                {chapterHint && (
                  <div className="mb-2.5 rounded-xl border-2 border-slate-900 bg-[#FEF9C3] px-3 py-1.5 text-xs font-bold text-slate-900">
                    {chapterHint}
                  </div>
                )}

                <StudentPinGate
                  initialClasses={classes}
                  submitLabel="Bắt đầu học ngay 🚀"
                  bannerStyle
                  popBrutalist
                  pinInputRef={pinInputRef}
                  onSelectedStudentChange={(id) => {
                    setSelectedStudentId(id);
                    setEnteredPin("");
                    if (id) setChapterHint(null);
                  }}
                  onPinChange={(nextPin) => {
                    setEnteredPin(nextPin);
                    if (nextPin.length === 4) setChapterHint(null);
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================================================================
          4 COLOR-CODED NEO-BRUTALIST CHAPTER CARDS (FULL PASTEL BODY)
      ================================================================ */}
      <section className="mt-7 space-y-4">
        <div>
          <h2 className="flex items-center gap-2 text-lg font-black uppercase tracking-tight text-slate-900 sm:text-xl">
            <span>KHÁM PHÁ 4 CHƯƠNG HỌC</span>
            <span aria-hidden="true">✨</span>
          </h2>
          <p className="mt-0.5 text-sm font-medium text-slate-600">
            Chương trình chuẩn theo sách giáo khoa Toán 9 Song ngữ
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {chapters.map((ch) => {
            const theme = CHAPTER_THEMES[ch.chapter_number] ?? CHAPTER_THEMES[1];
            const roman =
              ROMAN_NUMERALS[ch.chapter_number] ?? String(ch.chapter_number);
            const isEntering = quickEnteringChapter === ch.chapter_number;

            return (
              <article
                key={ch.chapter_number}
                onClick={() => void handleChapterCardClick(ch)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    void handleChapterCardClick(ch);
                  }
                }}
                className={cn(
                  "group flex cursor-pointer flex-col justify-between rounded-2xl p-4 sm:p-5 transition-transform duration-200 hover:-translate-y-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900",
                  theme.cardClass
                )}
              >
                {/* Top: Transparent Round Chapter Icon + Bilingual Chapter Title only (no lesson count or pre-login progress) */}
                <div className="text-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/images/chapters/chapter-${ch.chapter_number}.png?v=3`}
                    alt={`Chương ${roman}: ${ch.title_vi}`}
                    className="mx-auto mb-3 h-20 w-20 object-contain drop-shadow-sm transition-transform duration-300 group-hover:scale-105 sm:mb-3.5 sm:h-28 sm:w-28"
                  />

                  <h3 className="text-[13px] font-extrabold uppercase leading-snug tracking-tight text-slate-900 sm:min-h-[52px]">
                    CHƯƠNG {roman}: {ch.title_vi}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs font-medium text-slate-600 sm:min-h-[32px]">
                    {ch.title_en}
                  </p>
                </div>

                {/* Bottom: Bold Full-Width Action Button */}
                <div className="mt-4 sm:mt-5">
                  <div
                    className={cn(
                      "flex items-center justify-center gap-1.5 px-3 text-xs shadow-sm transition-all",
                      theme.btnClass
                    )}
                  >
                    <span>
                      {isEntering ? "Đang vào học..." : "Vào học ngay"}
                    </span>
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </main>
  );
}
