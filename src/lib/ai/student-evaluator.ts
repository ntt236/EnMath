import { z } from "zod";
import { aiGateway } from "@/lib/ai/gateway";

export const StudentEvaluationSchema = z.object({
  overall_level: z.enum(["xuất_sắc", "khá", "trung_bình", "cần_hỗ_trợ"]),
  summary_vi: z.string(),
  math_competency_analysis: z.array(
    z.object({
      chapter_name: z.string(),
      status: z.enum(["vững", "cần_củng_cố", "yếu"]),
      observation_vi: z.string(),
    })
  ),
  english_math_vocab_gap: z.array(
    z.object({
      term_en: z.string(),
      reason_vi: z.string(),
    })
  ),
  behavior_insights_vi: z.string(),
  strengths: z.array(z.string()).min(1).max(4),
  weaknesses: z.array(z.string()).min(1).max(4),
  action_plan: z
    .array(
      z.object({
        priority: z.enum(["cao", "trung_bình"]),
        recommendation_vi: z.string(),
      })
    )
    .min(2)
    .max(4),
  parent_message_draft_vi: z.string(),
});

export type StudentEvaluationReport = z.infer<typeof StudentEvaluationSchema>;

export interface StudentMetricsSnapshot {
  student_name: string;
  class_name: string;
  units_attempted: number;
  units_completed: number;
  total_units: number;
  avg_final_score: number;
  avg_attempt_1_score: number;
  avg_score_improvement: number;
  total_study_minutes: number;
  vocab_mastered_count: number;
  vocab_needs_review_terms: string[];
  game_badges_earned: number;
  unit_details: Array<{
    chapter_title: string;
    lesson_number: number;
    unit_title: string;
    attempts_used: number;
    attempt_1_score: number | null;
    attempt_2_score: number | null;
    final_score: number | null;
    duration_minutes: number;
    part_scores?: {
      mcq: number;
      true_false: number;
      short_answer: number;
      written: number;
    };
    written_notes: string[];
  }>;
}

export async function generateStudentAiEvaluation(
  metrics: StudentMetricsSnapshot
): Promise<{ report: StudentEvaluationReport; modelUsed: string }> {
  const systemInstruction = `Bạn là cố vấn sư phạm Toán 9 song ngữ Anh – Việt tại Trường THCS Nguyễn Phú Hường.
Hãy phân tích DỮ LIỆU HỌC TẬP THỰC TẾ của học sinh và viết báo cáo đánh giá khách quan, cụ thể, giàu tính khích lệ cho Giáo viên.
QUY TẮC:
1. Chỉ dựa vào số liệu thực tế được cung cấp (tuyệt đối không bịa điểm hay bài học học sinh chưa làm).
2. Nếu học sinh mới làm ít bài hoặc chưa làm bài nào, hãy nêu rõ hiện trạng và đề xuất lộ trình khởi động phù hợp.
3. Phân tích rõ thói quen làm bài dựa trên thời gian (phút), mức tiến bộ giữa Lần 1 và Lần 2, sự chênh lệch giữa 4 dạng bài (I–IV), từ vựng tiếng Anh chưa thuộc và điểm Mini-Game.
4. Viết đoạn "parent_message_draft_vi" (2–3 câu lịch sự, tích cực) để giáo viên có thể sao chép gửi phụ huynh.
5. Trả về đúng JSON hợp lệ khớp schema, không thêm markdown thừa.`;

  const userPrompt = `Dữ liệu học tập thực tế của học sinh:
${JSON.stringify(metrics, null, 2)}

Trả về JSON theo đúng cấu trúc:
{
  "overall_level": "xuất_sắc | khá | trung_bình | cần_hỗ_trợ",
  "summary_vi": "Nhận xét tổng quan 3-4 câu",
  "math_competency_analysis": [
    { "chapter_name": "...", "status": "vững | cần_củng_cố | yếu", "observation_vi": "..." }
  ],
  "english_math_vocab_gap": [
    { "term_en": "...", "reason_vi": "..." }
  ],
  "behavior_insights_vi": "Phân tích thời gian làm bài và tiến bộ Lần 1 -> Lần 2",
  "strengths": ["..."],
  "weaknesses": ["..."],
  "action_plan": [
    { "priority": "cao | trung_bình", "recommendation_vi": "..." }
  ],
  "parent_message_draft_vi": "Tin nhắn ngắn 2-3 câu gửi phụ huynh"
}`;

  const { result: rawText, modelUsed } = await aiGateway.execute(
    async (client, model) => {
      const response = await client.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
          temperature: 0.25,
          responseMimeType: "application/json",
        },
      });
      const txt = response.text;
      if (!txt) throw new Error("Empty AI evaluation response.");
      return txt;
    }
  );

  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const report = StudentEvaluationSchema.parse(JSON.parse(cleaned));
  return { report, modelUsed };
}
