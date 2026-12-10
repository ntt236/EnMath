"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronRight, Lock, LogOut } from "lucide-react";

interface StudentHeaderProps {
  studentName: string;
  className: string;
  breadcrumb?: {
    chapterLabel: string;
    lessonLabel: string;
  };
  focusLocked?: boolean;
}

export function StudentHeader({
  studentName,
  className,
  breadcrumb,
  focusLocked = false,
}: StudentHeaderProps) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/student/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header
      className="sticky top-0 z-30 h-16 w-full border-b-2 border-slate-900 text-white"
      style={{
        backgroundImage:
          "linear-gradient(90deg, #1D4ED8 0%, #4338CA 50%, #7E22CE 100%)",
      }}
    >
      <div className="mx-auto flex h-full max-w-6xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          {focusLocked ? (
            <div
              title="Đang làm bài tập — Nộp bài để rời khỏi trang"
              className="flex min-w-0 cursor-not-allowed items-center gap-2.5 py-0.5 opacity-95 sm:gap-3"
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-slate-900 bg-white p-0.5 sm:h-10 sm:w-10">
                <Image
                  src="/assets/logos/school-logo.jpg"
                  alt="Logo Trường THCS Nguyễn Phú Hường"
                  fill
                  sizes="44px"
                  className="rounded-full object-contain p-0.5"
                  priority
                />
              </div>
              <div className="min-w-0 leading-tight">
                <span className="block truncate text-xs font-extrabold tracking-tight text-white sm:text-sm">
                  Toán 9 Song Ngữ • THCS Nguyễn Phú Hường
                </span>
                <span className="inline-flex items-center gap-1 truncate text-[10px] font-bold text-[#FDE047] sm:text-[11px]">
                  <Lock className="h-3 w-3 shrink-0" />
                  Đang làm bài tập
                </span>
              </div>
            </div>
          ) : (
            <Link
              href="/courses"
              className="flex min-w-0 items-center gap-2.5 py-0.5 transition-opacity hover:opacity-95 sm:gap-3"
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-slate-900 bg-white p-0.5 sm:h-10 sm:w-10">
                <Image
                  src="/assets/logos/school-logo.jpg"
                  alt="Logo Trường THCS Nguyễn Phú Hường"
                  fill
                  sizes="44px"
                  className="rounded-full object-contain p-0.5"
                  priority
                />
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
                <span className="truncate text-sm font-extrabold tracking-tight text-white sm:text-base">
                  Toán 9 Song Ngữ
                  <span className="hidden md:inline">
                    {" "}
                    • THCS Nguyễn Phú Hường
                  </span>
                </span>
                <span className="hidden rounded-full border-2 border-slate-900 bg-[#FACC15] px-3 py-0.5 text-xs font-extrabold text-slate-950 sm:inline-flex">
                  Math 9 Bilingual
                </span>
              </div>
            </Link>
          )}

          {breadcrumb && (
            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-1.5 border-l border-white/25 pl-3 text-xs text-white/85 md:flex"
            >
              {focusLocked ? (
                <span className="truncate text-white/60">
                  {breadcrumb.chapterLabel}
                </span>
              ) : (
                <Link
                  href="/courses"
                  className="truncate transition-colors hover:text-white"
                >
                  {breadcrumb.chapterLabel}
                </Link>
              )}
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-white/60" />
              <span className="truncate font-bold text-white">
                {breadcrumb.lessonLabel}
              </span>
            </nav>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-900 shadow-[2px_2px_0px_#0F172A] sm:px-3 sm:text-xs">
            <span className="shrink-0 text-[#1D4ED8]">Lớp {className}</span>
            <span className="text-slate-300">•</span>
            <span className="max-w-[90px] truncate text-slate-900 sm:max-w-[180px]">
              {studentName}
            </span>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut || focusLocked}
            title={
              focusLocked
                ? "Hãy nộp bài tập trước khi đăng xuất"
                : "Thoát để đổi học sinh"
            }
            aria-label="Thoát"
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-slate-900 bg-[#9333EA] px-2.5 py-1.5 text-xs font-bold text-white shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#EF4444] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 sm:px-3"
          >
            <span className="hidden sm:inline">Thoát</span>
            <LogOut className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
      </div>
    </header>
  );
}
