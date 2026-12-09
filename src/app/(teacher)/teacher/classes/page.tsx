import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { ClassPinManager } from "@/components/teacher/ClassPinManager";

export const dynamic = "force-dynamic";

export default async function TeacherClassesPage() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/teacher/login");
  }

  return (
    <TeacherShell
      teacherName={teacher.full_name}
      teacherEmail={teacher.email}
    >
      <ClassPinManager />
    </TeacherShell>
  );
}
