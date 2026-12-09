import JSZip from "jszip";

export interface ParsedVocabItem {
  term_en: string;
  ipa_uk: string;
  meaning_vi: string;
  order_index: number;
}

export interface ParsedQuestionItem {
  part_number: 1 | 2 | 3 | 4;
  question_number: number;
  question_type: "mcq" | "true_false" | "short_answer" | "written";
  prompt_en: string;
  prompt_vi: string;
  points: number;
  question_payload: Record<string, unknown>;
  answer_key: Record<string, unknown>;
  explanation_vi: string;
}

export interface ParsedUnitItem {
  unit_order: number;
  title_en: string;
  title_vi: string;
  math_objective_vi: string;
  english_objective_vi: string;
  theory_content: {
    key_ideas_en: string;
    key_ideas_vi: string;
    note_vi: string;
    tables: Array<{ headers: string[]; rows: string[][] }>;
    images: Array<{ url: string; caption_vi?: string; caption_en?: string }>;
    speaking_frames: string[];
    worked_example: {
      prompt_en: string;
      prompt_vi: string;
      solution_vi: string;
      sentence_frame_en: string;
    };
  };
  vocabulary: ParsedVocabItem[];
  questions: ParsedQuestionItem[];
}

export interface ParsedDocxResult {
  title_vi: string;
  title_en: string;
  units: ParsedUnitItem[];
  media: Array<{ filename: string; contentType: string; data: Buffer }>;
  warnings: string[];
}

type DocBlock =
  | { type: "p"; text: string }
  | { type: "tbl"; rows: string[][] };

function decodeXmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) =>
      String.fromCodePoint(parseInt(hex, 16))
    );
}

function extractTextFromXmlFragment(xml: string): string {
  const parts: string[] = [];
  const regex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(xml)) !== null) {
    parts.push(decodeXmlEntities(m[1]));
  }
  return parts.join("").trim();
}

function isDottedLine(text: string): boolean {
  return text.replace(/[.…_\s]/g, "").length === 0;
}

function isPageHeaderNoise(text: string): boolean {
  return /^Bài\s+\d+(\.\d+)?\.\s*(Luyện tập|Trả lời ngắn|Tự luận|Tiếp theo)/i.test(
    text
  );
}

/**
 * Extracts ordered top-level <w:p> and <w:tbl> blocks from <w:body> of word/document.xml.
 */
function parseDocumentXmlBlocks(xml: string): DocBlock[] {
  const bodyMatch = xml.match(/<w:body[^>]*>([\s\S]*?)<\/w:body>/);
  const body = bodyMatch ? bodyMatch[1] : xml;

  const blocks: DocBlock[] = [];
  let pos = 0;

  while (pos < body.length) {
    const nextP = body.indexOf("<w:p", pos);
    const nextTbl = body.indexOf("<w:tbl", pos);

    // Filter out tags like <w:pPr>, <w:tblPr>, etc.
    const validTag = (idx: number, tag: string) => {
      if (idx === -1) return -1;
      const ch = body[idx + tag.length];
      return ch === ">" || ch === " " || ch === "/" ? idx : -2;
    };

    const pIdx = validTag(nextP, "<w:p");
    const tIdx = validTag(nextTbl, "<w:tbl");

    if (pIdx === -2) {
      pos = nextP + 4;
      continue;
    }
    if (tIdx === -2) {
      pos = nextTbl + 6;
      continue;
    }

    if (pIdx === -1 && tIdx === -1) break;

    const takeTable = tIdx !== -1 && (pIdx === -1 || tIdx < pIdx);

    if (takeTable) {
      const endTbl = body.indexOf("</w:tbl>", tIdx);
      if (endTbl === -1) break;
      const tblXml = body.slice(tIdx, endTbl + 8);
      pos = endTbl + 8;

      const rows: string[][] = [];
      const trRegex = /<w:tr(?:\s[^>]*)?>([\s\S]*?)<\/w:tr>/g;
      let trM: RegExpExecArray | null;
      while ((trM = trRegex.exec(tblXml)) !== null) {
        const cells: string[] = [];
        const tcRegex = /<w:tc(?:\s[^>]*)?>([\s\S]*?)<\/w:tc>/g;
        let tcM: RegExpExecArray | null;
        while ((tcM = tcRegex.exec(trM[1])) !== null) {
          const cellParas: string[] = [];
          const pRegex = /<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
          let pM: RegExpExecArray | null;
          while ((pM = pRegex.exec(tcM[1])) !== null) {
            const t = extractTextFromXmlFragment(pM[1]);
            if (t) cellParas.push(t);
          }
          cells.push(cellParas.join(" ").trim());
        }
        if (cells.length > 0) rows.push(cells);
      }
      if (rows.length > 0) {
        blocks.push({ type: "tbl", rows });
      }
    } else {
      const selfClose = body.indexOf("/>", pIdx);
      const openClose = body.indexOf(">", pIdx);
      if (selfClose !== -1 && selfClose < openClose) {
        pos = selfClose + 2;
        continue;
      }
      const endP = body.indexOf("</w:p>", pIdx);
      if (endP === -1) break;
      const pXml = body.slice(pIdx, endP + 6);
      pos = endP + 6;

      const txt = extractTextFromXmlFragment(pXml);
      if (txt && !isDottedLine(txt) && !isPageHeaderNoise(txt)) {
        blocks.push({ type: "p", text: txt });
      }
    }
  }

  return blocks;
}

function splitIntoUnitBlocks(blocks: DocBlock[]): DocBlock[][] {
  const objIndices: number[] = [];
  blocks.forEach((b, i) => {
    if (b.type === "p" && b.text.startsWith("Mục tiêu Toán")) {
      objIndices.push(i);
    }
  });
  if (objIndices.length <= 1) return [blocks];

  const starts = [0];
  for (const idx of objIndices.slice(1)) {
    let st = Math.max(starts[starts.length - 1] + 1, idx - 2);
    while (st < idx) {
      const blk = blocks[st];
      if (
        blk.type !== "p" ||
        /^(Câu tiếng Anh|Đáp án|ĐÁP ÁN|ĐÁP SỐ|\d+\.)/.test(blk.text)
      ) {
        st++;
      } else {
        break;
      }
    }
    starts.push(st);
  }

  return starts.map((st, i) =>
    blocks.slice(st, i + 1 < starts.length ? starts[i + 1] : blocks.length)
  );
}

function parseMcqOptions(line: string): Array<{ key: string; text: string }> {
  const parts = line
    .trim()
    .split(/(?:^|\s{2,}|\s)(?=[A-D]\.\s)/)
    .filter(Boolean);
  const options: Array<{ key: string; text: string }> = [];
  for (const p of parts) {
    const m = p.trim().match(/^([A-D])\.\s*(.+)$/);
    if (m) {
      options.push({ key: m[1], text: m[2].trim() });
    }
  }
  return options;
}

function hasVietnameseAccents(s: string): boolean {
  return /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
    s
  );
}

interface ParsedAnswers {
  mcq: Record<number, { correct_key: string; explanation_vi: string }>;
  tf: Record<
    number,
    { sub_answers: Record<string, boolean>; explanations: Record<string, string> }
  >;
  sa: Record<number, { accepted_answers: string[]; explanation_vi: string }>;
  written: Record<
    number,
    { reference_solution_vi: string; sample_english_sentence: string }
  >;
}

function parseAnswerBlock(lines: string[]): ParsedAnswers {
  const answers: ParsedAnswers = { mcq: {}, tf: {}, sa: {}, written: {} };
  let section: "mcq" | "tf" | "sa" | "written" | null = null;
  let lastWrittenQ: number | null = null;

  for (const line of lines) {
    if (/^I\.\s*(Trắc nghiệm nhiều lựa chọn|Nhiều lựa chọn)/i.test(line)) {
      section = "mcq";
      continue;
    }
    if (/^II\.\s*(Trắc nghiệm )?Đúng/i.test(line)) {
      section = "tf";
      continue;
    }
    if (/^III\.\s*(Trắc nghiệm )?Trả lời ngắn/i.test(line)) {
      section = "sa";
      continue;
    }
    if (/^IV\.\s*Tự luận/i.test(line)) {
      section = "written";
      continue;
    }

    if (section === "mcq") {
      const m = line.match(/^(\d+)\.\s*([A-D])\.?\s*(.*)$/);
      if (m) {
        answers.mcq[Number(m[1])] = {
          correct_key: m[2].toUpperCase(),
          explanation_vi: m[3].trim(),
        };
      }
    } else if (section === "tf") {
      const m = line.match(/^(\d+)\s*([a-d])\.?\s*(Đúng|Sai|True|False)\.?\s*(.*)$/i);
      if (m) {
        const qnum = Number(m[1]);
        const sub = m[2].toLowerCase();
        const val = m[3].toLowerCase() === "đúng" || m[3].toLowerCase() === "true";
        if (!answers.tf[qnum]) {
          answers.tf[qnum] = { sub_answers: {}, explanations: {} };
        }
        answers.tf[qnum].sub_answers[sub] = val;
        answers.tf[qnum].explanations[sub] = m[4].trim();
      }
    } else if (section === "sa") {
      const m = line.match(/^(\d+)\.\s*(.+)$/);
      if (m) {
        const qnum = Number(m[1]);
        const rest = m[2].trim();
        const dotIdx = rest.search(/\.\s+/);
        const ansPart = dotIdx !== -1 ? rest.slice(0, dotIdx).trim() : rest;
        const explPart =
          dotIdx !== -1 ? rest.slice(dotIdx + 1).trim() : rest;
        answers.sa[qnum] = {
          accepted_answers: [ansPart],
          explanation_vi: explPart,
        };
      }
    } else if (section === "written") {
      const m = line.match(/^(\d+)\.\s*(.+)$/);
      if (m) {
        lastWrittenQ = Number(m[1]);
        answers.written[lastWrittenQ] = {
          reference_solution_vi: m[2].trim(),
          sample_english_sentence: "",
        };
      } else if (lastWrittenQ !== null) {
        if (/^(Câu tiếng Anh|Mẫu câu)/i.test(line)) {
          answers.written[lastWrittenQ].sample_english_sentence = line
            .replace(/^(Câu tiếng Anh gợi ý|Mẫu câu)\.?\s*/i, "")
            .trim();
        } else {
          answers.written[lastWrittenQ].reference_solution_vi += " " + line;
        }
      }
    }
  }

  return answers;
}

function assignPoints(questions: ParsedQuestionItem[]): void {
  const byPart: Record<number, ParsedQuestionItem[]> = { 1: [], 2: [], 3: [], 4: [] };
  for (const q of questions) byPart[q.part_number].push(q);

  const weights: Record<number, number> = { 1: 3.0, 2: 2.0, 3: 2.0, 4: 3.0 };
  const activeWeightSum = Object.entries(byPart).reduce(
    (sum, [p, arr]) => (arr.length > 0 ? sum + weights[Number(p)] : sum),
    0
  );
  if (activeWeightSum <= 0) return;

  const scale = 10.0 / activeWeightSum;
  for (const [p, qs] of Object.entries(byPart)) {
    if (qs.length === 0) continue;
    const perQ = Math.round(((weights[Number(p)] * scale) / qs.length) * 100) / 100;
    for (const q of qs) q.points = perQ;
  }
}

function parseUnit(
  unitBlocks: DocBlock[],
  unitOrder: number,
  warnings: string[]
): ParsedUnitItem {
  let ansIdx = -1;
  for (let i = 0; i < unitBlocks.length; i++) {
    const b = unitBlocks[i];
    if (b.type === "p" && /^(ĐÁP ÁN|Đáp án|ĐÁP SỐ|Đáp số)(?=$|[\s.:–-])/i.test(b.text)) {
      ansIdx = i;
      break;
    }
  }

  const bodyBlocks = ansIdx !== -1 ? unitBlocks.slice(0, ansIdx) : unitBlocks;
  const ansLines =
    ansIdx !== -1
      ? unitBlocks
          .slice(ansIdx + 1)
          .filter((b): b is { type: "p"; text: string } => b.type === "p")
          .map((b) => b.text)
      : [];
  const answerMap = parseAnswerBlock(ansLines);

  let titleVi = "";
  let titleEn = "";
  let mathObj = "";
  let engObj = "";
  const vocab: ParsedVocabItem[] = [];
  const otherTables: Array<{ headers: string[]; rows: string[][] }> = [];
  const pBeforeTheory: string[] = [];
  const theoryLines: string[] = [];
  const workedLines: string[] = [];
  const speakingFrames: string[] = [];
  const exBlocks: Record<1 | 2 | 3 | 4, string[]> = { 1: [], 2: [], 3: [], 4: [] };

  let mode:
    | "header"
    | "theory"
    | "worked"
    | "speaking"
    | "part1"
    | "part2"
    | "part3"
    | "part4" = "header";

  for (const b of bodyBlocks) {
    if (b.type === "tbl") {
      const firstRow = (b.rows[0] ?? []).join(" ").toLowerCase();
      if (firstRow.includes("vocabulary") || firstRow.includes("ipa")) {
        b.rows.slice(1).forEach((row, idx) => {
          if (row.length >= 3 && row[0].trim()) {
            vocab.push({
              term_en: row[0].trim(),
              ipa_uk: row[1].trim(),
              meaning_vi: row[2].trim(),
              order_index: idx + 1,
            });
          }
        });
      } else if (
        mode === "part1" &&
        b.rows.some((r) => r.some((c) => /^[A-D]\.\s+/.test(c.trim())))
      ) {
        for (const r of b.rows) {
          for (const c of r) {
            if (c.trim()) exBlocks[1].push(c.trim());
          }
        }
      } else {
        otherTables.push({ headers: b.rows[0] ?? [], rows: b.rows.slice(1) });
      }
      continue;
    }

    const txt = b.text;
    if (txt.startsWith("Mục tiêu Toán")) {
      mathObj = txt.replace(/^Mục tiêu Toán\.?\s*/, "").trim();
      continue;
    }
    if (txt.startsWith("Mục tiêu tiếng Anh")) {
      engObj = txt.replace(/^Mục tiêu tiếng Anh\.?\s*/, "").trim();
      continue;
    }
    if (/^(Lí thuyết|Lý thuyết)/i.test(txt)) {
      mode = "theory";
      continue;
    }
    if (/^Ví dụ mẫu/i.test(txt)) {
      mode = "worked";
      continue;
    }
    if (/^Mẫu câu luyện nói/i.test(txt)) {
      mode = "speaking";
      continue;
    }
    if (/^I\.\s*(Trắc nghiệm nhiều lựa chọn|Nhiều lựa chọn)/i.test(txt)) {
      mode = "part1";
      continue;
    }
    if (/^II\.\s*(Trắc nghiệm )?Đúng/i.test(txt)) {
      mode = "part2";
      continue;
    }
    if (/^III\.\s*(Trắc nghiệm )?Trả lời ngắn/i.test(txt)) {
      mode = "part3";
      continue;
    }
    if (/^IV\.\s*Tự luận/i.test(txt)) {
      mode = "part4";
      continue;
    }

    if (mode === "header") pBeforeTheory.push(txt);
    else if (mode === "theory") theoryLines.push(txt);
    else if (mode === "worked") workedLines.push(txt);
    else if (mode === "speaking") speakingFrames.push(txt);
    else if (mode === "part1") exBlocks[1].push(txt);
    else if (mode === "part2") exBlocks[2].push(txt);
    else if (mode === "part3") exBlocks[3].push(txt);
    else if (mode === "part4") exBlocks[4].push(txt);
  }

  if (pBeforeTheory.length >= 2) {
    titleVi = pBeforeTheory[0];
    titleEn = pBeforeTheory[1];
  } else if (pBeforeTheory.length === 1) {
    titleVi = titleEn = pBeforeTheory[0];
  }

  const keyEnParts: string[] = [];
  const keyViParts: string[] = [];
  const noteParts: string[] = [];
  for (const line of theoryLines) {
    if (line.startsWith("Lưu ý")) {
      noteParts.push(line.replace(/^Lưu ý\.?\s*/, "").trim());
    } else if (hasVietnameseAccents(line)) {
      keyViParts.push(line);
    } else {
      keyEnParts.push(line);
    }
  }

  let wPromptEn = "";
  let wPromptVi = "";
  let wSolVi = "";
  let wFrameEn = "";
  for (const line of workedLines) {
    if (line.startsWith("Cách làm")) {
      wSolVi = line.replace(/^Cách làm\.?\s*/, "").trim();
    } else if (line.startsWith("Mẫu câu")) {
      wFrameEn = line.replace(/^Mẫu câu\.?\s*/, "").trim();
    } else if (!wPromptEn && !hasVietnameseAccents(line)) {
      wPromptEn = line;
    } else if (!wPromptVi) {
      wPromptVi = line;
    } else {
      wSolVi = `${wSolVi} ${line}`.trim();
    }
  }

  const questions: ParsedQuestionItem[] = [];

  // Part I: MCQ
  let curMcq: ParsedQuestionItem | null = null;
  for (const line of exBlocks[1]) {
    const m = line.match(/^(\d+)\.\s*(.+)$/);
    if (m) {
      if (curMcq) questions.push(curMcq);
      const qnum = Number(m[1]);
      const ans = answerMap.mcq[qnum] ?? { correct_key: "", explanation_vi: "" };
      if (!ans.correct_key) {
        warnings.push(`Phần ${unitOrder} - Câu ${qnum} (MCQ) chưa tìm thấy đáp án.`);
      }
      curMcq = {
        part_number: 1,
        question_number: qnum,
        question_type: "mcq",
        prompt_en: m[2].trim(),
        prompt_vi: "",
        points: 1,
        question_payload: { options: [] as Array<{ key: string; text: string }> },
        answer_key: { correct_key: ans.correct_key },
        explanation_vi: ans.explanation_vi,
      };
    } else if (curMcq) {
      if (/^[A-D]\.\s+/.test(line)) {
        const opts = curMcq.question_payload.options as Array<{
          key: string;
          text: string;
        }>;
        opts.push(...parseMcqOptions(line));
      } else {
        curMcq.prompt_vi = curMcq.prompt_vi ? `${curMcq.prompt_vi} ${line}` : line;
      }
    }
  }
  if (curMcq) questions.push(curMcq);

  // Part II: True/False (4 sub-items)
  let curTf: ParsedQuestionItem | null = null;
  let curSub: { key: string; text_en: string; text_vi: string } | null = null;
  for (const line of exBlocks[2]) {
    const mq = line.match(/^(\d+)\.\s*(.+)$/);
    const ms = line.match(/^([a-d])\)\s*(.+)$/);
    if (mq) {
      if (curTf) {
        if (curSub) {
          (curTf.question_payload.sub_items as Array<typeof curSub>).push(curSub);
          curSub = null;
        }
        questions.push(curTf);
      }
      const qnum = Number(mq[1]);
      const ans = answerMap.tf[qnum] ?? { sub_answers: {}, explanations: {} };
      if (Object.keys(ans.sub_answers).length < 4) {
        warnings.push(`Phần ${unitOrder} - Câu ${qnum} (Đúng/Sai) thiếu ý đáp án.`);
      }
      const explJoined = Object.entries(ans.explanations)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => `${k}) ${ans.sub_answers[k] ? "Đúng" : "Sai"}: ${v}`)
        .join(" | ");
      curTf = {
        part_number: 2,
        question_number: qnum,
        question_type: "true_false",
        prompt_en: mq[2].trim(),
        prompt_vi: "",
        points: 2,
        question_payload: {
          sub_items: [] as Array<{ key: string; text_en: string; text_vi: string }>,
        },
        answer_key: { sub_answers: ans.sub_answers },
        explanation_vi: explJoined,
      };
    } else if (ms && curTf) {
      if (curSub) {
        (curTf.question_payload.sub_items as Array<typeof curSub>).push(curSub);
      }
      curSub = { key: ms[1], text_en: ms[2].trim(), text_vi: "" };
    } else if (curSub) {
      curSub.text_vi = curSub.text_vi ? `${curSub.text_vi} ${line}` : line;
    } else if (curTf) {
      curTf.prompt_vi = curTf.prompt_vi ? `${curTf.prompt_vi} ${line}` : line;
    }
  }
  if (curTf) {
    if (curSub) {
      (curTf.question_payload.sub_items as Array<typeof curSub>).push(curSub);
    }
    questions.push(curTf);
  }

  // Part III: Short Answer
  let curSa: ParsedQuestionItem | null = null;
  for (const line of exBlocks[3]) {
    const m = line.match(/^(\d+)\.\s*(.+)$/);
    if (m) {
      if (curSa) questions.push(curSa);
      const qnum = Number(m[1]);
      const ans = answerMap.sa[qnum] ?? { accepted_answers: [], explanation_vi: "" };
      if (ans.accepted_answers.length === 0) {
        warnings.push(`Phần ${unitOrder} - Câu ${qnum} (Trả lời ngắn) chưa tìm thấy đáp án.`);
      }
      curSa = {
        part_number: 3,
        question_number: qnum,
        question_type: "short_answer",
        prompt_en: m[2].trim(),
        prompt_vi: "",
        points: 1,
        question_payload: { input_placeholder: "Nhập đáp án ngắn..." },
        answer_key: { accepted_answers: ans.accepted_answers },
        explanation_vi: ans.explanation_vi,
      };
    } else if (curSa) {
      curSa.prompt_vi = curSa.prompt_vi ? `${curSa.prompt_vi} ${line}` : line;
    }
  }
  if (curSa) questions.push(curSa);

  // Part IV: Written Problems
  let curWr: ParsedQuestionItem | null = null;
  for (const line of exBlocks[4]) {
    if (line.startsWith("Trình bày cách làm")) continue;
    const m = line.match(/^(\d+)\.\s*(.+)$/);
    if (m) {
      if (curWr) questions.push(curWr);
      const qnum = Number(m[1]);
      const ans = answerMap.written[qnum] ?? {
        reference_solution_vi: "",
        sample_english_sentence: "",
      };
      if (!ans.reference_solution_vi) {
        warnings.push(`Phần ${unitOrder} - Câu ${qnum} (Tự luận) chưa có đáp án chuẩn.`);
      }
      let expl = ans.reference_solution_vi;
      if (ans.sample_english_sentence) {
        expl += ` | Câu tiếng Anh gợi ý: ${ans.sample_english_sentence}`;
      }
      curWr = {
        part_number: 4,
        question_number: qnum,
        question_type: "written",
        prompt_en: m[2].trim(),
        prompt_vi: "",
        points: 1.5,
        question_payload: { require_english_sentence: false, allow_max_images: 3 },
        answer_key: {
          reference_solution_vi: ans.reference_solution_vi,
          sample_english_sentence: ans.sample_english_sentence,
        },
        explanation_vi: expl,
      };
    } else if (curWr) {
      curWr.prompt_vi = curWr.prompt_vi ? `${curWr.prompt_vi} ${line}` : line;
    }
  }
  if (curWr) questions.push(curWr);

  assignPoints(questions);

  return {
    unit_order: unitOrder,
    title_en: titleEn || titleVi || `Part ${unitOrder}`,
    title_vi: titleVi || titleEn || `Phần ${unitOrder}`,
    math_objective_vi: mathObj || "Nắm vững kiến thức và kỹ năng giải toán trọng tâm.",
    english_objective_vi: engObj || "Sử dụng đúng thuật ngữ Toán học bằng tiếng Anh.",
    theory_content: {
      key_ideas_en: keyEnParts.join("\n"),
      key_ideas_vi: keyViParts.join("\n"),
      note_vi: noteParts.join("\n"),
      tables: otherTables,
      images: [],
      speaking_frames: speakingFrames,
      worked_example: {
        prompt_en: wPromptEn,
        prompt_vi: wPromptVi,
        solution_vi: wSolVi,
        sentence_frame_en: wFrameEn,
      },
    },
    vocabulary: vocab,
    questions,
  };
}

export async function parseLessonDocxBuffer(
  buffer: Buffer
): Promise<ParsedDocxResult> {
  const zip = await JSZip.loadAsync(buffer);
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("Tệp .docx không hợp lệ (thiếu word/document.xml).");
  }

  const xml = await docFile.async("string");
  const blocks = parseDocumentXmlBlocks(xml);
  const unitChunks = splitIntoUnitBlocks(blocks);
  const warnings: string[] = [];

  const units = unitChunks.map((chunk, idx) =>
    parseUnit(chunk, idx + 1, warnings)
  );

  // Extract embedded media images from word/media/
  const media: ParsedDocxResult["media"] = [];
  for (const [name, entry] of Object.entries(zip.files)) {
    if (!entry.dir && name.startsWith("word/media/")) {
      const lower = name.toLowerCase();
      if (
        lower.endsWith(".png") ||
        lower.endsWith(".jpg") ||
        lower.endsWith(".jpeg") ||
        lower.endsWith(".webp")
      ) {
        const data = await entry.async("nodebuffer");
        const contentType = lower.endsWith(".png")
          ? "image/png"
          : lower.endsWith(".webp")
            ? "image/webp"
            : "image/jpeg";
        media.push({
          filename: name.split("/").pop() ?? "image.png",
          contentType,
          data,
        });
      }
    }
  }

  return {
    title_vi: units[0]?.title_vi ?? "Bài học mới",
    title_en: units[0]?.title_en ?? "New Lesson",
    units,
    media,
    warnings,
  };
}
