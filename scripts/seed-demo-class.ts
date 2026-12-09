import path from "node:path";
import { config as loadDotenv } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";

loadDotenv({ path: path.resolve(process.cwd(), ".env.local") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!,
  {
    auth: { autoRefreshToken: false, persistSession: false },
    realtime: { transport: WebSocket as unknown as typeof globalThis.WebSocket },
  }
);

async function main() {
  const teacherEmail = "giaovien.toan9@thcsnguyenphuhuong.edu.vn";
  const teacherPassword = "TeacherMath9#2026";

  // 1. Ensure demo teacher auth user exists
  const { data: userList } = await supabase.auth.admin.listUsers();
  let teacherUser = userList?.users.find((u) => u.email === teacherEmail);

  if (!teacherUser) {
    const { data, error } = await supabase.auth.admin.createUser({
      email: teacherEmail,
      password: teacherPassword,
      email_confirm: true,
    });
    if (error || !data.user) {
      throw new Error(`Failed to create teacher user: ${error?.message}`);
    }
    teacherUser = data.user;
  }

  // 2. Upsert teacher profile
  const { error: tErr } = await supabase.from("teachers").upsert(
    {
      id: teacherUser.id,
      full_name: "Cô Nguyễn Thị Minh (GV Toán 9)",
      email: teacherEmail,
      school_name: "THCS Nguyễn Phú Hường",
      role: "teacher",
    },
    { onConflict: "id" }
  );
  if (tErr) throw new Error(`Teacher profile: ${tErr.message}`);

  // 3. Upsert demo class 9A1
  const { data: cls, error: cErr } = await supabase
    .from("classes")
    .upsert(
      {
        teacher_id: teacherUser.id,
        name: "9A1",
        academic_year: "2026-2027",
        is_active: true,
      },
      { onConflict: "teacher_id,name,academic_year" }
    )
    .select("id")
    .single();
  if (cErr || !cls) throw new Error(`Class 9A1: ${cErr?.message}`);

  // 4. Upsert demo students with bcrypt-hashed 4-digit PINs via RPC
  const demoStudents = [
    { name: "Nguyễn Văn An", pin: "1508", code: "9A1-01" },
    { name: "Trần Thị Bình", pin: "2009", code: "9A1-02" },
    { name: "Lê Minh Khang", pin: "1234", code: "9A1-03" },
  ];

  for (const stu of demoStudents) {
    const { error } = await supabase.rpc("upsert_student_with_pin", {
      p_class_id: cls.id,
      p_full_name: stu.name,
      p_pin: stu.pin,
      p_student_code: stu.code,
      p_pin_hint: "Demo test PIN",
    });
    if (error) throw new Error(`Student ${stu.name}: ${error.message}`);
  }

  console.log("=== DEMO CLASS SEEDED ===");
  console.log("Class: 9A1");
  for (const stu of demoStudents) {
    console.log(`  - ${stu.name} | PIN: ${stu.pin}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
