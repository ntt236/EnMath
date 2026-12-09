import { NextResponse } from "next/server";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { loadUnitsExerciseData } from "@/lib/exercises/load-unit-exercise";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ unitId: string }> }
) {
  try {
    const student = await getStudentSession();
    if (!student) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const { unitId: rawUnitId } = await context.params;
    const unitId = Number(rawUnitId);
    if (!Number.isInteger(unitId) || unitId <= 0) {
      return NextResponse.json({ error: "unitId không hợp lệ." }, { status: 400 });
    }

    const supabase = createSupabaseAdminClient();
    const map = await loadUnitsExerciseData(supabase, student.studentId, [unitId]);
    const payload = map.get(unitId);

    if (!payload) {
      return NextResponse.json(
        { error: "Không tìm thấy bài tập." },
        { status: 404 }
      );
    }

    return NextResponse.json(payload);
  } catch (err) {
    console.error("[GET /api/student/exercises/[unitId]]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải bài tập." },
      { status: 500 }
    );
  }
}
