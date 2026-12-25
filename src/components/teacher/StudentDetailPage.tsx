"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  ExternalLink,
  FileImage,
  KeyRound,
  Loader2,
  LogOut,
  Maximize2,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Save,
  Sparkles,
  Trash2,
  Unlock,
  UserCog,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MathText } from "@/components/math/MathText";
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

interface StudentDetailPageProps {
  studentId: string;
  studentName: string;
  studentCode: string | null;
  classId: string;
  className: string;
  teacherClasses: Array<{ id: string; name: string }>;
  lessons: Array<{ id: number; lesson_number: number; title_vi: string }>;
  initialTab?: "submissions" | "ai_eval" | "admin";
}

export function StudentDetailPage({
  studentId,
  studentName,
  studentCode,
  classId,
  className,
  teacherClasses,
  lessons,
  initialTab = "submissions",
}: StudentDetailPageProps) {
  const [tab, setTab] = React.useState<"submissions" | "ai_eval" | "admin">(
    initialTab
  );
  const [displayName, setDisplayName] = React.useState(studentName);
  const [displayCode, setDisplayCode] = React.useState(studentCode ?? "");
  const [displayClassId, setDisplayClassId] = React.useState(classId);
  const [loadingSub, setLoadingSub] = React.useState(true);
  const [sessions, setSessions] = React.useState<SubmissionSession[]>([]);
  const [selectedAttemptBySess, setSelectedAttemptBySess] = React.useState<
    Record<string, number>
  >({});
  const [expandedObjectiveBySess, setExpandedObjectiveBySess] = React.useState<
    Record<string, boolean>
  >({});

  // Photo viewer zoom/rotate/lightbox state
  const [photoRot, setPhotoRot] = React.useState<Record<string, number>>({});
  const [photoZoom, setPhotoZoom] = React.useState<Record<string, number>>({});
  const [lightboxUrl, setLightboxUrl] = React.useState<string | null>(null);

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
  const [regradingAnswerId, setRegradingAnswerId] = React.useState<string | null>(
    null
  );
  const [managingUnitId, setManagingUnitId] = React.useState<number | null>(
    null
  );
  const [savedAnswerNotice, setSavedAnswerNotice] = React.useState<
    string | null
  >(null);

  // Admin / Error-Recovery Tab state
  const [editFullName, setEditFullName] = React.useState(studentName);
  const [editStudentCode, setEditStudentCode] = React.useState(studentCode ?? "");
  const [editClassId, setEditClassId] = React.useState(classId);
  const [newPinDraft, setNewPinDraft] = React.useState("0000");
  const [unlockLessonNumber, setUnlockLessonNumber] = React.useState(2);
  const [confirmWipeAll, setConfirmWipeAll] = React.useState(false);
  const [adminBusy, setAdminBusy] = React.useState(false);
  const [adminNotice, setAdminNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // AI Evaluation state
  const [aiEval, setAiEval] = React.useState<AiEvaluationRow | null>(null);
  const [loadingEval, setLoadingEval] = React.useState(true);
  const [generatingEval, setGeneratingEval] = React.useState(false);
  const [evalError, setEvalError] = React.useState<string | null>(null);
  const [copiedParentMsg, setCopiedParentMsg] = React.useState(false);

  const loadSubmissions = React.useCallback(async () => {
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
              scoreDrafts[an.id] = String(
                an.teacher_override_score ?? an.score_awarded
              );
              commentDrafts[an.id] = an.teacher_comment ?? "";
            }
          }
        }
        setSelectedAttemptBySess((prev) => ({ ...attSel, ...prev }));
        setOverrideScores(scoreDrafts);
        setOverrideComments(commentDrafts);
      }
    } finally {
      setLoadingSub(false);
    }
  }, [studentId]);

  const loadCachedEval = React.useCallback(async () => {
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
    void loadSubmissions();
    void loadCachedEval();
  }, [loadSubmissions, loadCachedEval]);

  const handleSaveOverride = async (
    ans: SubmissionAnswer,
    action: "override" | "approve" = "override"
  ) => {
    const numScore = Number(overrideScores[ans.id]);
    if (action === "override" && !Number.isFinite(numScore)) return;
    setSavingAnswerId(ans.id);
    setSavedAnswerNotice(null);
    try {
      const res = await fetch(`/api/teacher/answers/${ans.id}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "approve"
            ? {
                action: "approve",
                comment: overrideComments[ans.id] ?? "",
              }
            : {
                action: "override",
                score: numScore,
                comment: overrideComments[ans.id] ?? "",
              }
        ),
      });
      const json = await res.json();
      if (res.ok) {
        setSavedAnswerNotice(
          action === "approve"
            ? `Đã xác nhận điểm AI Câu ${ans.question_number} (${ans.score_awarded}đ).`
            : `Đã cập nhật điểm Câu ${ans.question_number} thành ${json.newQuestionScore}đ (Tổng bài: ${json.newAttemptTotal}đ).`
        );
        await loadSubmissions();
      }
    } finally {
      setSavingAnswerId(null);
    }
  };

  const handleGenerateEval = async (forceRegenerate: boolean) => {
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

  const handleRegradeAnswerWithAi = async (ans: SubmissionAnswer) => {
    setRegradingAnswerId(ans.id);
    setSavedAnswerNotice(null);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regrade_answer", answerId: ans.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể chấm lại AI.");
      setSavedAnswerNotice(
        `AI đã chấm lại Câu ${ans.question_number}: ${json.scoreAwarded}đ (Tổng lượt: ${json.newAttemptTotal}đ).`
      );
      await loadSubmissions();
    } catch (err) {
      setSavedAnswerNotice(
        err instanceof Error ? err.message : "Lỗi chấm lại bằng AI."
      );
    } finally {
      setRegradingAnswerId(null);
    }
  };

  const handleManageStudent = async (
    payload: Record<string, unknown>,
    opts?: { unitId?: number; refreshSubmissions?: boolean }
  ) => {
    if (opts?.unitId) setManagingUnitId(opts.unitId);
    setAdminBusy(true);
    setAdminNotice(null);
    setSavedAnswerNotice(null);
    try {
      const res = await fetch(`/api/teacher/students/${studentId}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Thao tác thất bại.");
      if (payload.action === "update_student") {
        setDisplayName(String(payload.fullName ?? displayName));
        setDisplayCode(String(payload.studentCode ?? ""));
        if (payload.classId) setDisplayClassId(String(payload.classId));
      }
      setAdminNotice({
        type: "success",
        text: json.message ?? "Đã cập nhật thành công.",
      });
      setSavedAnswerNotice(json.message ?? "Đã cập nhật thành công.");
      setConfirmWipeAll(false);
      if (opts?.refreshSubmissions !== false) {
        await loadSubmissions();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Lỗi thao tác.";
      setAdminNotice({ type: "error", text: msg });
      setSavedAnswerNotice(msg);
    } finally {
      setManagingUnitId(null);
      setAdminBusy(false);
    }
  };

  const handleTabChange = (nextTab: "submissions" | "ai_eval" | "admin") => {
    setTab(nextTab);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("tab", nextTab);
      window.history.replaceState({}, "", url.toString());
    }
  };

  const currentClassName =
    teacherClasses.find((c) => c.id === displayClassId)?.name ?? className;

  return (
    <div className="space-y-6">
      {/* Top Breadcrumb + Student Header */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <Link
              href="/teacher"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary transition-colors hover:border-slate-300 hover:text-ink-primary"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Quay lại Thống kê
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                {displayName}
              </h1>
              <Badge variant="primary">Lớp {currentClassName}</Badge>
              {displayCode && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                  {displayCode}
                </span>
              )}
            </div>
            <p className="text-xs text-ink-muted sm:text-sm">
              Hồ sơ chi tiết bài làm, ảnh tự luận chấm lại &amp; báo cáo đánh giá sư phạm AI
            </p>
          </div>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              void loadSubmissions();
              void loadCachedEval();
            }}
            className="rounded-lg"
          >
            <RefreshCw
              className={cn(
                "h-3.5 w-3.5",
                (loadingSub || loadingEval) && "animate-spin"
              )}
            />
            Làm mới dữ liệu
          </Button>
        </div>

        {/* Clean Underline Tabs */}
        <div className="-mb-5 mt-5 flex gap-2 overflow-x-auto border-t border-slate-100 pt-1">
          <button
            type="button"
            onClick={() => handleTabChange("submissions")}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              tab === "submissions"
                ? "border-[#2563EB] font-semibold text-[#1D4ED8]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            <FileImage className="h-4 w-4" />
            Bài làm &amp; Chấm điểm ({sessions.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("ai_eval")}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              tab === "ai_eval"
                ? "border-[#2563EB] font-semibold text-[#1D4ED8]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            <Sparkles className="h-4 w-4" />
            AI Đánh giá học sinh
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("admin")}
            className={cn(
              "inline-flex shrink-0 items-center gap-2 border-b-2 px-3 py-3 text-sm font-medium transition-colors",
              tab === "admin"
                ? "border-[#2563EB] font-semibold text-[#1D4ED8]"
                : "border-transparent text-slate-600 hover:text-slate-900"
            )}
          >
            <Wrench className="h-4 w-4" />
            Quản trị &amp; Xử lý lỗi
          </button>
        </div>
      </div>

      {/* ============================================================
          TAB 1: SUBMISSIONS & WRITTEN PHOTO VIEWER (FULL PAGE)
      ============================================================ */}
      {tab === "submissions" && (
        <div className="space-y-5">
          {savedAnswerNotice && (
            <div className="rounded-xl border border-status-success-border bg-status-success-bg px-4 py-3 text-xs font-medium text-status-success-text">
              {savedAnswerNotice}
            </div>
          )}

          {loadingSub ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Đang tải toàn bộ bài làm &amp; ảnh tự luận của {studentName}...
            </div>
          ) : sessions.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-sm text-ink-muted">
              Học sinh này chưa nộp bài tập nào.
            </div>
          ) : (
            sessions.map((sess) => {
              const activeAttNum =
                selectedAttemptBySess[sess.id] ??
                sess.attempts[sess.attempts.length - 1]?.attempt_number ??
                1;
              const activeAtt =
                sess.attempts.find((a) => a.attempt_number === activeAttNum) ??
                sess.attempts[0];
              const writtenAnswers = (activeAtt?.answers ?? []).filter(
                (a) => a.question_type === "written"
              );
              const objectiveAnswers = (activeAtt?.answers ?? []).filter(
                (a) => a.question_type !== "written"
              );
              const isManagingThis = managingUnitId === sess.unitId;
              const isExpandedObj = Boolean(expandedObjectiveBySess[sess.id]);

              return (
                <section
                  key={sess.id}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  {/* Session Header */}
                  <div className="border-b border-slate-200 bg-slate-50/80 px-5 py-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <span className="font-mono text-xs font-semibold text-[#2563EB]">
                          Bài {sess.lessonNumber} (Phần {sess.unitOrder})
                        </span>
                        <h2 className="mt-0.5 text-base font-bold text-slate-900">
                          {sess.unitTitleVi}
                        </h2>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-mono text-xs text-slate-500">
                          Thời gian: {(sess.totalDurationSeconds / 60).toFixed(1)} phút
                        </span>
                        <Badge variant={sess.isLocked ? "success" : "warning"}>
                          Lượt {sess.attemptsUsed}/2
                        </Badge>
                        <span className="font-mono text-base font-bold text-slate-900">
                          {sess.finalScore ?? 0}/{sess.maxScore}đ
                        </span>

                        {sess.attempts.length > 0 && (
                          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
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
                                  "rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors",
                                  a.attempt_number === activeAttNum
                                    ? "bg-blue-50 font-semibold text-[#1D4ED8]"
                                    : "text-slate-500 hover:text-slate-900"
                                )}
                              >
                                Lần {a.attempt_number} ({a.total_score}đ)
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Teacher Session Recovery Actions */}
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-3">
                      <span className="text-[11px] font-semibold text-slate-500">
                        Quyền xử lý lỗi phiên này:
                      </span>
                      {sess.attemptsUsed >= 1 && (
                        <button
                          type="button"
                          disabled={isManagingThis}
                          onClick={() =>
                            void handleManageStudent(
                              { action: "reopen_attempt_2", unitId: sess.unitId },
                              { unitId: sess.unitId }
                            )
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                        >
                          <Unlock className="h-3 w-3" />
                          Mở lại Lượt 2
                        </button>
                      )}
                      {!sess.isLocked && (
                        <button
                          type="button"
                          disabled={isManagingThis}
                          onClick={() =>
                            void handleManageStudent(
                              { action: "mark_unit_completed", unitId: sess.unitId },
                              { unitId: sess.unitId }
                            )
                          }
                          className="inline-flex h-7 items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                        >
                          <CheckCircle2 className="h-3 w-3" />
                          Chốt hoàn thành (mở bài kế)
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={isManagingThis}
                        onClick={() =>
                          void handleManageStudent(
                            { action: "reset_unit_session", unitId: sess.unitId },
                            { unitId: sess.unitId }
                          )
                        }
                        className="inline-flex h-7 items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-[11px] font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Reset làm lại từ đầu (0/2)
                      </button>
                    </div>
                  </div>

                  {!activeAtt && (
                    <div className="px-5 py-6 text-xs text-slate-500">
                      Học sinh mới mở đề (chưa bấm nộp Lượt 1). Nếu bị treo đồng hồ hoặc lỗi, bấm <strong>Reset làm lại từ đầu (0/2)</strong> ở trên.
                    </div>
                  )}

                  {activeAtt && (
                    <div className="space-y-5 p-5">
                      {/* Breakdown by 4 parts */}
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                        <div className="rounded-lg border border-slate-200 bg-canvas px-4 py-2.5">
                          <span className="block text-[11px] text-ink-muted">
                            I. Trắc nghiệm (MCQ)
                          </span>
                          <strong className="mt-0.5 block font-mono text-lg text-ink-primary">
                            {activeAtt.score_mcq}đ
                          </strong>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-canvas px-4 py-2.5">
                          <span className="block text-[11px] text-ink-muted">
                            II. Đúng / Sai
                          </span>
                          <strong className="mt-0.5 block font-mono text-lg text-ink-primary">
                            {activeAtt.score_true_false}đ
                          </strong>
                        </div>
                        <div className="rounded-lg border border-slate-200 bg-canvas px-4 py-2.5">
                          <span className="block text-[11px] text-ink-muted">
                            III. Trả lời ngắn
                          </span>
                          <strong className="mt-0.5 block font-mono text-lg text-ink-primary">
                            {activeAtt.score_short_answer}đ
                          </strong>
                        </div>
                        <div className="rounded-lg border border-primary/25 bg-primary-soft/40 px-4 py-2.5">
                          <span className="block text-[11px] font-medium text-primary">
                            IV. Tự luận (Ảnh)
                          </span>
                          <strong className="mt-0.5 block font-mono text-lg text-primary">
                            {activeAtt.score_written}đ
                          </strong>
                        </div>
                      </div>

                      {/* Part IV Written Photos + AI Breakdown + Teacher Override */}
                      {writtenAnswers.length > 0 && (
                        <div className="space-y-4">
                          <p className="text-xs font-semibold uppercase tracking-wide text-ink-muted">
                            Chi tiết ảnh bài tự luận Phần IV ({writtenAnswers.length} câu)
                          </p>

                          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                            {writtenAnswers.map((ans) => {
                              const maxAllowed =
                                Math.round((ans.max_points + 0.25) * 100) / 100;
                              return (
                                <div
                                  key={ans.id}
                                  className="flex flex-col justify-between space-y-3.5 rounded-xl border border-slate-200 bg-canvas/50 p-4"
                                >
                                  <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                      <span className="font-mono text-xs font-semibold text-primary">
                                        Câu {ans.question_number} (tối đa{" "}
                                        {ans.max_points}đ)
                                      </span>
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        {ans.ai_grading_details
                                          ?.english_bonus_awarded && (
                                          <Badge
                                            variant="teal"
                                            className="py-0 text-[10px]"
                                          >
                                            +
                                            {ans.ai_grading_details
                                              .english_bonus_points ?? 0.25}
                                            đ EN
                                          </Badge>
                                        )}
                                        {ans.needs_teacher_review && (
                                          <Badge
                                            variant="warning"
                                            className="py-0 text-[10px]"
                                          >
                                            Cần GV xem
                                          </Badge>
                                        )}
                                        <Badge
                                          variant={
                                            ans.grading_status ===
                                            "teacher_overridden"
                                              ? "primary"
                                              : "default"
                                          }
                                          className="py-0 text-[10px]"
                                        >
                                          {ans.teacher_override_score !== null
                                            ? `GV chấm: ${ans.teacher_override_score}đ (AI: ${ans.score_awarded}đ)`
                                            : `AI chấm: ${ans.score_awarded}đ`}
                                        </Badge>
                                      </div>
                                    </div>

                                    <div className="text-xs leading-relaxed text-ink-secondary">
                                      <MathText text={ans.prompt_vi || ans.prompt_en} />
                                    </div>

                                    {ans.reference_solution && (
                                      <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-ink-secondary">
                                        <span className="font-semibold text-ink-primary">
                                          Đáp án chuẩn:{" "}
                                        </span>
                                        <MathText text={ans.reference_solution} />
                                      </div>
                                    )}

                                    {/* Photo Viewer with Zoom, Rotate & Fullscreen */}
                                    {ans.image_urls.length > 0 ? (
                                      <div className="space-y-2.5">
                                        {ans.image_urls.map((url, idx) => {
                                          const rot = photoRot[url] ?? 0;
                                          const zoom = photoZoom[url] ?? 1;
                                          return (
                                            <div
                                              key={url}
                                              className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                                            >
                                              <div className="flex items-center justify-between border-b border-slate-200 bg-canvas/70 px-3 py-1.5 text-[11px] text-ink-muted">
                                                <span>Ảnh bài làm #{idx + 1}</span>
                                                <div className="flex items-center gap-1">
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setPhotoZoom((p) => ({
                                                        ...p,
                                                        [url]: Math.max(
                                                          0.75,
                                                          (p[url] ?? 1) - 0.25
                                                        ),
                                                      }))
                                                    }
                                                    className="rounded p-1 hover:bg-slate-100"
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
                                                          (p[url] ?? 1) + 0.25
                                                        ),
                                                      }))
                                                    }
                                                    className="rounded p-1 hover:bg-slate-100"
                                                    title="Phóng to"
                                                  >
                                                    <ZoomIn className="h-3.5 w-3.5" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setPhotoRot((p) => ({
                                                        ...p,
                                                        [url]:
                                                          ((p[url] ?? 0) + 90) %
                                                          360,
                                                      }))
                                                    }
                                                    className="rounded p-1 hover:bg-slate-100"
                                                    title="Xoay 90°"
                                                  >
                                                    <RotateCw className="h-3.5 w-3.5" />
                                                  </button>
                                                  <button
                                                    type="button"
                                                    onClick={() =>
                                                      setLightboxUrl(url)
                                                    }
                                                    className="rounded p-1 hover:bg-slate-100"
                                                    title="Xem toàn màn hình"
                                                  >
                                                    <Maximize2 className="h-3.5 w-3.5" />
                                                  </button>
                                                  <a
                                                    href={url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="rounded p-1 hover:bg-slate-100"
                                                    title="Mở ảnh gốc"
                                                  >
                                                    <ExternalLink className="h-3.5 w-3.5" />
                                                  </a>
                                                </div>
                                              </div>
                                              <div className="max-h-80 overflow-auto p-3 text-center">
                                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                                <img
                                                  src={url}
                                                  alt={`Bài tự luận Câu ${ans.question_number}`}
                                                  onClick={() =>
                                                    setLightboxUrl(url)
                                                  }
                                                  style={{
                                                    transform: `rotate(${rot}deg) scale(${zoom})`,
                                                    transformOrigin:
                                                      "center center",
                                                  }}
                                                  className="mx-auto max-h-64 cursor-zoom-in rounded-lg object-contain transition-transform"
                                                />
                                              </div>
                                            </div>
                                          );
                                        })}
                                      </div>
                                    ) : (
                                      <p className="rounded-lg border border-dashed border-slate-200 bg-white px-3 py-4 text-center text-xs italic text-ink-muted">
                                        Học sinh không nộp ảnh cho câu này.
                                      </p>
                                    )}

                                    {/* AI Transcription & Feedback */}
                                    {ans.ai_grading_details && (
                                      <div className="space-y-1.5 rounded-lg border border-status-info-border bg-status-info-bg p-3 text-xs text-status-info-text">
                                        {ans.ai_grading_details
                                          .extracted_final_answer && (
                                          <p>
                                            <strong>Đáp số AI đọc:</strong>{" "}
                                            <span className="font-mono">
                                              {
                                                ans.ai_grading_details
                                                  .extracted_final_answer
                                              }
                                            </span>
                                          </p>
                                        )}
                                        {ans.ai_grading_details
                                          .transcribed_work && (
                                          <p className="text-[11px] opacity-90">
                                            <strong>Chép lại:</strong>{" "}
                                            {
                                              ans.ai_grading_details
                                                .transcribed_work
                                            }
                                          </p>
                                        )}
                                        <p>
                                          <strong>Nhận xét AI:</strong>{" "}
                                          {ans.ai_grading_details
                                            .feedback_final_vi ??
                                            ans.ai_feedback_vi}
                                        </p>
                                      </div>
                                    )}
                                  </div>

                                  {/* Teacher Override Form */}
                                  <div className="space-y-2.5 border-t border-slate-200 pt-3">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      {[
                                        { label: "0đ", val: 0 },
                                        {
                                          label: `${Math.round(ans.max_points * 50) / 100}đ`,
                                          val:
                                            Math.round(ans.max_points * 50) /
                                            100,
                                        },
                                        {
                                          label: `${ans.max_points}đ`,
                                          val: ans.max_points,
                                        },
                                        {
                                          label: `+TA (${maxAllowed}đ)`,
                                          val: maxAllowed,
                                        },
                                      ].map((preset) => (
                                        <button
                                          key={preset.label}
                                          type="button"
                                          onClick={() =>
                                            setOverrideScores((p) => ({
                                              ...p,
                                              [ans.id]: String(preset.val),
                                            }))
                                          }
                                          className={cn(
                                            "rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors",
                                            Number(overrideScores[ans.id]) ===
                                              preset.val
                                              ? "border-primary bg-primary text-white"
                                              : "border-slate-200 bg-white text-ink-secondary hover:border-primary/40 hover:text-primary"
                                          )}
                                        >
                                          {preset.label}
                                        </button>
                                      ))}
                                    </div>

                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                      <input
                                        type="number"
                                        step="0.25"
                                        min="0"
                                        max={maxAllowed}
                                        value={overrideScores[ans.id] ?? ""}
                                        onChange={(e) =>
                                          setOverrideScores((p) => ({
                                            ...p,
                                            [ans.id]: e.target.value,
                                          }))
                                        }
                                        className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2.5 font-mono text-xs font-semibold focus:border-primary focus:outline-none"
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
                                        className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-primary focus:outline-none"
                                        placeholder="Lời phê của Giáo viên (tùy chọn)..."
                                      />
                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={savingAnswerId === ans.id}
                                        onClick={() =>
                                          void handleSaveOverride(
                                            ans,
                                            "override"
                                          )
                                        }
                                      >
                                        <Save className="h-3.5 w-3.5" />
                                        {savingAnswerId === ans.id
                                          ? "Đang lưu..."
                                          : "Lưu điểm"}
                                      </Button>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2">
                                      {ans.image_urls.length > 0 && (
                                        <Button
                                          type="button"
                                          variant="secondary"
                                          size="sm"
                                          disabled={regradingAnswerId === ans.id}
                                          onClick={() =>
                                            void handleRegradeAnswerWithAi(ans)
                                          }
                                          className="w-full justify-center border-blue-200 bg-blue-50 text-xs text-[#1D4ED8] hover:bg-blue-100 sm:w-auto"
                                        >
                                          <Sparkles className="h-3.5 w-3.5" />
                                          {regradingAnswerId === ans.id
                                            ? "Đang chấm lại AI..."
                                            : "Chấm lại bằng AI"}
                                        </Button>
                                      )}

                                      {ans.needs_teacher_review && (
                                        <Button
                                          type="button"
                                          variant="secondary"
                                          size="sm"
                                          disabled={savingAnswerId === ans.id}
                                          onClick={() =>
                                            void handleSaveOverride(
                                              ans,
                                              "approve"
                                            )
                                          }
                                          className="w-full justify-center text-xs sm:w-auto"
                                        >
                                          <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
                                          Xác nhận AI chấm đúng ({ans.score_awarded}đ)
                                        </Button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Parts I-III Objective Questions + Teacher Override */}
                      {objectiveAnswers.length > 0 && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50/50">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedObjectiveBySess((prev) => ({
                                ...prev,
                                [sess.id]: !prev[sess.id],
                              }))
                            }
                            className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-700 hover:text-slate-900"
                          >
                            <span>
                              Xem &amp; sửa điểm Phần I–III ({objectiveAnswers.length} câu Trắc nghiệm / Đúng-Sai / Trả lời ngắn)
                            </span>
                            {isExpandedObj ? (
                              <ChevronUp className="h-4 w-4 text-slate-500" />
                            ) : (
                              <ChevronDown className="h-4 w-4 text-slate-500" />
                            )}
                          </button>

                          {isExpandedObj && (
                            <div className="divide-y divide-slate-200 border-t border-slate-200 bg-white">
                              {objectiveAnswers.map((ans) => {
                                const payload = ans.submitted_payload as {
                                  selected_key?: string;
                                  raw_text?: string;
                                  sub_answers?: Record<string, boolean>;
                                };
                                const displayVal =
                                  ans.question_type === "mcq"
                                    ? `Chọn: ${payload.selected_key || "—"}`
                                    : ans.question_type === "short_answer"
                                      ? `Nhập: ${payload.raw_text || "—"}`
                                      : Object.entries(payload.sub_answers ?? {})
                                          .map(([k, v]) => `${k}:${v ? "Đ" : "S"}`)
                                          .join(", ") || "Chưa chọn";

                                return (
                                  <div
                                    key={ans.id}
                                    className="flex flex-col justify-between gap-3 px-4 py-3 text-xs sm:flex-row sm:items-center"
                                  >
                                    <div className="min-w-0 space-y-0.5">
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className="font-mono font-semibold text-[#2563EB]">
                                          P{ans.part_number} · Câu {ans.question_number}
                                        </span>
                                        <span
                                          className={cn(
                                            "rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold",
                                            ans.is_correct
                                              ? "bg-emerald-50 text-emerald-700"
                                              : "bg-red-50 text-red-700"
                                          )}
                                        >
                                          {ans.teacher_override_score ?? ans.score_awarded}/{ans.max_points}đ
                                        </span>
                                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-700">
                                          {displayVal}
                                        </span>
                                      </div>
                                      <p className="line-clamp-1 text-slate-600">
                                        <MathText text={ans.prompt_vi || ans.prompt_en} />
                                      </p>
                                    </div>

                                    <div className="flex shrink-0 items-center gap-1.5">
                                      <input
                                        type="number"
                                        step="0.25"
                                        min={0}
                                        max={ans.max_points}
                                        value={overrideScores[ans.id] ?? ""}
                                        onChange={(e) =>
                                          setOverrideScores((p) => ({
                                            ...p,
                                            [ans.id]: e.target.value,
                                          }))
                                        }
                                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 font-mono text-xs font-semibold focus:border-[#2563EB] focus:outline-none"
                                      />
                                      <Button
                                        type="button"
                                        size="sm"
                                        disabled={savingAnswerId === ans.id}
                                        onClick={() =>
                                          void handleSaveOverride(ans, "override")
                                        }
                                        className="h-8 px-2.5 text-xs"
                                      >
                                        <Save className="h-3 w-3" />
                                        Sửa
                                      </Button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      )}

      {/* ============================================================
          TAB 2: AI PEDAGOGICAL EVALUATION (FULL PAGE)
      ============================================================ */}
      {tab === "ai_eval" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
            <p className="text-sm text-ink-secondary">
              AI phân tích điểm 4 phần, tiến bộ Lần 1 → 2, thời gian làm bài, từ vựng &amp; Mini-Game của{" "}
              <strong className="text-ink-primary">{studentName}</strong>.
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
            <div className="rounded-xl border border-status-error-border bg-status-error-bg px-4 py-3 text-xs text-status-error-text">
              {evalError}
            </div>
          )}

          {loadingEval ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin text-primary" />
              Đang kiểm tra báo cáo đã lưu...
            </div>
          ) : !aiEval ? (
            <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
              <Sparkles className="mx-auto mb-2.5 h-8 w-8 text-primary" />
              <p className="text-sm font-semibold text-ink-primary">
                Chưa có báo cáo AI cho {studentName}
              </p>
              <p className="mt-1 text-xs text-ink-muted">
                Bấm nút “Tạo đánh giá AI” phía trên để tổng hợp báo cáo sư phạm chi tiết và mẫu tin nhắn gửi phụ huynh.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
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
                  <div className="rounded-xl border border-slate-200 bg-canvas p-3.5 text-xs leading-relaxed text-ink-secondary">
                    <strong className="text-ink-primary">
                      Thói quen &amp; Thời gian làm bài:
                    </strong>{" "}
                    {aiEval.metrics_snapshot.behavior_insights_vi}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-status-success-border bg-status-success-bg/40 p-5">
                  <h3 className="text-xs font-semibold uppercase text-status-success-text">
                    Điểm mạnh
                  </h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-primary">
                    {(aiEval.strengths ?? []).map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </div>
                <div className="rounded-xl border border-status-warning-border bg-status-warning-bg/50 p-5">
                  <h3 className="text-xs font-semibold uppercase text-status-warning-text">
                    Điểm cần cải thiện
                  </h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-ink-primary">
                    {(aiEval.weaknesses ?? []).map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {(aiEval.action_plan ?? []).length > 0 && (
                <div className="rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-primary">
                    Đề xuất lộ trình hỗ trợ
                  </h3>
                  <ul className="mt-3 space-y-2 text-xs text-ink-primary">
                    {aiEval.action_plan.map((item, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-canvas p-3"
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
                </div>
              )}

              {aiEval.parent_message_draft_vi && (
                <div className="rounded-xl border border-status-info-border bg-status-info-bg p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold uppercase text-status-info-text">
                      Mẫu tin nhắn gửi phụ huynh
                    </h3>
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
                  <p className="mt-2.5 text-xs leading-relaxed text-status-info-text">
                    {aiEval.parent_message_draft_vi}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ============================================================
          TAB 3: ADMIN & ERROR RECOVERY FOR STUDENT
      ============================================================ */}
      {tab === "admin" && (
        <div className="space-y-5">
          {adminNotice && (
            <div
              role="status"
              className={cn(
                "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
                adminNotice.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              )}
            >
              {adminNotice.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertTriangle className="h-4 w-4 shrink-0" />
              )}
              <span>{adminNotice.text}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Edit Profile & Transfer Class */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <UserCog className="h-4 w-4 text-[#2563EB]" />
                Chỉnh sửa thông tin &amp; Chuyển lớp
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Sửa họ tên, mã số học sinh hoặc chuyển sang lớp khác mà vẫn giữ nguyên toàn bộ điểm và bài đã làm.
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!editFullName.trim()) return;
                  void handleManageStudent(
                    {
                      action: "update_student",
                      fullName: editFullName.trim(),
                      studentCode: editStudentCode.trim() || null,
                      classId: editClassId,
                    },
                    { refreshSubmissions: false }
                  );
                }}
                className="mt-4 space-y-3"
              >
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Họ và tên
                  </label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Mã HS (tùy chọn)
                    </label>
                    <input
                      type="text"
                      value={editStudentCode}
                      onChange={(e) => setEditStudentCode(e.target.value)}
                      placeholder="VD: 9A1-01"
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 font-mono text-sm text-slate-900 focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Lớp học
                    </label>
                    <select
                      value={editClassId}
                      onChange={(e) => setEditClassId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-[#2563EB] focus:outline-none"
                    >
                      {teacherClasses.map((c) => (
                        <option key={c.id} value={c.id}>
                          Lớp {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Button
                  type="submit"
                  size="sm"
                  disabled={adminBusy || editFullName.trim().length < 2}
                  className="rounded-xl"
                >
                  <Save className="h-3.5 w-3.5" />
                  Lưu thông tin học sinh
                </Button>
              </form>
            </section>

            {/* Progression Unlock & Device Reset */}
            <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Unlock className="h-4 w-4 text-[#2563EB]" />
                  Mở khóa lộ trình &amp; Xử lý kẹt tài khoản
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Can thiệp mở thẳng bài học khi học sinh gặp lỗi khóa tuần tự, hoặc đăng xuất khỏi thiết bị đang kẹt phiên.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <KeyRound className="h-3.5 w-3.5 text-[#2563EB]" />
                  Đặt lại Mã PIN đăng nhập (4 chữ số):
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPinDraft}
                    onChange={(e) =>
                      setNewPinDraft(
                        e.target.value.replace(/[^0-9]/g, "").slice(0, 4)
                      )
                    }
                    placeholder="0000"
                    className="h-9 w-28 rounded-lg border border-slate-200 bg-white px-3 text-center font-mono text-sm font-bold tracking-widest text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  />
                  <Button
                    type="button"
                    size="sm"
                    disabled={adminBusy || !/^[0-9]{4}$/.test(newPinDraft)}
                    onClick={() =>
                      void handleManageStudent(
                        { action: "set_pin", pin: newPinDraft },
                        { refreshSubmissions: false }
                      )
                    }
                    className="rounded-lg"
                  >
                    Lưu PIN mới
                  </Button>
                  <button
                    type="button"
                    disabled={adminBusy}
                    onClick={() =>
                      void handleManageStudent(
                        { action: "unlock_pin" },
                        { refreshSubmissions: false }
                      )
                    }
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở khóa PIN
                  </button>
                </div>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <label className="block text-xs font-semibold text-slate-800">
                  Mở khóa học thẳng tới Bài:
                </label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <select
                    value={unlockLessonNumber}
                    onChange={(e) =>
                      setUnlockLessonNumber(Number(e.target.value))
                    }
                    className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  >
                    {lessons.map((l) => (
                      <option key={l.id} value={l.lesson_number}>
                        Bài {l.lesson_number}: {l.title_vi}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    disabled={adminBusy}
                    onClick={() =>
                      void handleManageStudent({
                        action: "unlock_up_to_lesson",
                        lessonNumber: unlockLessonNumber,
                      })
                    }
                    className="rounded-lg"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở khóa ngay
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={adminBusy}
                  onClick={() =>
                    void handleManageStudent(
                      { action: "force_logout" },
                      { refreshSubmissions: false }
                    )
                  }
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất phiên học sinh trên mọi thiết bị
                </button>

                {!confirmWipeAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmWipeAll(true)}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50/50 px-4 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Reset toàn bộ tiến độ bài tập &amp; game của học sinh này
                  </button>
                ) : (
                  <div className="rounded-xl border border-red-300 bg-red-50 p-3.5 text-xs">
                    <p className="font-semibold text-red-800">
                      Cảnh báo: Thao tác này sẽ xóa toàn bộ điểm bài tập, ảnh đã nộp và huy hiệu game của {displayName}. Chắc chắn thực hiện?
                    </p>
                    <div className="mt-2.5 flex gap-2">
                      <button
                        type="button"
                        disabled={adminBusy}
                        onClick={() =>
                          void handleManageStudent({
                            action: "reset_all_progress",
                          })
                        }
                        className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-red-600 px-3 font-semibold text-white hover:bg-red-700"
                      >
                        Xác nhận reset sạch
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmWipeAll(false)}
                        className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 font-medium text-slate-700"
                      >
                        Hủy
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/85 p-4"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh bài làm phóng lớn"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-ink-primary shadow-card"
            aria-label="Đóng"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Ảnh bài làm phóng lớn"
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[92vw] rounded-xl bg-white object-contain"
          />
        </div>
      )}
    </div>
  );
}
