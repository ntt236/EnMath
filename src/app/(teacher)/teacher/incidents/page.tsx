import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { TeacherIncidentsCenter } from "@/components/teacher/TeacherIncidentsCenter";

export const dynamic = "force-dynamic";

export default async function TeacherIncidentsPage() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/teacher/login");
  }

  return (
    <TeacherShell
      teacherName={teacher.full_name}
      teacherEmail={teacher.email}
    >
      <TeacherIncidentsCenter />
    </TeacherShell>
  );
}
