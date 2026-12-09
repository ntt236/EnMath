import path from "node:path";
import { config as loadDotenv } from "dotenv";
import { isShortAnswerCorrect } from "../src/lib/grading/short-answer-normalizer";
import { aiGateway } from "../src/lib/ai/gateway";

loadDotenv({ path: path.resolve(process.cwd(), ".env.local") });

async function main() {
  console.log("=== 1. SHORT-ANSWER NORMALIZER TESTS ===");
  const cases: Array<[string, string[], boolean]> = [
    ["4", ["4"], true],
    ["y = 4", ["4"], true],
    ["6+y=10", ["4"], true],
    ["6 + y = 10", ["4"], true],
    ["6+y=10 => y=4", ["4"], true],
    ["4−k =1", ["3"], true],
    ["4-k=1", ["3"], true],
    ["4-k=2", ["3"], false],
    ["3x+y=10", ["4"], false],
    ["-4", ["−4"], true],
    ["-3x=12", ["−4"], true],
    ["67", ["67°"], true],
    ["67°", ["67°"], true],
    ["6.9", ["6,9 m"], true],
    ["6,9 m", ["6,9 m"], true],
    ["11/12", ["11/12"], true],
    ["1.5", ["3/2"], true],
    ["2, 1, 0, -1, -2", ["−2, −1, 0, 1, 2"], true],
    ["5", ["4"], false],
    ["", ["4"], false],
  ];

  let passed = 0;
  for (const [input, accepted, expected] of cases) {
    const res = isShortAnswerCorrect(input, accepted);
    const ok = res.isCorrect === expected;
    if (ok) passed++;
    console.log(
      `  [${ok ? "PASS" : "FAIL"}] input="${input}" vs ${JSON.stringify(accepted)} -> ${res.isCorrect} (expected ${expected})`
    );
  }
  console.log(`Normalizer: ${passed}/${cases.length} passed.`);
  if (passed !== cases.length) process.exit(1);

  console.log("\n=== 2. LIVE DUAL-ENDPOINT AI GATEWAY SMOKE TEST ===");
  const { result, modelUsed, slotId } = await aiGateway.execute(
    async (client, model) => {
      const resp = await client.models.generateContent({
        model,
        contents: "Reply with exactly the two letters: OK",
        config: { temperature: 0 },
      });
      return (resp.text ?? "").trim();
    }
  );
  console.log(`  [PASS] slot=${slotId} | model=${modelUsed} | response="${result}"`);
}

main().catch((err) => {
  console.error("Verification failed:", err);
  process.exit(1);
});
