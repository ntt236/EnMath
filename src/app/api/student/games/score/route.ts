import { NextResponse } from "next/server";
import { z } from "zod";
import { getStudentSession } from "@/lib/auth/student-session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const SaveGameScoreSchema = z.object({
  gameId: z.number().int().positive(),
  score: z.number().int().min(0).max(500),
  maxScore: z.number().int().min(10).max(500),
  correctCount: z.number().int().min(0).max(50),
  totalQuestions: z.number().int().min(1).max(50),
  durationSeconds: z.number().int().min(0).max(3600),
  badgeEarned: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const student = await getStudentSession();
    if (!student) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = SaveGameScoreSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu điểm trò chơi không hợp lệ." },
        { status: 400 }
      );
    }

    const {
      gameId,
      score,
      maxScore,
      correctCount,
      totalQuestions,
      durationSeconds,
      badgeEarned,
    } = parsed.data;

    const supabase = createSupabaseAdminClient();

    // Enforce single play per student per mini-game (server-authoritative)
    const { data: existingRows, error: checkError } = await supabase
      .from("game_sessions")
      .select(
        "id, score, max_score, correct_count, total_questions, duration_seconds, badge_earned, played_at"
      )
      .eq("student_id", student.studentId)
      .eq("game_id", gameId)
      .order("played_at", { ascending: true })
      .limit(1);

    if (checkError) {
      console.error("[POST /api/student/games/score check]", checkError);
      return NextResponse.json(
        { error: "Không thể kiểm tra lịch sử trò chơi." },
        { status: 500 }
      );
    }

    if (existingRows && existingRows.length > 0) {
      const existing = existingRows[0];
      return NextResponse.json(
        {
          error:
            "Em đã hoàn thành trò chơi này rồi (mỗi học sinh chỉ được chơi 1 lượt duy nhất).",
          alreadyCompleted: true,
          completedSession: {
            score: Number(existing.score ?? 0),
            maxScore: Number(existing.max_score ?? maxScore),
            correctCount: Number(existing.correct_count ?? 0),
            totalQuestions: Number(existing.total_questions ?? totalQuestions),
            durationSeconds: Number(existing.duration_seconds ?? 0),
            badgeEarned: Boolean(existing.badge_earned),
            playedAt: existing.played_at,
          },
        },
        { status: 409 }
      );
    }

    const playedAt = new Date().toISOString();
    const { error } = await supabase.from("game_sessions").insert({
      student_id: student.studentId,
      game_id: gameId,
      score,
      max_score: maxScore,
      correct_count: correctCount,
      total_questions: totalQuestions,
      duration_seconds: durationSeconds,
      badge_earned: badgeEarned,
      played_at: playedAt,
    });

    if (error) {
      console.error("[POST /api/student/games/score]", error);
      return NextResponse.json(
        { error: "Không thể lưu điểm trò chơi." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      ok: true,
      bestScore: score,
      everEarnedBadge: badgeEarned,
      playsCount: 1,
      completedSession: {
        score,
        maxScore,
        correctCount,
        totalQuestions,
        durationSeconds,
        badgeEarned,
        playedAt,
      },
    });
  } catch (err) {
    console.error("[POST /api/student/games/score]", err);
    return NextResponse.json({ error: "Lỗi máy chủ." }, { status: 500 });
  }
}
