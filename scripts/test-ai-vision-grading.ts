import fs from "node:fs";
import path from "node:path";
import { config as loadDotenv } from "dotenv";
import { gradeWrittenBatchWithAI } from "../src/lib/grading/ai-vision-grader";

loadDotenv({ path: path.resolve(process.cwd(), ".env.local") });

const SCRATCH =
  "C:\\Users\\Admin\\.gemini\\antigravity\\brain\\709d9e40-b644-4ac5-9530-bd0c431d3aba\\scratch";

function readB64(name: string): string {
  return fs.readFileSync(path.join(SCRATCH, name)).toString("base64");
}

async function main() {
  const baseMeta = {
    questionNumber: 8,
    promptEn: "Check (1; 2) and (3; 1) in the system x + y = 4 and 2x − y = 5.",
    promptVi: "Kiểm tra (1; 2) và (3; 1) trong hệ x + y = 4 và 2x − y = 5.",
    referenceSolutionVi:
      "Thay (1; 2) vào phương trình đầu được 1 + 2 = 3 ≠ 4 nên không là nghiệm. Thay (3; 1) được 3 + 1 = 4 và 6 − 1 = 5 nên (3; 1) là nghiệm của hệ.",
    sampleEnglishSentence: "The ordered pair (3, 1) satisfies both equations.",
    maxPoints: 1.5,
  };

  console.log("Calling gradeWrittenBatchWithAI on 3 live student test images...");
  const { gradesByQuestionId, modelUsed } = await gradeWrittenBatchWithAI([
    {
      ...baseMeta,
      questionId: "case1_vi_correct",
      images: [{ mimeType: "image/png", base64: readB64("case1_vi_correct.png") }],
    },
    {
      ...baseMeta,
      questionId: "case2_bilingual_bonus",
      images: [
        { mimeType: "image/png", base64: readB64("case2_bilingual_bonus.png") },
      ],
    },
    {
      ...baseMeta,
      questionId: "case3_wrong",
      images: [{ mimeType: "image/png", base64: readB64("case3_wrong.png") }],
    },
  ]);

  console.log(`Model used: ${modelUsed}\n`);

  const c1 = gradesByQuestionId.get("case1_vi_correct");
  const c2 = gradesByQuestionId.get("case2_bilingual_bonus");
  const c3 = gradesByQuestionId.get("case3_wrong");

  for (const [name, g] of [
    ["CASE 1 (VI only, correct)", c1],
    ["CASE 2 (English, correct + bonus)", c2],
    ["CASE 3 (Wrong answer)", c3],
  ] as const) {
    console.log(`=== ${name} ===`);
    console.log("  extracted_final_answer :", g?.extracted_final_answer);
    console.log("  is_final_answer_correct:", g?.is_final_answer_correct);
    console.log("  base_score             :", g?.base_score, "/ 1.5");
    console.log("  english_bonus_awarded  :", g?.english_bonus_awarded, `(+${g?.english_bonus_points})`);
    console.log("  score_awarded          :", g?.score_awarded);
    console.log("  feedback_attempt_1     :", g?.feedback_for_attempt_1_vi);
    console.log("  feedback_final         :", g?.feedback_final_vi);
  }

  const ok1 =
    c1?.is_final_answer_correct === true &&
    c1.base_score === 1.5 &&
    c1.english_bonus_points === 0;
  const ok2 =
    c2?.is_final_answer_correct === true &&
    c2.base_score === 1.5 &&
    c2.english_bonus_awarded === true &&
    c2.english_bonus_points === 0.25 &&
    c2.score_awarded === 1.75;
  const ok3 =
    c3?.is_final_answer_correct === false &&
    (c3?.base_score ?? 9) < 1.5;

  console.log(`\nASSERTIONS: Case1=${ok1} | Case2=${ok2} | Case3=${ok3}`);
  if (!ok1 || !ok2 || !ok3) {
    process.exit(1);
  }
  console.log("ALL 3 LIVE VISION AI GRADING CASES PASSED 100%!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
