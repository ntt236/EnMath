"use client";

import * as React from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardPlus,
  FilePlus2,
  FileText,
  FileUp,
  ImagePlus,
  Loader2,
  Plus,
  Save,
  Sparkles,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface UnitData {
  id: number;
  lesson_id: number;
  unit_order: number;
  title_vi: string;
  title_en: string;
  math_objective_vi: string;
  english_objective_vi: string;
  theory_content: {
    key_ideas_en?: string;
    key_ideas_vi?: string;
    note_vi?: string;
    images?: Array<{ url: string; caption_vi?: string }>;
  };
  vocab: Array<{
    id: number;
    term_en: string;
    ipa_uk: string;
    meaning_vi: string;
  }>;
  questions: Array<{
    id: string;
    part_number: number;
    question_number: number;
    question_type: string;
    prompt_vi: string;
    points: number;
  }>;
}

interface CurriculumPayload {
  chapters: Array<{ id: number; chapter_number: number; title_vi: string }>;
  lessons: Array<{
    id: number;
    chapter_id: number;
    lesson_number: number;
    title_vi: string;
  }>;
  units: UnitData[];
}

type EditorTab = "import_docx" | "theory" | "vocab" | "question" | "new_unit";

interface DocxPreviewData {
  title_vi: string;
  title_en: string;
  media_count: number;
  warnings: string[];
  units: Array<{
    unit_order: number;
    title_vi: string;
    title_en: string;
    vocab_count: number;
    vocab_preview: string[];
    part1_count: number;
    part2_count: number;
    part3_count: number;
    part4_count: number;
    total_questions: number;
    has_theory: boolean;
    tables_count: number;
  }>;
}

export function CurriculumManager() {
  const [data, setData] = React.useState<CurriculumPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [selectedUnitId, setSelectedUnitId] = React.useState<number>(0);
  const [tab, setTab] = React.useState<EditorTab>("import_docx");
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [saving, setSaving] = React.useState(false);

  // Import .DOCX state
  const [docxFile, setDocxFile] = React.useState<File | null>(null);
  const [docxTargetMode, setDocxTargetMode] = React.useState<
    "new_lesson" | "existing_lesson"
  >("new_lesson");
  const [docxChapterId, setDocxChapterId] = React.useState<number>(1);
  const [docxLessonId, setDocxLessonId] = React.useState<number>(1);
  const [docxCoverUrl, setDocxCoverUrl] = React.useState("");
  const [docxPreview, setDocxPreview] = React.useState<DocxPreviewData | null>(
    null
  );
  const [parsingDocx, setParsingDocx] = React.useState(false);
  const [committingDocx, setCommittingDocx] = React.useState(false);

  // Theory editor state
  const [mathObj, setMathObj] = React.useState("");
  const [engObj, setEngObj] = React.useState("");
  const [keyEn, setKeyEn] = React.useState("");
  const [keyVi, setKeyVi] = React.useState("");
  const [noteVi, setNoteVi] = React.useState("");
  const [imgCaption, setImgCaption] = React.useState("");
  const [uploadingImg, setUploadingImg] = React.useState(false);

  // Add vocab state
  const [termEn, setTermEn] = React.useState("");
  const [ipaUk, setIpaUk] = React.useState("");
  const [meaningVi, setMeaningVi] = React.useState("");
  const [exampleLatex, setExampleLatex] = React.useState("");

  // Add question state
  const [qType, setQType] = React.useState<
    "mcq" | "true_false" | "short_answer" | "written"
  >("mcq");
  const [promptEn, setPromptEn] = React.useState("");
  const [promptVi, setPromptVi] = React.useState("");
  const [qPoints, setQPoints] = React.useState("1");
  const [explanationVi, setExplanationVi] = React.useState("");
  const [optA, setOptA] = React.useState("");
  const [optB, setOptB] = React.useState("");
  const [optC, setOptC] = React.useState("");
  const [optD, setOptD] = React.useState("");
  const [correctKey, setCorrectKey] = React.useState("A");
  const [saAnswer, setSaAnswer] = React.useState("");
  const [writtenSol, setWrittenSol] = React.useState("");
  const [writtenSampleEn, setWrittenSampleEn] = React.useState("");

  // Create new Chapter / Lesson / Unit states
  const [newChapterVi, setNewChapterVi] = React.useState("");
  const [newChapterEn, setNewChapterEn] = React.useState("");
  const [newChapterCover, setNewChapterCover] = React.useState("");

  const [targetChapterId, setTargetChapterId] = React.useState<number>(1);
  const [newLessonVi, setNewLessonVi] = React.useState("");
  const [newLessonEn, setNewLessonEn] = React.useState("");
  const [newLessonMathObj, setNewLessonMathObj] = React.useState("");
  const [newLessonEngObj, setNewLessonEngObj] = React.useState("");
  const [newLessonCover, setNewLessonCover] = React.useState("");

  const [targetLessonId, setTargetLessonId] = React.useState<number>(1);
  const [newUnitTitleVi, setNewUnitTitleVi] = React.useState("");
  const [newUnitTitleEn, setNewUnitTitleEn] = React.useState("");
  const [newUnitMathObj, setNewUnitMathObj] = React.useState("");
  const [newUnitEngObj, setNewUnitEngObj] = React.useState("");

  const loadCurriculum = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/curriculum", { cache: "no-store" });
      if (res.ok) {
        const json = (await res.json()) as CurriculumPayload;
        setData(json);
        setSelectedUnitId((prev) =>
          prev && json.units.some((u) => u.id === prev)
            ? prev
            : json.units[0]?.id ?? 0
        );
        if (json.chapters.length > 0) {
          setTargetChapterId((prev) => prev || json.chapters[0].id);
          setDocxChapterId((prev) => prev || json.chapters[0].id);
        }
        if (json.lessons.length > 0) {
          setTargetLessonId((prev) => prev || json.lessons[0].id);
          setDocxLessonId((prev) => prev || json.lessons[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadCurriculum();
  }, [loadCurriculum]);

  const activeUnit = React.useMemo(
    () => data?.units.find((u) => u.id === selectedUnitId) ?? null,
    [data, selectedUnitId]
  );

  React.useEffect(() => {
    if (!activeUnit) return;
    setMathObj(activeUnit.math_objective_vi ?? "");
    setEngObj(activeUnit.english_objective_vi ?? "");
    setKeyEn(activeUnit.theory_content?.key_ideas_en ?? "");
    setKeyVi(activeUnit.theory_content?.key_ideas_vi ?? "");
    setNoteVi(activeUnit.theory_content?.note_vi ?? "");
  }, [activeUnit]);

  const postAction = async (payload: Record<string, unknown>, okMsg: string) => {
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/curriculum", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Lưu thất bại.");
      setNotice({ type: "success", text: okMsg });
      await loadCurriculum();
      return json;
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi máy chủ.",
      });
      return null;
    } finally {
      setSaving(false);
    }
  };

  const handleUploadDiagram = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file || !activeUnit) return;
    setUploadingImg(true);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("unitId", String(activeUnit.id));
      form.append("captionVi", imgCaption);
      const res = await fetch("/api/teacher/curriculum/upload-asset", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setImgCaption("");
      setNotice({
        type: "success",
        text: "Đã tải ảnh tài liệu/hình minh họa vào bài học thành công.",
      });
      await loadCurriculum();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Tải ảnh thất bại.",
      });
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleSaveTheory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUnit) return;
    await postAction(
      {
        action: "update_theory",
        unitId: activeUnit.id,
        mathObjectiveVi: mathObj,
        englishObjectiveVi: engObj,
        keyIdeasEn: keyEn,
        keyIdeasVi: keyVi,
        noteVi,
      },
      "Đã cập nhật nội dung Lý thuyết song ngữ cho bài học."
    );
  };

  const handleAddVocab = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUnit) return;
    const ok = await postAction(
      {
        action: "add_vocab",
        unitId: activeUnit.id,
        termEn,
        ipaUk,
        meaningVi,
        exampleMathLatex: exampleLatex || undefined,
      },
      `Đã thêm từ vựng "${termEn}" vào Flashcard bài học.`
    );
    if (ok) {
      setTermEn("");
      setIpaUk("");
      setMeaningVi("");
      setExampleLatex("");
    }
  };

  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeUnit) return;

    const payload: Record<string, unknown> = {
      action: "add_question",
      unitId: activeUnit.id,
      questionType: qType,
      promptEn,
      promptVi,
      points: Number(qPoints) || 1,
      explanationVi,
    };

    if (qType === "mcq") {
      payload.options = [
        { key: "A", text: optA },
        { key: "B", text: optB },
        { key: "C", text: optC },
        { key: "D", text: optD },
      ];
      payload.correctKey = correctKey;
    } else if (qType === "short_answer") {
      payload.acceptedAnswers = saAnswer
        .split("|")
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (qType === "written") {
      payload.referenceSolutionVi = writtenSol;
      payload.sampleEnglishSentence = writtenSampleEn;
    }

    const ok = await postAction(
      payload,
      "Đã thêm câu hỏi mới vào ngân hàng bài tập của bài học."
    );
    if (ok) {
      setPromptEn("");
      setPromptVi("");
      setExplanationVi("");
      setOptA("");
      setOptB("");
      setOptC("");
      setOptD("");
      setSaAnswer("");
      setWrittenSol("");
      setWrittenSampleEn("");
    }
  };

  const handlePickDocx = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocxFile(file);
    setDocxPreview(null);
    setNotice(null);
    setParsingDocx(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("mode", "preview");
      const res = await fetch("/api/teacher/curriculum/import-docx", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể phân tích file .docx.");
      setDocxPreview(json.preview as DocxPreviewData);
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi đọc tệp .docx.",
      });
    } finally {
      setParsingDocx(false);
      e.target.value = "";
    }
  };

  const handleCommitDocx = async () => {
    if (!docxFile) return;
    setCommittingDocx(true);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", docxFile);
      form.append("mode", "commit");
      form.append("targetMode", docxTargetMode);
      form.append("chapterId", String(docxChapterId));
      form.append("lessonId", String(docxLessonId));
      if (docxCoverUrl) form.append("coverImageUrl", docxCoverUrl);

      const res = await fetch("/api/teacher/curriculum/import-docx", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Import .docx thất bại.");

      setNotice({
        type: "success",
        text: `Import thành công Bài ${json.lessonNumber}: ${json.unitsSaved} phần học, ${json.vocabSaved} từ vựng IPA, ${json.questionsSaved} câu hỏi và ${json.imagesUploaded} hình minh họa!`,
      });
      setDocxFile(null);
      setDocxPreview(null);
      setDocxCoverUrl("");
      await loadCurriculum();
      if (json.firstUnitId) {
        setSelectedUnitId(json.firstUnitId);
      }
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi lưu bài học từ .docx.",
      });
    } finally {
      setCommittingDocx(false);
    }
  };

  const handleUploadCover = async (
    e: React.ChangeEvent<HTMLInputElement>,
    onUrl: (url: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    setNotice(null);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("mode", "cover");
      const res = await fetch("/api/teacher/curriculum/upload-asset", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      onUrl(json.url);
      setNotice({ type: "success", text: "Đã tải ảnh bìa lên Supabase Storage." });
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Tải ảnh bìa thất bại.",
      });
    } finally {
      setUploadingImg(false);
      e.target.value = "";
    }
  };

  const handleCreateChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await postAction(
      {
        action: "create_chapter",
        titleVi: newChapterVi,
        titleEn: newChapterEn,
        coverImageUrl: newChapterCover || undefined,
      },
      `Đã tạo Chương mới: "${newChapterVi}".`
    );
    if (res?.chapter?.id) {
      setTargetChapterId(res.chapter.id);
      setNewChapterVi("");
      setNewChapterEn("");
      setNewChapterCover("");
    }
  };

  const handleCreateLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await postAction(
      {
        action: "create_lesson",
        chapterId: targetChapterId,
        titleVi: newLessonVi,
        titleEn: newLessonEn,
        mathObjectiveVi: newLessonMathObj,
        englishObjectiveVi: newLessonEngObj,
        coverImageUrl: newLessonCover || undefined,
      },
      `Đã tạo Bài học mới "${newLessonVi}" kèm Phần 1 sẵn sàng soạn nội dung.`
    );
    if (res?.unit?.id) {
      setSelectedUnitId(res.unit.id);
      setNewLessonVi("");
      setNewLessonEn("");
      setNewLessonMathObj("");
      setNewLessonEngObj("");
      setNewLessonCover("");
      setTab("theory");
    }
  };

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await postAction(
      {
        action: "create_unit",
        lessonId: targetLessonId,
        titleVi: newUnitTitleVi,
        titleEn: newUnitTitleEn,
        mathObjectiveVi: newUnitMathObj,
        englishObjectiveVi: newUnitEngObj,
      },
      `Đã tạo thêm phần học / tài liệu mới "${newUnitTitleVi}".`
    );
    if (res?.unit?.id) {
      setSelectedUnitId(res.unit.id);
      setNewUnitTitleVi("");
      setNewUnitTitleEn("");
      setNewUnitMathObj("");
      setNewUnitEngObj("");
      setTab("theory");
    }
  };

  const lessonMap = React.useMemo(
    () => new Map((data?.lessons ?? []).map((l) => [l.id, l])),
    [data]
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-primary">
          Quản lý Tài liệu &amp; Bài học
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Chỉnh sửa Lý thuyết song ngữ, tải lên hình minh họa/tài liệu, bổ sung Từ vựng IPA, thêm Câu hỏi (I–IV) hoặc tạo thêm phần học mới.
        </p>
      </div>

      {notice && (
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.type === "success"
              ? "border-status-success-border bg-status-success-bg text-status-success-text"
              : "border-status-error-border bg-status-error-bg text-status-error-text"
          )}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice.text}</span>
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center gap-2 p-10 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Đang tải danh mục bài học...
        </Card>
      ) : (
        <div className="space-y-5">
          {/* Unit Selector + Action Mode Tabs */}
          <Card className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <label className="mb-1 block text-xs font-medium text-ink-muted">
                Chọn Bài học / Tiểu mục cần cập nhật
              </label>
              <select
                value={selectedUnitId}
                onChange={(e) => setSelectedUnitId(Number(e.target.value))}
                className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink-primary focus:border-line-active focus:outline-none"
              >
                {(data?.units ?? []).map((u) => {
                  const l = lessonMap.get(u.lesson_id);
                  return (
                    <option key={u.id} value={u.id}>
                      Bài {l?.lesson_number ?? ""} (Phần {u.unit_order}): {u.title_vi} — [{u.vocab.length} từ · {u.questions.length} câu]
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { key: "import_docx", label: "Import .DOCX tự động", icon: FileUp },
                  { key: "theory", label: "Lý thuyết & Ảnh", icon: FileText },
                  { key: "vocab", label: "Từ vựng IPA", icon: BookOpen },
                  { key: "question", label: "Thêm Câu hỏi", icon: ClipboardPlus },
                  { key: "new_unit", label: "Tạo Chương / Bài mới", icon: FilePlus2 },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                    tab === key
                      ? "border-primary bg-primary-soft text-primary"
                      : "border-line bg-surface text-ink-secondary hover:border-line-strong"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
          </Card>

          {/* TAB 0: AUTOMATIC .DOCX IMPORTER */}
          {tab === "import_docx" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="space-y-4 p-6 lg:col-span-5">
                <div>
                  {/* <Badge variant="primary" className="mb-2">
                    <Sparkles className="h-3 w-3" />
                    Tự động bóc tách Word (.docx)
                  </Badge> */}
                  <h2 className="text-base font-semibold text-ink-primary">
                    Tải file bài học Word (.docx) lên hệ thống
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    Hệ thống tự động nhận diện và bóc tách: <strong>Bảng Từ vựng IPA</strong>, <strong>Lý thuyết song ngữ &amp; Ví dụ mẫu</strong>, <strong>Đề 4 dạng I–IV</strong>, <strong>Đáp án chuẩn</strong> và <strong>Hình vẽ nhúng</strong> (hỗ trợ cả file gồm 2 tiểu mục).
                  </p>
                </div>

                {/* Target Mode */}
                <div className="space-y-2">
                  <label className="text-xs font-medium text-ink-secondary">
                    Nơi lưu sau khi phân tích
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDocxTargetMode("new_lesson")}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                        docxTargetMode === "new_lesson"
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-line bg-surface text-ink-secondary"
                      )}
                    >
                      Tạo Bài học mới
                    </button>
                    <button
                      type="button"
                      onClick={() => setDocxTargetMode("existing_lesson")}
                      className={cn(
                        "rounded-xl border px-3 py-2 text-xs font-medium transition-colors",
                        docxTargetMode === "existing_lesson"
                          ? "border-primary bg-primary-soft text-primary"
                          : "border-line bg-surface text-ink-secondary"
                      )}
                    >
                      Cập nhật Bài đã có
                    </button>
                  </div>
                </div>

                {docxTargetMode === "new_lesson" ? (
                  <div className="space-y-2.5">
                    <div>
                      <label className="text-xs font-medium text-ink-secondary">
                        Thuộc Chương
                      </label>
                      <select
                        value={docxChapterId}
                        onChange={(e) => setDocxChapterId(Number(e.target.value))}
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                      >
                        {(data?.chapters ?? []).map((c) => (
                          <option key={c.id} value={c.id}>
                            Chương {c.chapter_number}: {c.title_vi}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs font-medium text-ink-primary hover:border-primary">
                        <ImagePlus className="h-3.5 w-3.5 text-primary" />
                        {docxCoverUrl ? "Đổi ảnh bìa bài" : "Ảnh bìa bài học (tùy chọn)"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) =>
                            void handleUploadCover(e, setDocxCoverUrl)
                          }
                        />
                      </label>
                      {docxCoverUrl && (
                        <span className="text-[11px] text-status-success-text">
                          Đã tải ảnh ✓
                        </span>
                      )}
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-medium text-ink-secondary">
                      Chọn Bài học cần cập nhật / bổ sung từ .docx
                    </label>
                    <select
                      value={docxLessonId}
                      onChange={(e) => setDocxLessonId(Number(e.target.value))}
                      className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                    >
                      {(data?.lessons ?? []).map((l) => (
                        <option key={l.id} value={l.id}>
                          Bài {l.lesson_number}: {l.title_vi}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* .DOCX Dropzone */}
                <label
                  className={cn(
                    "flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-line-strong bg-surface-subtle px-4 py-6 text-center transition-colors hover:border-primary hover:bg-primary-soft/40",
                    parsingDocx && "pointer-events-none opacity-70"
                  )}
                >
                  <input
                    type="file"
                    accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    disabled={parsingDocx}
                    className="hidden"
                    onChange={(e) => void handlePickDocx(e)}
                  />
                  {parsingDocx ? (
                    <>
                      <Loader2 className="h-6 w-6 animate-spin text-primary" />
                      <span className="mt-2 text-xs font-medium text-primary">
                        Đang bóc tách Từ vựng, Lý thuyết &amp; Đề bài...
                      </span>
                    </>
                  ) : (
                    <>
                      <FileUp className="h-6 w-6 text-primary" />
                      <span className="mt-2 text-xs font-semibold text-ink-primary">
                        {docxFile
                          ? `Đã chọn: ${docxFile.name}`
                          : "Bấm để chọn tệp Word (.docx)"}
                      </span>
                      <span className="mt-0.5 text-[11px] text-ink-muted">
                        Hỗ trợ đúng chuẩn giáo trình Toán 9 Song Ngữ (&lt; 10MB)
                      </span>
                    </>
                  )}
                </label>
              </Card>

              {/* Right: Live Parsed Preview & Confirm Commit */}
              <Card className="flex flex-col justify-between p-6 lg:col-span-7">
                {!docxPreview ? (
                  <div className="my-auto py-10 text-center">
                    <FileText className="mx-auto mb-2 h-8 w-8 text-ink-disabled" />
                    <p className="text-sm font-medium text-ink-primary">
                      Xem trước kết quả bóc tách tự động
                    </p>
                    <p className="mx-auto mt-1 max-w-sm text-xs text-ink-muted">
                      Sau khi chọn tệp <code className="font-mono">.docx</code> bên trái, hệ thống sẽ hiển thị chi tiết số Phần học, Từ vựng IPA, Câu hỏi I–IV và cảnh báo thiếu đáp án (nếu có) trước khi lưu lên Supabase.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line pb-3">
                      <div>
                        <Badge variant="success" className="mb-1.5">
                          Đã phân tích thành công · {docxPreview.units.length} phần học
                        </Badge>
                        <h3 className="text-base font-semibold text-ink-primary">
                          {docxPreview.title_vi}
                        </h3>
                        <p className="text-xs text-ink-muted">
                          {docxPreview.title_en}
                        </p>
                      </div>
                      {docxPreview.media_count > 0 && (
                        <Badge variant="info">
                          {docxPreview.media_count} hình nhúng trong Word
                        </Badge>
                      )}
                    </div>

                    <div className="space-y-3">
                      {docxPreview.units.map((u) => (
                        <div
                          key={u.unit_order}
                          className="space-y-2 rounded-xl border border-line bg-canvas p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-ink-primary">
                              Phần {u.unit_order}: {u.title_vi}
                            </span>
                            <span className="font-mono text-primary">
                              {u.vocab_count} từ vựng · {u.total_questions} câu hỏi
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1.5 text-center font-mono text-[11px]">
                            <div className="rounded-lg border border-line bg-surface py-1">
                              I. MCQ: <strong>{u.part1_count}</strong>
                            </div>
                            <div className="rounded-lg border border-line bg-surface py-1">
                              II. T/F: <strong>{u.part2_count}</strong>
                            </div>
                            <div className="rounded-lg border border-line bg-surface py-1">
                              III. Ngắn: <strong>{u.part3_count}</strong>
                            </div>
                            <div className="rounded-lg border border-line bg-surface py-1">
                              IV. Tự luận: <strong>{u.part4_count}</strong>
                            </div>
                          </div>
                          {u.vocab_preview.length > 0 && (
                            <p className="font-ipa text-xs text-ink-muted">
                              <strong className="font-sans">Từ vựng:</strong>{" "}
                              {u.vocab_preview.join(" · ")}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {docxPreview.warnings.length > 0 && (
                      <div className="rounded-xl border border-status-warning-border bg-status-warning-bg p-3 text-xs text-status-warning-text">
                        <p className="flex items-center gap-1.5 font-semibold">
                          <AlertTriangle className="h-3.5 w-3.5" />
                          Cảnh báo từ file Word ({docxPreview.warnings.length}):
                        </p>
                        <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px]">
                          {docxPreview.warnings.slice(0, 6).map((w, idx) => (
                            <li key={idx}>{w}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="flex justify-end border-t border-line pt-4">
                      <Button
                        type="button"
                        size="lg"
                        disabled={committingDocx}
                        onClick={() => void handleCommitDocx()}
                      >
                        {committingDocx ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            Đang lưu bài học &amp; ảnh lên Supabase...
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            Xác nhận Import lên hệ thống
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </Card>
            </div>
          )}

          {/* TAB 1: THEORY & DOCUMENT IMAGE UPLOAD */}
          {tab === "theory" && activeUnit && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="p-5 lg:col-span-8">
                <h2 className="text-sm font-semibold text-ink-primary">
                  Chỉnh sửa Lý thuyết song ngữ — {activeUnit.title_vi}
                </h2>
                <form onSubmit={handleSaveTheory} className="mt-4 space-y-3.5">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-medium text-ink-secondary">
                        Mục tiêu Toán học
                      </label>
                      <input
                        type="text"
                        value={mathObj}
                        onChange={(e) => setMathObj(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-line-active focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-ink-secondary">
                        Mục tiêu Tiếng Anh
                      </label>
                      <input
                        type="text"
                        value={engObj}
                        onChange={(e) => setEngObj(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-line-active focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-ink-secondary">
                      Lý thuyết Tiếng Anh (Key Ideas EN — hỗ trợ LaTeX $...$)
                    </label>
                    <textarea
                      rows={4}
                      value={keyEn}
                      onChange={(e) => setKeyEn(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-surface p-3 text-sm focus:border-line-active focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-ink-secondary">
                      Lý thuyết Tiếng Việt
                    </label>
                    <textarea
                      rows={4}
                      value={keyVi}
                      onChange={(e) => setKeyVi(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-surface p-3 text-sm focus:border-line-active focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-ink-secondary">
                      Lưu ý quan trọng
                    </label>
                    <textarea
                      rows={2}
                      value={noteVi}
                      onChange={(e) => setNoteVi(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line bg-surface p-3 text-sm focus:border-line-active focus:outline-none"
                    />
                  </div>

                  <Button type="submit" disabled={saving}>
                    <Save className="h-4 w-4" />
                    {saving ? "Đang lưu..." : "Lưu thay đổi Lý thuyết"}
                  </Button>
                </form>
              </Card>

              <Card className="space-y-4 p-5 lg:col-span-4">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
                  <ImagePlus className="h-4 w-4 text-primary" />
                  Đính kèm ảnh tài liệu / sơ đồ
                </h2>
                <input
                  type="text"
                  value={imgCaption}
                  onChange={(e) => setImgCaption(e.target.value)}
                  placeholder="Chú thích ảnh (vd Sơ đồ tư duy Bài 1)"
                  className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-xs focus:border-line-active focus:outline-none"
                />
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-subtle p-5 text-center transition-colors hover:border-primary hover:bg-primary-soft/40">
                  <input
                    type="file"
                    accept="image/*"
                    disabled={uploadingImg}
                    className="hidden"
                    onChange={(e) => void handleUploadDiagram(e)}
                  />
                  {uploadingImg ? (
                    <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  ) : (
                    <ImagePlus className="h-5 w-5 text-primary" />
                  )}
                  <span className="mt-2 text-xs font-medium text-ink-primary">
                    {uploadingImg
                      ? "Đang tải lên Supabase Storage..."
                      : "Chọn ảnh PNG / JPG / WebP (< 5MB)"}
                  </span>
                </label>

                <div className="space-y-2">
                  <p className="text-xs font-medium text-ink-muted">
                    Ảnh hiện có trong phần này ({activeUnit.theory_content?.images?.length ?? 0})
                  </p>
                  {(activeUnit.theory_content?.images ?? []).map((img, i) => (
                    <div
                      key={i}
                      className="overflow-hidden rounded-lg border border-line bg-canvas p-2 text-xs"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.url}
                        alt={img.caption_vi ?? "Ảnh minh họa"}
                        className="h-28 w-full rounded object-contain"
                      />
                      <p className="mt-1 truncate text-[11px] text-ink-secondary">
                        {img.caption_vi}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* TAB 2: ADD VOCABULARY */}
          {tab === "vocab" && activeUnit && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="p-5 lg:col-span-5">
                <h2 className="text-sm font-semibold text-ink-primary">
                  Thêm từ vựng mới vào Flashcard 3D
                </h2>
                <form onSubmit={handleAddVocab} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={termEn}
                    onChange={(e) => setTermEn(e.target.value)}
                    placeholder="Thuật ngữ Tiếng Anh (vd hypotenuse)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-line-active focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={ipaUk}
                    onChange={(e) => setIpaUk(e.target.value)}
                    placeholder="Phiên âm IPA (vd /haɪˈpɒtənjuːz/)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 font-ipa text-sm focus:border-line-active focus:outline-none"
                  />
                  <input
                    type="text"
                    required
                    value={meaningVi}
                    onChange={(e) => setMeaningVi(e.target.value)}
                    placeholder="Nghĩa Tiếng Việt (vd cạnh huyền)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-line-active focus:outline-none"
                  />
                  <input
                    type="text"
                    value={exampleLatex}
                    onChange={(e) => setExampleLatex(e.target.value)}
                    placeholder="Ví dụ công thức KaTeX (tùy chọn, vd $c^2 = a^2 + b^2$)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 font-mono text-xs focus:border-line-active focus:outline-none"
                  />
                  <Button type="submit" disabled={saving} className="w-full">
                    <Plus className="h-4 w-4" />
                    Thêm vào bộ Flashcard
                  </Button>
                </form>
              </Card>

              <Card className="overflow-hidden lg:col-span-7">
                <div className="border-b border-line bg-surface-subtle/60 px-5 py-3 text-xs font-semibold text-ink-secondary">
                  Từ vựng hiện có ({activeUnit.vocab.length} từ)
                </div>
                <div className="divide-y divide-line">
                  {activeUnit.vocab.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-3 px-5 py-3 text-sm"
                    >
                      <div>
                        <span className="font-medium text-ink-primary">
                          {v.term_en}
                        </span>{" "}
                        <span className="font-ipa text-xs text-ink-secondary">
                          {v.ipa_uk}
                        </span>
                      </div>
                      <span className="text-xs text-ink-secondary">
                        {v.meaning_vi}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* TAB 3: ADD EXERCISE QUESTION */}
          {tab === "question" && activeUnit && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <Card className="p-5 lg:col-span-7">
                <h2 className="text-sm font-semibold text-ink-primary">
                  Thêm câu hỏi mới vào bài tập ({activeUnit.title_vi})
                </h2>
                <form onSubmit={handleAddQuestion} className="mt-4 space-y-3.5">
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs font-medium text-ink-secondary">
                        Dạng bài tập
                      </label>
                      <select
                        value={qType}
                        onChange={(e) =>
                          setQType(
                            e.target.value as
                            | "mcq"
                            | "true_false"
                            | "short_answer"
                            | "written"
                          )
                        }
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                      >
                        <option value="mcq">I. Trắc nghiệm A/B/C/D</option>
                        <option value="short_answer">III. Trả lời ngắn</option>
                        <option value="written">IV. Tự luận (AI chấm ảnh)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-ink-secondary">
                        Điểm số
                      </label>
                      <input
                        type="number"
                        step="0.25"
                        min="0.25"
                        max="10"
                        value={qPoints}
                        onChange={(e) => setQPoints(e.target.value)}
                        className="mt-1 h-10 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    required
                    value={promptEn}
                    onChange={(e) => setPromptEn(e.target.value)}
                    placeholder="Đề bài Tiếng Anh (hỗ trợ LaTeX $...$)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={promptVi}
                    onChange={(e) => setPromptVi(e.target.value)}
                    placeholder="Đề bài Tiếng Việt"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />

                  {qType === "mcq" && (
                    <div className="space-y-2 rounded-xl border border-line bg-canvas p-3">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          required
                          value={optA}
                          onChange={(e) => setOptA(e.target.value)}
                          placeholder="Đáp án A"
                          className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs"
                        />
                        <input
                          required
                          value={optB}
                          onChange={(e) => setOptB(e.target.value)}
                          placeholder="Đáp án B"
                          className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs"
                        />
                        <input
                          required
                          value={optC}
                          onChange={(e) => setOptC(e.target.value)}
                          placeholder="Đáp án C"
                          className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs"
                        />
                        <input
                          required
                          value={optD}
                          onChange={(e) => setOptD(e.target.value)}
                          placeholder="Đáp án D"
                          className="h-9 rounded-lg border border-line bg-surface px-2.5 text-xs"
                        />
                      </div>
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-medium text-ink-secondary">
                          Đáp án đúng:
                        </span>
                        {["A", "B", "C", "D"].map((k) => (
                          <button
                            key={k}
                            type="button"
                            onClick={() => setCorrectKey(k)}
                            className={cn(
                              "h-7 w-7 rounded-md border font-mono font-semibold",
                              correctKey === k
                                ? "border-primary bg-primary text-white"
                                : "border-line bg-surface text-ink-secondary"
                            )}
                          >
                            {k}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {qType === "short_answer" && (
                    <input
                      type="text"
                      required
                      value={saAnswer}
                      onChange={(e) => setSaAnswer(e.target.value)}
                      placeholder="Đáp án chuẩn (nhiều đáp án cách nhau bởi |, vd: 4 | y=4)"
                      className="h-10 w-full rounded-lg border border-line bg-surface px-3 font-mono text-sm"
                    />
                  )}

                  {qType === "written" && (
                    <div className="space-y-2">
                      <textarea
                        rows={3}
                        required
                        value={writtenSol}
                        onChange={(e) => setWrittenSol(e.target.value)}
                        placeholder="Đáp án chuẩn chi tiết để AI Vision đối chiếu khi chấm ảnh..."
                        className="w-full rounded-xl border border-line bg-surface p-3 text-sm"
                      />
                      <input
                        type="text"
                        value={writtenSampleEn}
                        onChange={(e) => setWrittenSampleEn(e.target.value)}
                        placeholder="Câu tiếng Anh gợi ý (tùy chọn — giúp AI thưởng +0.25đ)"
                        className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-xs"
                      />
                    </div>
                  )}

                  <textarea
                    rows={2}
                    value={explanationVi}
                    onChange={(e) => setExplanationVi(e.target.value)}
                    placeholder="Giải thích ngắn hiện sau khi học sinh làm xong 2 lượt..."
                    className="w-full rounded-xl border border-line bg-surface p-3 text-xs"
                  />

                  <Button type="submit" disabled={saving}>
                    <Plus className="h-4 w-4" />
                    {saving ? "Đang thêm..." : "Thêm câu hỏi vào đề"}
                  </Button>
                </form>
              </Card>

              <Card className="overflow-hidden lg:col-span-5">
                <div className="border-b border-line bg-surface-subtle/60 px-5 py-3 text-xs font-semibold text-ink-secondary">
                  Câu hỏi hiện có ({activeUnit.questions.length} câu)
                </div>
                <div className="max-h-[460px] divide-y divide-line overflow-y-auto">
                  {activeUnit.questions.map((q) => (
                    <div key={q.id} className="px-4 py-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-primary">
                          Câu {q.question_number} · Phần {q.part_number}
                        </span>
                        <Badge variant="default" className="py-0 text-[10px]">
                          {q.points}đ
                        </Badge>
                      </div>
                      <p className="mt-1 line-clamp-2 text-ink-secondary">
                        {q.prompt_vi}
                      </p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          )}

          {/* TAB 4: CREATE NEW CHAPTER, LESSON, OR SUB-UNIT */}
          {tab === "new_unit" && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* 1. Create New Chapter */}
              <Card className="p-6">
                <Badge variant="primary" className="mb-2">
                  Mở rộng chương trình
                </Badge>
                <h2 className="text-base font-semibold text-ink-primary">
                  1. Tạo Chương mới (Chương {(data?.chapters.length ?? 4) + 1})
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Tạo thêm chương mới cho học kỳ II hoặc chuyên đề ôn thi vào lớp 10.
                </p>

                <form onSubmit={handleCreateChapter} className="mt-4 space-y-3">
                  <input
                    type="text"
                    required
                    value={newChapterVi}
                    onChange={(e) => setNewChapterVi(e.target.value)}
                    placeholder="Tên Chương Tiếng Việt (vd Đường tròn)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newChapterEn}
                    onChange={(e) => setNewChapterEn(e.target.value)}
                    placeholder="Tên Chương Tiếng Anh (vd Circles)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs font-medium text-ink-primary hover:border-primary">
                      <ImagePlus className="h-3.5 w-3.5 text-primary" />
                      {newChapterCover ? "Đổi ảnh bìa Chương" : "Tải ảnh bìa Chương (tùy chọn)"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadCover(e, setNewChapterCover)
                        }
                      />
                    </label>
                    {newChapterCover && (
                      <span className="text-[11px] text-status-success-text">
                        Đã tải ảnh ✓
                      </span>
                    )}
                  </div>
                  <Button type="submit" disabled={saving || uploadingImg} className="w-full">
                    <Plus className="h-4 w-4" />
                    Tạo Chương mới
                  </Button>
                </form>
              </Card>

              {/* 2. Create New Lesson */}
              <Card className="p-6">
                <Badge variant="teal" className="mb-2">
                  Bài học hoàn chỉnh
                </Badge>
                <h2 className="text-base font-semibold text-ink-primary">
                  2. Tạo Bài học mới (Bài {(data?.lessons.length ?? 12) + 1})
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Tự động khởi tạo bài học kèm Phần 1 để thầy/cô soạn Lý thuyết, Từ vựng IPA và Đề bài tập ngay.
                </p>

                <form onSubmit={handleCreateLesson} className="mt-4 space-y-3">
                  <select
                    value={targetChapterId}
                    onChange={(e) => setTargetChapterId(Number(e.target.value))}
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  >
                    {(data?.chapters ?? []).map((c) => (
                      <option key={c.id} value={c.id}>
                        Chương {c.chapter_number}: {c.title_vi}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    required
                    value={newLessonVi}
                    onChange={(e) => setNewLessonVi(e.target.value)}
                    placeholder="Tên Bài học Tiếng Việt (vd Mở đầu về đường tròn)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newLessonEn}
                    onChange={(e) => setNewLessonEn(e.target.value)}
                    placeholder="Tên Bài học Tiếng Anh (vd Introduction to Circles)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newLessonMathObj}
                    onChange={(e) => setNewLessonMathObj(e.target.value)}
                    placeholder="Mục tiêu Toán học"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newLessonEngObj}
                    onChange={(e) => setNewLessonEngObj(e.target.value)}
                    placeholder="Mục tiêu Tiếng Anh"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <div className="flex items-center gap-3">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-line bg-surface-subtle px-3 py-2 text-xs font-medium text-ink-primary hover:border-primary">
                      <ImagePlus className="h-3.5 w-3.5 text-primary" />
                      {newLessonCover ? "Đổi ảnh bìa Bài học" : "Tải ảnh bìa Bài học (tùy chọn)"}
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) =>
                          void handleUploadCover(e, setNewLessonCover)
                        }
                      />
                    </label>
                    {newLessonCover && (
                      <span className="text-[11px] text-status-success-text">
                        Đã tải ảnh ✓
                      </span>
                    )}
                  </div>
                  <Button type="submit" disabled={saving || uploadingImg} className="w-full">
                    <FilePlus2 className="h-4 w-4" />
                    Tạo Bài học mới
                  </Button>
                </form>
              </Card>

              {/* 3. Create Supplementary Unit inside an Existing Lesson */}
              <Card className="p-6 lg:col-span-2">
                <h2 className="text-base font-semibold text-ink-primary">
                  3. Tạo thêm Phần học / Tài liệu bổ sung trong Bài đã có
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Phù hợp khi muốn chia 1 bài thành nhiều phần nhỏ (Phần 1 / Phần 2 / Luyện tập nâng cao).
                </p>

                <form
                  onSubmit={handleCreateUnit}
                  className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2"
                >
                  <div className="sm:col-span-2">
                    <select
                      value={targetLessonId}
                      onChange={(e) => setTargetLessonId(Number(e.target.value))}
                      className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                    >
                      {(data?.lessons ?? []).map((l) => (
                        <option key={l.id} value={l.id}>
                          Bài {l.lesson_number}: {l.title_vi}
                        </option>
                      ))}
                    </select>
                  </div>
                  <input
                    type="text"
                    required
                    value={newUnitTitleVi}
                    onChange={(e) => setNewUnitTitleVi(e.target.value)}
                    placeholder="Tiêu đề Phần học (Tiếng Việt)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newUnitTitleEn}
                    onChange={(e) => setNewUnitTitleEn(e.target.value)}
                    placeholder="Tiêu đề Phần học (Tiếng Anh)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newUnitMathObj}
                    onChange={(e) => setNewUnitMathObj(e.target.value)}
                    placeholder="Mục tiêu Toán học"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <input
                    type="text"
                    required
                    value={newUnitEngObj}
                    onChange={(e) => setNewUnitEngObj(e.target.value)}
                    placeholder="Mục tiêu Tiếng Anh"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm"
                  />
                  <div className="sm:col-span-2">
                    <Button type="submit" variant="secondary" disabled={saving}>
                      <FilePlus2 className="h-4 w-4" />
                      Thêm phần học vào bài đã chọn
                    </Button>
                  </div>
                </form>
              </Card>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
