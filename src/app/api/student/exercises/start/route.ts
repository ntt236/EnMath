import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const StartSchema = z.object({
  unitId: z.number().int().positive(),
});

export async function POST(request: Request) {
  try {
    const student = await getStudentSession();
    if (!student) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = StartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "unitId không hợp lệ." }, { status: 400 });
    }

    const { unitId } = parsed.data;
    const supabase = createSupabaseAdminClient();

    const { data: existing } = await supabase
      .from("exercise_sessions")
      .select("id, started_at, attempts_used, is_locked, total_duration_seconds")
      .eq("student_id", student.studentId)
      .eq("unit_id", unitId)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({
        ok: true,
        session: existing,
      });
    }

    const { data: created, error } = await supabase
      .from("exercise_sessions")
      .insert({
        student_id: student.studentId,
        unit_id: unitId,
        attempts_used: 0,
        is_locked: false,
        started_at: new Date().toISOString(),
        max_score: 10.0,
      })
      .select("id, started_at, attempts_used, is_locked, total_duration_seconds")
      .single();

    if (error || !created) {
      console.error("[POST /api/student/exercises/start]", error);
      return NextResponse.json(
        { error: "Không thể khởi tạo phiên làm bài." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, session: created });
  } catch (err) {
    console.error("[POST /api/student/exercises/start]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
