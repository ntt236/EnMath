import { redirect } from "next/navigation";
import { getStudentSession } from "@/lib/auth/student-session";

export default async function StudentGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getStudentSession();
  if (!session) {
    redirect("/");
  }
  return <div className="min-h-screen bg-canvas">{children}</div>;
}
