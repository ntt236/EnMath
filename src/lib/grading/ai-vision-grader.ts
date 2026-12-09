import { z } from "zod";
import { aiGateway } from "@/lib/ai/gateway";

export const SingleWrittenGradeSchema = z.object({
  question_id: z.string(),
  image_quality: z.enum([
    "clear",
    "partially_readable",
    "unreadable",
    "off_topic",
  ]),
  detected_language: z.enum(["vi", "en", "bilingual", "unknown"]),
  transcribed_work: z.string(),
  extracted_final_answer: z
    .string()
    .describe("Đáp số cuối cùng AI đọc được từ bài làm của học sinh"),
  is_final_answer_correct: z.boolean(),
  base_score: z.number().min(0),
  english_bonus_awarded: z.boolean(),
  english_bonus_points: z.number().min(0).max(0.5),
  score_awarded: z.number().min(0),
  confidence: z.number().min(0).max(1),
  step_checks: z.array(
    z.object({
      step_name: z.string(),
      passed: z.boolean(),
      note_vi: z.string(),
    })
  ),
  english_sentence_check: z.object({
    present: z.boolean(),
    comment_vi: z.string(),
  }),
  feedback_for_attempt_1_vi: z.string(),
  feedback_final_vi: z.string(),
});

export const BatchWrittenGradeSchema = z.object({
  results: z.array(SingleWrittenGradeSchema),
});

export type SingleWrittenGrade = z.infer<typeof SingleWrittenGradeSchema>;

export interface WrittenGradingInputItem {
  questionId: string;
  questionNumber: number;
  promptEn: string;
  promptVi: string;
  referenceSolutionVi: string;
  sampleEnglishSentence: string;
  maxPoints: number;
  images: Array<{ mimeType: string; base64: string }>;
}

function roundToQuarter(score: number, maxPoints: number): number {
  const clamped = Math.max(0, Math.min(score, maxPoints));
  return Math.round(clamped * 4) / 4;
}

/**
 * Grades 1 or more written questions from a single student submission in ONE
 * batched Vision AI request via the Dual-Endpoint AI Gateway.
 *
 * Rubric (per teacher requirement):
 *  - Correct final answer (matching reference solution) => FULL base_score (max_points)
 *  - Vietnamese-only, English-only, or pure math steps + answer are ALL equally valid (no penalty)
 *  - Meaningful English math sentence / explanation => +0.25 bonus points ("Điểm thưởng Tiếng Anh")
 */
export async function gradeWrittenBatchWithAI(
  items: WrittenGradingInputItem[]
): Promise<{
  gradesByQuestionId: Map<string, SingleWrittenGrade>;
  modelUsed: string;
}> {
  if (items.length === 0) {
    return { gradesByQuestionId: new Map(), modelUsed: "none" };
  }

  const systemInstruction = `Bạn là giáo viên Toán lớp 9 chấm bài tự luận qua ảnh chụp vở học sinh.

QUY TẮC CHẤM BẮT BUỘC (ƯU TIÊN ĐÚNG ĐÁP SỐ + ĐIỂM THƯỞNG TIẾNG ANH):
1. ĐỌC & ĐỐI CHIẾU ĐÁP ÁN:
   - Bước 1: Chép lại nguyên văn bài làm nhìn thấy trong ảnh vào "transcribed_work".
   - Bước 2: Rút trích rõ đáp số cuối cùng học sinh ra được vào "extracted_final_answer".
   - Bước 3: So sánh toán học "extracted_final_answer" với "Đáp án chuẩn" của đề. Chấp nhận mọi cách viết toán học tương đương (vd: (3; 1) = (3, 1) = "x = 3, y = 1"; 3/2 = 1,5 = 1.5; 10,1 cm = 10.1 cm; bất kỳ cách giải hợp lệ nào).
2. TIÊU CHÍ CHẤM ĐIỂM GỐC ("base_score" trong thang [0, max_points], làm tròn bước 0.25):
   - KHÔNG bắt buộc trình bày tiếng Anh hay tiếng Việt: học sinh viết tiếng Việt, tiếng Anh, hay chỉ trình bày phép tính ra đúng đáp số đều hợp lệ như nhau.
   - Nếu ảnh rõ/đọc được, bài làm khớp đúng đề và RA ĐÚNG ĐÁP SỐ với đáp án chuẩn ("is_final_answer_correct": true) -> CHO TRỌN ĐIỂM GỐC (base_score = max_points), không trừ điểm khắt khe câu chữ!
   - Nếu sai đáp số nhưng có bước trung gian đúng -> cho điểm thành phần hợp lý (0.25 đến 50% max_points).
   - Nếu ảnh mờ không đọc được ("unreadable") hoặc chụp không đúng bài ("off_topic") -> base_score = 0.
3. ĐIỂM THƯỞNG TIẾNG ANH ("english_bonus_awarded" & "english_bonus_points"):
   - Nếu học sinh có viết câu kết luận hoặc giải thích bước giải bằng TIẾNG ANH hợp lý (kể cả ngữ pháp đơn giản, có lỗi nhỏ chính tả vẫn chấp nhận nếu đúng ý Toán) -> đặt "english_bonus_awarded": true, "english_bonus_points": 0.25 và khen ngợi trong "english_sentence_check.comment_vi".
   - Nếu học sinh chỉ làm bằng tiếng Việt / ký hiệu toán -> đặt "english_bonus_awarded": false, "english_bonus_points": 0 (TUYỆT ĐỐI KHÔNG TRỪ ĐIỂM!).
4. BẢO MẬT LẦN 1:
   - "feedback_for_attempt_1_vi": Nếu học sinh làm sai, chỉ nêu rõ đáp số hiện tại của em chưa khớp và gợi ý kiểm tra lại bước nào — TUYỆT ĐỐI KHÔNG tiết lộ đáp số đúng của đề!
   - "feedback_final_vi": Nhận xét đầy đủ, thân thiện cho Lần 2 và Giáo viên.
5. Chỉ trả về đúng JSON hợp lệ theo schema, không thêm text hay markdown thừa.`;

  const parts: Array<
    { text: string } | { inlineData: { mimeType: string; data: string } }
  > = [];

  parts.push({
    text: `Hãy chấm ${items.length} bài tự luận sau và trả về JSON chính xác theo cấu trúc:
{
  "results": [
    {
      "question_id": "string",
      "image_quality": "clear | partially_readable | unreadable | off_topic",
      "detected_language": "vi | en | bilingual | unknown",
      "transcribed_work": "chép lại bài học sinh",
      "extracted_final_answer": "đáp số cuối học sinh viết",
      "is_final_answer_correct": true/false,
      "base_score": number,
      "english_bonus_awarded": true/false,
      "english_bonus_points": 0 hoặc 0.25,
      "score_awarded": number,
      "confidence": number (0..1),
      "step_checks": [{ "step_name": "...", "passed": true/false, "note_vi": "..." }],
      "english_sentence_check": { "present": true/false, "comment_vi": "..." },
      "feedback_for_attempt_1_vi": "nhận xét cho Lần 1 (KHÔNG lộ đáp án chuẩn nếu sai)",
      "feedback_final_vi": "nhận xét đầy đủ"
    }
  ]
}`,
  });

  for (const item of items) {
    parts.push({
      text: `--- CÂU ${item.questionNumber} (question_id: "${item.questionId}") ---
• Điểm tối đa gốc (max_points): ${item.maxPoints}
• Đề tiếng Anh: ${item.promptEn}
• Đề tiếng Việt: ${item.promptVi}
• Đáp án chuẩn trong đề: ${item.referenceSolutionVi}
• Câu tiếng Anh gợi ý (không bắt buộc — nếu có thì cộng thưởng +0.25đ): ${item.sampleEnglishSentence || "(không bắt buộc)"}
• Số ảnh bài làm học sinh gửi kèm ngay bên dưới: ${item.images.length}`,
    });

    for (const img of item.images) {
      parts.push({
        inlineData: {
          mimeType: img.mimeType,
          data: img.base64,
        },
      });
    }
  }

  const { result: rawText, modelUsed } = await aiGateway.execute(
    async (client, model) => {
      const response = await client.models.generateContent({
        model,
        contents: [{ role: "user", parts }],
        config: {
          systemInstruction,
          temperature: 0.1,
          responseMimeType: "application/json",
        },
      });
      const txt = response.text;
      if (!txt) {
        throw new Error("Empty response from Vision AI model.");
      }
      return txt;
    }
  );

  const cleanedJson = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/, "");

  const parsedJson = JSON.parse(cleanedJson);
  const validated = BatchWrittenGradeSchema.parse(parsedJson);

  const maxPointsMap = new Map(items.map((i) => [i.questionId, i.maxPoints]));
  const gradesByQuestionId = new Map<string, SingleWrittenGrade>();

  for (const grade of validated.results) {
    const maxPts = maxPointsMap.get(grade.question_id) ?? 1.5;
    const isReadableValid =
      grade.image_quality !== "unreadable" &&
      grade.image_quality !== "off_topic";

    // Enforce deterministic rule: correct final answer -> full base_score
    const computedBase = !isReadableValid
      ? 0
      : grade.is_final_answer_correct
        ? maxPts
        : roundToQuarter(grade.base_score, maxPts);

    const bonusPts =
      isReadableValid && grade.english_bonus_awarded ? 0.25 : 0;

    // Allow bonus to add +0.25 on top of base score (displayed clearly to student & teacher)
    const finalQuestionScore =
      Math.round((computedBase + bonusPts) * 100) / 100;

    gradesByQuestionId.set(grade.question_id, {
      ...grade,
      base_score: computedBase,
      english_bonus_points: bonusPts,
      score_awarded: finalQuestionScore,
    });
  }

  return { gradesByQuestionId, modelUsed };
}
