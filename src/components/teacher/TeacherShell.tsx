"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  BookOpen,
  ExternalLink,
  FileImage,
  LogOut,
  ShieldAlert,
  Users,
} from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface TeacherShellProps {
  teacherName: string;
  teacherEmail: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/teacher", label: "Thống kê & Bảng điểm", icon: BarChart3 },
  { href: "/teacher/submissions", label: "Bài nộp tự luận", icon: FileImage },
  { href: "/teacher/incidents", label: "Quản trị & Xử lý lỗi", icon: ShieldAlert },
  { href: "/teacher/classes", label: "Lớp học & Học sinh", icon: Users },
  { href: "/teacher/curriculum", label: "Kho Học liệu", icon: BookOpen },
];

export function TeacherShell({
  teacherName,
  teacherEmail,
  children,
}: TeacherShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [loggingOut, setLoggingOut] = React.useState(false);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      router.push("/teacher/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#F8FAFC] text-slate-900">
      {/* Sticky Top Header + Sub-Navigation */}
      <header className="sticky top-0 z-30 shadow-sm">
        {/* Top Primary Bar */}
        <div className="bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#2563EB] text-white">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Link
              href="/teacher"
              className="flex min-w-0 items-center gap-2.5 transition-opacity hover:opacity-95"
            >
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border-2 border-white/80 bg-white shadow-sm">
                <Image
                  src="/assets/logos/school-logo.jpg"
                  alt="Logo Trường THCS Nguyễn Phú Hường"
                  fill
                  sizes="36px"
                  className="object-contain p-0.5"
                  priority
                />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-2">
                  <span className="truncate text-sm font-bold tracking-tight sm:text-base">
                    THCS Nguyễn Phú Hường
                  </span>
                  <span className="hidden rounded-md bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-blue-50 sm:inline-block">
                    Quản trị Giáo viên
                  </span>
                </div>
                <p className="hidden truncate text-[11px] text-blue-100/90 sm:block">
                  Toán 9 Song Ngữ · Niên khóa 2026–2027
                </p>
              </div>
            </Link>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/"
                target="_blank"
                rel="noreferrer"
                title="Mở trang Học sinh ở tab mới"
                className="hidden items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-white/20 md:inline-flex"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Trang Học sinh</span>
              </Link>

              <div className="hidden items-center gap-2 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 sm:flex">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-xs font-bold text-[#1D4ED8]">
                  {teacherName.trim().slice(-1).toUpperCase() || "G"}
                </span>
                <div className="max-w-[140px] leading-tight">
                  <p className="truncate text-xs font-semibold text-white">
                    {teacherName}
                  </p>
                  <p className="truncate text-[10px] text-blue-100/80">
                    {teacherEmail}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                title="Đăng xuất Giáo viên"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-2.5 text-xs font-medium text-white transition-colors hover:bg-white/20 disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>

        {/* Sub-Navigation Workspace Tabs */}
        <div className="border-b border-slate-200 bg-white/95 backdrop-blur-sm">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <nav
              aria-label="Điều hướng khu vực giáo viên"
              className="-mb-px flex items-center gap-1 overflow-x-auto sm:gap-2"
            >
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href === "/teacher" &&
                    pathname.startsWith("/teacher/students/"));

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-xs font-medium transition-colors sm:px-3.5 sm:text-sm",
                      isActive
                        ? "border-[#2563EB] font-semibold text-[#1D4ED8]"
                        : "border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900"
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4",
                        isActive ? "text-[#2563EB]" : "text-slate-400"
                      )}
                    />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Full-Width Workspace Canvas */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
        {children}
      </main>
    </div>
  );
}
