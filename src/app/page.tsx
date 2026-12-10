import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import type { PublicClassItem } from "@/components/auth/StudentPinGate";
import { MathDoodleBackground } from "@/components/MathDoodleBackground";
import {
  GamifiedLandingClient,
  type LandingChapterCard,
} from "@/components/home/GamifiedLandingClient";
import { getStudentSession } from "@/lib/auth/student-session";
import { getCachedLandingChapters } from "@/lib/cache/curriculum-cache";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { compareVietnameseStudentName } from "@/lib/utils";

export const dynamic = "force-dynamic";

const FALLBACK_CHAPTERS: LandingChapterCard[] = [
  {
    chapter_number: 1,
    title_vi: "Phương trình và hệ phương trình bậc nhất hai ẩn",
    title_en: "Linear Equations & Systems in Two Variables",
    lesson_count: 3,
  },
  {
    chapter_number: 2,
    title_vi: "Phương trình và bất phương trình bậc nhất một ẩn",
    title_en: "Linear Equations & Inequalities in One Variable",
    lesson_count: 3,
  },
  {
    chapter_number: 3,
    title_vi: "Căn bậc hai và căn bậc ba",
    title_en: "Square Roots and Cube Roots",
    lesson_count: 4,
  },
  {
    chapter_number: 4,
    title_vi: "Hệ thức lượng trong tam giác vuông",
    title_en: "Right Triangle Trigonometry",
    lesson_count: 2,
  },
];

async function loadLandingData(): Promise<{
  classes: PublicClassItem[];
  chapters: LandingChapterCard[];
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

    const mappedClasses: PublicClassItem[] = (classes ?? []).map((cls) => {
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

    const mappedChapters: LandingChapterCard[] =
      cachedChapters.length > 0
        ? cachedChapters.slice(0, 4).map((ch) => ({
            chapter_number: ch.chapter_number,
            title_vi: ch.title_vi,
            title_en: ch.title_en,
            lesson_count: ch.lesson_count,
          }))
        : FALLBACK_CHAPTERS;

    return {
      classes: mappedClasses,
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

  return (
    <div
      className="relative flex min-h-screen flex-col"
      style={{
        backgroundColor: "#F8FAFC",
        backgroundImage: `
          linear-gradient(to right, rgba(79, 70, 229, 0.06) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(79, 70, 229, 0.06) 1px, transparent 1px),
          linear-gradient(120deg, #FEF9C3 0%, #EFF6FF 50%, #F3E8FF 100%)
        `,
        backgroundSize: "32px 32px, 32px 32px, 100% 100%",
      }}
    >
      <MathDoodleBackground />

      {/* Pop-EdTech Gradient Topbar */}
      <header
        className="relative z-20 h-14 w-full border-b-2 border-slate-900 text-white sm:h-16"
        style={{
          backgroundImage:
            "linear-gradient(90deg, #1D4ED8 0%, #4338CA 50%, #7E22CE 100%)",
        }}
      >
        <div className="mx-auto flex h-full max-w-4xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4 xl:max-w-6xl">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="relative h-8 w-8 shrink-0 overflow-hidden rounded-full border-2 border-slate-900 bg-white p-0.5 sm:h-10 sm:w-10">
              <Image
                src="/assets/logos/school-logo.jpg"
                alt="Logo Trường THCS Nguyễn Phú Hường"
                fill
                sizes="40px"
                className="rounded-full object-contain p-0.5"
                priority
              />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-0.5">
              <span className="truncate text-[13px] font-extrabold tracking-tight text-white sm:text-base">
                <span className="sm:hidden">Math 9 Bilingual</span>
                <span className="hidden sm:inline">Toán 9 Song Ngữ</span>
                <span className="hidden md:inline">
                  {" "}
                  • THCS Nguyễn Phú Hường
                </span>
              </span>
              <span className="hidden rounded-full border-2 border-slate-900 bg-[#FACC15] px-3 py-0.5 text-xs font-extrabold text-slate-950 sm:inline-flex">
                Math 9 Bilingual
              </span>
            </div>
          </div>

          <Link
            href="/teacher/login"
            className="inline-flex shrink-0 items-center gap-1 rounded-xl border-2 border-slate-900 bg-[#9333EA] px-2.5 py-1 text-xs font-bold text-white shadow-[2px_2px_0px_#0F172A] transition-all hover:bg-[#7E22CE] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none sm:gap-1.5 sm:px-4 sm:py-1.5 sm:text-sm sm:shadow-[3px_3px_0px_#0F172A]"
          >
            <span className="sm:hidden">Giáo viên</span>
            <span className="hidden sm:inline">Giáo viên đăng nhập</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" />
          </Link>
        </div>
      </header>

      <GamifiedLandingClient classes={classes} chapters={chapters} />
    </div>
  );
}
