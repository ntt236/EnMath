#!/usr/bin/env python3
"""
Ingestion pipeline for Math9 English (THCS Nguyễn Phú Hường).
Parses all 12 lesson .docx files, 12 mini-games .docx, and 19 image assets from
the source directory into clean JSON files in scripts/data/ and copies assets
to public/assets/.
"""

import json
import os
import re
import shutil
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple

SOURCE_DIR = Path(os.environ.get("CURRICULUM_SOURCE_DIR", "./curriculum-source"))
ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_OUT = ROOT_DIR / "scripts" / "data"
ASSETS_OUT = ROOT_DIR / "public" / "assets"

NS = {"w": "http://schemas.openxmlformats.org/wordprocessingml/2006/main"}

CHAPTERS_META = [
    {
        "chapter_number": 1,
        "slug": "chapter-1-linear-equations-systems",
        "folder": "CHAPTER 1.LINEAR EQUATIONS AND SYSTEMS OF LINEAR EQUATIONS IN TWO VARIABLES",
        "title_en": "Linear Equations and Systems of Linear Equations in Two Variables",
        "title_vi": "Phương trình và hệ phương trình bậc nhất hai ẩn",
        "cover_src": "Logo_Mau_Moi_Chuong_1_Toan_9.png",
    },
    {
        "chapter_number": 2,
        "slug": "chapter-2-linear-equations-inequalities",
        "folder": "CHAPTER 2 LINEAR EQUATIONS AND LINEAR INEQUALITIES IN ONE VARIABLE",
        "title_en": "Linear Equations and Linear Inequalities in One Variable",
        "title_vi": "Phương trình và bất phương trình bậc nhất một ẩn",
        "cover_src": "Logo_Mau_Moi_Chuong_2_Toan_9.png",
    },
    {
        "chapter_number": 3,
        "slug": "chapter-3-square-and-cube-roots",
        "folder": "CHAPTER 3 SQUARE ROOTS AND CUBE ROOTS",
        "title_en": "Square Roots and Cube Roots",
        "title_vi": "Căn bậc hai và căn bậc ba",
        "cover_src": "Logo_Mau_Moi_Chuong_3_Toan_9.png",
    },
    {
        "chapter_number": 4,
        "slug": "chapter-4-right-triangle-trigonometry",
        "folder": "CHAPTER 4 RIGHT TRIANGLE TRIGONOMETRY",
        "title_en": "Right Triangle Trigonometry",
        "title_vi": "Hệ thức lượng trong tam giác vuông",
        "cover_src": "Logo_Mau_Moi_Chuong_4_Toan_9.png",
    },
]

LESSONS_META = [
    (1, 1, "lesson-01-linear-equations-two-variables", "LESSON 1. LINEAR EQUATIONS AND SYSTEMS OF LINEAR EQUATIONS IN TWO VARIABLES.docx", "Logo_Mau_Moi_Bai_01_Toan_9.png"),
    (1, 2, "lesson-02-solving-systems-linear-equations", "LESSON 2. SOLVING SYSTEMS OF LINEAR EQUATIONS IN TWO VARIABLES.docx", "Logo_Mau_Moi_Bai_02_Toan_9.png"),
    (1, 3, "lesson-03-word-problems-using-systems", "LESSON 3. SOLVING WORD PROBLEMS USING SYSTEMS OF EQUATIONS.docx", "Logo_Mau_Moi_Bai_03_Toan_9.png"),
    (2, 4, "lesson-04-equations-reducible-linear", "LESSON 4. EQUATIONS REDUCIBLE TO LINEAR EQUATIONS IN ONE VARIABLE.docx", "Logo_Mau_Moi_Bai_04_Toan_9.png"),
    (2, 5, "lesson-05-inequalities-properties", "LESSON 5. INEQUALITIES AND THEIR PROPERTIES.docx", "Logo_Mau_Moi_Bai_05_Toan_9.png"),
    (2, 6, "lesson-06-linear-inequalities-one-variable", "LESSON 6. LINEAR INEQUALITIES IN ONE VARIABLE.docx", "Logo_Mau_Moi_Bai_06_Toan_9.png"),
    (3, 7, "lesson-07-square-roots-expressions", "LESSON 7. SQUARE ROOTS AND SQUARE ROOT EXPRESSIONS.docx", "Logo_Mau_Moi_Bai_07_Toan_9.png"),
    (3, 8, "lesson-08-square-roots-products-quotients", "LESSON 8. SQUARE ROOTS OF PRODUCTS AND QUOTIENTS.docx", "Logo_Mau_Moi_Bai_08_Toan_9.png"),
    (3, 9, "lesson-09-simplifying-square-roots", "LESSON 9. SIMPLIFYING EXPRESSIONS CONTAINING SQUARE ROOTS.docx", "Logo_Mau_Moi_Bai_09_Toan_9.png"),
    (3, 10, "lesson-10-cube-roots-expressions", "LESSON 10. CUBE ROOTS AND CUBE ROOT EXPRESSIONS.docx", "Logo_Mau_Moi_Bai_10_Toan_9.png"),
    (4, 11, "lesson-11-trigonometric-ratios", "LESSON 11. TRIGONOMETRIC RATIOS OF ACUTE ANGLES - Copy.docx", "Logo_Mau_Moi_Bai_11_Toan_9.png"),
    (4, 12, "lesson-12-relationships-sides-angles", "LESSON 12. RELATIONSHIPS BETWEEN SIDES AND ANGLES.docx", "Logo_Mau_Moi_Bai_12_Toan_9.png"),
]

GAME_META = [
    (1, "EQUATION DETECTIVE", "Thám Tử Phương Trình", "equation_detective", "EQUATION DETECTIVE"),
    (2, "MISSION: SOLVE THE SYSTEM", "Nhiệm Vụ: Giải Hệ Phương Trình", "door_mission", "MISSION COMPLETED"),
    (3, "MATH IN REAL LIFE", "Toán Học Quanh Ta", "real_life_quiz", "REAL LIFE SOLVER"),
    (4, "EQUATION PUZZLE CHALLENGE", "Thử Thách Ghép Bước Phương Trình", "step_puzzle", "PUZZLE MASTER"),
    (5, "TRUE OR FALSE?", "Đúng Hay Sai?", "true_false_light", "INEQUALITY PRO"),
    (6, "NUMBER LINE RACE", "Đường Đua Trên Trục Số", "number_line_race", "NUMBER LINE RACER"),
    (7, "SQUARE ROOT MEMORY", "Trí Nhớ Căn Bậc Hai", "memory_flip", "MEMORY CHAMPION"),
    (8, "RADICAL TREASURE HUNT", "Truy Tìm Kho Báu Căn Thức", "treasure_hunt", "RADICAL MASTER"),
    (9, "SIMPLIFY IT!", "Rút Gọn Biểu Thức Căn", "drag_classify", "SIMPLIFY PRO"),
    (10, "CUBE ROOT CHALLENGE", "Vòng Quay Căn Bậc Ba", "spin_wheel_cube", "CUBE ROOT ACE"),
    (11, "TRIGONOMETRY WHEEL", "Vòng Quay Lượng Giác", "spin_wheel_trig", "TRIG MASTER"),
    (12, "THE GEOMETRY EXPLORER", "Nhà Thám Hiểm Hình Học", "geometry_explorer", "GEOMETRY EXPLORER"),
]


def is_dotted_line(text: str) -> bool:
    stripped = text.replace(".", "").replace("…", "").replace("_", "").strip()
    return len(stripped) == 0


def is_page_header_noise(text: str) -> bool:
    return bool(
        re.match(
            r"^Bài\s+\d+(\.\d+)?\.\s*(Luyện tập|Trả lời ngắn|Tự luận|Tiếp theo)",
            text,
            re.IGNORECASE,
        )
    )


def read_docx_blocks(docx_path: Path) -> Tuple[List[Dict[str, Any]], List[Tuple[str, bytes]]]:
    """Reads ordered paragraph & table blocks and any embedded media bytes."""
    blocks: List[Dict[str, Any]] = []
    media_files: List[Tuple[str, bytes]] = []

    with zipfile.ZipFile(docx_path) as z:
        for name in z.namelist():
            if name.startswith("word/media/"):
                media_files.append((Path(name).name, z.read(name)))

        root = ET.fromstring(z.read("word/document.xml"))
        body = root.find("w:body", NS)
        if body is None:
            return blocks, media_files

        for child in body:
            tag = child.tag.split("}")[-1]
            if tag == "p":
                txt = "".join(
                    t.text for t in child.findall(".//w:t", NS) if t.text
                ).strip()
                if txt and not is_dotted_line(txt) and not is_page_header_noise(txt):
                    blocks.append({"type": "p", "text": txt})
            elif tag == "tbl":
                rows = []
                for tr in child.findall("w:tr", NS):
                    cells = []
                    for tc in tr.findall("w:tc", NS):
                        c_txt = " ".join(
                            "".join(
                                t.text for t in p.findall(".//w:t", NS) if t.text
                            ).strip()
                            for p in tc.findall(".//w:p", NS)
                        ).strip()
                        cells.append(c_txt)
                    rows.append(cells)
                if rows:
                    blocks.append({"type": "tbl", "rows": rows})

    return blocks, media_files


def split_into_unit_blocks(blocks: List[Dict[str, Any]]) -> List[List[Dict[str, Any]]]:
    """Splits a lesson's blocks into 1 or 2 lesson units by detecting 'Mục tiêu Toán'."""
    objective_indices = [
        i
        for i, b in enumerate(blocks)
        if b["type"] == "p" and b["text"].startswith("Mục tiêu Toán")
    ]
    if len(objective_indices) <= 1:
        return [blocks]

    split_starts = [0]
    for idx in objective_indices[1:]:
        # Typically 2 lines before 'Mục tiêu Toán' are Title VI and Title EN
        start = max(split_starts[-1] + 1, idx - 2)
        # Walk back only across non-answer paragraphs
        while start < idx and (
            blocks[start]["type"] != "p"
            or re.match(r"^(Câu tiếng Anh|Đáp án|\d+\.)", blocks[start]["text"])
        ):
            start += 1
        split_starts.append(start)

    chunks = []
    for i, st in enumerate(split_starts):
        end = split_starts[i + 1] if i + 1 < len(split_starts) else len(blocks)
        chunks.append(blocks[st:end])
    return chunks


def parse_mcq_options(line: str) -> List[Dict[str, str]]:
    """Splits 'A. opt1    B. opt2    C. opt3    D. opt4' into structured options."""
    parts = re.split(r"(?:^|\s{2,}|\s)(?=[A-D]\.\s)", line.strip())
    options = []
    for p in parts:
        m = re.match(r"^([A-D])\.\s*(.+)$", p.strip())
        if m:
            options.append({"key": m.group(1), "text": m.group(2).strip()})
    return options


def parse_answer_block(lines: List[str]) -> Dict[str, Any]:
    """Parses the ĐÁP ÁN section into keyed answers for parts I, II, III, IV."""
    answers: Dict[str, Any] = {"mcq": {}, "tf": {}, "sa": {}, "written": {}}
    section = None
    last_written_q: Optional[int] = None

    for line in lines:
        if re.match(r"^I\.\s*(Trắc nghiệm nhiều lựa chọn|Nhiều lựa chọn)", line, re.I):
            section = "mcq"
            continue
        if re.match(r"^II\.\s*(Trắc nghiệm )?Đúng", line, re.I):
            section = "tf"
            continue
        if re.match(r"^III\.\s*(Trắc nghiệm )?Trả lời ngắn", line, re.I):
            section = "sa"
            continue
        if re.match(r"^IV\.\s*Tự luận", line, re.I):
            section = "written"
            continue

        if section == "mcq":
            m = re.match(r"^(\d+)\.\s*([A-D])\.?\s*(.*)$", line)
            if m:
                answers["mcq"][int(m.group(1))] = {
                    "correct_key": m.group(2).upper(),
                    "explanation_vi": m.group(3).strip(),
                }
        elif section == "tf":
            m = re.match(r"^(\d+)\s*([a-d])\.?\s*(Đúng|Sai|True|False)\.?\s*(.*)$", line, re.I)
            if m:
                qnum = int(m.group(1))
                sub = m.group(2).lower()
                val = m.group(3).lower() in ("đúng", "true")
                answers["tf"].setdefault(qnum, {"sub_answers": {}, "explanations": {}})
                answers["tf"][qnum]["sub_answers"][sub] = val
                answers["tf"][qnum]["explanations"][sub] = m.group(4).strip()
        elif section == "sa":
            m = re.match(r"^(\d+)\.\s*(.+)$", line)
            if m:
                qnum = int(m.group(1))
                rest = m.group(2).strip()
                # Split first sentence (answer) from explanation
                ans_part = rest
                expl_part = rest
                dot_split = re.split(r"\.\s+", rest, maxsplit=1)
                if len(dot_split) == 2:
                    ans_part = dot_split[0].strip()
                    expl_part = dot_split[1].strip()
                answers["sa"][qnum] = {
                    "accepted_answers": [ans_part],
                    "explanation_vi": expl_part,
                }
        elif section == "written":
            m = re.match(r"^(\d+)\.\s*(.+)$", line)
            if m:
                last_written_q = int(m.group(1))
                answers["written"][last_written_q] = {
                    "reference_solution_vi": m.group(2).strip(),
                    "sample_english_sentence": "",
                }
            elif last_written_q is not None:
                if line.lower().startswith("câu tiếng anh") or line.lower().startswith("mẫu câu"):
                    eng = re.sub(r"^(Câu tiếng Anh gợi ý|Mẫu câu)\.?\s*", "", line, flags=re.I).strip()
                    answers["written"][last_written_q]["sample_english_sentence"] = eng
                else:
                    answers["written"][last_written_q]["reference_solution_vi"] += " " + line

    return answers


def assign_points(questions: List[Dict[str, Any]]) -> None:
    """Assigns clean total = 10.0 points per lesson unit across Parts I-IV."""
    by_part: Dict[int, List[Dict[str, Any]]] = {1: [], 2: [], 3: [], 4: []}
    for q in questions:
        by_part[q["part_number"]].append(q)

    # Target weights: Part I = 3.0, Part II = 2.0, Part III = 2.0, Part IV = 3.0
    # Dynamically scale to 10.0 if a unit has fewer than 4 parts (e.g. L04U2 source file only has Part I)
    weights = {1: 3.0, 2: 2.0, 3: 2.0, 4: 3.0}
    active_weight_sum = sum(weights[p] for p, qs in by_part.items() if qs)
    if active_weight_sum <= 0:
        return
    scale = 10.0 / active_weight_sum
    for part, qs in by_part.items():
        if not qs:
            continue
        per_q = round((weights[part] * scale) / len(qs), 2)
        for q in qs:
            q["points"] = per_q


def parse_unit(
    unit_blocks: List[Dict[str, Any]],
    unit_order: int,
    diagram_url: Optional[str] = None,
) -> Dict[str, Any]:
    # Split body vs ĐÁP ÁN / ĐÁP SỐ
    ans_idx = None
    for i, b in enumerate(unit_blocks):
        if b["type"] == "p" and re.match(r"^(ĐÁP ÁN|Đáp án|ĐÁP SỐ|Đáp số)\b", b["text"]):
            ans_idx = i
            break

    body_blocks = unit_blocks[:ans_idx] if ans_idx is not None else unit_blocks
    ans_lines = (
        [b["text"] for b in unit_blocks[ans_idx + 1 :] if b["type"] == "p"]
        if ans_idx is not None
        else []
    )
    answer_map = parse_answer_block(ans_lines)

    # Extract header titles & objectives
    title_vi = ""
    title_en = ""
    math_obj = ""
    eng_obj = ""
    vocab: List[Dict[str, Any]] = []
    other_tables: List[Dict[str, Any]] = []

    p_before_theory: List[str] = []
    theory_lines: List[str] = []
    worked_lines: List[str] = []
    speaking_frames: List[str] = []

    exercise_blocks: Dict[int, List[str]] = {1: [], 2: [], 3: [], 4: []}
    mode = "header"

    for b in body_blocks:
        if b["type"] == "tbl":
            first_row_joined = " ".join(b["rows"][0]).lower()
            if "vocabulary" in first_row_joined or "ipa" in first_row_joined:
                for idx, row in enumerate(b["rows"][1:], start=1):
                    if len(row) >= 3 and row[0].strip():
                        vocab.append(
                            {
                                "term_en": row[0].strip(),
                                "ipa_uk": row[1].strip(),
                                "meaning_vi": row[2].strip(),
                                "order_index": idx,
                            }
                        )
            elif mode == "part1" and any(
                re.match(r"^[A-D]\.\s+", cell.strip())
                for row in b["rows"]
                for cell in row
            ):
                # 2x2 option table inside Part I MCQ
                for row in b["rows"]:
                    for cell in row:
                        if cell.strip():
                            exercise_blocks[1].append(cell.strip())
            else:
                other_tables.append(
                    {"headers": b["rows"][0], "rows": b["rows"][1:]}
                )
            continue

        txt = b["text"]

        if txt.startswith("Mục tiêu Toán"):
            math_obj = re.sub(r"^Mục tiêu Toán\.?\s*", "", txt).strip()
            continue
        if txt.startswith("Mục tiêu tiếng Anh"):
            eng_obj = re.sub(r"^Mục tiêu tiếng Anh\.?\s*", "", txt).strip()
            continue
        if re.match(r"^Lí thuyết|^Lý thuyết", txt, re.I):
            mode = "theory"
            continue
        if re.match(r"^Ví dụ mẫu", txt, re.I):
            mode = "worked"
            continue
        if re.match(r"^Mẫu câu luyện nói", txt, re.I):
            mode = "speaking"
            continue
        if re.match(r"^I\.\s*(Trắc nghiệm nhiều lựa chọn|Nhiều lựa chọn)", txt, re.I):
            mode = "part1"
            continue
        if re.match(r"^II\.\s*(Trắc nghiệm )?Đúng", txt, re.I):
            mode = "part2"
            continue
        if re.match(r"^III\.\s*(Trắc nghiệm )?Trả lời ngắn", txt, re.I):
            mode = "part3"
            continue
        if re.match(r"^IV\.\s*Tự luận", txt, re.I):
            mode = "part4"
            continue

        if mode == "header":
            p_before_theory.append(txt)
        elif mode == "theory":
            theory_lines.append(txt)
        elif mode == "worked":
            worked_lines.append(txt)
        elif mode == "speaking":
            speaking_frames.append(txt)
        elif mode == "part1":
            exercise_blocks[1].append(txt)
        elif mode == "part2":
            exercise_blocks[2].append(txt)
        elif mode == "part3":
            exercise_blocks[3].append(txt)
        elif mode == "part4":
            exercise_blocks[4].append(txt)

    if len(p_before_theory) >= 2:
        title_vi, title_en = p_before_theory[0], p_before_theory[1]
    elif len(p_before_theory) == 1:
        title_vi = title_en = p_before_theory[0]

    # Parse theory lines into EN / VI / Note
    key_en_parts: List[str] = []
    key_vi_parts: List[str] = []
    note_parts: List[str] = []
    for line in theory_lines:
        if line.startswith("Lưu ý"):
            note_parts.append(re.sub(r"^Lưu ý\.?\s*", "", line).strip())
        elif re.search(r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]", line, re.I):
            key_vi_parts.append(line)
        else:
            key_en_parts.append(line)

    # Parse worked example
    w_prompt_en = ""
    w_prompt_vi = ""
    w_sol_vi = ""
    w_frame_en = ""
    for line in worked_lines:
        if line.startswith("Cách làm"):
            w_sol_vi = re.sub(r"^Cách làm\.?\s*", "", line).strip()
        elif line.startswith("Mẫu câu"):
            w_frame_en = re.sub(r"^Mẫu câu\.?\s*", "", line).strip()
        elif not w_prompt_en and not re.search(r"[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]", line, re.I):
            w_prompt_en = line
        elif not w_prompt_vi:
            w_prompt_vi = line
        else:
            w_sol_vi = (w_sol_vi + " " + line).strip()

    questions: List[Dict[str, Any]] = []

    # ---- PART I: MCQ ----
    cur_q: Optional[Dict[str, Any]] = None
    for line in exercise_blocks[1]:
        m = re.match(r"^(\d+)\.\s*(.+)$", line)
        if m:
            if cur_q:
                questions.append(cur_q)
            qnum = int(m.group(1))
            ans = answer_map["mcq"].get(qnum, {"correct_key": "", "explanation_vi": ""})
            cur_q = {
                "part_number": 1,
                "question_number": qnum,
                "question_type": "mcq",
                "prompt_en": m.group(2).strip(),
                "prompt_vi": "",
                "image_url": None,
                "points": 1.0,
                "question_payload": {"options": []},
                "answer_key": {"correct_key": ans["correct_key"]},
                "explanation_vi": ans["explanation_vi"],
            }
        elif cur_q:
            if re.match(r"^[A-D]\.\s+", line):
                opts = parse_mcq_options(line)
                cur_q["question_payload"]["options"].extend(opts)
            elif not cur_q["prompt_vi"]:
                cur_q["prompt_vi"] = line
            else:
                cur_q["prompt_vi"] += " " + line
    if cur_q:
        questions.append(cur_q)

    # ---- PART II: TRUE / FALSE (4 sub-items a, b, c, d) ----
    tf_q: Optional[Dict[str, Any]] = None
    cur_sub: Optional[Dict[str, str]] = None
    for line in exercise_blocks[2]:
        m_q = re.match(r"^(\d+)\.\s*(.+)$", line)
        m_sub = re.match(r"^([a-d])\)\s*(.+)$", line)
        if m_q:
            if tf_q:
                if cur_sub:
                    tf_q["question_payload"]["sub_items"].append(cur_sub)
                    cur_sub = None
                questions.append(tf_q)
            qnum = int(m_q.group(1))
            ans = answer_map["tf"].get(qnum, {"sub_answers": {}, "explanations": {}})
            expl_joined = " | ".join(
                f"{k}) {'Đúng' if ans['sub_answers'].get(k) else 'Sai'}: {v}"
                for k, v in sorted(ans.get("explanations", {}).items())
            )
            tf_q = {
                "part_number": 2,
                "question_number": qnum,
                "question_type": "true_false",
                "prompt_en": m_q.group(2).strip(),
                "prompt_vi": "",
                "image_url": None,
                "points": 2.0,
                "question_payload": {"sub_items": []},
                "answer_key": {"sub_answers": ans["sub_answers"]},
                "explanation_vi": expl_joined,
            }
        elif m_sub and tf_q:
            if cur_sub:
                tf_q["question_payload"]["sub_items"].append(cur_sub)
            cur_sub = {
                "key": m_sub.group(1),
                "text_en": m_sub.group(2).strip(),
                "text_vi": "",
            }
        elif cur_sub:
            cur_sub["text_vi"] = (cur_sub["text_vi"] + " " + line).strip()
        elif tf_q:
            tf_q["prompt_vi"] = (tf_q["prompt_vi"] + " " + line).strip()

    if tf_q:
        if cur_sub:
            tf_q["question_payload"]["sub_items"].append(cur_sub)
        questions.append(tf_q)

    # ---- PART III: SHORT ANSWER ----
    sa_q: Optional[Dict[str, Any]] = None
    for line in exercise_blocks[3]:
        m = re.match(r"^(\d+)\.\s*(.+)$", line)
        if m:
            if sa_q:
                questions.append(sa_q)
            qnum = int(m.group(1))
            ans = answer_map["sa"].get(qnum, {"accepted_answers": [], "explanation_vi": ""})
            sa_q = {
                "part_number": 3,
                "question_number": qnum,
                "question_type": "short_answer",
                "prompt_en": m.group(2).strip(),
                "prompt_vi": "",
                "image_url": None,
                "points": 1.0,
                "question_payload": {"input_placeholder": "Nhập đáp án ngắn..."},
                "answer_key": {"accepted_answers": ans["accepted_answers"]},
                "explanation_vi": ans["explanation_vi"],
            }
        elif sa_q:
            sa_q["prompt_vi"] = (sa_q["prompt_vi"] + " " + line).strip()
    if sa_q:
        questions.append(sa_q)

    # ---- PART IV: WRITTEN PROBLEMS ----
    wr_q: Optional[Dict[str, Any]] = None
    for line in exercise_blocks[4]:
        if line.startswith("Trình bày cách làm"):
            continue
        m = re.match(r"^(\d+)\.\s*(.+)$", line)
        if m:
            if wr_q:
                questions.append(wr_q)
            qnum = int(m.group(1))
            ans = answer_map["written"].get(
                qnum, {"reference_solution_vi": "", "sample_english_sentence": ""}
            )
            expl = ans["reference_solution_vi"]
            if ans["sample_english_sentence"]:
                expl += f" | Câu tiếng Anh gợi ý: {ans['sample_english_sentence']}"
            wr_q = {
                "part_number": 4,
                "question_number": qnum,
                "question_type": "written",
                "prompt_en": m.group(2).strip(),
                "prompt_vi": "",
                "image_url": None,
                "points": 1.5,
                "question_payload": {
                    "require_english_sentence": True,
                    "allow_max_images": 3,
                },
                "answer_key": {
                    "reference_solution_vi": ans["reference_solution_vi"],
                    "sample_english_sentence": ans["sample_english_sentence"],
                },
                "explanation_vi": expl,
            }
        elif wr_q:
            wr_q["prompt_vi"] = (wr_q["prompt_vi"] + " " + line).strip()
    if wr_q:
        questions.append(wr_q)

    assign_points(questions)

    images = []
    if diagram_url and unit_order == 1:
        images.append(
            {
                "url": diagram_url,
                "caption_vi": "Hình minh họa tam giác vuông",
                "caption_en": "Right triangle diagram",
            }
        )

    return {
        "unit_order": unit_order,
        "title_en": title_en,
        "title_vi": title_vi,
        "math_objective_vi": math_obj,
        "english_objective_vi": eng_obj,
        "theory_content": {
            "key_ideas_en": "\n".join(key_en_parts),
            "key_ideas_vi": "\n".join(key_vi_parts),
            "note_vi": "\n".join(note_parts),
            "tables": other_tables,
            "images": images,
            "speaking_frames": speaking_frames,
            "worked_example": {
                "prompt_en": w_prompt_en,
                "prompt_vi": w_prompt_vi,
                "solution_vi": w_sol_vi,
                "sentence_frame_en": w_frame_en,
            },
        },
        "vocabulary": vocab,
        "questions": questions,
    }


def parse_games_docx(docx_path: Path) -> List[Dict[str, Any]]:
    blocks, _ = read_docx_blocks(docx_path)
    lines = [b["text"] for b in blocks if b["type"] == "p"]

    starts = [i for i, l in enumerate(lines) if l.startswith("TẠO TRÒ CHƠI")]
    games: List[Dict[str, Any]] = []

    for idx, st in enumerate(starts):
        end = starts[idx + 1] if idx + 1 < len(starts) else len(lines)
        chunk = lines[st:end]
        lesson_num, title_en, title_vi, mechanic, badge = GAME_META[idx]

        instructions = []
        special_notes = []
        questions = []

        for line in chunk[1:]:
            m = re.match(r"^Câu\s+(\d+)\.\s*(.+)$", line)
            if m:
                qnum = int(m.group(1))
                raw = m.group(2).strip()

                # Check match question (e.g. Game 1 Q5)
                if "Match the words:" in raw:
                    pairs_str = raw.split("Match the words:", 1)[1].strip()
                    pairs = []
                    for seg in re.split(r"\.\s*", pairs_str):
                        if "–" in seg or "-" in seg:
                            left, right = re.split(r"\s*[–-]\s*", seg, maxsplit=1)
                            if left.strip() and right.strip():
                                pairs.append({"left": left.strip(), "right": right.strip()})
                    questions.append(
                        {
                            "question_number": qnum,
                            "prompt": "Match the English math terms with their Vietnamese meanings.",
                            "question_type": "match",
                            "pairs": pairs,
                            "correct_answer": "MATCH_ALL",
                            "explanation_vi": "Ghép đúng toàn bộ thuật ngữ Toán học với nghĩa tiếng Việt.",
                        }
                    )
                    continue

                # Split answer part: Đáp án: X. [Optional explanation]
                ans_split = re.split(r"Đáp án:\s*", raw, maxsplit=1)
                q_body = ans_split[0].strip()
                ans_tail = ans_split[1].strip() if len(ans_split) > 1 else ""

                m_ans = re.match(r"^(TRUE|FALSE|[A-D])\.?\s*(.*)$", ans_tail, re.I)
                correct_ans = m_ans.group(1).upper() if m_ans else ans_tail
                expl_vi = m_ans.group(2).strip() if m_ans else ""

                # Extract inline options A. ... B. ... C. ... D. ...
                opt_match = re.search(r"(A\.\s*.+)$", q_body)
                if opt_match:
                    prompt_text = q_body[: opt_match.start()].strip()
                    opt_raw = opt_match.group(1).strip()
                    # Split right before B., C., D.
                    opt_chunks = re.split(r"(?=[A-D]\.\s)", opt_raw)
                    options = []
                    for oc in opt_chunks:
                        mo = re.match(r"^([A-D])\.\s*(.+)$", oc.strip())
                        if mo:
                            options.append({"key": mo.group(1), "text": mo.group(2).strip()})
                    questions.append(
                        {
                            "question_number": qnum,
                            "prompt": prompt_text,
                            "question_type": "mcq",
                            "options": options,
                            "correct_answer": correct_ans,
                            "explanation_vi": expl_vi,
                        }
                    )
                else:
                    questions.append(
                        {
                            "question_number": qnum,
                            "prompt": q_body,
                            "question_type": "true_false",
                            "options": [
                                {"key": "TRUE", "text": "TRUE (Đúng)"},
                                {"key": "FALSE", "text": "FALSE (Sai)"},
                            ],
                            "correct_answer": correct_ans,
                            "explanation_vi": expl_vi,
                        }
                    )
            else:
                if not questions:
                    instructions.append(line)
                else:
                    special_notes.append(line)

        games.append(
            {
                "lesson_number": lesson_num,
                "title_en": title_en,
                "title_vi": title_vi,
                "mechanic": mechanic,
                "badge_name": badge,
                "instructions_vi": " ".join(instructions),
                "points_per_question": 10,
                "special_note_vi": " ".join(special_notes),
                "questions": questions,
            }
        )

    return games


def main() -> None:
    DATA_OUT.mkdir(parents=True, exist_ok=True)
    for sub in ("logos", "chapters", "lessons", "diagrams"):
        (ASSETS_OUT / sub).mkdir(parents=True, exist_ok=True)

    # 1. Copy school logo
    school_logo_src = SOURCE_DIR / "logo THCS NGuyễn Phú Hường.jpg"
    if school_logo_src.exists():
        shutil.copy2(school_logo_src, ASSETS_OUT / "logos" / "school-logo.jpg")

    # 2. Chapters + chapter logos
    chapter_folder_map = {}
    chapters_out = []
    for ch in CHAPTERS_META:
        folder = SOURCE_DIR / ch["folder"]
        chapter_folder_map[ch["chapter_number"]] = folder
        src_img = folder / ch["cover_src"]
        dst_rel = f"chapters/chapter-{ch['chapter_number']}.png"
        if src_img.exists():
            shutil.copy2(src_img, ASSETS_OUT / dst_rel)
        chapters_out.append(
            {
                "chapter_number": ch["chapter_number"],
                "slug": ch["slug"],
                "title_en": ch["title_en"],
                "title_vi": ch["title_vi"],
                "cover_image_local": f"/assets/{dst_rel}",
                "cover_image_storage_path": dst_rel,
            }
        )

    # 3. Lessons + embedded diagrams + units + vocab + questions
    lessons_out = []
    total_units = 0
    total_vocab = 0
    total_questions = 0
    missing_answers = []

    for ch_num, lesson_num, slug, docx_name, logo_name in LESSONS_META:
        folder = chapter_folder_map[ch_num]
        docx_path = folder / docx_name
        logo_src = folder / logo_name
        logo_rel = f"lessons/lesson-{lesson_num:02d}.png"
        if logo_src.exists():
            shutil.copy2(logo_src, ASSETS_OUT / logo_rel)

        blocks, media_files = read_docx_blocks(docx_path)
        diagram_url = None
        if media_files:
            ext = Path(media_files[0][0]).suffix or ".png"
            diag_rel = f"diagrams/lesson-{lesson_num:02d}-diagram{ext}"
            (ASSETS_OUT / diag_rel).write_bytes(media_files[0][1])
            diagram_url = f"/assets/{diag_rel}"

        unit_chunks = split_into_unit_blocks(blocks)
        units = []
        for idx, chunk in enumerate(unit_chunks, start=1):
            unit_data = parse_unit(chunk, idx, diagram_url=diagram_url)
            units.append(unit_data)
            total_units += 1
            total_vocab += len(unit_data["vocabulary"])
            total_questions += len(unit_data["questions"])
            for q in unit_data["questions"]:
                ak = q["answer_key"]
                if q["question_type"] == "mcq" and not ak.get("correct_key"):
                    missing_answers.append(f"L{lesson_num}U{idx} Q{q['question_number']} (MCQ)")
                elif q["question_type"] == "true_false" and len(ak.get("sub_answers", {})) < 4:
                    missing_answers.append(f"L{lesson_num}U{idx} Q{q['question_number']} (TF={len(ak.get('sub_answers', {}))})")
                elif q["question_type"] == "short_answer" and not ak.get("accepted_answers"):
                    missing_answers.append(f"L{lesson_num}U{idx} Q{q['question_number']} (SA)")
                elif q["question_type"] == "written" and not ak.get("reference_solution_vi"):
                    missing_answers.append(f"L{lesson_num}U{idx} Q{q['question_number']} (WR)")

        lessons_out.append(
            {
                "chapter_number": ch_num,
                "lesson_number": lesson_num,
                "slug": slug,
                "title_en": units[0]["title_en"] if units else slug,
                "title_vi": units[0]["title_vi"] if units else slug,
                "cover_image_local": f"/assets/{logo_rel}",
                "cover_image_storage_path": logo_rel,
                "units": units,
            }
        )

    # 4. 12 Mini-Games
    games_out = parse_games_docx(SOURCE_DIR / "Câu lệnh thiết kế 12 trò chơi.docx")

    # Save JSON files
    (DATA_OUT / "chapters.json").write_text(
        json.dumps(chapters_out, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_OUT / "lessons.json").write_text(
        json.dumps(lessons_out, ensure_ascii=False, indent=2), encoding="utf-8"
    )
    (DATA_OUT / "games.json").write_text(
        json.dumps(games_out, ensure_ascii=False, indent=2), encoding="utf-8"
    )

    print("=== INGESTION AUDIT SUMMARY ===")
    print(f"Chapters: {len(chapters_out)}")
    print(f"Lessons:  {len(lessons_out)}")
    print(f"Units:    {total_units}")
    print(f"Vocab:    {total_vocab}")
    print(f"Questions:{total_questions}")
    print(f"Games:    {len(games_out)} (total game questions: {sum(len(g['questions']) for g in games_out)})")
    print(f"Missing answers ({len(missing_answers)}): {missing_answers}")

    for l in lessons_out:
        u_summary = ", ".join(
            f"U{u['unit_order']}(v={len(u['vocabulary'])},q={len(u['questions'])})"
            for u in l["units"]
        )
        print(f"  L{l['lesson_number']:02d}: {u_summary}")


if __name__ == "__main__":
    main()
