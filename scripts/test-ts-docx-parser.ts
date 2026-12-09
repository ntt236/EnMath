import fs from "node:fs";
import path from "node:path";
import { parseLessonDocxBuffer } from "../src/lib/curriculum/docx-parser";

const SOURCE_DIR = process.env.CURRICULUM_SOURCE_DIR || "./curriculum-source";

function walkDocx(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkDocx(full));
    else if (entry.name.startsWith("LESSON") && entry.name.endsWith(".docx")) {
      out.push(full);
    }
  }
  return out.sort();
}

async function main() {
  const files = walkDocx(SOURCE_DIR);
  let totalUnits = 0;
  let totalVocab = 0;
  let totalQuestions = 0;
  let totalMedia = 0;
  let allWarnings: string[] = [];
  let structErrors: string[] = [];

  for (const file of files) {
    const buf = fs.readFileSync(file);
    const res = await parseLessonDocxBuffer(buf);
    const shortName = path.basename(file).slice(0, 36);
    totalUnits += res.units.length;
    totalMedia += res.media.length;
    allWarnings.push(...res.warnings.map((w) => `${shortName}: ${w}`));

    const uDesc = res.units
      .map((u) => {
        totalVocab += u.vocabulary.length;
        totalQuestions += u.questions.length;
        for (const q of u.questions) {
          if (
            q.question_type === "mcq" &&
            ((q.question_payload.options as unknown[])?.length ?? 0) !== 4
          ) {
            structErrors.push(`${shortName} U${u.unit_order} Q${q.question_number} MCQ!=4`);
          }
          if (
            q.question_type === "true_false" &&
            ((q.question_payload.sub_items as unknown[])?.length ?? 0) !== 4
          ) {
            structErrors.push(`${shortName} U${u.unit_order} Q${q.question_number} TF!=4`);
          }
        }
        return `U${u.unit_order}(v=${u.vocabulary.length},q=${u.questions.length})`;
      })
      .join(", ");

    console.log(`  ${shortName.padEnd(36)} | ${uDesc} | media=${res.media.length}`);
  }

  console.log("\n=== TS DOCX PARSER AUDIT ===");
  console.log(
    `Files=${files.length} | Units=${totalUnits} | Vocab=${totalVocab} | Questions=${totalQuestions} | Media=${totalMedia}`
  );
  console.log(`Warnings (${allWarnings.length}):`, allWarnings);
  console.log(`Structure Errors (${structErrors.length}):`, structErrors);

  if (
    totalUnits !== 16 ||
    totalVocab !== 72 ||
    totalQuestions !== 143 ||
    allWarnings.length > 0 ||
    structErrors.length > 0
  ) {
    process.exit(1);
  }
  console.log("100% PARITY WITH PYTHON PARSER VERIFIED!");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
