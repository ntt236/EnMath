import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Compass,
  GraduationCap,
  PenLine,
  Volume2,
} from "lucide-react";
import {
  StudentPinGate,
  type PublicClassItem,
} from "@/components/auth/StudentPinGate";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { compareVietnameseStudentName } from "@/lib/utils";

export const dynamic = "force-dynamic";

async function loadPublicClasses(): Promise<PublicClassItem[]> {
  try {
    const supabase = createSupabaseAdminClient();
    const { data: classes } = await supabase
      .from("classes")
      .select("id, name, academic_year, students(id, full_name, is_active)")
      .eq("is_active", true)
      .order("name", { ascending: true });

    return (classes ?? []).map((cls) => {
      const rawStudents =
        (cls.students as Array<{
          id: string;
          full_name: string;
          is_active: boolean;
        }> | null) ?? [];
      const activeStudents = rawStudents
        .filter((s) => s.is_active)
        .sort((a, b) => compareVietnameseStudentName(a.full_name, b.full_name))
        .map((s) => ({ id: s.id, full_name: s.full_name }));
      return {
        id: cls.id,
        name: cls.name,
        academic_year: cls.academic_year,
        students: activeStudents,
      };
    });
  } catch (err) {
    console.error("[HomePage loadPublicClasses]", err);
    return [];
  }
}

const FEATURE_PILLS = [
  { icon: Volume2, label: "Phát âm IPA chuẩn UK" },
  { icon: Compass, label: "Lý thuyết song ngữ" },
  { icon: PenLine, label: "Luyện đề 2 lượt" },
];

export default async function HomePage() {
  const session = await getStudentSession();
  if (session) {
    redirect("/courses");
  }

  const classes = await loadPublicClasses();

  return (
    <div
      className="flex min-h-screen flex-col bg-[#F8FAFC]"
      style={{
        backgroundImage:
          "radial-gradient(rgba(203, 213, 225, 0.75) 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      {/* Full-width Aligned Topbar */}
      <header className="h-16 w-full border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-white">
              <Image
                src="/assets/logos/school-logo.jpg"
                alt="Logo Trường THCS Nguyễn Phú Hường"
                fill
                sizes="36px"
                className="object-contain p-0.5"
                priority
              />
            </div>
            <div className="leading-tight">
              <span className="block text-sm font-semibold tracking-tight text-slate-900">
                THCS Nguyễn Phú Hường
              </span>
              <span className="block text-[11px] text-slate-500">
                Math9 English · Hòa Tiến
              </span>
            </div>
          </div>

          <Link
            href="/teacher/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
          >
            Giáo viên đăng nhập
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Main Split Workspace — Positioned Higher & Scaled Up for Crisp Presence */}
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-12 pt-8 sm:px-6 sm:pt-12 lg:pt-20">
        <div className="grid w-full grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-14">
          {/* Left Column (Desktop Only): Crisp Minimalist Academic Intro + 3 Inline Feature Pills */}
          <section className="hidden space-y-7 pt-2 lg:col-span-7 lg:block">
            <div className="space-y-4">
              <p className="inline-flex items-center gap-2 rounded-full border border-blue-200/80 bg-white/95 px-3.5 py-1.5 font-mono text-xs font-semibold uppercase tracking-wider text-[#2563EB] shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                Toán 9 Song ngữ · Kết nối tri thức với cuộc sống
              </p>

              <h1 className="text-4xl font-bold leading-[1.14] tracking-tight text-slate-900 xl:text-[48px]">
                Học Toán lớp 9
                <br />
                bằng Tiếng Anh
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-slate-600">
                Không gian tự học hiện đại dành cho học sinh Trường THCS Nguyễn Phú Hường — nắm vững thuật ngữ Toán quốc tế, hiểu sâu lý thuyết song ngữ và luyện đề thông minh theo từng bài học.
              </p>
            </div>

            {/* 3 Inline Feature Pills */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {FEATURE_PILLS.map((item) => {
                const Icon = item.icon;
                return (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white/95 px-4 py-2.5 text-sm font-medium text-slate-700 shadow-[0_2px_8px_rgba(15,23,42,0.03)]"
                  >
                    <Icon className="h-4 w-4 shrink-0 text-[#2563EB]" />
                    {item.label}
                  </span>
                );
              })}
            </div>
          </section>

          {/* Right Column: Tactile & Friendly Student Login Card (Sole focus on mobile) */}
          <section className="mx-auto w-full max-w-lg lg:col-span-5 lg:max-w-none">
            <div className="rounded-2xl border border-slate-200/90 bg-white p-7 shadow-[0_8px_30px_rgb(15,23,42,0.05)] sm:p-8">
              {/* Friendly Student Portal Identity Header */}
              <div className="mb-6 flex items-start gap-4 border-b border-slate-100 pb-5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <GraduationCap className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-600">
                    Cổng học sinh
                  </p>
                  <h2 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                    Vào lớp học
                  </h2>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">
                    Chọn đúng lớp, tên của em để bắt đầu học.
                  </p>
                </div>
              </div>

              <StudentPinGate initialClasses={classes} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
