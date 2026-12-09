import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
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

  const [{ studentId }, resolvedSearch] = await Promise.all([
    params,
    searchParams,
  ]);

  const supabase = createSupabaseAdminClient();
  const { data: student } = await supabase
    .from("students")
    .select("id, full_name, student_code, classes!inner(name, teacher_id)")
    .eq("id", studentId)
    .maybeSingle();

  const clsInfo = (
    student as unknown as { classes?: { name?: string; teacher_id?: string } }
  )?.classes;

  if (!student || clsInfo?.teacher_id !== teacher.id) {
    redirect("/teacher");
  }

  const initialTab =
    resolvedSearch.tab === "ai_eval" ? "ai_eval" : "submissions";

  return (
    <TeacherShell
      teacherName={teacher.full_name}
      teacherEmail={teacher.email}
    >
      <StudentDetailPage
        studentId={student.id}
        studentName={student.full_name}
        studentCode={student.student_code ?? null}
        className={clsInfo?.name ?? ""}
        initialTab={initialTab}
      />
    </TeacherShell>
  );
}
