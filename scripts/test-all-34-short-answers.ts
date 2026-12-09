import fs from "node:fs";
import path from "node:path";
import { isShortAnswerCorrect } from "../src/lib/grading/short-answer-normalizer";
import type { LessonSeed } from "../src/types/curriculum";

const lessons: LessonSeed[] = JSON.parse(
  fs.readFileSync(
    path.resolve(process.cwd(), "scripts/data/lessons.json"),
    "utf-8"
  )
);

interface Case {
  label: string;
  accepted: string[];
  shouldPass: string[];
  shouldFail: string[];
}

const customVariants: Record<string, { pass: string[]; fail: string[] }> = {
  "L01U1Q5": {
    pass: ["4", "y=4", "y = 4", "6+y=10", "6 + y = 10", "6+ y= 10", "6+y=10 => y=4"],
    fail: ["5", "6+y=11", "3x+y=10"],
  },
  "L01U1Q6": {
    pass: ["3", "k=3", "4-k=1", "4−k =1", "4- k =1", "4- k=1", "4-k=1 suy ra k=3"],
    fail: ["2", "4-k=2", "4x-y=1"],
  },
  "L02U1Q5": {
    pass: ["4", "y=4", "2y+2=10", "2y + 2 = 10"],
    fail: ["5", "2y+2=12"],
  },
  "L02U1Q6": {
    pass: ["Vô số", "vô số nghiệm", "Infinitely many", "infinitely many solutions", "Vô số / Infinitely many"],
    fail: ["vô nghiệm", "1 nghiệm", "no solution"],
  },
  "L03U1Q5": {
    pass: ["16", "x=16", "2x=32", "2x = 32"],
    fail: ["15", "2x=30"],
  },
  "L03U1Q6": {
    pass: ["8 m", "8m", "8", "w=8", "2w=16", "2w = 16"],
    fail: ["7 m", "2w=14"],
  },
  "L04U1Q5": {
    pass: ["-4", "−4", "x=-4", "-3x=12", "-3x = 12", "7-3x=19"],
    fail: ["4", "-3x=-12"],
  },
  "L04U1Q6": {
    pass: ["6", "x=6", "2x=12", "2x+5=17", "2x + 5 = 17"],
    fail: ["5", "2x=10"],
  },
  "L05U1Q5": {
    pass: ["a < 4", "a<4", "4 > a", "4>a", "3a < 12", "3a<12"],
    fail: ["a > 4", "a <= 4", "a < 5"],
  },
  "L05U1Q6": {
    pass: ["-5", "−5", "x=-5"],
    fail: ["5", "-4"],
  },
  "L06U1Q5": {
    pass: ["x ≥ −3", "x >= -3", "x>=-3", "-3 <= x", "-3<=x", "-4x <= 12", "-4x<=12"],
    fail: ["x <= -3", "x > -3", "x >= 3"],
  },
  "L07U1Q8": {
    pass: ["11/12", "11 / 12"],
    fail: ["12/11", "11/144"],
  },
  "L07U1Q9": {
    pass: ["-2, -1, 0, 1, 2", "−2, −1, 0, 1, 2", "-2;-1;0;1;2", "2, 1, 0, -1, -2"],
    fail: ["-2, -1, 0, 1", "-1, 0, 1, 2"],
  },
  "L07U1Q10": {
    pass: ["9", "x=9", "x+7=16", "x + 7 = 16"],
    fail: ["7", "x+7=15"],
  },
  "L08U1Q9": {
    pass: ["1,6", "1.6", "8/5", "0.8/0.5"],
    fail: ["1.5", "0.16"],
  },
  "L08U1Q10": {
    pass: ["x = −3 hoặc x = 3", "x=-3 hoặc x=3", "x=-3 or x=3", "±3", "+-3", "x = ±3", "-3; 3", "3, -3"],
    fail: ["3", "-3", "x = 3", "-3; 2"],
  },
  "L09U1Q8": {
    pass: ["6√3", "6*√3", "6sqrt(3)", "6√(3)"],
    fail: ["3√6", "5√3"],
  },
  "L09U1Q9": {
    pass: ["√21/6", "√(21)/6", "sqrt(21)/6", "(√21)/6"],
    fail: ["√21/12", "√7/6"],
  },
  "L09U1Q10": {
    pass: ["(√7 + 2)/3", "(√7+2)/3", "(2+√7)/3", "(sqrt(7)+2)/3", "(√(7)+2)/3"],
    fail: ["(√7-2)/3", "(√7+2)/5"],
  },
  "L10U1Q8": {
    pass: ["-0,5", "−0,5", "-0.5", "-1/2"],
    fail: ["0.5", "-0.25"],
  },
  "L10U1Q10": {
    pass: ["x = −10/3", "x=-10/3", "-10/3", "3x+2=-8", "3x + 2 = -8", "3x=-10"],
    fail: ["10/3", "3x+2=8"],
  },
  "L11U1Q5": {
    pass: ["7/25", "0.28", "0,28"],
    fail: ["25/7", "7/24"],
  },
  "L11U1Q6": {
    pass: ["5/2", "2.5", "2,5"],
    fail: ["2/5", "3/2"],
  },
  "L11U2Q5": {
    pass: ["67°", "67", "67 độ", "90-23"],
    fail: ["23°", "77"],
  },
  "L12U1Q5": {
    pass: ["9 m", "9m", "9"],
    fail: ["90 m", "4.5"],
  },
  "L12U1Q6": {
    pass: ["37°", "37", "37 deg"],
    fail: ["53°", "36"],
  },
  "L12U2Q5": {
    pass: ["6,9 m", "6.9 m", "6.9m", "6,9m", "6.9"],
    fail: ["7.5 m", "6.0"],
  },
  "L12U2Q6": {
    pass: ["3 m", "3m", "3"],
    fail: ["6 m", "3.5"],
  },
};

let totalChecks = 0;
let failures: string[] = [];

for (const l of lessons) {
  for (const u of l.units) {
    for (const q of u.questions) {
      if (q.question_type !== "short_answer") continue;
      const key = `L${String(l.lesson_number).padStart(2, "0")}U${u.unit_order}Q${q.question_number}`;
      const accepted = (q.answer_key.accepted_answers as string[]) ?? [];
      const spec: Case = {
        label: key,
        accepted,
        shouldPass: customVariants[key]?.pass ?? accepted,
        shouldFail: customVariants[key]?.fail ?? ["99999"],
      };

      for (const inp of spec.shouldPass) {
        totalChecks++;
        const r = isShortAnswerCorrect(inp, spec.accepted);
        if (!r.isCorrect) {
          failures.push(`[FAIL-PASS] ${key}: "${inp}" vs ${JSON.stringify(spec.accepted)} -> FALSE`);
        }
      }
      for (const inp of spec.shouldFail) {
        totalChecks++;
        const r = isShortAnswerCorrect(inp, spec.accepted);
        if (r.isCorrect) {
          failures.push(`[FAIL-REJECT] ${key}: "${inp}" vs ${JSON.stringify(spec.accepted)} -> TRUE (should be false)`);
        }
      }
    }
  }
}

console.log(`Tested ALL 34 Part III questions across 12 lessons (${totalChecks} assertions).`);
if (failures.length > 0) {
  console.error("FAILURES:");
  for (const f of failures) console.error(" ", f);
  process.exit(1);
}
console.log("ALL ASSERTIONS PASSED 100%!");
