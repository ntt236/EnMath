"use client";

import * as React from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Unlock,
  Wrench,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface IncidentPayload {
  summary: {
    aiFailedCount: number;
    pendingReviewCount: number;
    staleSessionCount: number;
    pinLockedCount?: number;
    totalClasses: number;
    totalStudents: number;
  };
  aiIssues: Array<{
    answerId: string;
    studentId: string;
    studentName: string;
    className: string;
    lessonNumber: number;
    unitOrder: number;
    unitTitleVi: string;
    attemptNumber: number;
    questionNumber: number;
    gradingStatus: string;
    needsTeacherReview: boolean;
    scoreAwarded: number;
    maxPoints: number;
    imageCount: number;
    aiFeedbackVi: string | null;
    submittedAt: string;
  }>;
  staleSessions: Array<{
    sessionId: string;
    studentId: string;
    studentName: string;
    studentCode: string;
    className: string;
    unitId: number;
    lessonNumber: number;
    unitOrder: number;
    unitTitleVi: string;
    attemptsUsed: number;
    isLocked: boolean;
    totalDurationSeconds: number;
    idleMinutes: number;
    startedAt: string;
    reason: string;
  }>;
  pinLockedStudents?: Array<{
    studentId: string;
    fullName: string;
    studentCode: string;
    className: string;
    failedAttempts: number;
    lockedUntil: string | null;
  }>;
  students: Array<{
    id: string;
    fullName: string;
    studentCode: string;
    classId: string;
    className: string;
    lastLoginAt: string | null;
  }>;
  lessons: Array<{
    id: number;
    lesson_number: number;
    title_vi: string;
  }>;
  units: Array<{
    id: number;
    lesson_id: number;
    unit_order: number;
    title_vi: string;
  }>;
  aiConfig: {
    primaryModel: string;
    fallbackModel: string;
    vertexKeyCount: number;
    geminiKeyCount: number;
    maxConcurrency: number;
  };
}

interface HealthCheckResult {
  ok: boolean;
  dbOk: boolean;
  dbLatencyMs: number;
  aiOk: boolean;
  aiLatencyMs: number;
  modelUsed?: string;
  slotId?: string;
  error?: string;
}

export function TeacherIncidentsCenter() {
  const [data, setData] = React.useState<IncidentPayload | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Health check
  const [checkingHealth, setCheckingHealth] = React.useState(false);
  const [health, setHealth] = React.useState<HealthCheckResult | null>(null);

  // Regrade / Cleanup states
  const [regradingId, setRegradingId] = React.useState<string | null>(null);
  const [regradingAll, setRegradingAll] = React.useState(false);
  const [resettingSessId, setResettingSessId] = React.useState<string | null>(
    null
  );
  const [cleaningStale, setCleaningStale] = React.useState(false);

  // Quick Student Intervention Panel
  const [studentQuery, setStudentQuery] = React.useState("");
  const [selectedStudentId, setSelectedStudentId] = React.useState("");
  const [unlockLessonNumber, setUnlockLessonNumber] = React.useState(2);
  const [selectedUnitId, setSelectedUnitId] = React.useState<number>(0);
  const [quickPinDraft, setQuickPinDraft] = React.useState("0000");
  const [confirmWipeAll, setConfirmWipeAll] = React.useState(false);
  const [intervening, setIntervening] = React.useState(false);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/incidents", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể tải dữ liệu.");
      const payload = json as IncidentPayload;
      setData(payload);
      if (payload.units.length > 0 && selectedUnitId === 0) {
        setSelectedUnitId(payload.units[0].id);
      }
      if (payload.students.length > 0 && !selectedStudentId) {
        setSelectedStudentId(payload.students[0].id);
      }
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi tải dữ liệu.",
      });
    } finally {
      setLoading(false);
    }
  }, [selectedUnitId, selectedStudentId]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCheckHealth = async () => {
    setCheckingHealth(true);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "check_ai_health" }),
      });
      const json = (await res.json()) as HealthCheckResult;
      setHealth(json);
    } finally {
      setCheckingHealth(false);
    }
  };

  const handleRegradeAnswer = async (answerId: string) => {
    setRegradingId(answerId);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regrade_answer", answerId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể chấm lại AI.");
      setNotice({
        type: "success",
        text: `AI đã chấm lại thành công (${json.scoreAwarded}đ · Tổng lượt: ${json.newAttemptTotal}đ · ${json.modelUsed}).`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi chấm lại AI.",
      });
    } finally {
      setRegradingId(null);
    }
  };

  const handleRegradeAllFailed = async () => {
    setRegradingAll(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "regrade_all_failed" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Lỗi chấm lại hàng loạt.");
      setNotice({ type: "success", text: json.message ?? "Hoàn tất chấm lại AI." });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi chấm lại hàng loạt.",
      });
    } finally {
      setRegradingAll(false);
    }
  };

  const handleResetStaleSession = async (sessionId: string) => {
    setResettingSessId(sessionId);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_stale_session", sessionId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể xóa phiên.");
      setNotice({ type: "success", text: json.message });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi reset phiên.",
      });
    } finally {
      setResettingSessId(null);
    }
  };

  const handleBulkCleanStale = async () => {
    setCleaningStale(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "bulk_reset_stale_unsubmitted" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể dọn phiên.");
      setNotice({ type: "success", text: json.message });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi dọn phiên.",
      });
    } finally {
      setCleaningStale(false);
    }
  };

  const runStudentAction = async (payload: Record<string, unknown>) => {
    if (!selectedStudentId) return;
    setIntervening(true);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/teacher/students/${selectedStudentId}/manage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Thao tác thất bại.");
      setNotice({
        type: "success",
        text: json.message ?? "Đã thực hiện thành công.",
      });
      setConfirmWipeAll(false);
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi xử lý học sinh.",
      });
    } finally {
      setIntervening(false);
    }
  };

  const filteredStudents = React.useMemo(() => {
    const list = data?.students ?? [];
    const q = studentQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.fullName.toLowerCase().includes(q) ||
        s.studentCode.toLowerCase().includes(q) ||
        s.className.toLowerCase().includes(q)
    );
  }, [data?.students, studentQuery]);

  const activeStudent = (data?.students ?? []).find(
    (s) => s.id === selectedStudentId
  );

  const summary = data?.summary;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-md bg-blue-50 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8]">
            <ShieldAlert className="h-3.5 w-3.5" />
            Trung tâm Quản trị &amp; Khắc phục Sự cố
          </div>
          <h1 className="mt-2 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Quản lý toàn diện &amp; Xử lý lỗi học sinh
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Kiểm tra hệ thống AI, chấm lại ảnh lỗi, dọn phiên làm bài bị treo và mở khóa lộ trình cho từng học sinh khi có sự cố.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Quét lại toàn hệ thống
        </button>
      </div>

      {notice && (
        <div
          role="status"
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-700"
          )}
        >
          {notice.type === "success" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* 4 Overview Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Lỗi AI chấm ảnh
            </span>
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-xl",
                (summary?.aiFailedCount ?? 0) > 0
                  ? "bg-red-50 text-red-600"
                  : "bg-emerald-50 text-emerald-600"
              )}
            >
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {summary?.aiFailedCount ?? 0}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            {(summary?.aiFailedCount ?? 0) > 0
              ? "Có thể bấm chấm lại bằng AI"
              : "Hệ thống chấm AI ổn định"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Ảnh chờ GV rà soát
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Sparkles className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {summary?.pendingReviewCount ?? 0}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Ảnh mờ hoặc AI độ tin cậy thấp
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Phiên bị treo (&gt; 2 giờ)
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {summary?.staleSessionCount ?? 0}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Mở đề bỏ dở hoặc đồng hồ kịch trần
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Phạm vi quản trị
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Activity className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {summary?.totalStudents ?? 0}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Học sinh thuộc {summary?.totalClasses ?? 0} lớp đang hoạt động
          </p>
        </div>
      </div>

      {/* Section A: System & AI Gateway Live Diagnostics */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Activity className="h-4 w-4 text-[#2563EB]" />
              Trạng thái Máy chủ &amp; Cổng AI (Supabase + Gemini / Vertex)
            </h2>
            {data?.aiConfig && (
              <p className="mt-1 text-xs text-slate-500">
                Model chính:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                  {data.aiConfig.primaryModel}
                </code>{" "}
                · Dự phòng:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                  {data.aiConfig.fallbackModel}
                </code>{" "}
                · Pool:{" "}
                <strong className="font-mono text-slate-700">
                  {data.aiConfig.geminiKeyCount} Gemini /{" "}
                  {data.aiConfig.vertexKeyCount} Vertex
                </strong>{" "}
                keys
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={checkingHealth}
            onClick={() => void handleCheckHealth()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1D4ED8] disabled:opacity-60"
          >
            {checkingHealth ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Đang kiểm tra live...
              </>
            ) : (
              <>
                <Activity className="h-3.5 w-3.5" />
                Kiểm tra kết nối AI &amp; DB
              </>
            )}
          </button>
        </div>

        {health && (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div
              className={cn(
                "rounded-xl border px-4 py-3 text-xs",
                health.dbOk
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-800"
              )}
            >
              <p className="font-semibold">
                Cơ sở dữ liệu Supabase: {health.dbOk ? "Hoạt động tốt" : "Lỗi kết nối"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] opacity-85">
                Độ trễ phản hồi: {health.dbLatencyMs} ms
              </p>
            </div>
            <div
              className={cn(
                "rounded-xl border px-4 py-3 text-xs",
                health.aiOk
                  ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
                  : "border-red-200 bg-red-50 text-red-800"
              )}
            >
              <p className="font-semibold">
                Cổng AI chấm tự luận: {health.aiOk ? "Sẵn sàng" : "Đang lỗi / quá tải"}
              </p>
              <p className="mt-0.5 font-mono text-[11px] opacity-85">
                {health.aiOk
                  ? `Model: ${health.modelUsed} (${health.slotId}) · ${health.aiLatencyMs} ms`
                  : health.error}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Main 2-column Recovery Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: AI Failed / Flagged Submissions + Stale Sessions */}
        <div className="space-y-6 lg:col-span-7">
          {/* 1. AI Issues */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Bài tự luận lỗi AI / cần giáo viên kiểm tra (
                  {data?.aiIssues.length ?? 0})
                </h2>
                <p className="text-xs text-slate-500">
                  Chạy lại chấm AI cho những câu bị lỗi mạng/quota hoặc vào chấm tay trực tiếp.
                </p>
              </div>
              {(summary?.aiFailedCount ?? 0) > 0 && (
                <button
                  type="button"
                  disabled={regradingAll}
                  onClick={() => void handleRegradeAllFailed()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-amber-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-amber-700 disabled:opacity-60"
                >
                  {regradingAll ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  Chấm lại tất cả lỗi AI
                </button>
              )}
            </div>

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
                Đang quét bài nộp...
              </div>
            ) : !data?.aiIssues.length ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                Không có câu tự luận nào bị lỗi AI hay chờ duyệt.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.aiIssues.map((issue) => (
                  <div
                    key={issue.answerId}
                    className="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={cn(
                            "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                            issue.gradingStatus === "ai_failed"
                              ? "bg-red-50 text-red-700 ring-1 ring-red-200"
                              : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
                          )}
                        >
                          {issue.gradingStatus === "ai_failed"
                            ? "AI lỗi chưa chấm"
                            : "Cần GV xem"}
                        </span>
                        <span className="text-sm font-semibold text-slate-900">
                          {issue.studentName}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          Lớp {issue.className}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Bài {issue.lessonNumber} (Phần {issue.unitOrder}) · Câu{" "}
                        {issue.questionNumber} · Lần {issue.attemptNumber} ·{" "}
                        {issue.imageCount} ảnh · Điểm hiện tại:{" "}
                        <strong className="font-mono text-slate-900">
                          {issue.scoreAwarded}/{issue.maxPoints}đ
                        </strong>
                      </p>
                      {issue.aiFeedbackVi && (
                        <p className="line-clamp-1 text-[11px] text-slate-500">
                          {issue.aiFeedbackVi}
                        </p>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2">
                      {issue.imageCount > 0 && (
                        <button
                          type="button"
                          disabled={regradingId === issue.answerId}
                          onClick={() => void handleRegradeAnswer(issue.answerId)}
                          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 text-xs font-semibold text-[#1D4ED8] transition-colors hover:bg-blue-100 disabled:opacity-50"
                        >
                          {regradingId === issue.answerId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          Chấm lại AI
                        </button>
                      )}
                      <Link
                        href={`/teacher/students/${issue.studentId}?tab=submissions`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Mở bài
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 2. Stale / Stuck Sessions */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Phiên làm bài bị treo / mở quá 2 giờ chưa nộp (
                  {data?.staleSessions.length ?? 0})
                </h2>
                <p className="text-xs text-slate-500">
                  Xóa các phiên mở dở để học sinh vào làm lại sạch sẽ từ 0/2 lượt.
                </p>
              </div>
              {(data?.staleSessions.length ?? 0) > 0 && (
                <button
                  type="button"
                  disabled={cleaningStale}
                  onClick={() => void handleBulkCleanStale()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-50"
                >
                  {cleaningStale ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  Dọn các phiên 0/2 quá 2h
                </button>
              )}
            </div>

            {!data?.staleSessions.length ? (
              <div className="px-5 py-8 text-center text-xs text-slate-500">
                Không phát hiện phiên làm bài nào bị treo.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.staleSessions.map((st) => (
                  <div
                    key={st.sessionId}
                    className="flex flex-col justify-between gap-3 px-5 py-3 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {st.studentName}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          Lớp {st.className}
                        </span>
                        <span className="font-mono text-[11px] text-amber-700">
                          {st.attemptsUsed}/2 lượt
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        Bài {st.lessonNumber} (Phần {st.unitOrder}):{" "}
                        {st.unitTitleVi}
                      </p>
                      <p className="text-[11px] text-slate-500">{st.reason}</p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        disabled={resettingSessId === st.sessionId}
                        onClick={() => void handleResetStaleSession(st.sessionId)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                      >
                        {resettingSessId === st.sessionId ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3.5 w-3.5" />
                        )}
                        Reset phiên
                      </button>
                      <Link
                        href={`/teacher/students/${st.studentId}`}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        Hồ sơ
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 3. PIN Locked Students */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-5 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Học sinh bị khóa nhập mã PIN (
                  {data?.pinLockedStudents?.length ?? 0})
                </h2>
                <p className="text-xs text-slate-500">
                  Tài khoản tạm khóa sau 5 lần nhập sai PIN liên tiếp.
                </p>
              </div>
            </div>

            {!data?.pinLockedStudents?.length ? (
              <div className="px-5 py-6 text-center text-xs text-slate-500">
                Hiện không có học sinh nào bị khóa mã PIN.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {data.pinLockedStudents.map((st) => (
                  <div
                    key={st.studentId}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">
                          {st.fullName}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                          Lớp {st.className}
                        </span>
                      </div>
                      <p className="text-[11px] text-red-600">
                        Nhập sai {st.failedAttempts} lần · Khóa tạm thời
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={intervening}
                      onClick={async () => {
                        const res = await fetch(
                          `/api/teacher/students/${st.studentId}/manage`,
                          {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ action: "unlock_pin" }),
                          }
                        );
                        if (res.ok) {
                          setNotice({
                            type: "success",
                            text: `Đã mở khóa PIN cho ${st.fullName}.`,
                          });
                          await loadData();
                        }
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                    >
                      <Unlock className="h-3.5 w-3.5" />
                      Mở khóa PIN
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: Quick Student Intervention & Override Console */}
        <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <Wrench className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Can thiệp nhanh theo Học sinh
              </h2>
              <p className="text-xs text-slate-500">
                Mở khóa bài học, cấp lại lượt làm hoặc reset lỗi cho từng em.
              </p>
            </div>
          </div>

          {/* Search + Select Student */}
          <div className="mt-4 space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={studentQuery}
                onChange={(e) => setStudentQuery(e.target.value)}
                placeholder="Tìm tên hoặc mã học sinh..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={selectedStudentId}
              onChange={(e) => {
                setSelectedStudentId(e.target.value);
                setConfirmWipeAll(false);
              }}
              aria-label="Chọn học sinh để can thiệp"
              className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 focus:border-[#2563EB] focus:outline-none"
            >
              {filteredStudents.length === 0 ? (
                <option value="">Không tìm thấy học sinh</option>
              ) : (
                filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.studentCode ? `[${s.studentCode}] ` : ""}
                    {s.fullName} — Lớp {s.className}
                  </option>
                ))
              )}
            </select>

            {activeStudent && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs">
                <div>
                  <p className="font-semibold text-slate-900">
                    {activeStudent.fullName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Lớp {activeStudent.className}{" "}
                    {activeStudent.studentCode ? `· ${activeStudent.studentCode}` : ""}
                  </p>
                </div>
                <Link
                  href={`/teacher/students/${activeStudent.id}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50"
                >
                  Hồ sơ chi tiết
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            )}
          </div>

          {activeStudent && (
            <div className="mt-5 space-y-4 border-t border-slate-100 pt-4">
              {/* Tool 0: Quick Reset / Unlock Student PIN */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <KeyRound className="h-3.5 w-3.5 text-[#2563EB]" />
                  Đặt lại Mã PIN (4 số) &amp; Mở khóa PIN:
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={quickPinDraft}
                    onChange={(e) =>
                      setQuickPinDraft(
                        e.target.value.replace(/[^0-9]/g, "").slice(0, 4)
                      )
                    }
                    placeholder="0000"
                    className="h-9 w-24 rounded-lg border border-slate-200 bg-white px-2.5 text-center font-mono text-xs font-bold tracking-widest text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={intervening || !/^[0-9]{4}$/.test(quickPinDraft)}
                    onClick={() =>
                      void runStudentAction({
                        action: "set_pin",
                        pin: quickPinDraft,
                      })
                    }
                    className="inline-flex h-9 items-center rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    Lưu PIN
                  </button>
                  <button
                    type="button"
                    disabled={intervening}
                    onClick={() =>
                      void runStudentAction({ action: "unlock_pin" })
                    }
                    className="inline-flex h-9 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở khóa PIN
                  </button>
                </div>
              </div>

              {/* Tool 1: Unlock Lesson Sequence */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <Unlock className="h-3.5 w-3.5 text-[#2563EB]" />
                  Mở khóa lộ trình tuần tự tới Bài:
                </label>
                <div className="flex gap-2">
                  <select
                    value={unlockLessonNumber}
                    onChange={(e) => setUnlockLessonNumber(Number(e.target.value))}
                    className="h-9 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none"
                  >
                    {(data?.lessons ?? []).map((l) => (
                      <option key={l.id} value={l.lesson_number}>
                        Bài {l.lesson_number}: {l.title_vi}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={intervening}
                    onClick={() =>
                      void runStudentAction({
                        action: "unlock_up_to_lesson",
                        lessonNumber: unlockLessonNumber,
                      })
                    }
                    className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                  >
                    Mở khóa
                  </button>
                </div>
                <p className="text-[11px] text-slate-500">
                  Dùng khi học sinh chuyển lớp vào giữa kỳ hoặc cần mở thẳng tới bài đang học trên lớp.
                </p>
              </div>

              {/* Tool 2: Per-Unit Recovery (Reopen Attempt 2 / Reset 0/2) */}
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
                  <KeyRound className="h-3.5 w-3.5 text-amber-600" />
                  Xử lý bài làm theo từng phần:
                </label>
                <select
                  value={selectedUnitId}
                  onChange={(e) => setSelectedUnitId(Number(e.target.value))}
                  className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#2563EB] focus:outline-none"
                >
                  {(data?.units ?? []).map((u) => {
                    const l = data?.lessons.find((x) => x.id === u.lesson_id);
                    return (
                      <option key={u.id} value={u.id}>
                        Bài {l?.lesson_number ?? "?"} (P{u.unit_order}): {u.title_vi}
                      </option>
                    );
                  })}
                </select>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    disabled={intervening || !selectedUnitId}
                    onClick={() =>
                      void runStudentAction({
                        action: "reopen_attempt_2",
                        unitId: selectedUnitId,
                      })
                    }
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                  >
                    <Unlock className="h-3.5 w-3.5" />
                    Mở lại Lượt 2
                  </button>
                  <button
                    type="button"
                    disabled={intervening || !selectedUnitId}
                    onClick={() =>
                      void runStudentAction({
                        action: "reset_unit_session",
                        unitId: selectedUnitId,
                      })
                    }
                    className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 px-2.5 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset về 0/2
                  </button>
                </div>
              </div>

              {/* Tool 3: Account Session & Full Progress Reset */}
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  disabled={intervening}
                  onClick={() =>
                    void runStudentAction({ action: "force_logout" })
                  }
                  className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Buộc đăng xuất khỏi thiết bị đang kẹt
                </button>

                {!confirmWipeAll ? (
                  <button
                    type="button"
                    onClick={() => setConfirmWipeAll(true)}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa toàn bộ tiến độ của học sinh này...
                  </button>
                ) : (
                  <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-xs">
                    <p className="font-semibold text-red-800">
                      Xác nhận xóa sạch toàn bộ bài làm, điểm game và từ vựng của{" "}
                      {activeStudent.fullName}?
                    </p>
                    <div className="mt-2 flex gap-2">
                      <button
                        type="button"
                        disabled={intervening}
                        onClick={() =>
                          void runStudentAction({ action: "reset_all_progress" })
                        }
                        className="inline-flex h-8 flex-1 items-center justify-center rounded-lg bg-red-600 px-3 font-semibold text-white hover:bg-red-700"
                      >
                        Xác nhận xóa sạch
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
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
