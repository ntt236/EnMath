import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const VocabProgressSchema = z.object({
  vocabId: z.number().int().positive(),
  status: z.enum(["needs_review", "mastered"]),
});

export async function POST(request: Request) {
  try {
    const session = await getStudentSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = VocabProgressSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu từ vựng không hợp lệ." },
        { status: 400 }
      );
    }

    const { vocabId, status } = parsed.data;
    const supabase = createSupabaseAdminClient();

    // Check existing review count
    const { data: existing } = await supabase
      .from("student_vocab_progress")
      .select("review_count")
      .eq("student_id", session.studentId)
      .eq("vocab_id", vocabId)
      .maybeSingle();

    const nextReviewCount = (existing?.review_count ?? 0) + 1;

    const { error } = await supabase.from("student_vocab_progress").upsert(
      {
        student_id: session.studentId,
        vocab_id: vocabId,
        status,
        review_count: nextReviewCount,
        last_reviewed_at: new Date().toISOString(),
      },
      { onConflict: "student_id,vocab_id" }
    );

    if (error) {
      console.error("[POST /api/student/vocab-progress]", error);
      return NextResponse.json(
        { error: "Không thể lưu tiến độ từ vựng." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      vocabId,
      status,
      reviewCount: nextReviewCount,
    });
  } catch (err) {
    console.error("[POST /api/student/vocab-progress]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
