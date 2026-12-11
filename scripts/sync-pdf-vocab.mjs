/**
 * Syncs the full 18-page Grade 9 Bilingual Math Key Vocabulary PDF
 * into scripts/data/lessons.json AND live Supabase `vocabulary_items`.
 *
 * Strategy:
 * - Preserves all existing non-overlapping curriculum terms.
 * - Merges/upgrades exact & near-exact overlapping terms with PDF UK IPA + KaTeX Example sentences.
 * - Splits multi-term PDF cells into clean individual flashcards.
 * - Fixes verified source typos (Lesson 1 `x+3y=3` -> `x+3y=2`, Lesson 2 `in terms y` -> `in terms of y`,
 *   Lesson 3 `phương trình` -> `hệ phương trình`, Lesson 11 `complementar y angles` -> `complementary angles`).
 */

import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";

const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].trim();
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SECRET_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
  realtime: { transport: WebSocket },
});

/**
 * Key format: `${lesson_number}-${unit_order}`
 * Each entry can optionally list `replaces` (existing term_en values to merge/upgrade cleanly).
 */
const PDF_VOCAB_BY_UNIT = {
  "1-1": [
    {
      term_en: "linear equation in two variables",
      ipa_uk: "/ˈlɪniər ɪˈkweɪʒən ɪn tuː ˈveəriəbəlz/",
      meaning_vi: "phương trình bậc nhất hai ẩn",
      example_math_latex: "$x + 3y = 2$ is a linear equation in two variables.",
    },
    {
      term_en: "ordered pair",
      replaces: ["ordered pair"],
      ipa_uk: "/ˈɔːdəd peə/",
      meaning_vi: "cặp số sắp thứ tự",
      example_math_latex:
        "The ordered pair $(2, 0)$ is a solution of the equation $x + 3y = 2$.",
    },
    {
      term_en: "solution",
      ipa_uk: "/səˈluːʃən/",
      meaning_vi: "nghiệm",
      example_math_latex:
        "The ordered pair $(2, 0)$ is a solution of the equation $x + 3y = 2$.",
    },
    {
      term_en: "general solution",
      ipa_uk: "/ˈdʒenərəl səˈluːʃən/",
      meaning_vi: "nghiệm tổng quát",
      example_math_latex:
        "$\\left(x, \\frac{2 - x}{3}\\right)$ is the general solution of the equation $x + 3y = 2$.",
    },
    {
      term_en: "geometric representation",
      ipa_uk: "/ˌdʒiːəˈmetrɪk ˌreprɪzenˈteɪʃən/",
      meaning_vi: "biểu diễn hình học",
      example_math_latex:
        "The geometric representation of the general solution $\\left(x, \\frac{2 - x}{3}\\right)$ is a line.",
    },
    {
      term_en: "line",
      ipa_uk: "/laɪn/",
      meaning_vi: "đường thẳng",
      example_math_latex:
        "The geometric representation of the general solution $\\left(x, \\frac{2 - x}{3}\\right)$ is a line.",
    },
    {
      term_en: "system",
      ipa_uk: "/ˈsɪstəm/",
      meaning_vi: "hệ",
      example_math_latex:
        "$\\begin{cases} x + y = 2 \\\\ x + 3y = 2 \\end{cases}$ is a system of two linear equations in two variables.",
    },
    {
      term_en: "intersect",
      ipa_uk: "/ˌɪntəˈsekt/",
      meaning_vi: "giao / cắt",
      example_math_latex:
        "If two lines intersect at one point, the system has a unique solution.",
    },
    {
      term_en: "parallel",
      ipa_uk: "/ˈpærəlel/",
      meaning_vi: "song song",
      example_math_latex:
        "If two lines are parallel, the system has no solution.",
    },
    {
      term_en: "coincide",
      ipa_uk: "/ˌkəʊɪnˈsaɪd/",
      meaning_vi: "trùng",
      example_math_latex:
        "If two lines coincide, the system has infinitely many solutions.",
    },
    {
      term_en: "infinitely many (solutions)",
      ipa_uk: "/ˈɪnfɪnətli ˈmeni (səˈluːʃənz)/",
      meaning_vi: "vô số nghiệm",
      example_math_latex:
        "Any linear equation in two variables has infinitely many solutions.",
    },
  ],

  "2-1": [
    {
      term_en: "substitution method",
      replaces: ["Substitution"],
      ipa_uk: "/ˌsʌbstɪˈtjuːʃən ˈmeθəd/",
      meaning_vi: "phương pháp thế",
      example_math_latex:
        "To solve by the substitution method, we express $x$ in terms of $y$.",
    },
    {
      term_en: "elimination method",
      replaces: ["Elimination"],
      ipa_uk: "/ɪˌlɪmɪˈneɪʃən ˈmeθəd/",
      meaning_vi: "phương pháp cộng đại số",
      example_math_latex:
        "To solve by the elimination method, we add or subtract the equations.",
    },
    {
      term_en: "solution",
      ipa_uk: "/səˈluːʃən/",
      meaning_vi: "nghiệm",
      example_math_latex:
        "$(x, y) = (2, 0)$ is a solution of the system of equations $\\begin{cases} x + y = 2 \\\\ x + 3y = 2 \\end{cases}$.",
    },
    {
      term_en: "unique solution",
      replaces: ["unique solution"],
      ipa_uk: "/juːˈniːk səˈluːʃən/",
      meaning_vi: "nghiệm duy nhất",
      example_math_latex:
        "If two lines intersect at one point, the system has a unique solution.",
    },
    {
      term_en: "no solution",
      ipa_uk: "/nəʊ səˈluːʃən/",
      meaning_vi: "vô nghiệm",
      example_math_latex:
        "If two lines are parallel, the system has no solution.",
    },
    {
      term_en: "infinitely many solutions",
      replaces: ["infinitely many solutions"],
      ipa_uk: "/ˈɪnfɪnətli ˈmeni səˈluːʃənz/",
      meaning_vi: "vô số nghiệm",
      example_math_latex:
        "If two lines coincide, the system has infinitely many solutions.",
    },
  ],

  "3-1": [
    {
      term_en: "variable / unknown",
      ipa_uk: "/ˈveəriəbəl/, /ʌnˈnəʊn/",
      meaning_vi: "biến số / ẩn số",
      example_math_latex:
        "Let $x$ and $y$ be the unknowns representing the number of students in class A and B, respectively.",
    },
    {
      term_en: "condition",
      ipa_uk: "/kənˈdɪʃən/",
      meaning_vi: "điều kiện",
      example_math_latex: "The condition for the variables is $x > y > 0$.",
    },
    {
      term_en: "system of equations",
      ipa_uk: "/ˈsɪstəm əv ɪˈkweɪʒənz/",
      meaning_vi: "hệ phương trình",
      example_math_latex:
        "Using the given information, we obtain the system of equations: $\\begin{cases} x + y = 25 \\\\ x - y = 1 \\end{cases}$.",
    },
  ],

  "4-1": [
    {
      term_en: "linear equation in one variable",
      ipa_uk: "/ˈlɪniər ɪˈkweɪʒən ɪn wʌn ˈveəriəbəl/",
      meaning_vi: "phương trình bậc nhất một ẩn",
      example_math_latex:
        "A linear equation in one variable is of the form $ax + b = 0$ for $(a \\neq 0)$.",
    },
  ],

  "4-2": [
    {
      term_en: "factor (v)",
      ipa_uk: "/ˈfæktə/",
      meaning_vi: "phân tích thành nhân tử",
      example_math_latex:
        "To solve $x^2 - 1 = 0$, we factor $x^2 - 1 = (x + 1)(x - 1)$.",
    },
    {
      term_en: "product equation",
      ipa_uk: "/ˈprɒdʌkt ɪˈkweɪʒən/",
      meaning_vi: "phương trình tích",
      example_math_latex: "$(x + 1)(x - 1) = 0$ is a product equation.",
    },
    {
      term_en: "denominator",
      replaces: ["denominator"],
      ipa_uk: "/dɪˈnɒmɪneɪtə/",
      meaning_vi: "mẫu số / mẫu thức",
      example_math_latex:
        "In the expression $\\frac{x + 1}{x - 1}$, $x - 1$ is the denominator.",
    },
    {
      term_en: "common denominator",
      ipa_uk: "/ˈkɒmən dɪˈnɒmɪneɪtə/",
      meaning_vi: "mẫu số chung / mẫu thức chung",
      example_math_latex:
        "The common denominator of $\\frac{1}{x - 1}$ and $\\frac{1}{x + 1}$ is $(x + 1)(x - 1)$.",
    },
    {
      term_en: "restriction",
      ipa_uk: "/rɪˈstrɪkʃən/",
      meaning_vi: "điều kiện xác định",
      example_math_latex:
        "The restriction of the expression $\\frac{x + 1}{x - 1}$ is $x \\neq 1$.",
    },
    {
      term_en: "Zero-Product Property",
      replaces: ["zero product"],
      ipa_uk: "/ˈzɪərəʊ ˈprɒdʌkt ˈprɒpəti/",
      meaning_vi: "Tính chất Tích bằng 0",
      example_math_latex:
        "By the Zero-Product Property, if $A \\cdot B = 0$ then either $A = 0$ or $B = 0$.",
    },
  ],

  "5-1": [
    {
      term_en: "inequality",
      replaces: ["inequality"],
      ipa_uk: "/ˌɪnɪˈkwɒləti/",
      meaning_vi: "bất đẳng thức",
      example_math_latex:
        "An inequality is a mathematical statement comparing two expressions.",
    },
    {
      term_en: "left-hand side (LHS)",
      ipa_uk: "/ˌleft hænd ˈsaɪd/ (/ˌel eɪtʃ ˈes/)",
      meaning_vi: "vế trái",
      example_math_latex: "In the inequality $a < b$, $a$ is the left-hand side.",
    },
    {
      term_en: "right-hand side (RHS)",
      ipa_uk: "/ˌraɪt hænd ˈsaɪd/ (/ˌɑː eɪtʃ ˈes/)",
      meaning_vi: "vế phải",
      example_math_latex: "In the inequality $a < b$, $b$ is the right-hand side.",
    },
    {
      term_en: "transitive property",
      ipa_uk: "/ˈtrænsətɪv ˈprɒpəti/",
      meaning_vi: "tính chất bắc cầu",
      example_math_latex:
        "If $a < b$ and $b < c$, then $a < c$ by the transitive property.",
    },
    {
      term_en: "same sense / direction",
      ipa_uk: "/seɪm sens/, /seɪm dəˈrekʃən/",
      meaning_vi: "cùng chiều",
      example_math_latex:
        "$a < b$ and $c < d$ are inequalities of the same direction.",
    },
    {
      term_en: "opposite sense / direction",
      ipa_uk: "/ˈɒpəzɪt sens/, /ˈɒpəzɪt dəˈrekʃən/",
      meaning_vi: "ngược chiều",
      example_math_latex:
        "$a < b$ and $c > d$ are inequalities of the opposite direction.",
    },
    {
      term_en: "inequality sign",
      ipa_uk: "/ˌɪnɪˈkwɒləti saɪn/",
      meaning_vi: "dấu bất đẳng thức",
      example_math_latex:
        "When multiplying by a negative number, reverse the inequality sign.",
    },
  ],

  "6-1": [
    {
      term_en: "inequality",
      ipa_uk: "/ˌɪnɪˈkwɒləti/",
      meaning_vi: "bất phương trình",
      example_math_latex:
        "An inequality is a mathematical statement comparing two expressions.",
    },
    {
      term_en: "linear inequality in one variable",
      replaces: ["linear inequality"],
      ipa_uk: "/ˈlɪniər ˌɪnɪˈkwɒləti ɪn wʌn ˈveəriəbəl/",
      meaning_vi: "bất phương trình bậc nhất một ẩn",
      example_math_latex:
        "$3x - 1 < 0$ is a linear inequality with a variable $x$.",
    },
    {
      term_en: "left-hand side (LHS)",
      ipa_uk: "/ˌleft hænd ˈsaɪd/ (/ˌel eɪtʃ ˈes/)",
      meaning_vi: "vế trái",
      example_math_latex:
        "In the inequality $3x - 1 < 5$, $3x - 1$ is the left-hand side.",
    },
    {
      term_en: "right-hand side (RHS)",
      ipa_uk: "/ˌraɪt hænd ˈsaɪd/ (/ˌɑː eɪtʃ ˈes/)",
      meaning_vi: "vế phải",
      example_math_latex:
        "In the inequality $3x - 1 < 5$, $5$ is the right-hand side.",
    },
    {
      term_en: "inequality sign",
      ipa_uk: "/ˌɪnɪˈkwɒləti saɪn/",
      meaning_vi: "dấu bất đẳng thức",
      example_math_latex:
        "When multiplying by a negative number, reverse the inequality sign.",
    },
    {
      term_en: "solution",
      ipa_uk: "/səˈluːʃən/",
      meaning_vi: "nghiệm",
      example_math_latex:
        "$x = 0$ is a solution of the inequality $3x - 6 < 0$.",
    },
  ],

  "7-1": [
    {
      term_en: "square root of a (n)",
      replaces: ["square root"],
      ipa_uk: "/skweə ruːt əv eɪ/",
      meaning_vi: "căn bậc hai của a",
      example_math_latex:
        "A square root of $81$ is a number $x$ such that $x^2 = 81$.",
    },
    {
      term_en: "principal square root (n)",
      replaces: ["principal square root"],
      ipa_uk: "/ˈprɪnsəpəl skweə ruːt/",
      meaning_vi: "căn bậc hai số học (√a)",
      example_math_latex:
        "The principal square root of $81$ is $9$, written $\\sqrt{81} = 9$.",
    },
    {
      term_en: "opposite numbers (n)",
      ipa_uk: "/ˈɒpəzɪt ˈnʌmbəz/",
      meaning_vi: "hai số đối nhau",
      example_math_latex:
        "A positive number has two square roots, which are opposite numbers.",
    },
    {
      term_en: "non-negative (adj)",
      replaces: ["non-negative"],
      ipa_uk: "/ˌnɒn ˈneɡətɪv/",
      meaning_vi: "không âm",
      example_math_latex:
        "A negative number has no square root; $0$ has exactly one.",
    },
    {
      term_en: "negative / positive (adj)",
      ipa_uk: "/ˈneɡətɪv/, /ˈpɒzətɪv/",
      meaning_vi: "âm / dương",
      example_math_latex:
        "A negative number has no square root; $0$ has exactly one.",
    },
    {
      term_en: "square root expression (n)",
      ipa_uk: "/skweə ruːt ɪkˈspreʃən/",
      meaning_vi: "căn thức bậc hai (√A)",
      example_math_latex: "$\\sqrt{2x + 1}$ is a square root expression.",
    },
    {
      term_en: "radicand (n)",
      replaces: ["radicand"],
      ipa_uk: "/ˈrædɪkænd/",
      meaning_vi: "biểu thức dưới dấu căn",
      example_math_latex: "The radicand of $\\sqrt{5 - 2x}$ is $5 - 2x$.",
    },
    {
      term_en: "the expression under the root",
      ipa_uk: "/ði ɪkˈspreʃən ˈʌndə ðə ruːt/",
      meaning_vi: "biểu thức lấy căn",
      example_math_latex: "The radicand of $\\sqrt{5 - 2x}$ is $5 - 2x$.",
    },
    {
      term_en: "to be defined (v)",
      replaces: ["defined"],
      ipa_uk: "/tə bi dɪˈfaɪnd/",
      meaning_vi: "xác định",
      example_math_latex: "$\\sqrt{A}$ is defined when $A \\ge 0$.",
    },
    {
      term_en: "condition for … to be defined",
      ipa_uk: "/kənˈdɪʃən fə … tə bi dɪˈfaɪnd/",
      meaning_vi: "điều kiện xác định",
      example_math_latex: "$\\sqrt{A}$ is defined when $A \\ge 0$.",
    },
    {
      term_en: "absolute value (n)",
      replaces: ["absolute value"],
      ipa_uk: "/ˈæbsəluːt ˈvæljuː/",
      meaning_vi: "giá trị tuyệt đối (|A|)",
      example_math_latex: "For every real number $a$, $\\sqrt{a^2} = |a|$.",
    },
    {
      term_en: "identity (n)",
      ipa_uk: "/aɪˈdentəti/",
      meaning_vi: "hằng đẳng thức",
      example_math_latex: "Apply the identity $\\sqrt{A^2} = |A|$.",
    },
    {
      term_en: "to simplify an expression (v)",
      ipa_uk: "/tə ˈsɪmplɪfaɪ ən ɪkˈspreʃən/",
      meaning_vi: "rút gọn biểu thức",
      example_math_latex: "Simplify $\\sqrt{1 - 2x + x^2}$ for $x > 2$.",
    },
    {
      term_en: "to round to two decimal places (v)",
      ipa_uk: "/tə raʊnd tə tuː ˈdesɪməl ˈpleɪsɪz/",
      meaning_vi: "làm tròn đến chữ số thập phân thứ hai",
      example_math_latex:
        "Rounding to two decimal places, we obtain $\\sqrt{11.1} \\approx 3.33$.",
    },
    {
      term_en: "hypotenuse (n)",
      ipa_uk: "/haɪˈpɒtənjuːz/",
      meaning_vi: "cạnh huyền",
      example_math_latex:
        "Find the length of the hypotenuse $BC$ of the right-angled triangle $ABC$.",
    },
    {
      term_en: "right-angled triangle (n)",
      ipa_uk: "/ˌraɪt æŋɡəld ˈtraɪæŋɡəl/",
      meaning_vi: "tam giác vuông",
      example_math_latex:
        "Find the length of the hypotenuse $BC$ of the right-angled triangle $ABC$.",
    },
  ],

  "8-1": [
    {
      term_en: "to take the square root of (v)",
      ipa_uk: "/tə teɪk ðə skweə ruːt əv/",
      meaning_vi: "khai căn bậc hai",
      example_math_latex:
        "Taking the square root of a product, we obtain $\\sqrt{100 \\cdot 4} = 10 \\cdot 2$.",
    },
    {
      term_en: "product",
      replaces: ["product"],
      ipa_uk: "/ˈprɒdʌkt/",
      meaning_vi: "tích",
      example_math_latex:
        "The square root of a product is the product of the square roots.",
    },
    {
      term_en: "quotient",
      replaces: ["quotient"],
      ipa_uk: "/ˈkwəʊʃənt/",
      meaning_vi: "thương",
      example_math_latex:
        "The square root of a quotient is the quotient of the square roots.",
    },
    {
      term_en: "to hold (v)",
      ipa_uk: "/tə həʊld/",
      meaning_vi: "đúng, có hiệu lực",
      example_math_latex:
        "The rule $\\sqrt{A} \\cdot \\sqrt{B} = \\sqrt{AB}$ holds when $A \\ge 0$ and $B \\ge 0$.",
    },
    {
      term_en: "the rule holds when …",
      ipa_uk: "/ðə ruːl həʊldz wen …/",
      meaning_vi: "quy tắc đúng khi …",
      example_math_latex:
        "The rule $\\sqrt{A} \\cdot \\sqrt{B} = \\sqrt{AB}$ holds when $A \\ge 0$ and $B \\ge 0$.",
    },
    {
      term_en: "non-negative (adj)",
      ipa_uk: "/ˌnɒn ˈneɡətɪv/",
      meaning_vi: "không âm (A ≥ 0)",
      example_math_latex: "Both radicands must be non-negative.",
    },
    {
      term_en: "strictly positive (adj)",
      ipa_uk: "/ˈstrɪktli ˈpɒzətɪv/",
      meaning_vi: "dương thực sự (B > 0)",
      example_math_latex: "For the quotient rule, $B$ must be strictly positive.",
    },
    {
      term_en: "to take out of the root sign (v)",
      ipa_uk: "/tə teɪk aʊt əv ðə ruːt saɪn/",
      meaning_vi: "đưa ra ngoài dấu căn",
      example_math_latex:
        "Taking $10x$ out of the root sign, we obtain $\\sqrt{100x^2} = |10x|$.",
    },
    {
      term_en: "to factorise (v)",
      ipa_uk: "/tə ˈfæktəraɪz/",
      meaning_vi: "phân tích thành nhân tử",
      example_math_latex:
        "Factorise $\\sqrt{ab} - 4\\sqrt{a}$ for $a \\ge 0$ and $b \\ge 0$.",
    },
    {
      term_en: "common factor (n)",
      ipa_uk: "/ˈkɒmən ˈfæktə/",
      meaning_vi: "nhân tử chung",
      example_math_latex: "The two terms have the common factor $\\sqrt{a}$.",
    },
    {
      term_en: "perfect square (n)",
      ipa_uk: "/ˈpɜːfɪkt skweə/",
      meaning_vi: "số chính phương",
      example_math_latex:
        "Write $1815 : 15$ as a perfect square before taking the root.",
    },
    {
      term_en: "decimal fraction (n)",
      ipa_uk: "/ˈdesɪməl ˈfrækʃən/",
      meaning_vi: "phân số thập phân",
      example_math_latex:
        "Write $1.69$ as the decimal fraction $\\frac{169}{100}$.",
    },
    {
      term_en: "diagonal (n)",
      ipa_uk: "/daɪˈæɡənəl/",
      meaning_vi: "đường chéo",
      example_math_latex: "Find the length of the diagonal of the screen.",
    },
    {
      term_en: "power / voltage / resistance (n)",
      ipa_uk: "/ˈpaʊə/, /ˈvəʊltɪdʒ/, /rɪˈzɪstəns/",
      meaning_vi: "công suất / hiệu điện thế / điện trở",
      example_math_latex:
        "The voltage $U$, the power $P$ and the resistance $R$ satisfy $U = \\sqrt{PR}$.",
    },
  ],

  "9-1": [
    {
      term_en: "to take a factor out of the root sign (v)",
      ipa_uk: "/tə teɪk ə ˈfæktər aʊt əv ðə ruːt saɪn/",
      meaning_vi: "đưa thừa số ra ngoài dấu căn",
      example_math_latex:
        "Taking a factor out of the root sign, we obtain $\\sqrt{45} = 3\\sqrt{5}$.",
    },
    {
      term_en: "to take a factor into the root sign (v)",
      ipa_uk: "/tə teɪk ə ˈfæktər ˈɪntə ðə ruːt saɪn/",
      meaning_vi: "đưa thừa số vào trong dấu căn",
      example_math_latex:
        "Taking $5$ into the root sign, we obtain $5\\sqrt{2} = \\sqrt{50}$.",
    },
    {
      term_en: "to clear the fraction inside the root (v)",
      ipa_uk: "/tə klɪə ðə ˈfrækʃən ɪnˈsaɪd ðə ruːt/",
      meaning_vi: "khử mẫu của biểu thức lấy căn",
      example_math_latex:
        "Clearing the fraction inside the root, we obtain $\\sqrt{\\frac{4}{7}} = \\frac{2\\sqrt{7}}{7}$.",
    },
    {
      term_en: "to rationalise the denominator (v)",
      replaces: ["rationalise"],
      ipa_uk: "/tə ˈræʃənəlaɪz ðə dɪˈnɒmɪneɪtə/",
      meaning_vi: "trục căn thức ở mẫu",
      example_math_latex:
        "Rationalise the denominator of $\\frac{2}{3\\sqrt{5}}$.",
    },
    {
      term_en: "conjugate expression (n)",
      replaces: ["conjugate"],
      ipa_uk: "/ˈkɒndʒəɡɪt ɪkˈspreʃən/",
      meaning_vi: "biểu thức liên hợp",
      example_math_latex:
        "The conjugate expression of $3 - 2\\sqrt{2}$ is $3 + 2\\sqrt{2}$.",
    },
    {
      term_en: "numerator / denominator (n)",
      ipa_uk: "/ˈnjuːməreɪtə/, /dɪˈnɒmɪneɪtə/",
      meaning_vi: "tử / mẫu",
      example_math_latex:
        "Multiply the numerator and the denominator by $\\sqrt{5}$.",
    },
    {
      term_en: "difference of two squares (n)",
      ipa_uk: "/ˈdɪfərəns əv tuː skweəz/",
      meaning_vi: "hiệu hai bình phương",
      example_math_latex:
        "Use the difference of two squares to simplify the denominator.",
    },
    {
      term_en: "to write as a product of powers (v)",
      ipa_uk: "/tə raɪt əz ə ˈprɒdʌkt əv ˈpaʊəz/",
      meaning_vi: "viết thành tích các luỹ thừa",
      example_math_latex:
        "Write $243$ as a product of powers: $243 = 3 \\cdot 9^2$.",
    },
    {
      term_en: "to compare (v)",
      ipa_uk: "/tə kəmˈpeə/",
      meaning_vi: "so sánh",
      example_math_latex:
        "Compare $3\\sqrt{2}$ and $2\\sqrt{3}$ without a calculator.",
    },
    {
      term_en: "without a calculator",
      ipa_uk: "/wɪˈðaʊt ə ˈkælkjəleɪtə/",
      meaning_vi: "không dùng máy tính",
      example_math_latex:
        "Compare $3\\sqrt{2}$ and $2\\sqrt{3}$ without a calculator.",
    },
    {
      term_en: "to combine the operations (v)",
      ipa_uk: "/tə kəmˈbaɪn ði ˌɒpəˈreɪʃənz/",
      meaning_vi: "phối hợp các phép tính",
      example_math_latex:
        "To simplify, we combine the operations and the transformations.",
    },
    {
      term_en: "mass (n)",
      ipa_uk: "/mæs/",
      meaning_vi: "khối lượng",
      example_math_latex:
        "In relativity, the mass $m$ depends on the velocity $v$ and the speed of light $c$.",
    },
    {
      term_en: "velocity / speed of light (n)",
      ipa_uk: "/vəˈlɒsəti/, /spiːd əv laɪt/",
      meaning_vi: "vận tốc / vận tốc ánh sáng",
      example_math_latex:
        "In relativity, the mass $m$ depends on the velocity $v$ and the speed of light $c$.",
    },
  ],

  "10-1": [
    {
      term_en: "cube root of a (n)",
      replaces: ["cube root"],
      ipa_uk: "/kjuːb ruːt əv eɪ/",
      meaning_vi: "căn bậc ba của a (∛a)",
      example_math_latex:
        "The cube root of $a$ is the number $x$ such that $x^3 = a$.",
    },
    {
      term_en: "index of the root (n)",
      ipa_uk: "/ˈɪndeks əv ðə ruːt/",
      meaning_vi: "chỉ số của căn",
      example_math_latex:
        "In the symbol $\\sqrt[3]{a}$, the number $3$ is the index of the root.",
    },
    {
      term_en: "to take the cube root (v)",
      ipa_uk: "/tə teɪk ðə kjuːb ruːt/",
      meaning_vi: "khai căn bậc ba",
      example_math_latex: "Taking the cube root of $64$, we obtain $4$.",
    },
    {
      term_en: "cube root expression (n)",
      ipa_uk: "/kjuːb ruːt ɪkˈspreʃən/",
      meaning_vi: "căn thức bậc ba (∛A)",
      example_math_latex: "$\\sqrt[3]{2x + 5}$ is a cube root expression.",
    },
    {
      term_en: "cube (n)",
      ipa_uk: "/kjuːb/",
      meaning_vi: "hình lập phương",
      example_math_latex: "The volume of a cube of edge $x$ is $V = x^3$.",
    },
    {
      term_en: "to cube a number (v)",
      ipa_uk: "/tə kjuːb ə ˈnʌmbə/",
      meaning_vi: "lập phương một số",
      example_math_latex: "The volume of a cube of edge $x$ is $V = x^3$.",
    },
    {
      term_en: "edge (n)",
      ipa_uk: "/edʒ/",
      meaning_vi: "cạnh",
      example_math_latex: "A unit cube has an edge of $1\\text{ cm}$.",
    },
    {
      term_en: "unit cube (n)",
      ipa_uk: "/ˈjuːnɪt kjuːb/",
      meaning_vi: "khối lập phương đơn vị",
      example_math_latex: "A unit cube has an edge of $1\\text{ cm}$.",
    },
    {
      term_en: "volume (n)",
      replaces: ["volume"],
      ipa_uk: "/ˈvɒljuːm/",
      meaning_vi: "thể tích",
      example_math_latex:
        "A cubic tank has a volume of $730\\text{ dm}^3$.",
    },
    {
      term_en: "unique (adj)",
      ipa_uk: "/juːˈniːk/",
      meaning_vi: "duy nhất",
      example_math_latex: "Every real number has exactly one cube root.",
    },
    {
      term_en: "exactly one",
      ipa_uk: "/ɪɡˈzæktli wʌn/",
      meaning_vi: "duy nhất một",
      example_math_latex: "Every real number has exactly one cube root.",
    },
    {
      term_en: "cube of a sum (n)",
      ipa_uk: "/kjuːb əv ə sʌm/",
      meaning_vi: "lập phương của một tổng",
      example_math_latex:
        "By the identity for the cube of a sum, $x^3 + 3x^2 + 3x + 1 = (x + 1)^3$.",
    },
    {
      term_en: "to estimate (v)",
      ipa_uk: "/tə ˈestɪmeɪt/",
      meaning_vi: "ước lượng",
      example_math_latex:
        "Estimate the edge of the tank to the nearest decimetre.",
    },
    {
      term_en: "to the nearest …",
      ipa_uk: "/tə ðə ˈnɪərɪst …/",
      meaning_vi: "đến hàng …",
      example_math_latex:
        "Estimate the edge of the tank to the nearest decimetre.",
    },
    {
      term_en: "non-terminating decimal (n)",
      ipa_uk: "/ˌnɒn ˈtɜːmɪneɪtɪŋ ˈdesɪməl/",
      meaning_vi: "số thập phân vô hạn",
      example_math_latex:
        "The calculator shows a rounded value, since $\\sqrt[3]{12}$ is a non-terminating decimal.",
    },
    {
      term_en: "accurate to 0.005 (adj)",
      ipa_uk: "/ˈækjərət tə ˈzɪərəʊ pɔɪnt ˈzɪərəʊ ˈzɪərəʊ faɪv/",
      meaning_vi: "với độ chính xác 0,005",
      example_math_latex:
        "Round the result so that it is accurate to $0.005$.",
    },
  ],

  "11-1": [
    {
      term_en: "right triangle",
      ipa_uk: "/raɪt ˈtraɪæŋɡəl/",
      meaning_vi: "tam giác vuông",
      example_math_latex: "$ABC$ is a right triangle with a right angle at $A$.",
    },
    {
      term_en: "hypotenuse",
      replaces: ["hypotenuse"],
      ipa_uk: "/haɪˈpɒtənjuːz/",
      meaning_vi: "cạnh huyền",
      example_math_latex: "$BC$ is the hypotenuse of the right triangle.",
    },
    {
      term_en: "opposite side",
      ipa_uk: "/ˈɒpəzɪt saɪd/",
      meaning_vi: "cạnh đối",
      example_math_latex: "$AC$ is the side opposite angle $B$.",
    },
    {
      term_en: "adjacent side",
      ipa_uk: "/əˈdʒeɪsənt saɪd/",
      meaning_vi: "cạnh kề",
      example_math_latex: "$AB$ is the side adjacent to angle $B$.",
    },
    {
      term_en: "trigonometric ratio",
      ipa_uk: "/ˌtrɪɡənəˈmetrɪk ˈreɪʃiəʊ/",
      meaning_vi: "tỉ số lượng giác",
      example_math_latex:
        "The sine of an acute angle is a trigonometric ratio.",
    },
    {
      term_en: "sine",
      ipa_uk: "/saɪn/",
      meaning_vi: "sin",
      example_math_latex:
        "The sine of an angle is the ratio of the opposite side to the hypotenuse.",
    },
    {
      term_en: "cosine",
      ipa_uk: "/ˈkəʊsaɪn/",
      meaning_vi: "côsin",
      example_math_latex:
        "The cosine of an angle is the ratio of the adjacent side to the hypotenuse.",
    },
    {
      term_en: "tangent",
      ipa_uk: "/ˈtændʒənt/",
      meaning_vi: "tang",
      example_math_latex:
        "The tangent of an angle is the ratio of the opposite side to the adjacent side.",
    },
    {
      term_en: "cotangent",
      ipa_uk: "/kəʊˈtændʒənt/",
      meaning_vi: "côtang",
      example_math_latex:
        "The cotangent of an angle is the ratio of the adjacent side to the opposite side.",
    },
  ],

  "11-2": [
    {
      term_en: "complementary angles",
      replaces: ["complementary angles"],
      ipa_uk: "/ˌkɒmplɪˈmentəri ˈæŋɡəlz/",
      meaning_vi: "hai góc phụ nhau",
      example_math_latex:
        "The two acute angles of a right triangle are complementary.",
    },
    {
      term_en: "degree",
      ipa_uk: "/dɪˈɡriː/",
      meaning_vi: "độ",
      example_math_latex: "The angle measures $30$ degrees.",
    },
    {
      term_en: "minute",
      ipa_uk: "/ˈmɪnɪt/",
      meaning_vi: "phút (đơn vị đo góc)",
      example_math_latex: "The angle measures $35$ degrees $23$ minutes.",
    },
    {
      term_en: "round to",
      ipa_uk: "/raʊnd tə/",
      meaning_vi: "làm tròn đến",
      example_math_latex: "Round your answer to three decimal places.",
    },
  ],

  "12-1": [
    {
      term_en: "leg",
      ipa_uk: "/leɡ/",
      meaning_vi: "cạnh góc vuông",
      example_math_latex: "$AB$ and $AC$ are two legs of right triangle $ABC$.",
    },
    {
      term_en: "solve a right triangle",
      ipa_uk: "/sɒlv ə raɪt ˈtraɪæŋɡəl/",
      meaning_vi: "giải tam giác vuông",
      example_math_latex:
        "Solve the right triangle, giving angles to the nearest degree.",
    },
    {
      term_en: "round to the nearest tenth",
      replaces: ["round to the nearest tenth"],
      ipa_uk: "/raʊnd tə ðə ˈnɪərɪst tenθ/",
      meaning_vi: "làm tròn đến hàng phần mười",
      example_math_latex:
        "Round the length to the nearest tenth of a meter.",
    },
    {
      term_en: "round to the nearest degree",
      ipa_uk: "/raʊnd tə ðə ˈnɪərɪst dɪˈɡriː/",
      meaning_vi: "làm tròn đến độ",
      example_math_latex: "Round the angle to the nearest degree.",
    },
  ],

  "12-2": [
    {
      term_en: "angle of elevation",
      replaces: ["angle of elevation"],
      ipa_uk: "/ˈæŋɡəl əv ˌelɪˈveɪʃən/",
      meaning_vi: "góc nâng",
      example_math_latex:
        "The angle of elevation to the top of the tower is $34^\\circ$.",
    },
    {
      term_en: "angle of depression",
      ipa_uk: "/ˈæŋɡəl əv dɪˈpreʃən/",
      meaning_vi: "góc hạ",
      example_math_latex:
        "The angle of depression from the top of the building is $25^\\circ$.",
    },
    {
      term_en: "inclination / angle of inclination",
      ipa_uk: "/ˌɪnklɪˈneɪʃən/, /ˈæŋɡəl əv ˌɪnklɪˈneɪʃən/",
      meaning_vi: "độ nghiêng / góc nghiêng",
      example_math_latex: "Find the angle of inclination of the ramp.",
    },
    {
      term_en: "horizontal",
      ipa_uk: "/ˌhɒrɪˈzɒntəl/",
      meaning_vi: "(phương) ngang, đường nằm ngang",
      example_math_latex:
        "The ladder makes a $65^\\circ$ angle with the horizontal.",
    },
    {
      term_en: "vertical",
      ipa_uk: "/ˈvɜːtɪkəl/",
      meaning_vi: "(phương) thẳng đứng",
      example_math_latex:
        "The vertical height of the tower is $20\\text{ m}$.",
    },
  ],
};

function mergeUnitVocabulary(existingVocab, pdfEntries) {
  if (!pdfEntries || pdfEntries.length === 0) {
    return existingVocab.map((v, idx) => ({
      ...v,
      order_index: idx + 1,
    }));
  }

  // Collect all replaced/matched lowercase keys
  const replacedKeys = new Set();
  for (const entry of pdfEntries) {
    replacedKeys.add(entry.term_en.toLowerCase());
    for (const r of entry.replaces ?? []) {
      replacedKeys.add(r.toLowerCase());
    }
  }

  // Place PDF entries first (ordered cleanly as in teacher's PDF), then retain non-overlapping legacy terms
  const merged = [];
  const seen = new Set();

  for (const entry of pdfEntries) {
    const key = entry.term_en.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({
      term_en: entry.term_en,
      ipa_uk: entry.ipa_uk,
      meaning_vi: entry.meaning_vi,
      example_math_latex: entry.example_math_latex,
      order_index: merged.length + 1,
    });
  }

  for (const oldItem of existingVocab) {
    const key = oldItem.term_en.toLowerCase();
    if (replacedKeys.has(key) || seen.has(key)) continue;
    seen.add(key);
    merged.push({
      term_en: oldItem.term_en,
      ipa_uk: oldItem.ipa_uk,
      meaning_vi: oldItem.meaning_vi,
      ...(oldItem.example_math_latex
        ? { example_math_latex: oldItem.example_math_latex }
        : {}),
      order_index: merged.length + 1,
    });
  }

  return merged;
}

async function main() {
  const lessonsPath = path.resolve(process.cwd(), "scripts/data/lessons.json");
  const lessonsData = JSON.parse(fs.readFileSync(lessonsPath, "utf8"));

  // 1. Fetch live lessons & lesson_units from Supabase
  const [{ data: dbLessons, error: lErr }, { data: dbUnits, error: uErr }] =
    await Promise.all([
      supabase
        .from("lessons")
        .select("id, lesson_number, cover_image_url")
        .order("lesson_number"),
      supabase
        .from("lesson_units")
        .select("id, lesson_id, unit_order")
        .order("lesson_id")
        .order("unit_order"),
    ]);

  if (lErr || uErr) {
    throw new Error(`Failed loading lessons/units: ${lErr?.message || uErr?.message}`);
  }

  const lessonByNum = new Map((dbLessons ?? []).map((l) => [l.lesson_number, l]));
  const unitByKey = new Map();
  for (const u of dbUnits ?? []) {
    const lesson = (dbLessons ?? []).find((l) => l.id === u.lesson_id);
    if (lesson) {
      unitByKey.set(`${lesson.lesson_number}-${u.unit_order}`, {
        unitId: u.id,
        coverUrl: lesson.cover_image_url,
      });
    }
  }

  let totalBefore = 0;
  let totalAfter = 0;
  let totalWithExamples = 0;
  const summaryRows = [];

  for (const lesson of lessonsData) {
    for (const unit of lesson.units) {
      const key = `${lesson.lesson_number}-${unit.unit_order}`;
      const beforeCount = unit.vocabulary.length;
      totalBefore += beforeCount;

      const pdfEntries = PDF_VOCAB_BY_UNIT[key] ?? [];
      const mergedVocab = mergeUnitVocabulary(unit.vocabulary, pdfEntries);
      unit.vocabulary = mergedVocab;

      const afterCount = mergedVocab.length;
      totalAfter += afterCount;
      totalWithExamples += mergedVocab.filter((v) => v.example_math_latex).length;

      // Sync to live Supabase vocabulary_items
      const dbMeta = unitByKey.get(key);
      if (!dbMeta) {
        throw new Error(`Missing unit in Supabase for key ${key}`);
      }

      // Remove renamed/merged legacy terms that are no longer in mergedVocab
      const { data: currentDbVocab, error: curErr } = await supabase
        .from("vocabulary_items")
        .select("id, term_en")
        .eq("unit_id", dbMeta.unitId);

      if (curErr) throw new Error(`Read vocab ${key}: ${curErr.message}`);

      const desiredTerms = new Set(mergedVocab.map((v) => v.term_en));
      const idsToDelete = (currentDbVocab ?? [])
        .filter((row) => !desiredTerms.has(row.term_en))
        .map((row) => row.id);

      if (idsToDelete.length > 0) {
        const { error: delErr } = await supabase
          .from("vocabulary_items")
          .delete()
          .in("id", idsToDelete);
        if (delErr) throw new Error(`Delete renamed vocab ${key}: ${delErr.message}`);
      }

      const payload = mergedVocab.map((v) => ({
        unit_id: dbMeta.unitId,
        term_en: v.term_en,
        ipa_uk: v.ipa_uk,
        meaning_vi: v.meaning_vi,
        example_math_latex: v.example_math_latex ?? null,
        illustration_url: dbMeta.coverUrl,
        order_index: v.order_index,
      }));

      const { error: upErr } = await supabase
        .from("vocabulary_items")
        .upsert(payload, { onConflict: "unit_id,term_en" });

      if (upErr) throw new Error(`Upsert vocab ${key}: ${upErr.message}`);

      summaryRows.push({
        unit: `L${lesson.lesson_number}U${unit.unit_order}`,
        before: beforeCount,
        after: afterCount,
        addedNet: afterCount - beforeCount,
        withExamples: mergedVocab.filter((v) => v.example_math_latex).length,
      });
    }
  }

  // Write updated scripts/data/lessons.json
  fs.writeFileSync(lessonsPath, JSON.stringify(lessonsData, null, 2) + "\n", "utf8");

  // Final live count verification in Supabase
  const { count: finalDbCount, error: countErr } = await supabase
    .from("vocabulary_items")
    .select("*", { count: "exact", head: true });

  if (countErr) throw new Error(`Count verify failed: ${countErr.message}`);

  console.table(summaryRows);
  console.log(
    `Done! lessons.json & Supabase synced: ${totalBefore} -> ${totalAfter} terms (Supabase live count = ${finalDbCount}, with example sentences = ${totalWithExamples}).`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
