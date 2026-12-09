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
    <header className="sticky top-0 z-30 bg-canvas pb-2 pt-3">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="flex h-14 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3.5 sm:gap-4 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
          {focusLocked ? (
            <div
              title="Đang làm bài tập — Nộp bài để rời khỏi trang"
              className="flex min-w-0 cursor-not-allowed items-center gap-2.5 rounded-xl py-0.5 opacity-90 sm:gap-3"
            >
              <div className="relative h-9 w-9 shrink-0 rounded-full border border-line-strong bg-surface p-0.5 sm:h-10 sm:w-10">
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
                <span className="block truncate text-xs font-bold tracking-tight text-ink-primary sm:text-sm">
                  THCS Nguyễn Phú Hường
                </span>
                <span className="inline-flex items-center gap-1 truncate text-[10px] font-medium text-status-warning-text sm:text-[11px]">
                  <Lock className="h-3 w-3 shrink-0" />
                  Đang làm bài tập
                </span>
              </div>
            </div>
          ) : (
            <Link
              href="/courses"
              className="flex min-w-0 items-center gap-2.5 rounded-xl py-0.5 transition-opacity hover:opacity-90 sm:gap-3"
            >
              <div className="relative h-9 w-9 shrink-0 rounded-full border border-line-strong bg-surface p-0.5 sm:h-10 sm:w-10">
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
                <span className="block truncate text-xs font-bold tracking-tight text-ink-primary sm:text-sm">
                  THCS Nguyễn Phú Hường
                </span>
                <span className="block truncate text-[10px] font-medium text-primary sm:text-[11px]">
                  Math9 English
                  <span className="hidden sm:inline"> · Toán 9 Song Ngữ</span>
                </span>
              </div>
            </Link>
          )}

          {breadcrumb && (
            <nav
              aria-label="Breadcrumb"
              className="hidden min-w-0 items-center gap-1.5 border-l border-line pl-3 text-xs text-ink-muted md:flex"
            >
              {focusLocked ? (
                <span className="truncate text-ink-disabled">
                  {breadcrumb.chapterLabel}
                </span>
              ) : (
                <Link
                  href="/courses"
                  className="truncate transition-colors hover:text-ink-primary"
                >
                  {breadcrumb.chapterLabel}
                </Link>
              )}
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-disabled" />
              <span className="truncate font-medium text-ink-primary">
                {breadcrumb.lessonLabel}
              </span>
            </nav>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-canvas px-2.5 py-1.5 text-[11px] font-medium text-ink-primary sm:px-3 sm:text-xs">
            <span className="shrink-0 font-semibold text-primary">
              Lớp {className}
            </span>
            <span className="text-ink-disabled">•</span>
            <span className="max-w-[78px] truncate sm:max-w-[180px]">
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
                : "Thoát khỏi tài khoản"
            }
            aria-label="Thoát"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-500 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span className="hidden sm:inline">Thoát</span>
            <LogOut className="h-3.5 w-3.5 shrink-0" />
          </button>
        </div>
        </div>
      </div>
    </header>
  );
}
