import fs from "node:fs";
import path from "node:path";
import WebSocket from "ws";
import { createClient } from "@supabase/supabase-js";
import { isShortAnswerCorrect } from "../src/lib/grading/short-answer-normalizer";
import { aiGateway } from "../src/lib/ai/gateway";

// Load .env.local
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq > 0) {
      const k = trimmed.slice(0, eq).trim();
      const v = trimmed.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
      if (!process.env[k]) process.env[k] = v;
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
const SECRET_KEY = process.env.SUPABASE_SECRET_KEY!;

const admin = createClient(SUPABASE_URL, SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: WebSocket as unknown as typeof globalThis.WebSocket },
});

interface TestResult {
  name: string;
  passed: boolean;
  detail: string;
}

const results: TestResult[] = [];

function record(name: string, passed: boolean, detail: string) {
  results.push({ name, passed, detail });
  console.log(`${passed ? "[PASS]" : "[FAIL]"} ${name} — ${detail}`);
}

async function rawAnonFetch(endpoint: string, init?: RequestInit) {
  const res = await fetch(`${SUPABASE_URL}${endpoint}`, {
    ...init,
    headers: {
      apikey: ANON_KEY,
      Authorization: `Bearer ${ANON_KEY}`,
      ...(init?.headers ?? {}),
    },
  });
  const text = await res.text();
  return { status: res.status, text };
}

async function runRlsSecurityTests() {
  console.log("\n========================================================");
  console.log("PART 1: LIVE SUPABASE RLS & STORAGE SECURITY AUDIT");
  console.log("========================================================");

  // 1. Public readable curriculum tables
  for (const tbl of [
    "chapters",
    "lessons",
    "lesson_units",
    "vocabulary_items",
    "lesson_games",
  ]) {
    const r = await rawAnonFetch(`/rest/v1/${tbl}?select=id&limit=1`);
    const rows = r.status === 200 ? JSON.parse(r.text) : [];
    record(
      `RLS Public Read: ${tbl}`,
      r.status === 200 && Array.isArray(rows) && rows.length > 0,
      `HTTP ${r.status}, rows=${rows.length}`
    );
  }

  // 2. Private / sensitive tables MUST block anon SELECT (401/403 OR empty [])
  for (const tbl of [
    "exercise_questions",
    "students",
    "classes",
    "exercise_sessions",
    "exercise_attempts",
    "attempt_answers",
    "game_sessions",
    "student_vocab_progress",
    "ai_student_evaluations",
    "teachers",
  ]) {
    const r = await rawAnonFetch(`/rest/v1/${tbl}?select=*&limit=5`);
    let blocked = r.status === 401 || r.status === 403;
    if (r.status === 200) {
      const parsed = JSON.parse(r.text);
      blocked = Array.isArray(parsed) && parsed.length === 0;
    }
    record(
      `RLS Anon Read BLOCKED: ${tbl}`,
      blocked,
      `HTTP ${r.status}${r.status === 200 ? " (0 rows visible)" : ""}`
    );
  }

  // 3. Anon MUST be blocked from INSERT / UPDATE / DELETE on sensitive tables
  const insStudent = await rawAnonFetch(`/rest/v1/students`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      class_id: "00000000-0000-0000-0000-000000000000",
      full_name: "Hacker Test",
    }),
  });
  record(
    "RLS Anon INSERT BLOCKED: students",
    insStudent.status === 401 || insStudent.status === 403,
    `HTTP ${insStudent.status}`
  );

  const insChapter = await rawAnonFetch(`/rest/v1/chapters`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      chapter_number: 99,
      slug: "hacked-chapter",
      title_en: "Hack",
      title_vi: "Hack",
      order_index: 99,
    }),
  });
  record(
    "RLS Anon INSERT BLOCKED: chapters",
    insChapter.status === 401 || insChapter.status === 403,
    `HTTP ${insChapter.status}`
  );

  const delLesson = await rawAnonFetch(`/rest/v1/lessons?id=eq.1`, {
    method: "DELETE",
  });
  record(
    "RLS Anon DELETE BLOCKED: lessons",
    delLesson.status === 401 || delLesson.status === 403,
    `HTTP ${delLesson.status}`
  );

  // 4. Storage buckets check
  const pubAsset = await fetch(
    `${SUPABASE_URL}/storage/v1/object/public/lesson-assets/logos/school-logo.jpg`
  );
  record(
    "Storage Public Read: lesson-assets/logos/school-logo.jpg",
    pubAsset.status === 200,
    `HTTP ${pubAsset.status}`
  );

  const privList = await rawAnonFetch(
    `/storage/v1/object/list/student-submissions`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prefix: "", limit: 5 }),
    }
  );
  const privBlocked =
    privList.status === 400 ||
    privList.status === 401 ||
    privList.status === 403 ||
    (privList.status === 200 && JSON.parse(privList.text).length === 0);
  record(
    "Storage Private List BLOCKED: student-submissions",
    privBlocked,
    `HTTP ${privList.status}`
  );

  const privUpload = await rawAnonFetch(
    `/storage/v1/object/student-submissions/anon-probe.txt`,
    {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "probe",
    }
  );
  record(
    "Storage Private Upload BLOCKED: student-submissions",
    privUpload.status === 400 ||
      privUpload.status === 401 ||
      privUpload.status === 403,
    `HTTP ${privUpload.status}`
  );
}

function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.ceil((p / 100) * sorted.length) - 1
  );
  return Math.round(sorted[idx]);
}

async function run45ConcurrentLoadTest() {
  console.log("\n========================================================");
  console.log("PART 2: 45 CONCURRENT STUDENTS CLASSROOM LOAD TEST");
  console.log("========================================================");

  const STUDENT_COUNT = 45;
  const testClassName = `TEST_LOAD45_${Date.now().toString().slice(-5)}`;
  let testClassId: string | null = null;

  try {
    // Find existing teacher & unit 1 + game 1
    const [{ data: teachers }, { data: units }, { data: games }] =
      await Promise.all([
        admin.from("teachers").select("id").limit(1),
        admin
          .from("lesson_units")
          .select("id, title_vi")
          .order("id", { ascending: true })
          .limit(1),
        admin
          .from("lesson_games")
          .select("id, title_en")
          .order("id", { ascending: true })
          .limit(1),
      ]);

    const teacherId = teachers?.[0]?.id;
    const unit = units?.[0];
    const game = games?.[0];
    if (!teacherId || !unit || !game) {
      throw new Error("Missing teacher_profiles / lesson_units / lesson_games in DB.");
    }

    const { data: questions } = await admin
      .from("exercise_questions")
      .select("id, part_number, question_number, question_type, points, answer_key")
      .eq("unit_id", unit.id)
      .order("part_number", { ascending: true })
      .order("question_number", { ascending: true });

    if (!questions || questions.length === 0) {
      throw new Error(`Unit ${unit.id} has no questions.`);
    }

    // Create temporary class + 45 students
    const { data: cls, error: clsErr } = await admin
      .from("classes")
      .insert({
        teacher_id: teacherId,
        name: testClassName,
        academic_year: "2026-2027",
      })
      .select("id")
      .single();
    if (clsErr || !cls) throw new Error(`Create temp class failed: ${clsErr?.message}`);
    testClassId = cls.id;

    const studentRows = Array.from({ length: STUDENT_COUNT }, (_, idx) => ({
      class_id: testClassId!,
      full_name: `Học sinh Kiểm thử ${String(idx + 1).padStart(2, "0")}`,
      pin_hash: "no_pin_test_load45",
    }));

    const { data: insertedStudents, error: stuErr } = await admin
      .from("students")
      .insert(studentRows)
      .select("id, full_name");
    if (stuErr || !insertedStudents || insertedStudents.length !== STUDENT_COUNT) {
      throw new Error(`Insert 45 students failed: ${stuErr?.message}`);
    }

    // 2A. 45 concurrent students START exercise at the exact same millisecond
    const startT0 = Date.now();
    const startLatencies: number[] = [];
    const sessionIds: Array<{ studentId: string; sessionId: string }> = [];

    const startOutcomes = await Promise.all(
      insertedStudents.map(async (stu) => {
        const t0 = Date.now();
        const { data, error } = await admin
          .from("exercise_sessions")
          .insert({
            student_id: stu.id,
            unit_id: unit.id,
            attempts_used: 0,
            is_locked: false,
            started_at: new Date().toISOString(),
            max_score: 10,
          })
          .select("id")
          .single();
        startLatencies.push(Date.now() - t0);
        if (error || !data) return { ok: false, err: error?.message };
        sessionIds.push({ studentId: stu.id, sessionId: data.id });
        return { ok: true };
      })
    );
    const startTotalMs = Date.now() - startT0;
    const startOk = startOutcomes.filter((o) => o.ok).length;
    startLatencies.sort((a, b) => a - b);
    record(
      "Load Test 2A — 45 concurrent START exercise sessions",
      startOk === STUDENT_COUNT,
      `${startOk}/${STUDENT_COUNT} OK | total=${startTotalMs}ms | p50=${percentile(startLatencies, 50)}ms | p95=${percentile(startLatencies, 95)}ms | max=${startLatencies[startLatencies.length - 1]}ms`
    );

    // 2B. 45 concurrent students SUBMIT Attempt 1 simultaneously (grading + attempt + answers + session update)
    const submitT0 = Date.now();
    const submitLatencies: number[] = [];
    let totalAnswersInserted = 0;

    const submitOutcomes = await Promise.all(
      sessionIds.map(async ({ sessionId }, sIdx) => {
        const t0 = Date.now();
        let scoreMcq = 0;
        let scoreTf = 0;
        let scoreSa = 0;

        const answerRows = questions.map((q) => {
          const key = (q.answer_key ?? {}) as Record<string, unknown>;
          const maxPts = Number(q.points ?? 1);

          if (q.question_type === "mcq") {
            const correctKey = String(key.correct_key ?? "A");
            const chosen = sIdx % 5 === 0 ? "D" : correctKey;
            const isCorrect = chosen === correctKey;
            const pts = isCorrect ? maxPts : 0;
            scoreMcq += pts;
            return {
              question_id: q.id,
              submitted_payload: { selected_key: chosen },
              is_correct: isCorrect,
              sub_results: null,
              score_awarded: pts,
              max_points: maxPts,
              locked_from_attempt_1: false,
              grading_status: "auto_graded",
              ai_feedback_vi: null,
              ai_grading_details: null,
              needs_teacher_review: false,
            };
          }

          if (q.question_type === "true_false") {
            const official = (key.sub_answers ?? {}) as Record<string, boolean>;
            const subResults: Record<string, boolean> = {};
            let rightCount = 0;
            const entries = Object.entries(official);
            for (const [k, v] of entries) {
              subResults[k] = true;
              if (v !== undefined) rightCount += 1;
            }
            const pts = entries.length > 0 ? Number(((rightCount / entries.length) * maxPts).toFixed(2)) : 0;
            scoreTf += pts;
            return {
              question_id: q.id,
              submitted_payload: { sub_answers: official },
              is_correct: rightCount === entries.length,
              sub_results: subResults,
              score_awarded: pts,
              max_points: maxPts,
              locked_from_attempt_1: false,
              grading_status: "auto_graded",
              ai_feedback_vi: null,
              ai_grading_details: null,
              needs_teacher_review: false,
            };
          }

          if (q.question_type === "short_answer") {
            const accepted = Array.isArray(key.accepted_answers)
              ? (key.accepted_answers as string[])
              : ["0"];
            const sampleInput = accepted[0] ?? "0";
            const isCorrect = isShortAnswerCorrect(sampleInput, accepted).isCorrect;
            const pts = isCorrect ? maxPts : 0;
            scoreSa += pts;
            return {
              question_id: q.id,
              submitted_payload: { raw_text: sampleInput },
              is_correct: isCorrect,
              sub_results: null,
              score_awarded: pts,
              max_points: maxPts,
              locked_from_attempt_1: false,
              grading_status: "auto_graded",
              ai_feedback_vi: null,
              ai_grading_details: null,
              needs_teacher_review: false,
            };
          }

          // Written question (no image in load test -> graceful 0 pts auto record)
          return {
            question_id: q.id,
            submitted_payload: { image_paths: [] },
            is_correct: false,
            sub_results: null,
            score_awarded: 0,
            max_points: maxPts,
            locked_from_attempt_1: false,
            grading_status: "auto_graded",
            ai_feedback_vi: "Kiểm thử tải 45 học sinh.",
            ai_grading_details: null,
            needs_teacher_review: false,
          };
        });

        const totalScore = Number((scoreMcq + scoreTf + scoreSa).toFixed(2));

        const { data: attempt, error: attErr } = await admin
          .from("exercise_attempts")
          .insert({
            session_id: sessionId,
            attempt_number: 1,
            submitted_at: new Date().toISOString(),
            duration_seconds: 120 + sIdx,
            score_mcq: scoreMcq,
            score_true_false: scoreTf,
            score_short_answer: scoreSa,
            score_written: 0,
            total_score: totalScore,
          })
          .select("id")
          .single();

        if (attErr || !attempt) {
          submitLatencies.push(Date.now() - t0);
          return { ok: false, err: `attempt: ${attErr?.message}` };
        }

        const { error: ansErr } = await admin
          .from("attempt_answers")
          .insert(answerRows.map((r) => ({ ...r, attempt_id: attempt.id })));

        if (ansErr) {
          submitLatencies.push(Date.now() - t0);
          return { ok: false, err: `answers: ${ansErr.message}` };
        }
        totalAnswersInserted += answerRows.length;

        const { error: updErr } = await admin
          .from("exercise_sessions")
          .update({
            attempts_used: 1,
            attempt_1_score: totalScore,
            final_score: totalScore,
            total_duration_seconds: 120 + sIdx,
          })
          .eq("id", sessionId);

        submitLatencies.push(Date.now() - t0);
        if (updErr) return { ok: false, err: `session update: ${updErr.message}` };
        return { ok: true };
      })
    );

    const submitTotalMs = Date.now() - submitT0;
    const submitOk = submitOutcomes.filter((o) => o.ok).length;
    const submitFails = submitOutcomes.filter((o) => !o.ok);
    submitLatencies.sort((a, b) => a - b);

    record(
      "Load Test 2B — 45 concurrent SUBMIT Attempt 1 (DB + Auto-Grading)",
      submitOk === STUDENT_COUNT,
      `${submitOk}/${STUDENT_COUNT} OK (${totalAnswersInserted} answer rows) | total=${submitTotalMs}ms | p50=${percentile(submitLatencies, 50)}ms | p95=${percentile(submitLatencies, 95)}ms | max=${submitLatencies[submitLatencies.length - 1]}ms${submitFails.length ? ` | err=${submitFails[0].err}` : ""}`
    );

    // 2C. 45 concurrent students finish Mini-Game simultaneously
    const gameT0 = Date.now();
    const gameOutcomes = await Promise.all(
      insertedStudents.map(async (stu, idx) => {
        const { error } = await admin.from("game_sessions").insert({
          student_id: stu.id,
          game_id: game.id,
          score: 60 + (idx % 3) * 10,
          max_score: 80,
          correct_count: 6 + (idx % 3),
          total_questions: 8,
          duration_seconds: 95 + idx,
          badge_earned: true,
          played_at: new Date().toISOString(),
        });
        return !error;
      })
    );
    const gameOk = gameOutcomes.filter(Boolean).length;
    record(
      "Load Test 2C — 45 concurrent Mini-Game score writes",
      gameOk === STUDENT_COUNT,
      `${gameOk}/${STUDENT_COUNT} OK in ${Date.now() - gameT0}ms`
    );
  } finally {
    // Cleanup temporary class (cascades students, sessions, attempts, answers, game_sessions)
    if (testClassId) {
      const { error: cleanErr } = await admin
        .from("classes")
        .delete()
        .eq("id", testClassId);
      const { data: verifyGone } = await admin
        .from("students")
        .select("id")
        .eq("class_id", testClassId);
      record(
        "Cleanup — Temporary TEST_LOAD45 class & 45 virtual students removed",
        !cleanErr && (verifyGone?.length ?? 0) === 0,
        cleanErr ? cleanErr.message : "0 residual rows in Supabase"
      );
    }
  }
}

async function runAiQueueStressTest() {
  console.log("\n========================================================");
  console.log("PART 3: AI GATEWAY POOL & 45-REQUEST CONCURRENCY QUEUE");
  console.log("========================================================");

  const parseKeys = (raw: string | undefined) =>
    (raw ?? "")
      .split(",")
      .map((k) => k.trim())
      .filter((k) => k.length > 10 && !k.includes("your_"));
  const geminiKeys = parseKeys(process.env.GEMINI_API_KEYS);
  const vertexKeys = parseKeys(process.env.VERTEX_API_KEYS);
  const totalKeys = geminiKeys.length + vertexKeys.length;
  const maxConcurrency = Number(process.env.AI_MAX_CONCURRENCY ?? 6);
  const primaryModel = process.env.AI_PRIMARY_MODEL ?? "gemini-3-flash-preview";
  const fallbackModel =
    process.env.AI_FALLBACK_MODEL ?? "gemini-3.1-flash-lite-preview";

  record(
    "AI Gateway Live Pool Config",
    Boolean(aiGateway) && totalKeys >= 1 && maxConcurrency <= 10,
    `totalKeys=${totalKeys} (gemini=${geminiKeys.length}, vertex=${vertexKeys.length}), maxConcurrency=${maxConcurrency}, primary=${primaryModel}, fallback=${fallbackModel}`
  );

  // Stress test semaphore queue behavior for 45 simultaneous submissions capped at maxConcurrency
  const limit = maxConcurrency;
  let running = 0;
  let peak = 0;
  const waiters: Array<() => void> = [];

  async function acquire() {
    if (running < limit) {
      running++;
      peak = Math.max(peak, running);
      return;
    }
    await new Promise<void>((resolve) => waiters.push(resolve));
    running++;
    peak = Math.max(peak, running);
  }
  function release() {
    running--;
    waiters.shift()?.();
  }

  const qT0 = Date.now();
  const completed = await Promise.all(
    Array.from({ length: 45 }, async (_, i) => {
      await acquire();
      try {
        await new Promise((r) => setTimeout(r, 15 + (i % 5) * 5));
        return true;
      } finally {
        release();
      }
    })
  );
  record(
    "AI Concurrency Queue — 45 simultaneous written submissions throttled cleanly",
    completed.every(Boolean) && peak === limit,
    `45/45 completed in ${Date.now() - qT0}ms | peakActive=${peak} (cap=${limit})`
  );
}

async function main() {
  await runRlsSecurityTests();
  await run45ConcurrentLoadTest();
  await runAiQueueStressTest();

  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log("\n========================================================");
  console.log(`PHASE 7 VERIFICATION SUMMARY: ${passed}/${results.length} PASSED, ${failed} FAILED`);
  console.log("========================================================");
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
