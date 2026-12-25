import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getCachedCourseCatalog } from "@/lib/cache/curriculum-cache";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { StudentDetailPage } from "@/components/teacher/StudentDetailPage";

export const dynamic = "force-dynamic";

export default async function TeacherStudentDetailRoute({
  params,
  searchParams,
}: {
  params: Promise<{ studentId: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/teacher/login");
  }

  const [{ studentId }, resolvedSearch, catalog] = await Promise.all([
    params,
    searchParams,
    getCachedCourseCatalog(),
  ]);

  const supabase = createSupabaseAdminClient();
  const [{ data: student }, { data: teacherClasses }] = await Promise.all([
    supabase
      .from("students")
      .select("id, full_name, student_code, class_id, classes!inner(name, teacher_id)")
      .eq("id", studentId)
      .maybeSingle(),
    supabase
      .from("classes")
      .select("id, name")
      .eq("teacher_id", teacher.id)
      .eq("is_active", true)
      .order("name", { ascending: true }),
  ]);

  const clsInfo = (
    student as unknown as { classes?: { name?: string; teacher_id?: string } }
  )?.classes;

  if (!student || (clsInfo?.teacher_id !== teacher.id && teacher.role !== "admin")) {
    redirect("/teacher");
  }

  const initialTab =
    resolvedSearch.tab === "ai_eval"
      ? "ai_eval"
      : resolvedSearch.tab === "admin"
        ? "admin"
        : "submissions";

  return (
    <TeacherShell
      teacherName={teacher.full_name}
      teacherEmail={teacher.email}
    >
      <StudentDetailPage
        studentId={student.id}
        studentName={student.full_name}
        studentCode={student.student_code ?? null}
        classId={student.class_id}
        className={clsInfo?.name ?? ""}
        teacherClasses={teacherClasses ?? []}
        lessons={catalog.lessons.map((l) => ({
          id: l.id,
          lesson_number: l.lesson_number,
          title_vi: l.title_vi,
        }))}
        initialTab={initialTab}
      />
    </TeacherShell>
  );
}
