"use client";

import * as React from "react";
import {
  Check,
  Copy,
  FileImage,
  Loader2,
  RefreshCw,
  RotateCw,
  Save,
  Sparkles,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Drawer } from "@/components/ui/Drawer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";

interface SubmissionAnswer {
  id: string;
  part_number: number;
  question_number: number;
  question_type: string;
  prompt_en: string;
  prompt_vi: string;
  reference_solution: string;
  submitted_payload: Record<string, unknown>;
  image_urls: string[];
  is_correct: boolean | null;
  score_awarded: number;
  max_points: number;
  grading_status: string;
  ai_feedback_vi: string | null;
  ai_grading_details: {
    transcribed_work?: string;
    extracted_final_answer?: string;
    english_bonus_awarded?: boolean;
    english_bonus_points?: number;
    confidence?: number;
    detected_language?: string;
    feedback_final_vi?: string;
  } | null;
  needs_teacher_review: boolean;
  teacher_override_score: number | null;
  teacher_comment: string | null;
}

interface SubmissionSession {
  id: string;
  unitId: number;
  lessonNumber: number;
  unitOrder: number;
  unitTitleVi: string;
  attemptsUsed: number;
  isLocked: boolean;
  totalDurationSeconds: number;
  attempt1Score: number | null;
  attempt2Score: number | null;
  finalScore: number | null;
  maxScore: number;
  attempts: Array<{
    id: string;
    attempt_number: number;
    duration_seconds: number;
    score_mcq: number;
    score_true_false: number;
    score_short_answer: number;
    score_written: number;
    total_score: number;
    answers: SubmissionAnswer[];
  }>;
}

interface AiEvaluationRow {
  id: string;
  summary_vi: string;
  strengths: string[];
  weaknesses: string[];
  english_math_vocab_gap: Array<{ term_en: string; reason_vi: string }>;
  action_plan: Array<{ priority: string; recommendation_vi: string }>;
  parent_message_draft_vi: string | null;
  metrics_snapshot: {
    overall_level?: string;
    behavior_insights_vi?: string;
    math_competency_analysis?: Array<{
      chapter_name: string;
      status: string;
      observation_vi: string;
    }>;
  };
  model_used: string;
  created_at: string;
}

interface StudentDetailDrawerProps {
  open: boolean;
  studentId: string | null;
  studentName: string;
  className: string;
  initialTab?: "submissions" | "ai_eval";
  onClose: () => void;
  onScoreUpdated: () => void;
}

export function StudentDetailDrawer({
  open,
  studentId,
  studentName,
  className,
  initialTab = "submissions",
  onClose,
  onScoreUpdated,
}: StudentDetailDrawerProps) {
  const [tab, setTab] = React.useState<"submissions" | "ai_eval">(initialTab);
  const [loadingSub, setLoadingSub] = React.useState(false);
  const [sessions, setSessions] = React.useState<SubmissionSession[]>([]);
  const [selectedAttemptBySess, setSelectedAttemptBySess] = React.useState<
    Record<string, number>
  >({});

  // Photo viewer zoom/rotate state per image URL
  const [photoRot, setPhotoRot] = React.useState<Record<string, number>>({});
  const [photoZoom, setPhotoZoom] = React.useState<Record<string, number>>({});

  // Teacher override draft state per answerId
  const [overrideScores, setOverrideScores] = React.useState<
    Record<string, string>
  >({});
  const [overrideComments, setOverrideComments] = React.useState<
    Record<string, string>
  >({});
  const [savingAnswerId, setSavingAnswerId] = React.useState<string | null>(
    null
  );
  const [savedAnswerNotice, setSavedAnswerNotice] = React.useState<
    string | null
  >(null);

  // AI Evaluation state
  const [aiEval, setAiEval] = React.useState<AiEvaluationRow | null>(null);
  const [loadingEval, setLoadingEval] = React.useState(false);
  const [generatingEval, setGeneratingEval] = React.useState(false);
  const [evalError, setEvalError] = React.useState<string | null>(null);
  const [copiedParentMsg, setCopiedParentMsg] = React.useState(false);

  React.useEffect(() => {
    setTab(initialTab);
  }, [initialTab, studentId]);

  const loadSubmissions = React.useCallback(async () => {
    if (!studentId) return;
    setLoadingSub(true);
    try {
      const res = await fetch(`/api/teacher/submissions/${studentId}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (res.ok) {
        const list = (json.sessions ?? []) as SubmissionSession[];
        setSessions(list);
        const attSel: Record<string, number> = {};
        const scoreDrafts: Record<string, string> = {};
        const commentDrafts: Record<string, string> = {};
        for (const s of list) {
          const lastAtt = s.attempts[s.attempts.length - 1];
          if (lastAtt) attSel[s.id] = lastAtt.attempt_number;
          for (const att of s.attempts) {
            for (const an of att.answers) {
              if (an.question_type === "written") {
                scoreDrafts[an.id] = String(
                  an.teacher_override_score ?? an.score_awarded
                );
                commentDrafts[an.id] = an.teacher_comment ?? "";
              }
            }
          }
        }
        setSelectedAttemptBySess(attSel);
        setOverrideScores(scoreDrafts);
        setOverrideComments(commentDrafts);
      }
    } finally {
      setLoadingSub(false);
    }
  }, [studentId]);

  const loadCachedEval = React.useCallback(async () => {
    if (!studentId) return;
    setLoadingEval(true);
    setEvalError(null);
    try {
      const res = await fetch(
        `/api/teacher/ai-evaluate?studentId=${encodeURIComponent(studentId)}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (res.ok) {
        setAiEval(json.evaluation ?? null);
      }
    } finally {
      setLoadingEval(false);
    }
  }, [studentId]);

  React.useEffect(() => {
    if (!open || !studentId) return;
    setSavedAnswerNotice(null);
    void loadSubmissions();
    void loadCachedEval();
  }, [open, studentId, loadSubmissions, loadCachedEval]);

  const handleSaveOverride = async (ans: SubmissionAnswer) => {
    const numScore = Number(overrideScores[ans.id]);
    if (!Number.isFinite(numScore)) return;
    setSavingAnswerId(ans.id);
    setSavedAnswerNotice(null);
    try {
      const res = await fetch(`/api/teacher/answers/${ans.id}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          score: numScore,
          comment: overrideComments[ans.id] ?? "",
        }),
      });
      if (res.ok) {
        setSavedAnswerNotice(
          `Đã cập nhật điểm Câu ${ans.question_number} thành ${numScore}đ.`
        );
        await loadSubmissions();
        onScoreUpdated();
      }
    } finally {
      setSavingAnswerId(null);
    }
  };

  const handleGenerateEval = async (forceRegenerate: boolean) => {
    if (!studentId) return;
    setGeneratingEval(true);
    setEvalError(null);
    try {
      const res = await fetch("/api/teacher/ai-evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, forceRegenerate }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể tạo đánh giá AI.");
      setAiEval(json.evaluation ?? null);
      onScoreUpdated();
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : "Lỗi gọi AI.");
    } finally {
      setGeneratingEval(false);
    }
  };

  const handleCopyParent = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedParentMsg(true);
      window.setTimeout(() => setCopiedParentMsg(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={studentName}
      subtitle={`Lớp ${className} · Hồ sơ chi tiết bài làm & Đánh giá sư phạm`}
    >
      <div className="space-y-5">
        {/* Drawer Tabs */}
        <div className="inline-flex w-full rounded-xl border border-line bg-surface-subtle p-1">
          <button
            type="button"
            onClick={() => setTab("submissions")}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors",
              tab === "submissions"
                ? "bg-surface text-primary shadow-card"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <FileImage className="h-3.5 w-3.5" />
            Bài làm &amp; Ảnh tự luận
          </button>
          <button
            type="button"
            onClick={() => setTab("ai_eval")}
            className={cn(
              "flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition-colors",
              tab === "ai_eval"
                ? "bg-surface text-primary shadow-card"
                : "text-ink-secondary hover:text-ink-primary"
            )}
          >
            <Sparkles className="h-3.5 w-3.5" />
            AI Đánh giá học sinh
          </button>
        </div>

        {/* ============================================================
            TAB 1: SUBMISSIONS & WRITTEN PHOTO VIEWER
        ============================================================ */}
        {tab === "submissions" && (
          <div className="space-y-4">
            {savedAnswerNotice && (
              <div className="rounded-xl border border-status-success-border bg-status-success-bg px-3.5 py-2.5 text-xs font-medium text-status-success-text">
                {savedAnswerNotice}
              </div>
            )}

            {loadingSub ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Đang tải bài làm &amp; ảnh tự luận...
              </div>
            ) : sessions.length === 0 ? (
              <Card className="p-8 text-center text-sm text-ink-muted">
                Học sinh này chưa nộp bài tập nào.
              </Card>
            ) : (
              sessions.map((sess) => {
                const activeAttNum =
                  selectedAttemptBySess[sess.id] ??
                  sess.attempts[sess.attempts.length - 1]?.attempt_number ??
                  1;
                const activeAtt =
                  sess.attempts.find(
                    (a) => a.attempt_number === activeAttNum
                  ) ?? sess.attempts[0];
                const writtenAnswers = (activeAtt?.answers ?? []).filter(
                  (a) => a.question_type === "written"
                );

                return (
                  <Card key={sess.id} className="overflow-hidden">
                    <div className="border-b border-line bg-surface-subtle/60 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-xs font-semibold text-primary">
                            Bài {sess.lessonNumber} (Phần {sess.unitOrder})
                          </span>
                          <h3 className="text-sm font-semibold text-ink-primary">
                            {sess.unitTitleVi}
                          </h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={sess.isLocked ? "success" : "warning"}>
                            Lượt {sess.attemptsUsed}/2
                          </Badge>
                          <span className="font-mono text-sm font-bold text-ink-primary">
                            {sess.finalScore ?? 0}/{sess.maxScore}đ
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-muted">
                        <span className="font-mono">
                          Tổng thời gian:{" "}
                          {(sess.totalDurationSeconds / 60).toFixed(1)} phút
                        </span>

                        {sess.attempts.length > 0 && (
                          <div className="inline-flex rounded-lg border border-line bg-surface p-0.5">
                            {sess.attempts.map((a) => (
                              <button
                                key={a.id}
                                type="button"
                                onClick={() =>
                                  setSelectedAttemptBySess((prev) => ({
                                    ...prev,
                                    [sess.id]: a.attempt_number,
                                  }))
                                }
                                className={cn(
                                  "rounded-md px-2.5 py-1 font-mono text-[11px] font-medium",
                                  a.attempt_number === activeAttNum
                                    ? "bg-primary-soft text-primary"
                                    : "text-ink-muted hover:text-ink-primary"
                                )}
                              >
                                Lần {a.attempt_number} ({a.total_score}đ)
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {activeAtt && (
                      <div className="space-y-4 p-4">
                        {/* Breakdown by 4 parts */}
                        <div className="grid grid-cols-4 gap-2 text-center text-xs">
                          <div className="rounded-lg border border-line bg-canvas p-2">
                            <span className="block text-[10px] text-ink-muted">
                              I. MCQ
                            </span>
                            <strong className="font-mono text-ink-primary">
                              {activeAtt.score_mcq}
                            </strong>
                          </div>
                          <div className="rounded-lg border border-line bg-canvas p-2">
                            <span className="block text-[10px] text-ink-muted">
                              II. Đúng/Sai
                            </span>
                            <strong className="font-mono text-ink-primary">
                              {activeAtt.score_true_false}
                            </strong>
                          </div>
                          <div className="rounded-lg border border-line bg-canvas p-2">
                            <span className="block text-[10px] text-ink-muted">
                              III. Ngắn
                            </span>
                            <strong className="font-mono text-ink-primary">
                              {activeAtt.score_short_answer}
                            </strong>
                          </div>
                          <div className="rounded-lg border border-line bg-canvas p-2">
                            <span className="block text-[10px] text-ink-muted">
                              IV. Tự luận
                            </span>
                            <strong className="font-mono text-primary">
                              {activeAtt.score_written}
                            </strong>
                          </div>
                        </div>

                        {/* Part IV Written Photos + AI Breakdown + Teacher Override */}
                        {writtenAnswers.length > 0 && (
                          <div className="space-y-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                              Chi tiết ảnh bài tự luận Phần IV
                            </p>

                            {writtenAnswers.map((ans) => (
                              <div
                                key={ans.id}
                                className="space-y-3 rounded-xl border border-line bg-canvas/70 p-3.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-mono text-xs font-semibold text-primary">
                                    Câu {ans.question_number} (tối đa {ans.max_points}đ)
                                  </span>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {ans.ai_grading_details?.english_bonus_awarded && (
                                      <Badge variant="teal" className="py-0 text-[10px]">
                                        +{ans.ai_grading_details.english_bonus_points ?? 0.25}đ EN
                                      </Badge>
                                    )}
                                    {ans.needs_teacher_review && (
                                      <Badge variant="warning" className="py-0 text-[10px]">
                                        Cần GV xem
                                      </Badge>
                                    )}
                                    <Badge
                                      variant={
                                        ans.grading_status === "teacher_overridden"
                                          ? "primary"
                                          : "default"
                                      }
                                      className="py-0 text-[10px]"
                                    >
                                      {ans.teacher_override_score !== null
                                        ? `GV chấm: ${ans.teacher_override_score}đ`
                                        : `AI chấm: ${ans.score_awarded}đ`}
                                    </Badge>
                                  </div>
                                </div>

                                <p className="text-xs text-ink-secondary">
                                  {ans.prompt_vi || ans.prompt_en}
                                </p>

                                {/* Photo Viewer with Zoom & Rotate */}
                                {ans.image_urls.length > 0 ? (
                                  <div className="space-y-2.5">
                                    {ans.image_urls.map((url, idx) => {
                                      const rot = photoRot[url] ?? 0;
                                      const zoom = photoZoom[url] ?? 1;
                                      return (
                                        <div
                                          key={url}
                                          className="overflow-hidden rounded-xl border border-line bg-surface"
                                        >
                                          <div className="flex items-center justify-between border-b border-line bg-surface-subtle/60 px-3 py-1.5 text-[11px] text-ink-muted">
                                            <span>Ảnh bài làm #{idx + 1}</span>
                                            <div className="flex items-center gap-1">
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setPhotoZoom((p) => ({
                                                    ...p,
                                                    [url]: Math.max(
                                                      1,
                                                      (p[url] ?? 1) - 0.5
                                                    ),
                                                  }))
                                                }
                                                className="rounded p-1 hover:bg-surface-hover"
                                                title="Thu nhỏ"
                                              >
                                                <ZoomOut className="h-3.5 w-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setPhotoZoom((p) => ({
                                                    ...p,
                                                    [url]: Math.min(
                                                      2.5,
                                                      (p[url] ?? 1) + 0.5
                                                    ),
                                                  }))
                                                }
                                                className="rounded p-1 hover:bg-surface-hover"
                                                title="Phóng to"
                                              >
                                                <ZoomIn className="h-3.5 w-3.5" />
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  setPhotoRot((p) => ({
                                                    ...p,
                                                    [url]: ((p[url] ?? 0) + 90) % 360,
                                                  }))
                                                }
                                                className="rounded p-1 hover:bg-surface-hover"
                                                title="Xoay 90°"
                                              >
                                                <RotateCw className="h-3.5 w-3.5" />
                                              </button>
                                            </div>
                                          </div>
                                          <div className="max-h-80 overflow-auto p-3 text-center">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img
                                              src={url}
                                              alt={`Bài tự luận Câu ${ans.question_number}`}
                                              style={{
                                                transform: `rotate(${rot}deg) scale(${zoom})`,
                                                transformOrigin: "center center",
                                              }}
                                              className="mx-auto max-h-64 rounded-lg object-contain transition-transform"
                                            />
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <p className="text-xs italic text-ink-muted">
                                    Học sinh không nộp ảnh cho câu này.
                                  </p>
                                )}

                                {/* AI Transcription & Feedback */}
                                {ans.ai_grading_details && (
                                  <div className="space-y-1.5 rounded-lg border border-status-info-border bg-status-info-bg p-3 text-xs text-status-info-text">
                                    {ans.ai_grading_details.extracted_final_answer && (
                                      <p>
                                        <strong>Đáp số AI đọc:</strong>{" "}
                                        <span className="font-mono">
                                          {ans.ai_grading_details.extracted_final_answer}
                                        </span>
                                      </p>
                                    )}
                                    {ans.ai_grading_details.transcribed_work && (
                                      <p className="text-[11px] opacity-90">
                                        <strong>Chép lại:</strong>{" "}
                                        {ans.ai_grading_details.transcribed_work}
                                      </p>
                                    )}
                                    <p>
                                      <strong>Nhận xét AI:</strong>{" "}
                                      {ans.ai_grading_details.feedback_final_vi ??
                                        ans.ai_feedback_vi}
                                    </p>
                                  </div>
                                )}

                                {/* Teacher Override Form */}
                                <div className="flex flex-col gap-2 border-t border-line pt-2.5 sm:flex-row sm:items-center">
                                  <input
                                    type="number"
                                    step="0.25"
                                    min="0"
                                    max={ans.max_points + 0.25}
                                    value={overrideScores[ans.id] ?? ""}
                                    onChange={(e) =>
                                      setOverrideScores((p) => ({
                                        ...p,
                                        [ans.id]: e.target.value,
                                      }))
                                    }
                                    className="h-9 w-24 rounded-lg border border-line bg-surface px-2.5 font-mono text-xs focus:border-line-active focus:outline-none"
                                    placeholder="Điểm"
                                  />
                                  <input
                                    type="text"
                                    value={overrideComments[ans.id] ?? ""}
                                    onChange={(e) =>
                                      setOverrideComments((p) => ({
                                        ...p,
                                        [ans.id]: e.target.value,
                                      }))
                                    }
                                    className="h-9 flex-1 rounded-lg border border-line bg-surface px-3 text-xs focus:border-line-active focus:outline-none"
                                    placeholder="Lời phê của Giáo viên (tùy chọn)..."
                                  />
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={savingAnswerId === ans.id}
                                    onClick={() => void handleSaveOverride(ans)}
                                  >
                                    <Save className="h-3.5 w-3.5" />
                                    {savingAnswerId === ans.id ? "Đang lưu..." : "Lưu điểm"}
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </Card>
                );
              })
            )}
          </div>
        )}

        {/* ============================================================
            TAB 2: AI PEDAGOGICAL EVALUATION
        ============================================================ */}
        {tab === "ai_eval" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-ink-muted">
                AI phân tích điểm 4 phần, tiến bộ Lần 1→2, thời gian làm bài, từ vựng &amp; Mini-Game.
              </p>
              <Button
                type="button"
                size="sm"
                disabled={generatingEval}
                onClick={() => void handleGenerateEval(Boolean(aiEval))}
              >
                {generatingEval ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    AI đang phân tích...
                  </>
                ) : aiEval ? (
                  <>
                    <RefreshCw className="h-3.5 w-3.5" />
                    Cập nhật đánh giá mới
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Tạo đánh giá AI
                  </>
                )}
              </Button>
            </div>

            {evalError && (
              <div className="rounded-xl border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-xs text-status-error-text">
                {evalError}
              </div>
            )}

            {loadingEval ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-ink-muted">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                Đang kiểm tra báo cáo đã lưu...
              </div>
            ) : !aiEval ? (
              <Card className="p-8 text-center">
                <Sparkles className="mx-auto mb-2 h-8 w-8 text-primary" />
                <p className="text-sm font-semibold text-ink-primary">
                  Chưa có báo cáo AI cho {studentName}
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Bấm nút “Tạo đánh giá AI” phía trên để tổng hợp báo cáo sư phạm chi tiết và tin nhắn gợi ý gửi phụ huynh.
                </p>
              </Card>
            ) : (
              <div className="space-y-4">
                <Card className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="primary" className="uppercase">
                      Xếp loại:{" "}
                      {(aiEval.metrics_snapshot?.overall_level ?? "đánh_giá").replace(
                        /_/g,
                        " "
                      )}
                    </Badge>
                    <span className="font-mono text-[11px] text-ink-muted">
                      {new Date(aiEval.created_at).toLocaleString("vi-VN")} ·{" "}
                      {aiEval.model_used}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-ink-primary">
                    {aiEval.summary_vi}
                  </p>
                  {aiEval.metrics_snapshot?.behavior_insights_vi && (
                    <div className="rounded-xl border border-line bg-surface-subtle/60 p-3 text-xs leading-relaxed text-ink-secondary">
                      <strong className="text-ink-primary">
                        Thói quen &amp; Thời gian làm bài:
                      </strong>{" "}
                      {aiEval.metrics_snapshot.behavior_insights_vi}
                    </div>
                  )}
                </Card>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Card className="border-status-success-border bg-status-success-bg/40 p-4">
                    <h4 className="text-xs font-semibold uppercase text-status-success-text">
                      Điểm mạnh
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-ink-primary">
                      {(aiEval.strengths ?? []).map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </Card>
                  <Card className="border-status-warning-border bg-status-warning-bg/50 p-4">
                    <h4 className="text-xs font-semibold uppercase text-status-warning-text">
                      Điểm cần cải thiện
                    </h4>
                    <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-ink-primary">
                      {(aiEval.weaknesses ?? []).map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </Card>
                </div>

                {(aiEval.action_plan ?? []).length > 0 && (
                  <Card className="p-4">
                    <h4 className="text-xs font-semibold uppercase tracking-wide text-primary">
                      Đề xuất lộ trình hỗ trợ
                    </h4>
                    <ul className="mt-2.5 space-y-2 text-xs text-ink-primary">
                      {aiEval.action_plan.map((item, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 rounded-lg border border-line bg-canvas p-2.5"
                        >
                          <Badge
                            variant={
                              item.priority === "cao" ? "warning" : "default"
                            }
                            className="shrink-0 py-0 text-[10px]"
                          >
                            {item.priority}
                          </Badge>
                          <span>{item.recommendation_vi}</span>
                        </li>
                      ))}
                    </ul>
                  </Card>
                )}

                {aiEval.parent_message_draft_vi && (
                  <Card className="border-status-info-border bg-status-info-bg p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-xs font-semibold uppercase text-status-info-text">
                        Mẫu tin nhắn gửi phụ huynh
                      </h4>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() =>
                          void handleCopyParent(aiEval.parent_message_draft_vi!)
                        }
                      >
                        {copiedParentMsg ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-status-success-text" />
                            Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Sao chép
                          </>
                        )}
                      </Button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-status-info-text">
                      {aiEval.parent_message_draft_vi}
                    </p>
                  </Card>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}
