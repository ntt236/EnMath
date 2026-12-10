import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { compareVietnameseStudentName } from "@/lib/utils";

export const dynamic = "force-dynamic";

/**
 * Public endpoint for the Zero-Friction PIN Gate.
 * Returns active classes and ONLY { id, full_name } of active students.
 * NEVER exposes pin_hash, failed_pin_attempts, or any sensitive fields.
 */
export async function GET() {
  try {
    const supabase = createSupabaseAdminClient();

    const { data: classes, error: classErr } = await supabase
      .from("classes")
      .select("id, name, academic_year")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (classErr) {
      return NextResponse.json(
        { error: "Không thể tải danh sách lớp." },
        { status: 500 }
      );
    }

    const classIds = (classes ?? []).map((c) => c.id);
    let students: Array<{ id: string; class_id: string; full_name: string }> =
      [];

    if (classIds.length > 0) {
      const { data: studentRows, error: stuErr } = await supabase
        .from("students")
        .select("id, class_id, full_name")
        .in("class_id", classIds)
        .eq("is_active", true)
        .order("full_name", { ascending: true });

      if (stuErr) {
        return NextResponse.json(
          { error: "Không thể tải danh sách học sinh." },
          { status: 500 }
        );
      }
      students = studentRows ?? [];
    }

    const result = (classes ?? []).map((cls) => ({
      id: cls.id,
      name: cls.name,
      academic_year: cls.academic_year,
      students: students
        .filter((s) => s.class_id === cls.id)
        .sort((a, b) => compareVietnameseStudentName(a.full_name, b.full_name))
        .map((s) => ({ id: s.id, full_name: s.full_name })),
    }));

    return NextResponse.json({ classes: result });
  } catch (err) {
    console.error("[GET /api/public/classes]", err);
    return NextResponse.json(
      { error: "Lỗi máy chủ khi tải danh sách lớp." },
      { status: 500 }
    );
  }
}
