"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FileImage,
  Filter,
  Loader2,
  Maximize2,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  Sparkles,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MathText } from "@/components/math/MathText";
import type { WrittenSubmissionItem } from "@/app/api/teacher/written-submissions/route";
import { cn } from "@/lib/utils";

interface ClassOption {
  id: string;
  name: string;
  academic_year: string;
}

interface LessonOption {
  id: number;
  lesson_number: number;
  title_vi: string;
}

interface SummaryCounts {
  total: number;
  withPhotos: number;
  needsReview: number;
  aiFailed: number;
  lowScore: number;
  overridden: number;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function WrittenSubmissionsManager() {
  const [loading, setLoading] = React.useState(true);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [classes, setClasses] = React.useState<ClassOption[]>([]);
  const [lessons, setLessons] = React.useState<LessonOption[]>([]);
  const [summary, setSummary] = React.useState<SummaryCounts>({
    total: 0,
    withPhotos: 0,
    needsReview: 0,
    aiFailed: 0,
    lowScore: 0,
    overridden: 0,
  });
  const [items, setItems] = React.useState<WrittenSubmissionItem[]>([]);

  // Filters
  const [classId, setClassId] = React.useState("all");
  const [lessonId, setLessonId] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("with_photos");
  const [onlyLatest, setOnlyLatest] = React.useState(true);
  const [searchInput, setSearchInput] = React.useState("");
  const [searchDebounced, setSearchDebounced] = React.useState("");

  // Active selected submission
  const [selectedAnswerId, setSelectedAnswerId] = React.useState<string | null>(
    null
  );
  const [activeImageIdx, setActiveImageIdx] = React.useState(0);
  const [zoom, setZoom] = React.useState(1);
  const [rotation, setRotation] = React.useState(0);
  const [lightboxUrl, setLightboxUrl] = React.useState<string | null>(null);

  // Override form state
  const [scoreDraft, setScoreDraft] = React.useState("");
  const [commentDraft, setCommentDraft] = React.useState("");
  const [saving, setSaving] = React.useState(false);
  const [approving, setApproving] = React.useState(false);
  const [regradingAi, setRegradingAi] = React.useState(false);
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearchDebounced(searchInput.trim());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadData = React.useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const params = new URLSearchParams({
        classId,
        lessonId,
        status: statusFilter,
        onlyLatest: String(onlyLatest),
      });
      if (searchDebounced) params.set("q", searchDebounced);

      const res = await fetch(
        `/api/teacher/written-submissions?${params.toString()}`,
        { cache: "no-store" }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Không thể tải danh sách bài nộp ảnh.");
      }

      const nextItems = (json.items ?? []) as WrittenSubmissionItem[];
      setClasses(json.classes ?? []);
      setLessons(json.lessons ?? []);
      setSummary(
        json.summary ?? {
          total: 0,
          withPhotos: 0,
          needsReview: 0,
          aiFailed: 0,
          lowScore: 0,
          overridden: 0,
        }
      );
      setItems(nextItems);

      setSelectedAnswerId((prev) => {
        if (prev && nextItems.some((it) => it.answerId === prev)) return prev;
        return nextItems[0]?.answerId ?? null;
      });
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Lỗi tải danh sách bài nộp."
      );
    } finally {
      setLoading(false);
    }
  }, [classId, lessonId, statusFilter, onlyLatest, searchDebounced]);

  React.useEffect(() => {
    void loadData();
  }, [loadData]);

  const selectedIndex = items.findIndex((i) => i.answerId === selectedAnswerId);
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;

  // Sync draft form & image viewer whenever selected item changes
  React.useEffect(() => {
    if (!selectedItem) return;
    setScoreDraft(String(selectedItem.effectiveScore));
    setCommentDraft(selectedItem.teacherComment ?? "");
    setActiveImageIdx(0);
    setZoom(1);
    setRotation(0);
    setNotice(null);
  }, [selectedItem]);

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    const numeric = Number(scoreDraft);
    const maxAllowed = Math.round((selectedItem.maxPoints + 0.25) * 100) / 100;
    if (!Number.isFinite(numeric) || numeric < 0 || numeric > maxAllowed) {
      setNotice({
        type: "error",
        text: `Điểm phải nằm trong khoảng 0 đến ${maxAllowed}đ.`,
      });
      return;
    }

    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/teacher/answers/${selectedItem.answerId}/override`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "override",
            score: numeric,
            comment: commentDraft.trim(),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Không thể lưu điểm chấm lại.");
      }
      setNotice({
        type: "success",
        text: `Đã cập nhật điểm Câu ${selectedItem.questionNumber} thành ${json.newQuestionScore}đ (Tổng bài: ${json.newAttemptTotal}/${selectedItem.sessionMaxScore}đ).`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi khi lưu điểm.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleApproveAi = async () => {
    if (!selectedItem) return;
    setApproving(true);
    setNotice(null);
    try {
      const res = await fetch(
        `/api/teacher/answers/${selectedItem.answerId}/override`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "approve",
            comment: commentDraft.trim(),
          }),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Không thể xác nhận bài.");
      }
      setNotice({
        type: "success",
        text: `Đã xác nhận điểm AI (${selectedItem.aiScore}đ) là chính xác và gỡ cờ cần rà soát.`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi xác nhận.",
      });
    } finally {
      setApproving(false);
    }
  };

  const handleRegradeWithAi = async () => {
    if (!selectedItem) return;
    setRegradingAi(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/incidents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "regrade_answer",
          answerId: selectedItem.answerId,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Không thể chấm lại bằng AI.");
      }
      setNotice({
        type: "success",
        text: `AI đã chấm lại Câu ${selectedItem.questionNumber}: ${json.scoreAwarded}đ (Tổng bài: ${json.newAttemptTotal}/${selectedItem.sessionMaxScore}đ).`,
      });
      await loadData();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi chấm lại bằng AI.",
      });
    } finally {
      setRegradingAi(false);
    }
  };

  const activePhotoUrl = selectedItem?.imageUrls[activeImageIdx] ?? null;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
            Quản lý bài nộp ảnh &amp; Chấm lại
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Xem trực tiếp ảnh bài tự luận học sinh nộp, đối chiếu kết quả AI Vision và chấm lại điểm ngay nếu AI nhận dạng sai sót.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => void loadData()}
          disabled={loading}
          className="rounded-lg"
        >
          <RefreshCw className={cn("h-3.5 w-3.5", loading && "animate-spin")} />
          Làm mới
        </Button>
      </div>

      {/* Compact Single-Row Summary Bar (Clickable Quick Filters) */}
      <div className="rounded-xl border border-slate-200 bg-white">
        <div className="grid grid-cols-2 divide-y divide-slate-200 sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <button
            type="button"
            onClick={() => setStatusFilter("with_photos")}
            className={cn(
              "flex items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-slate-50",
              statusFilter === "with_photos" && "bg-primary-soft/50"
            )}
          >
            <div>
              <p className="text-xs font-medium text-ink-muted">Bài có ảnh nộp</p>
              <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-ink-primary">
                {summary.withPhotos}
              </p>
            </div>
            <FileImage className="h-4 w-4 text-primary" />
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("needs_review")}
            className={cn(
              "flex items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-slate-50",
              statusFilter === "needs_review" && "bg-status-warning-bg/70"
            )}
          >
            <div>
              <p className="text-xs font-medium text-ink-muted">Cần GV rà soát</p>
              <p
                className={cn(
                  "mt-0.5 font-mono text-xl font-bold tabular-nums",
                  summary.needsReview > 0
                    ? "text-status-warning-text"
                    : "text-ink-primary"
                )}
              >
                {summary.needsReview}
              </p>
            </div>
            <AlertTriangle
              className={cn(
                "h-4 w-4",
                summary.needsReview > 0
                  ? "text-status-warning-text"
                  : "text-ink-muted"
              )}
            />
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("low_score")}
            className={cn(
              "flex items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-slate-50",
              statusFilter === "low_score" && "bg-status-error-bg/60"
            )}
          >
            <div>
              <p className="text-xs font-medium text-ink-muted">
                AI chấm chưa tối đa
              </p>
              <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-status-error-text">
                {summary.lowScore}
              </p>
            </div>
            <Sparkles className="h-4 w-4 text-status-error-text" />
          </button>

          <button
            type="button"
            onClick={() => setStatusFilter("teacher_overridden")}
            className={cn(
              "flex items-center justify-between px-4 py-3.5 text-left transition-colors hover:bg-slate-50",
              statusFilter === "teacher_overridden" && "bg-status-success-bg/70"
            )}
          >
            <div>
              <p className="text-xs font-medium text-ink-muted">GV đã chấm lại</p>
              <p className="mt-0.5 font-mono text-xl font-bold tabular-nums text-status-success-text">
                {summary.overridden}
              </p>
            </div>
            <UserCheck className="h-4 w-4 text-status-success-text" />
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Tìm học sinh hoặc bài..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-ink-primary focus:border-primary focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              aria-label="Lọc theo lớp"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-ink-primary focus:border-primary focus:outline-none"
            >
              <option value="all">Tất cả lớp</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  Lớp {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              aria-label="Lọc theo bài học"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-ink-primary focus:border-primary focus:outline-none"
            >
              <option value="all">Tất cả 12 bài học</option>
              {lessons.map((l) => (
                <option key={l.id} value={String(l.id)}>
                  Bài {l.lesson_number}: {l.title_vi}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Lọc theo trạng thái"
              className="h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-ink-primary focus:border-primary focus:outline-none"
            >
              <option value="with_photos">Chỉ bài có ảnh</option>
              <option value="ai_failed">Lỗi AI chưa chấm ({summary.aiFailed})</option>
              <option value="needs_review">Cần GV rà soát</option>
              <option value="low_score">AI chấm chưa tối đa</option>
              <option value="ai_graded">AI chấm (chưa sửa)</option>
              <option value="teacher_overridden">GV đã chấm lại</option>
              <option value="all">Tất cả (gồm chưa nộp ảnh)</option>
            </select>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-canvas px-2.5 py-1.5 text-xs text-ink-secondary lg:col-span-2">
            <input
              type="checkbox"
              checked={onlyLatest}
              onChange={(e) => setOnlyLatest(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-primary focus:ring-primary"
            />
            <span className="truncate">Lần nộp mới nhất</span>
          </label>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-status-error-border bg-status-error-bg px-4 py-3 text-xs font-medium text-status-error-text">
          {errorMsg}
        </div>
      )}

      {/* Main Master-Detail Grading Workspace */}
      {loading && items.length === 0 ? (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-16 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Đang tải danh sách ảnh bài nộp của học sinh...
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-6 py-14 text-center">
          <Filter className="mx-auto h-7 w-7 text-ink-disabled" />
          <p className="mt-2 text-sm font-medium text-ink-primary">
            Không có bài nộp ảnh nào khớp bộ lọc hiện tại
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Thử đổi bộ lọc sang &quot;Tất cả&quot; hoặc chọn lớp/bài học khác.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
          {/* LEFT QUEUE (5 cols) */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white lg:col-span-5">
            <div className="flex items-center justify-between border-b border-slate-200 bg-canvas/70 px-4 py-2.5 text-xs font-medium text-ink-secondary">
              <span>Danh sách bài nộp ({items.length})</span>
              <span className="text-[11px] text-ink-muted">
                Ưu tiên bài cần rà soát
              </span>
            </div>

            <ul className="max-h-[72vh] divide-y divide-slate-200 overflow-y-auto">
              {items.map((item) => {
                const isSelected = item.answerId === selectedItem?.answerId;
                const isOverridden = item.gradingStatus === "teacher_overridden";
                return (
                  <li key={item.answerId}>
                    <button
                      type="button"
                      onClick={() => setSelectedAnswerId(item.answerId)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors",
                        isSelected
                          ? "bg-primary-soft/60"
                          : "bg-white hover:bg-slate-50"
                      )}
                    >
                      {/* Thumbnail */}
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        {item.imageUrls[0] ? (
                          <>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={item.imageUrls[0]}
                              alt={`Ảnh bài ${item.studentName}`}
                              className="h-full w-full object-cover"
                            />
                            {item.imageUrls.length > 1 && (
                              <span className="absolute bottom-1 right-1 rounded bg-ink-primary/80 px-1 py-0.2 font-mono text-[10px] font-semibold text-white">
                                +{item.imageUrls.length - 1}
                              </span>
                            )}
                          </>
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-ink-disabled">
                            <FileImage className="h-5 w-5" />
                          </div>
                        )}
                      </div>

                      {/* Info */}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-ink-primary">
                            {item.studentName}
                          </p>
                          <span className="shrink-0 font-mono text-xs font-bold tabular-nums text-ink-primary">
                            {item.effectiveScore}/{item.maxPoints}đ
                          </span>
                        </div>

                        <p className="mt-0.5 truncate text-xs text-ink-secondary">
                          Lớp {item.className} · Bài {item.lessonNumber} (Câu{" "}
                          {item.questionNumber}) · Lần {item.attemptNumber}
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1">
                            {item.needsTeacherReview && (
                              <Badge variant="warning" className="py-0 text-[10px]">
                                Cần rà soát
                              </Badge>
                            )}
                            {isOverridden ? (
                              <Badge variant="success" className="py-0 text-[10px]">
                                GV đã chấm lại (AI: {item.aiScore}đ)
                              </Badge>
                            ) : (
                              <Badge variant="default" className="py-0 text-[10px]">
                                AI chấm: {item.aiScore}đ
                              </Badge>
                            )}
                          </div>
                          <span className="font-mono text-[10px] text-ink-muted">
                            {formatDateTime(item.submittedAt)}
                          </span>
                        </div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* RIGHT INSPECTOR & REGRADE PANEL (7 cols) */}
          {selectedItem && (
            <div className="space-y-4 lg:sticky lg:top-6 lg:col-span-7">
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                {/* Top Action Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-canvas/70 px-4 py-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-sm font-bold text-ink-primary sm:text-base">
                        {selectedItem.studentName}
                      </h2>
                      <Badge variant="primary" className="py-0 text-[11px]">
                        Lớp {selectedItem.className}
                      </Badge>
                      <Badge variant="default" className="py-0 text-[11px]">
                        Bài {selectedItem.lessonNumber} · Câu{" "}
                        {selectedItem.questionNumber} · Lần{" "}
                        {selectedItem.attemptNumber}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-muted">
                      Nộp lúc {formatDateTime(selectedItem.submittedAt)} · Tổng điểm lần {selectedItem.attemptNumber}:{" "}
                      <strong className="font-mono text-ink-primary">
                        {selectedItem.attemptTotalScore}/{selectedItem.sessionMaxScore}đ
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/teacher/students/${selectedItem.studentId}?tab=submissions`}
                      className="inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-ink-primary transition-colors hover:border-slate-300 hover:bg-slate-50"
                    >
                      Hồ sơ HS
                    </Link>
                    <button
                      type="button"
                      disabled={selectedIndex <= 0}
                      onClick={() => {
                        if (selectedIndex > 0) {
                          setSelectedAnswerId(items[selectedIndex - 1].answerId);
                        }
                      }}
                      title="Bài trước"
                      aria-label="Bài trước"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={selectedIndex >= items.length - 1}
                      onClick={() => {
                        if (selectedIndex < items.length - 1) {
                          setSelectedAnswerId(items[selectedIndex + 1].answerId);
                        }
                      }}
                      title="Bài tiếp theo"
                      aria-label="Bài tiếp theo"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="space-y-4 p-4 sm:p-5">
                  {/* Photo Viewer */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-ink-secondary">
                        Ảnh bài làm của học sinh ({selectedItem.imageUrls.length} ảnh)
                      </span>

                      {activePhotoUrl && (
                        <div className="flex flex-wrap items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setZoom((z) => Math.max(0.75, Math.round((z - 0.25) * 100) / 100))
                            }
                            title="Thu nhỏ"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50"
                          >
                            <ZoomOut className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-[40px] text-center font-mono text-[11px] text-ink-muted">
                            {Math.round(zoom * 100)}%
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setZoom((z) => Math.min(3, Math.round((z + 0.25) * 100) / 100))
                            }
                            title="Phóng to"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50"
                          >
                            <ZoomIn className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setRotation((r) => (r + 90) % 360)}
                            title="Xoay ảnh 90°"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-ink-secondary hover:bg-slate-50"
                          >
                            <RotateCw className="h-3.5 w-3.5" />
                            Xoay
                          </button>
                          <button
                            type="button"
                            onClick={() => setLightboxUrl(activePhotoUrl)}
                            title="Xem toàn màn hình"
                            className="inline-flex h-7 items-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-[11px] font-medium text-ink-secondary hover:bg-slate-50"
                          >
                            <Maximize2 className="h-3.5 w-3.5" />
                            Phóng lớn
                          </button>
                          <a
                            href={activePhotoUrl}
                            target="_blank"
                            rel="noreferrer"
                            title="Mở ảnh gốc ở tab mới"
                            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      )}
                    </div>

                    {activePhotoUrl ? (
                      <>
                        <div className="flex max-h-[420px] min-h-[240px] items-center justify-center overflow-auto rounded-xl border border-slate-200 bg-slate-50 p-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={activePhotoUrl}
                            alt={`Bài làm của ${selectedItem.studentName}`}
                            onClick={() => setLightboxUrl(activePhotoUrl)}
                            style={{
                              transform: `scale(${zoom}) rotate(${rotation}deg)`,
                              transformOrigin: "center center",
                            }}
                            className="max-h-[380px] max-w-full cursor-zoom-in rounded-lg object-contain transition-transform duration-150"
                          />
                        </div>

                        {selectedItem.imageUrls.length > 1 && (
                          <div className="flex gap-2 overflow-x-auto pt-1">
                            {selectedItem.imageUrls.map((url, idx) => (
                              <button
                                key={url}
                                type="button"
                                onClick={() => {
                                  setActiveImageIdx(idx);
                                  setZoom(1);
                                  setRotation(0);
                                }}
                                className={cn(
                                  "relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 transition-all",
                                  idx === activeImageIdx
                                    ? "border-primary"
                                    : "border-slate-200 opacity-75 hover:opacity-100"
                                )}
                              >
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={url}
                                  alt={`Ảnh ${idx + 1}`}
                                  className="h-full w-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-ink-muted">
                        Học sinh chưa đính kèm file ảnh ở lần nộp này.
                      </div>
                    )}
                  </div>

                  {/* Problem Prompt & Reference Solution */}
                  <div className="rounded-xl border border-slate-200 bg-canvas/60 p-3.5 text-xs">
                    <p className="font-semibold text-ink-primary">
                      Đề bài Câu {selectedItem.questionNumber} ({selectedItem.maxPoints}đ):
                    </p>
                    <p className="mt-1 text-ink-primary">
                      <MathText text={selectedItem.promptEn} />
                    </p>
                    {selectedItem.promptVi && (
                      <p className="mt-0.5 text-ink-secondary">
                        <MathText text={selectedItem.promptVi} />
                      </p>
                    )}
                    {selectedItem.referenceSolutionVi && (
                      <div className="mt-2 border-t border-slate-200 pt-2 text-status-info-text">
                        <span className="font-semibold">Đáp án chuẩn: </span>
                        <MathText text={selectedItem.referenceSolutionVi} />
                      </div>
                    )}
                  </div>

                  {/* AI Grading Breakdown */}
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-ink-primary">
                        <Sparkles className="h-3.5 w-3.5 text-primary" />
                        Kết quả AI Vision đã chấm: {selectedItem.aiScore}/{selectedItem.maxPoints}đ
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {typeof selectedItem.aiGradingDetails?.confidence === "number" && (
                          <Badge variant="default" className="py-0 text-[10px]">
                            Độ tin cậy: {Math.round(selectedItem.aiGradingDetails.confidence * 100)}%
                          </Badge>
                        )}
                        {selectedItem.aiGradingDetails?.english_bonus_awarded && (
                          <Badge variant="teal" className="py-0 text-[10px]">
                            +{selectedItem.aiGradingDetails.english_bonus_points ?? 0.25}đ Tiếng Anh
                          </Badge>
                        )}
                        {selectedItem.aiGradingDetails?.detected_language && (
                          <Badge variant="default" className="py-0 font-mono text-[10px] uppercase">
                            {selectedItem.aiGradingDetails.detected_language}
                          </Badge>
                        )}
                      </div>
                    </div>

                    {selectedItem.aiGradingDetails?.extracted_final_answer && (
                      <p className="mt-2 text-ink-secondary">
                        <strong className="text-ink-primary">Đáp số AI đọc được:</strong>{" "}
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-ink-primary">
                          {selectedItem.aiGradingDetails.extracted_final_answer}
                        </span>
                      </p>
                    )}

                    {selectedItem.aiGradingDetails?.transcribed_work && (
                      <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px] text-ink-secondary">
                        <span className="font-semibold text-ink-primary">
                          AI đọc chữ viết tay:{" "}
                        </span>
                        {selectedItem.aiGradingDetails.transcribed_work}
                      </div>
                    )}

                    {(selectedItem.aiGradingDetails?.feedback_final_vi ||
                      selectedItem.aiFeedbackVi) && (
                      <p className="mt-2 leading-relaxed text-ink-secondary">
                        <strong className="text-ink-primary">Nhận xét AI:</strong>{" "}
                        {selectedItem.aiGradingDetails?.feedback_final_vi ??
                          selectedItem.aiFeedbackVi}
                      </p>
                    )}
                  </div>

                  {/* Teacher Regrade / Override Form */}
                  <form
                    onSubmit={handleSaveOverride}
                    className="space-y-3 rounded-xl border border-primary/30 bg-primary-soft/30 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-ink-primary">
                        Chấm lại điểm (Quyền Giáo viên ghi đè AI)
                      </span>
                      {selectedItem.gradingStatus === "teacher_overridden" && (
                        <Badge variant="success" className="py-0 text-[10px]">
                          <Check className="h-3 w-3" />
                          Đã chấm lại: {selectedItem.teacherOverrideScore}đ
                        </Badge>
                      )}
                    </div>

                    {/* Quick score presets */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="mr-1 text-[11px] text-ink-muted">
                        Chọn nhanh:
                      </span>
                      {[
                        { label: "0đ", val: 0 },
                        {
                          label: `50% (${Math.round(selectedItem.maxPoints * 50) / 100}đ)`,
                          val: Math.round(selectedItem.maxPoints * 50) / 100,
                        },
                        {
                          label: `Trọn điểm (${selectedItem.maxPoints}đ)`,
                          val: selectedItem.maxPoints,
                        },
                        {
                          label: `+0.25đ TA (${Math.round((selectedItem.maxPoints + 0.25) * 100) / 100}đ)`,
                          val: Math.round((selectedItem.maxPoints + 0.25) * 100) / 100,
                        },
                      ].map((preset) => (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => setScoreDraft(String(preset.val))}
                          className={cn(
                            "rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors",
                            Number(scoreDraft) === preset.val
                              ? "border-primary bg-primary text-white"
                              : "border-slate-200 bg-white text-ink-secondary hover:border-primary/40 hover:text-primary"
                          )}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
                      <div className="sm:col-span-4">
                        <label
                          htmlFor="teacher-regrade-score"
                          className="mb-1 block text-[11px] font-medium text-ink-secondary"
                        >
                          Điểm chính thức (0 –{" "}
                          {Math.round((selectedItem.maxPoints + 0.25) * 100) / 100}đ)
                        </label>
                        <input
                          id="teacher-regrade-score"
                          type="number"
                          step="0.25"
                          min={0}
                          max={Math.round((selectedItem.maxPoints + 0.25) * 100) / 100}
                          value={scoreDraft}
                          onChange={(e) => setScoreDraft(e.target.value)}
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 font-mono text-sm font-semibold text-ink-primary focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-8">
                        <label
                          htmlFor="teacher-regrade-comment"
                          className="mb-1 block text-[11px] font-medium text-ink-secondary"
                        >
                          Lời phê / Lý do sửa điểm (hiển thị cho học sinh)
                        </label>
                        <input
                          id="teacher-regrade-comment"
                          type="text"
                          value={commentDraft}
                          onChange={(e) => setCommentDraft(e.target.value)}
                          placeholder="VD: Bài giải đúng đáp số, AI đọc nhầm nét chữ viết tay."
                          className="h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-ink-primary focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>

                    {notice && (
                      <div
                        className={cn(
                          "rounded-lg border px-3 py-2 text-xs font-medium",
                          notice.type === "success"
                            ? "border-status-success-border bg-status-success-bg text-status-success-text"
                            : "border-status-error-border bg-status-error-bg text-status-error-text"
                        )}
                      >
                        {notice.text}
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <Button
                        type="submit"
                        size="sm"
                        disabled={saving || approving || regradingAi}
                        className="rounded-lg"
                      >
                        {saving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Save className="h-3.5 w-3.5" />
                        )}
                        Lưu điểm chấm lại
                      </Button>

                      {selectedItem.imageUrls.length > 0 && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={saving || approving || regradingAi}
                          onClick={() => void handleRegradeWithAi()}
                          className="rounded-lg border-blue-200 bg-blue-50 text-[#1D4ED8] hover:bg-blue-100"
                        >
                          {regradingAi ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          Chấm lại bằng AI
                        </Button>
                      )}

                      {selectedItem.needsTeacherReview && (
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={saving || approving || regradingAi}
                          onClick={() => void handleApproveAi()}
                          className="rounded-lg bg-white"
                        >
                          {approving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" />
                          )}
                          Xác nhận AI chấm đúng ({selectedItem.aiScore}đ)
                        </Button>
                      )}
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/85 p-4"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh bài làm toàn màn hình"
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
            style={{ transform: `rotate(${rotation}deg)` }}
            className="max-h-[90vh] max-w-[92vw] rounded-xl bg-white object-contain"
          />
        </div>
      )}
    </div>
  );
}
