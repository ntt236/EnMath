import { redirect } from "next/navigation";
import { getTeacherSession } from "@/lib/auth/teacher-auth";
import { TeacherShell } from "@/components/teacher/TeacherShell";
import { WrittenSubmissionsManager } from "@/components/teacher/WrittenSubmissionsManager";

export const dynamic = "force-dynamic";

export default async function TeacherWrittenSubmissionsPage() {
  const teacher = await getTeacherSession();
  if (!teacher) {
    redirect("/teacher/login");
  }

  return (
    <TeacherShell
      teacherName={teacher.full_name}
      teacherEmail={teacher.email}
    >
      <WrittenSubmissionsManager />
    </TeacherShell>
  );
}
