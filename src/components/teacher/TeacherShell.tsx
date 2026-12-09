"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, BookOpen, FileImage, LogOut, Users } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface TeacherShellProps {
  teacherName: string;
  teacherEmail: string;
  children: React.ReactNode;
}

const NAV_ITEMS = [
  { href: "/teacher", label: "Thống kê & AI Đánh giá", icon: BarChart3 },
  { href: "/teacher/submissions", label: "Bài nộp ảnh & Chấm lại", icon: FileImage },
  { href: "/teacher/classes", label: "Lớp học & Import CSV", icon: Users },
  { href: "/teacher/curriculum", label: "Tài liệu & Bài học", icon: BookOpen },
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
    <div className="flex min-h-screen flex-col bg-canvas lg:flex-row">
      {/* Sidebar (Desktop) / Top Nav (Mobile) */}
      <aside className="flex flex-col justify-between border-b border-line bg-surface lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div>
          {/* School Branding */}
          <div className="flex items-center gap-3 border-b border-line px-5 py-4">
            <div className="relative h-12 w-12 shrink-0 rounded-full border border-primary/30 bg-surface p-0.5 ring-2 ring-primary-soft shadow-card">
              <Image
                src="/assets/logos/school-logo.jpg"
                alt="Logo Trường THCS Nguyễn Phú Hường"
                fill
                sizes="48px"
                className="rounded-full object-contain p-0.5"
                priority
              />
            </div>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm font-bold text-ink-primary">
                THCS Nguyễn Phú Hường
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-primary">
                Cổng Giáo Viên · Math9
              </p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col">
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
                    "inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors",
                    isActive
                      ? "bg-primary-soft text-primary"
                      : "text-ink-secondary hover:bg-surface-hover hover:text-ink-primary"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Teacher Profile & Logout */}
        <div className="border-t border-line p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-ink-primary">
                {teacherName}
              </p>
              <p className="truncate text-[11px] text-ink-muted">
                {teacherEmail}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              title="Đăng xuất Giáo viên"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink-primary"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}
