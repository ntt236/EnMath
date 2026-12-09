import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import {
  StudentPinGate,
  type PublicClassItem,
} from "@/components/auth/StudentPinGate";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedLandingChapters } from "@/lib/cache/curriculum-cache";

export const dynamic = "force-dynamic";

interface ChapterRow {
  id?: number;
  chapter_number: number;
  title_vi: string;
  title_en: string;
  lesson_count: number;
}

const FALLBACK_CHAPTERS: ChapterRow[] = [
  {
    chapter_number: 1,
    title_vi: "Phương trình và hệ phương trình bậc nhất hai ẩn",
    title_en: "Linear equations and systems in two variables",
    lesson_count: 3,
  },
  {
    chapter_number: 2,
    title_vi: "Phương trình và bất phương trình bậc nhất một ẩn",
    title_en: "Linear equations and inequalities in one variable",
    lesson_count: 3,
  },
  {
    chapter_number: 3,
    title_vi: "Căn bậc hai và căn bậc ba",
    title_en: "Square roots and cube roots",
    lesson_count: 4,
  },
  {
    chapter_number: 4,
    title_vi: "Hệ thức lượng trong tam giác vuông",
    title_en: "Trigonometric ratios in right triangles",
    lesson_count: 2,
  },
];

async function loadLandingData(): Promise<{
  classes: PublicClassItem[];
  chapters: ChapterRow[];
}> {
  try {
    const supabase = createSupabaseAdminClient();
    const [{ data: classes }, cachedChapters] = await Promise.all([
      supabase
        .from("classes")
        .select("id, name, academic_year, students(id, full_name, is_active)")
        .eq("is_active", true)
        .order("name", { ascending: true }),
      getCachedLandingChapters(),
    ]);

    const mappedChapters: ChapterRow[] =
      cachedChapters.length > 0 ? cachedChapters : FALLBACK_CHAPTERS;

    return {
      classes: (classes ?? []).map((cls) => {
        const rawStudents =
          (cls.students as Array<{
            id: string;
            full_name: string;
            is_active: boolean;
          }> | null) ?? [];
        const activeStudents = rawStudents
          .filter((s) => s.is_active)
          .sort((a, b) => a.full_name.localeCompare(b.full_name, "vi"))
          .map((s) => ({ id: s.id, full_name: s.full_name }));
        return {
          id: cls.id,
          name: cls.name,
          academic_year: cls.academic_year,
          students: activeStudents,
        };
      }),
      chapters: mappedChapters,
    };
  } catch (err) {
    console.error("[HomePage loadLandingData]", err);
    return { classes: [], chapters: FALLBACK_CHAPTERS };
  }
}

export default async function HomePage() {
  const session = await getStudentSession();
  if (session) {
    redirect("/courses");
  }

  const { classes, chapters } = await loadLandingData();
  const totalLessons = chapters.reduce((sum, ch) => sum + ch.lesson_count, 0);

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      {/* Full-width Aligned Topbar (ovice grid precision) */}
      <header className="h-16 w-full border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-full max-w-5xl items-center justify-between px-4 sm:px-6">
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
              <span className="block text-sm font-semibold tracking-tight text-ink-primary">
                THCS Nguyễn Phú Hường
              </span>
              {/* <span className="block text-[11px] text-ink-muted">
                Math9 English · Hòa Tiến
              </span> */}
            </div>
          </div>

          <Link
            href="/teacher/login"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-ink-secondary transition-colors hover:border-slate-300 hover:bg-canvas hover:text-ink-primary"
          >
            Giáo viên đăng nhập
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      {/* Balanced 12-Column Grid Aligned Strictly to Header Container */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center px-4 py-8 sm:px-6 lg:py-12">
        <div className="grid w-full grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Column (7/12): Desktop only — hidden on mobile so students focus directly on login */}
          <section className="hidden space-y-5 lg:col-span-7 lg:block">
            <div className="space-y-2.5">
              <p className="font-mono text-xs font-semibold uppercase tracking-wider text-primary">
                Toán 9 Song ngữ · Kết nối tri thức với cuộc sống
              </p>
              <h1 className="text-2xl font-bold leading-tight tracking-tight text-ink-primary sm:text-[34px]">
                Học Toán lớp 9 bằng Tiếng Anh
              </h1>
              <p className="max-w-xl text-sm leading-relaxed text-ink-secondary">
                Hệ thống tự học dành cho học sinh Trường THCS Nguyễn Phú Hường — luyện từ vựng IPA, lý thuyết song ngữ, bài tập và trò chơi củng cố theo từng bài.
              </p>
            </div>

            {/* Editorial 4-Chapter Syllabus Table */}
            <div>
              <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Nội dung chương trình ({chapters.length} chương ·{" "}
                {totalLessons > 0 ? totalLessons : 12} bài học)
              </p>
              <ol className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
                {chapters.map((ch) => (
                  <li
                    key={ch.chapter_number}
                    className="flex items-center gap-3.5 px-4 py-2.5"
                  >
                    <span className="shrink-0 font-mono text-xs font-semibold text-primary">
                      {String(ch.chapter_number).padStart(2, "0")}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-ink-primary">
                        {ch.title_vi}
                      </p>
                      <p className="truncate text-xs text-ink-muted">
                        {ch.title_en}
                      </p>
                    </div>
                    <span className="ml-auto shrink-0 rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-400">
                      {ch.lesson_count} bài
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Right Column (5/12): Flat Student Login Card (Sole focus on mobile) */}
          <section className="mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-card sm:p-7">
              <div className="mb-5 border-b border-slate-100 pb-4">
                <h2 className="text-lg font-semibold tracking-tight text-ink-primary">
                  Vào lớp học
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Chọn đúng lớp và họ tên của em để vào không gian học tập.
                </p>
              </div>

              <StudentPinGate initialClasses={classes} />
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
