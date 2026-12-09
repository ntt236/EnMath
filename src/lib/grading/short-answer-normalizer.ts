/**
 * Universal Mathematical Normalizer for Part III (Short Answer) across ALL 12 lessons.
 * Supports:
 *  1. Arbitrary spacing & Unicode operators (−, –, —, ×, ·, ÷, ≥, ≤, ≠, √, ∛, ±)
 *  2. Units glued or spaced after numbers (8m, 8 m, 6,9m, 67°, 67 deg) without harming variables
 *  3. Vietnamese decimal commas (0,9 / -0,5 / 6,9) & fractions (3/2 == 1.5, 7/25 == 0.28, -1/2 == -0.5)
 *  4. Single-variable linear equations with any spacing (4-k=1, 4- k =1, 6+y=10, 3x+2=-8)
 *  5. Single-variable linear inequalities with flipped sides & sign reversal (a<4, 4>a, x>=-3, -3<=x, -4x<=12)
 *  6. Multi-root solution sets (x = -3 hoặc x = 3, x=-3 or x=3, ±3, +-3, -3; 3, 3, -3)
 *  7. Radical expressions (6√3, 6*sqrt(3), √21/6, √(21)/6, (√7+2)/3, (2+√7)/3, (sqrt(7)+2)/3)
 *  8. Bilingual slash text answers (e.g. "Vô số / Infinitely many" accepts either VI or EN)
 */

function normalizeRaw(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[−–—]/g, "-")
    .replace(/[×·]/g, "*")
    .replace(/[÷]/g, "/")
    .replace(/(\d),(\d)/g, "$1.$2") // Vietnamese decimal comma (0,9 -> 0.9), keeps list comma ", "
    .replace(/[°º]/g, "")
    .replace(/(?<=\d)\s*(?:cm|mm|dm|km|m|vnd|đồng|độ|degrees|deg|metres|meters)(?=$|[\s.,;)])/gi, "")
    .replace(/sqrt\s*\(/gi, "√(")
    .replace(/sqrt\s*(\d+)/gi, "√$1")
    .replace(/cbrt\s*\(/gi, "∛(")
    .replace(/cbrt\s*(\d+)/gi, "∛$1")
    .replace(/>=/g, "≥")
    .replace(/<=/g, "≤")
    .replace(/!=/g, "≠")
    .replace(/\+\-/g, "±")
    .replace(/-\+/g, "±")
    .replace(/\s+/g, " ")
    .trim();
}

function stripVariablePrefix(s: string): string {
  const m = s.match(/^[a-z]\s*=\s*(.+)$/);
  return m ? m[1].trim() : s;
}

/**
 * Pure safe recursive-descent arithmetic evaluator (zero eval).
 * Supports +, -, *, /, parentheses, unary +/-, √ / ∛, and an optional single variable.
 */
function evalMathExpr(
  expr: string,
  varName: string | null,
  varVal: number
): number | null {
  const s = expr.replace(/\s+/g, "");
  if (!s) return null;

  let pos = 0;

  const parseExpression = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (pos < s.length && (s[pos] === "+" || s[pos] === "-")) {
      const op = s[pos++];
      const right = parseTerm();
      if (right === null) return null;
      left = op === "+" ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parseFactor();
    if (left === null) return null;
    while (pos < s.length) {
      if (s[pos] === "*" || s[pos] === "/") {
        const op = s[pos++];
        const right = parseFactor();
        if (right === null) return null;
        if (op === "/") {
          if (Math.abs(right) < 1e-12) return null;
          left = left / right;
        } else {
          left = left * right;
        }
      } else if (
        // Implicit multiplication: 2x, 6√3, 3(x+1), (x+1)2
        (varName && s[pos] === varName) ||
        s[pos] === "(" ||
        s[pos] === "√" ||
        s[pos] === "∛"
      ) {
        const right = parseFactor();
        if (right === null) return null;
        left = left * right;
      } else {
        break;
      }
    }
    return left;
  };

  const parseFactor = (): number | null => {
    if (pos >= s.length) return null;

    if (s[pos] === "+") {
      pos++;
      return parseFactor();
    }
    if (s[pos] === "-") {
      pos++;
      const val = parseFactor();
      return val === null ? null : -val;
    }
    if (s[pos] === "√") {
      pos++;
      const operand = parseRadicalAtom();
      if (operand === null || operand < 0) return null;
      return Math.sqrt(operand);
    }
    if (s[pos] === "∛") {
      pos++;
      const operand = parseRadicalAtom();
      if (operand === null) return null;
      return Math.cbrt(operand);
    }
    return parseRadicalAtom();
  };

  const parseRadicalAtom = (): number | null => {
    if (pos >= s.length) return null;
    if (s[pos] === "(") {
      pos++;
      const inner = parseExpression();
      if (inner === null || s[pos] !== ")") return null;
      pos++;
      return inner;
    }
    if (varName && s[pos] === varName) {
      pos++;
      return varVal;
    }
    const numMatch = s.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (numMatch) {
      pos += numMatch[0].length;
      return Number(numMatch[0]);
    }
    return null;
  };

  const result = parseExpression();
  if (result === null || pos !== s.length || !Number.isFinite(result)) {
    return null;
  }
  return result;
}

/**
 * Solves a 1-variable linear equation (e.g. "4-k=1", "4- k =1", "6+y=10", "3x+2=-8").
 * Rejects 2-variable equations like "3x+y=10".
 */
function trySolveSingleVarLinearEquation(s: string): number | null {
  const compact = s.replace(/\s+/g, "");
  if (/[<>≤≥]/.test(compact)) return null;
  const eqParts = compact.split("=");
  if (eqParts.length !== 2 || !eqParts[0] || !eqParts[1]) return null;

  const letters = Array.from(new Set(compact.match(/[a-z]/g) ?? []));
  if (letters.length === 0) {
    const l = evalMathExpr(eqParts[0], null, 0);
    const r = evalMathExpr(eqParts[1], null, 0);
    if (l !== null && r !== null && Math.abs(l - r) < 1e-6) return r;
    return null;
  }
  if (letters.length !== 1) return null;

  const v = letters[0];
  const f = (x: number): number | null => {
    const lhs = evalMathExpr(eqParts[0], v, x);
    const rhs = evalMathExpr(eqParts[1], v, x);
    if (lhs === null || rhs === null) return null;
    return lhs - rhs;
  };

  const f0 = f(0);
  const f1 = f(1);
  const f2 = f(2);
  if (f0 === null || f1 === null || f2 === null) return null;

  const slope1 = f1 - f0;
  const slope2 = f2 - f1;
  if (Math.abs(slope1 - slope2) > 1e-6 || Math.abs(slope1) < 1e-9) {
    return null;
  }
  return -f0 / slope1;
}

interface CanonicalInequality {
  variable: string;
  op: "<" | ">" | "≤" | "≥";
  bound: number;
}

function flipOp(op: "<" | ">" | "≤" | "≥"): "<" | ">" | "≤" | "≥" {
  if (op === "<") return ">";
  if (op === ">") return "<";
  if (op === "≤") return "≥";
  return "≤";
}

/**
 * Solves any 1-variable linear inequality into canonical form `var op bound`.
 * Examples:
 *  - "4 > a"    -> { variable: "a", op: "<", bound: 4 }
 *  - "3a < 12"  -> { variable: "a", op: "<", bound: 4 }
 *  - "-4x <= 12"-> { variable: "x", op: "≥", bound: -3 }
 *  - "-3 <= x"  -> { variable: "x", op: "≥", bound: -3 }
 */
function tryParseLinearInequality(s: string): CanonicalInequality | null {
  const compact = s.replace(/\s+/g, "");
  const m = compact.match(/^(.+?)(≤|≥|<|>)(.+)$/);
  if (!m) return null;
  const [, lhsStr, rawOp, rhsStr] = m;
  if (!lhsStr || !rhsStr || /[=<>≤≥]/.test(lhsStr) || /[=<>≤≥]/.test(rhsStr)) {
    return null;
  }

  const letters = Array.from(new Set(compact.match(/[a-z]/g) ?? []));
  if (letters.length !== 1) return null;
  const v = letters[0];

  const f = (x: number): number | null => {
    const l = evalMathExpr(lhsStr, v, x);
    const r = evalMathExpr(rhsStr, v, x);
    if (l === null || r === null) return null;
    return l - r;
  };

  const f0 = f(0);
  const f1 = f(1);
  const f2 = f(2);
  if (f0 === null || f1 === null || f2 === null) return null;

  const slope1 = f1 - f0;
  const slope2 = f2 - f1;
  if (Math.abs(slope1 - slope2) > 1e-6 || Math.abs(slope1) < 1e-9) {
    return null;
  }

  // lhs - rhs op 0  <=>  slope * v + f0 op 0  <=>  slope * v op -f0
  const op = rawOp as "<" | ">" | "≤" | "≥";
  const bound = -f0 / slope1;
  const canonicalOp = slope1 > 0 ? op : flipOp(op);

  return { variable: v, op: canonicalOp, bound };
}

/**
 * Parses multi-root / integer-list expressions into a sorted numeric set:
 *  - "x = -3 hoặc x = 3" -> [-3, 3]
 *  - "±3" / "x = ±3"     -> [-3, 3]
 *  - "-2, -1, 0, 1, 2"   -> [-2, -1, 0, 1, 2]
 */
function tryParseNumericSet(s: string): number[] | null {
  // Handle ±N or x = ±N
  const pm = stripVariablePrefix(s).match(/^±\s*(.+)$/);
  if (pm) {
    const val = evalMathExpr(pm[1], null, 0);
    if (val !== null) {
      const abs = Math.abs(val);
      return [-abs, abs].sort((a, b) => a - b);
    }
  }

  const hasMultiSep =
    /[,;]|\bhoặc\b|\bor\b|\bvà\b|\band\b/i.test(s);
  if (!hasMultiSep) return null;

  const parts = s
    .split(/(?:[,;]|\bhoặc\b|\bor\b|\bvà\b|\band\b)/i)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length < 2) return null;

  const nums: number[] = [];
  for (const part of parts) {
    const val =
      evalMathExpr(stripVariablePrefix(part), null, 0) ??
      trySolveSingleVarLinearEquation(part);
    if (val === null) return null;
    nums.push(val);
  }
  return nums.sort((a, b) => a - b);
}

function numericSetsEqual(a: number[], b: number[], tol: number): boolean {
  if (a.length !== b.length) return false;
  return a.every((v, idx) => Math.abs(v - b[idx]) <= tol);
}

function extractCandidateSegments(normInput: string): string[] {
  const split = normInput
    .split(/(?:=>|->|⇒|→|\bsuy ra\b|\bnên\b|\bdo đó\b)/i)
    .map((p) => p.trim())
    .filter(Boolean);
  return split.length > 1 ? [split[split.length - 1], ...split] : [normInput];
}

function expandBilingualAccepted(accepted: string[]): string[] {
  const expanded: string[] = [];
  for (const ans of accepted) {
    expanded.push(ans);
    // Split bilingual text answers like "Vô số / Infinitely many" (only when slash has spaces & letters)
    if (/\s\/\s/.test(ans) && /[a-zà-ỹ]/i.test(ans)) {
      for (const part of ans.split(/\s\/\s/)) {
        const clean = part.trim();
        if (clean) expanded.push(clean);
      }
    }
  }
  return expanded;
}

function normalizeCompact(s: string): string {
  return s.replace(/\s+/g, "").replace(/√\((\d+)\)/g, "√$1");
}

function stripDiacritics(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function normalizeTextOnly(s: string): string {
  const ascii = stripDiacritics(s.toLowerCase())
    .replace(/[.,;:!?]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Strip natural Vietnamese/English lead-ins like "he co ...", "he phuong trinh co ...", "the system has ..."
  const withoutLeadIn = ascii.replace(
    /^(?:(?:he\s+phuong\s+trinh|phuong\s+trinh|the\s+system|system|he|hpt|pt)\s+)?(?:co|la|has|have|there\s+(?:is|are))\s+/,
    ""
  );

  // Strip trailing unit words ("nghiem", "solution(s)", "answer(s)", "root(s)") EXCEPT inside "vo nghiem"
  return withoutLeadIn
    .replace(/(?<!\bvo\s)\bnghiem\b/g, "")
    .replace(/\b(?:solutions?|answers?|roots?)\b/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

const SEMANTIC_TEXT_GROUPS: string[][] = [
  ["vo so", "infinitely many", "infinite", "infinity", "∞"],
  ["vo nghiem", "khong co", "no", "none", "impossible"],
  ["duy nhat", "mot", "1", "unique", "one"],
];

function semanticGroupIndex(normalizedText: string): number {
  if (!normalizedText) return -1;
  return SEMANTIC_TEXT_GROUPS.findIndex((group) =>
    group.includes(normalizedText)
  );
}

export function isShortAnswerCorrect(
  studentInput: string,
  acceptedAnswers: string[],
  tolerance = 0.005
): { isCorrect: boolean; normalized: string } {
  const normStudent = normalizeRaw(studentInput);
  if (!normStudent) {
    return { isCorrect: false, normalized: "" };
  }

  const expandedAccepted = expandBilingualAccepted(acceptedAnswers);
  const candidateSegments = extractCandidateSegments(normStudent);

  for (const seg of candidateSegments) {
    const strippedStudent = stripVariablePrefix(seg);
    const compactStudent = normalizeCompact(strippedStudent);
    const textStudent = normalizeTextOnly(seg);
    const numStudent =
      evalMathExpr(strippedStudent, null, 0) ??
      trySolveSingleVarLinearEquation(seg);
    const ineqStudent = tryParseLinearInequality(seg);
    const setStudent = tryParseNumericSet(seg);

    for (const rawAccepted of expandedAccepted) {
      const normAcc = normalizeRaw(rawAccepted);
      if (!normAcc) continue;

      const strippedAcc = stripVariablePrefix(normAcc);
      const compactAcc = normalizeCompact(strippedAcc);
      const textAcc = normalizeTextOnly(normAcc);

      // 1. Exact, compact, diacritic-insensitive text, or bilingual semantic group match
      const studentGroup = semanticGroupIndex(textStudent);
      const accGroup = semanticGroupIndex(textAcc);
      if (
        seg === normAcc ||
        strippedStudent === strippedAcc ||
        compactStudent === compactAcc ||
        normalizeCompact(seg) === normalizeCompact(normAcc) ||
        (textAcc.length >= 3 && textStudent === textAcc) ||
        (accGroup !== -1 && studentGroup === accGroup && /[a-z∞]/i.test(textAcc))
      ) {
        return { isCorrect: true, normalized: strippedStudent };
      }

      // 2. Linear inequality equivalence (e.g. "a<4" == "4>a" == "3a<12", "x>=-3" == "-4x<=12")
      const ineqAcc = tryParseLinearInequality(normAcc);
      if (ineqStudent && ineqAcc) {
        if (
          ineqStudent.variable === ineqAcc.variable &&
          ineqStudent.op === ineqAcc.op &&
          Math.abs(ineqStudent.bound - ineqAcc.bound) <= tolerance
        ) {
          return {
            isCorrect: true,
            normalized: `${ineqStudent.variable} ${ineqStudent.op} ${Number(ineqStudent.bound.toFixed(4))}`,
          };
        }
      }

      // 3. Multi-root / integer-list set equivalence (e.g. "±3" == "x=-3 hoặc x=3", "-2,-1,0,1,2")
      const setAcc = tryParseNumericSet(normAcc);
      if (setStudent && setAcc && numericSetsEqual(setStudent, setAcc, tolerance)) {
        return {
          isCorrect: true,
          normalized: setStudent.map((n) => Number(n.toFixed(4))).join(", "),
        };
      }

      // 4. Numeric, radical, fraction, or 1-variable linear equation equivalence
      const numAcc =
        evalMathExpr(strippedAcc, null, 0) ??
        trySolveSingleVarLinearEquation(normAcc);
      if (numStudent !== null && numAcc !== null) {
        if (Math.abs(numStudent - numAcc) <= tolerance) {
          return {
            isCorrect: true,
            normalized: Number(numStudent.toFixed(4)).toString(),
          };
        }
      }
    }
  }

  return { isCorrect: false, normalized: stripVariablePrefix(normStudent) };
}
