"use client";

import * as React from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  Lock,
  Play,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { MultipleChoicePart } from "./MultipleChoicePart";
import { TrueFalsePart } from "./TrueFalsePart";
import { ShortAnswerPart } from "./ShortAnswerPart";
import { WrittenUploadPart } from "./WrittenUploadPart";
import type {
  DraftAnswerState,
  ExerciseQuestionClient,
  GradedAnswerRecord,
  UploadedImageItem,
} from "./types";
import type { ExercisePayload } from "@/lib/exercises/load-unit-exercise";

type ExerciseApiResponse = ExercisePayload;

interface ExerciseWorkspaceProps {
  unitId: number;
  initialData?: ExercisePayload | null;
  onFocusModeChange?: (active: boolean) => void;
}

function formatTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function ExerciseWorkspace({
  unitId,
  initialData = null,
  onFocusModeChange,
}: ExerciseWorkspaceProps) {
  const [loading, setLoading] = React.useState(!initialData);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [data, setData] = React.useState<ExerciseApiResponse | null>(initialData);
  const [drafts, setDrafts] = React.useState<Record<string, DraftAnswerState>>(
    {}
  );
  const [elapsedSeconds, setElapsedSeconds] = React.useState(
    initialData?.session?.total_duration_seconds ?? 0
  );
  const [timerAnchorMs, setTimerAnchorMs] = React.useState<number | null>(null);
  const [baseDurationSeconds, setBaseDurationSeconds] = React.useState(
    initialData?.session?.total_duration_seconds ?? 0
  );
  const [isFocusing, setIsFocusing] = React.useState(false);
  const [startingFocus, setStartingFocus] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const getDraftKey = React.useCallback(
    (attemptsUsedVal: number) => `math9_ex_draft_v2_u${unitId}_a${attemptsUsedVal + 1}`,
    [unitId]
  );

  const getTimerKey = React.useCallback(
    (attemptsUsedVal: number) => `math9_ex_start_u${unitId}_a${attemptsUsedVal + 1}`,
    [unitId]
  );

  const focusKey = `math9_ex_focus_u${unitId}`;

  // Notify parent LessonWorkspace whenever Focus Mode toggles
  React.useEffect(() => {
    onFocusModeChange?.(isFocusing);
  }, [isFocusing, onFocusModeChange]);

  // Warn browser before closing tab while in active Focus Mode
  React.useEffect(() => {
    if (!isFocusing) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isFocusing]);

  const hydrateFromPayload = React.useCallback(
    (payload: ExerciseApiResponse) => {
      setData(payload);

      const currentAttemptsUsed = payload.session?.attempts_used ?? 0;
      const isPayloadLocked = Boolean(payload.session?.is_locked);

      const wasFocusing =
        !isPayloadLocked &&
        typeof window !== "undefined" &&
        window.sessionStorage.getItem(focusKey) ===
          String(currentAttemptsUsed + 1);

      const resumeActiveAttempt =
        !isPayloadLocked &&
        (wasFocusing || (payload.session !== null && currentAttemptsUsed === 0));

      // Clean up any legacy pre-v2 draft key that could still hold Attempt 1 selections
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(`math9_ex_draft_u${unitId}_a1`);
        window.sessionStorage.removeItem(`math9_ex_draft_u${unitId}_a2`);
      }

      // Hydrate drafts:
      // - ONLY hydrate server submitted answers once session is permanently locked (after Attempt 2) for final review.
      // - Never carry over or pre-fill Attempt 1 selections into Attempt 1 review or Attempt 2!
      const initialDrafts: Record<string, DraftAnswerState> = {};
      if (isPayloadLocked) {
        for (const [qid, rec] of Object.entries(
          payload.answersByQuestionId ?? {}
        )) {
          initialDrafts[qid] = {
            selected_key: rec.submitted_payload?.selected_key,
            sub_answers: rec.submitted_payload?.sub_answers
              ? { ...rec.submitted_payload.sub_answers }
              : undefined,
            raw_text: rec.submitted_payload?.raw_text,
            images: rec.image_previews ?? [],
          };
        }
      }

      if (!isPayloadLocked && resumeActiveAttempt && typeof window !== "undefined") {
        try {
          const savedRaw = window.sessionStorage.getItem(
            getDraftKey(currentAttemptsUsed)
          );
          if (savedRaw) {
            const savedDrafts = JSON.parse(savedRaw) as Record<
              string,
              DraftAnswerState
            >;
            for (const [qid, d] of Object.entries(savedDrafts)) {
              initialDrafts[qid] = {
                ...initialDrafts[qid],
                ...d,
              };
            }
          }
        } catch {
          // Ignore malformed sessionStorage draft
        }
      }
      setDrafts(initialDrafts);

      // Restore Focus Mode state cleanly
      if (isPayloadLocked) {
        setIsFocusing(false);
        setTimerAnchorMs(null);
        setBaseDurationSeconds(payload.session?.total_duration_seconds ?? 0);
        setElapsedSeconds(payload.session?.total_duration_seconds ?? 0);
        if (typeof window !== "undefined") {
          window.sessionStorage.removeItem(focusKey);
        }
      } else {
        if (resumeActiveAttempt) {
          const baseSec =
            currentAttemptsUsed === 1
              ? payload.session?.total_duration_seconds ?? 0
              : 0;
          let anchor =
            currentAttemptsUsed === 0 && payload.session?.started_at
              ? new Date(payload.session.started_at).getTime()
              : Date.now();

          if (typeof window !== "undefined") {
            const storedAnchor = Number(
              window.sessionStorage.getItem(getTimerKey(currentAttemptsUsed))
            );
            if (Number.isFinite(storedAnchor) && storedAnchor > 0) {
              anchor =
                currentAttemptsUsed === 0
                  ? Math.min(anchor, storedAnchor)
                  : storedAnchor;
            } else {
              window.sessionStorage.setItem(
                getTimerKey(currentAttemptsUsed),
                String(anchor)
              );
            }
            window.sessionStorage.setItem(
              focusKey,
              String(currentAttemptsUsed + 1)
            );
          }

          setBaseDurationSeconds(baseSec);
          setTimerAnchorMs(anchor);
          setElapsedSeconds(
            baseSec + Math.max(0, Math.floor((Date.now() - anchor) / 1000))
          );
          setIsFocusing(true);
        } else {
          setIsFocusing(false);
          setTimerAnchorMs(null);
          const pausedSec = payload.session?.total_duration_seconds ?? 0;
          setBaseDurationSeconds(pausedSec);
          setElapsedSeconds(pausedSec);
        }
      }
      setLoading(false);
    },
    [getDraftKey, getTimerKey, focusKey]
  );

  const loadExercise = React.useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch(`/api/student/exercises/${unitId}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Không thể tải đề bài.");
      }

      hydrateFromPayload(json as ExerciseApiResponse);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Lỗi tải dữ liệu.");
      setLoading(false);
    }
  }, [unitId, hydrateFromPayload]);

  // Optimistic instant start (0ms UI unlock) + background session creation on server
  const handleStartFocusAttempt = async () => {
    if (!data || isLocked || startingFocus) return;
    setStartingFocus(true);

    const currentAttemptsUsed = data.session?.attempts_used ?? 0;
    const optimisticAnchor = Date.now();
    const baseSec =
      currentAttemptsUsed === 1
        ? data.session?.total_duration_seconds ?? 0
        : 0;

    if (typeof window !== "undefined") {
      if (currentAttemptsUsed === 1) {
        // Attempt 2 starts completely fresh from scratch — wipe any stale draft
        window.sessionStorage.removeItem(getDraftKey(1));
      }
      window.sessionStorage.setItem(
        getTimerKey(currentAttemptsUsed),
        String(optimisticAnchor)
      );
      window.sessionStorage.setItem(
        focusKey,
        String(currentAttemptsUsed + 1)
      );
    }

    if (currentAttemptsUsed === 1) {
      setDrafts({});
    }

    setBaseDurationSeconds(baseSec);
    setTimerAnchorMs(optimisticAnchor);
    setElapsedSeconds(baseSec);
    setIsFocusing(true);
    setStartingFocus(false);

    if (!data.session) {
      void fetch("/api/student/exercises/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ unitId }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((startJson) => {
          if (startJson?.session?.started_at) {
            const serverAnchor = new Date(startJson.session.started_at).getTime();
            if (Number.isFinite(serverAnchor) && serverAnchor < optimisticAnchor) {
              setTimerAnchorMs(serverAnchor);
              if (typeof window !== "undefined") {
                window.sessionStorage.setItem(
                  getTimerKey(currentAttemptsUsed),
                  String(serverAnchor)
                );
              }
            }
          }
        })
        .catch(() => {
          // Safe: /submit also auto-creates session if missing
        });
    }
  };

  // Hydrate instantly from SSR initialData (0ms tab switch!); only fetch API if missing
  const hydratedInitialRef = React.useRef(false);
  React.useEffect(() => {
    if (initialData && !hydratedInitialRef.current) {
      hydratedInitialRef.current = true;
      hydrateFromPayload(initialData);
      return;
    }
    if (!initialData) {
      void loadExercise();
    }
  }, [initialData, hydrateFromPayload, loadExercise]);

  const isLocked = Boolean(data?.session?.is_locked);
  const attemptsUsed = data?.session?.attempts_used ?? 0;

  // Compute real-time elapsed seconds from timestamp anchor ONLY while actively focusing
  React.useEffect(() => {
    if (loading || isLocked || !isFocusing || timerAnchorMs === null) return;
    const tick = () => {
      const currentLeg = Math.max(
        0,
        Math.floor((Date.now() - timerAnchorMs) / 1000)
      );
      setElapsedSeconds(baseDurationSeconds + currentLeg);
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [loading, isLocked, isFocusing, timerAnchorMs, baseDurationSeconds]);

  // Persist unsaved drafts to sessionStorage so F5 or navigation keeps student answers
  React.useEffect(() => {
    if (loading || isLocked || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(
        getDraftKey(attemptsUsed),
        JSON.stringify(drafts)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [drafts, loading, isLocked, attemptsUsed, getDraftKey]);

  const handleSelectMcq = (questionId: string, optionKey: string) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], selected_key: optionKey },
    }));
  };

  const handleSelectTrueFalse = (
    questionId: string,
    subKey: string,
    value: boolean
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: {
        ...prev[questionId],
        sub_answers: {
          ...(prev[questionId]?.sub_answers ?? {}),
          [subKey]: value,
        },
      },
    }));
  };

  const handleChangeShortAnswer = (questionId: string, value: string) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], raw_text: value },
    }));
  };

  const handleUpdateWrittenImages = (
    questionId: string,
    images: UploadedImageItem[]
  ) => {
    setDrafts((prev) => ({
      ...prev,
      [questionId]: { ...prev[questionId], images },
    }));
  };

  const questions = data?.questions ?? [];
  const graded = data?.answersByQuestionId ?? {};

  const mcqQuestions = questions.filter((q) => q.part_number === 1);
  const tfQuestions = questions.filter((q) => q.part_number === 2);
  const saQuestions = questions.filter((q) => q.part_number === 3);
  const writtenQuestions = questions.filter((q) => q.part_number === 4);

  const objectiveUnlocked = isLocked || Boolean(data?.objectiveAllCorrect);

  const answeredCount = React.useMemo(() => {
    return questions.filter((q) => {
      if (objectiveUnlocked && q.question_type !== "written") return true;
      const d = drafts[q.id];
      if (!d) return false;
      if (q.question_type === "mcq") return Boolean(d.selected_key);
      if (q.question_type === "true_false") {
        const expectedLen = q.question_payload.sub_items?.length ?? 4;
        return Object.keys(d.sub_answers ?? {}).length >= expectedLen;
      }
      if (q.question_type === "short_answer")
        return Boolean(d.raw_text?.trim());
      if (q.question_type === "written") return (d.images?.length ?? 0) > 0;
      return false;
    }).length;
  }, [questions, drafts, objectiveUnlocked]);

  const handleSubmit = async () => {
    if (isLocked || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      const serializedAnswers: Record<
        string,
        {
          selected_key?: string;
          sub_answers?: Record<string, boolean>;
          raw_text?: string;
          image_paths?: string[];
        }
      > = {};

      for (const q of questions) {
        const d = drafts[q.id] ?? {};
        serializedAnswers[q.id] = {
          selected_key: d.selected_key,
          sub_answers: d.sub_answers,
          raw_text: d.raw_text,
          image_paths: (d.images ?? []).map((img) => img.path),
        };
      }

      const currentLegSeconds =
        timerAnchorMs !== null
          ? Math.max(1, Math.floor((Date.now() - timerAnchorMs) / 1000))
          : elapsedSeconds;

      const res = await fetch("/api/student/exercises/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          unitId,
          elapsedSeconds: currentLegSeconds,
          answers: serializedAnswers,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error ?? "Không thể nộp bài lúc này.");
      }

      // Clear draft, timer, and Focus Mode lock for the completed attempt
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(getDraftKey(attemptsUsed));
        window.sessionStorage.removeItem(getTimerKey(attemptsUsed));
        window.sessionStorage.removeItem(focusKey);
      }
      setIsFocusing(false);

      // Reload fresh state from server (unlocks solutions if Attempt 2 or 100%)
      await loadExercise();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Đã xảy ra lỗi khi chấm bài."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Card className="mx-auto flex max-w-3xl items-center justify-center gap-2.5 p-10 text-sm text-ink-secondary">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Đang tải đề bài tập...
      </Card>
    );
  }

  if (loadError) {
    return (
      <Card className="mx-auto max-w-3xl border-status-error-border bg-status-error-bg p-6 text-sm text-status-error-text">
        <p className="font-medium">{loadError}</p>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="mt-3"
          onClick={() => void loadExercise()}
        >
          Thử tải lại
        </Button>
      </Card>
    );
  }

  const nextAttemptLabel = isLocked
    ? `Đã hoàn thành (${attemptsUsed}/2)`
    : attemptsUsed === 0
      ? "Lần làm: 1/2"
      : "Lần làm cuối: 2/2";

  // Pre-Attempt 1 Start Gate (lets student switch back to Theory/Vocab before committing to Focus Mode)
  if (!isLocked && attemptsUsed === 0 && !isFocusing) {
    return (
      <Card className="mx-auto max-w-2xl rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl border border-primary/20 bg-primary-soft text-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <Badge variant="primary" className="mb-2">
            Chế độ Tập trung làm bài · Tối đa 2 lượt
          </Badge>
          <h2 className="text-xl font-semibold text-ink-primary">
            Sẵn sàng bắt đầu làm bài tập?
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
            Đề gồm <strong className="font-mono">{questions.length} câu hỏi</strong> (Trắc nghiệm, Đúng – Sai 4 ý, Trả lời ngắn và Tự luận nộp ảnh chấm AI).
          </p>

          <div className="mt-5 w-full rounded-xl border border-status-warning-border bg-status-warning-bg p-4 text-left text-xs leading-relaxed text-status-warning-text">
            <p className="flex items-center gap-1.5 font-semibold">
              <Lock className="h-3.5 w-3.5" />
              Lưu ý trước khi bấm Bắt đầu:
            </p>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>
                Khi đã vào làm bài, hệ thống sẽ <strong>khóa các tab Từ vựng, Lý thuyết, Game và nút rời trang</strong> để em tập trung tối đa — chỉ mở lại sau khi bấm <strong>Nộp bài</strong>.
              </li>
              <li>
                Nếu làm đúng hết phần <strong>Trắc nghiệm (Phần I–III)</strong> ngay ở Lần 1, hệ thống sẽ <strong>mở đáp án và lời giải luôn</strong>; nếu còn câu chưa đúng, Lần 1 chỉ báo Đúng/Sai để em luyện lại ở <strong>Lần 2</strong>.
              </li>
            </ul>
          </div>

          <Button
            type="button"
            size="lg"
            className="mt-6 w-full sm:w-auto sm:px-8"
            disabled={startingFocus}
            onClick={() => void handleStartFocusAttempt()}
          >
            {startingFocus ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang khởi tạo phiên làm bài...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Bắt đầu làm bài (Lần 1)
              </>
            )}
          </Button>
        </div>
      </Card>
    );
  }

  // Inputs are interactive ONLY when in Focus Mode
  const inputsReadOnly = isLocked || !isFocusing;
  // When student starts Attempt 2 after having wrong objective answers, show a 100% clean blank sheet.
  // If student already got 100% of objective (Parts I-III) right on Attempt 1, keep Parts I-III unlocked with answers & locked from editing!
  const isFreshAttempt2 = attemptsUsed === 1 && !isLocked && isFocusing;
  const objectiveGraded = isFreshAttempt2 && !objectiveUnlocked ? {} : graded;
  const objectiveAttemptsUsed =
    isFreshAttempt2 && !objectiveUnlocked ? 0 : attemptsUsed;
  const writtenGraded = isFreshAttempt2 ? {} : graded;
  const writtenAttemptsUsed = isFreshAttempt2 ? 0 : attemptsUsed;

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-16">
      {/* Sticky Status & Timer Bar (Aligned cleanly under contained Lesson Topbar) */}
      <div className="sticky top-[74px] z-20 rounded-xl border border-line bg-surface px-3 py-2.5 shadow-card sm:px-4 sm:py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5">
            <Badge
              variant={
                isLocked
                  ? "success"
                  : attemptsUsed === 1
                    ? "warning"
                    : "primary"
              }
            >
              {nextAttemptLabel}
            </Badge>

            {isFocusing && (
              <Badge variant="warning" className="gap-1">
                <Lock className="h-3 w-3" />
                <span className="hidden sm:inline">Đang tập trung</span>
              </Badge>
            )}

            <span className="inline-flex items-center gap-1 rounded-lg border border-line bg-surface-subtle px-2 py-1 font-mono text-xs font-medium tabular-nums text-ink-primary sm:gap-1.5 sm:px-2.5">
              <Clock className="h-3.5 w-3.5 text-primary" />
              {formatTimer(elapsedSeconds)}
            </span>

            <span className="font-mono text-xs tabular-nums text-ink-muted">
              {answeredCount}/{questions.length} câu
            </span>
          </div>

          {!isLocked && isFocusing && (
            <Button
              type="button"
              size="sm"
              className="w-full sm:w-auto"
              disabled={submitting}
              onClick={() => void handleSubmit()}
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Đang chấm bài &amp; AI đọc ảnh...
                </>
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  {attemptsUsed === 0 ? "Nộp bài (Lần 1)" : "Nộp bài cuối (Lần 2)"}
                </>
              )}
            </Button>
          )}

          {!isLocked && !isFocusing && attemptsUsed === 1 && (
            <Button
              type="button"
              size="sm"
              className="w-full sm:w-auto"
              disabled={startingFocus}
              onClick={() => void handleStartFocusAttempt()}
            >
              <Play className="h-3.5 w-3.5" />
              {objectiveUnlocked
                ? "Nộp / Sửa Tự luận (Lần 2)"
                : "Luyện lại Lần 2"}
            </Button>
          )}
        </div>
      </div>

      {/* Attempt 1 Result Summary: Shown ONLY right after Attempt 1 (hidden once student starts Attempt 2) */}
      {attemptsUsed === 1 && !isLocked && !isFocusing && data?.session && (
        <div
          className={cn(
            "space-y-3 rounded-2xl border p-4 text-sm",
            objectiveUnlocked
              ? "border-status-success-border bg-status-success-bg text-status-success-text"
              : "border-status-warning-border bg-status-warning-bg text-status-warning-text"
          )}
        >
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              {objectiveUnlocked ? (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              ) : (
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              )}
              <div className="space-y-1">
                {objectiveUnlocked ? (
                  <>
                    <p className="font-semibold">
                      Xuất sắc! Em đã làm đúng hết phần Trắc nghiệm (
                      {questions.filter((q) => q.question_type !== "written").length}/
                      {questions.filter((q) => q.question_type !== "written").length} câu) — Đáp án và lời giải đã mở ngay bên dưới!
                    </p>
                    <p className="text-xs leading-relaxed">
                      Kết quả đúng 100% phần Trắc nghiệm (Phần I–III) của em đã được giữ nguyên. Em vẫn còn Lượt 2 nếu muốn nộp hoặc cải thiện phần Tự luận (Phần IV).
                    </p>
                  </>
                ) : (
                  <>
                    <p className="font-semibold">
                      Kết quả Lần 1: Đúng{" "}
                      {questions.filter((q) => graded[q.id]?.is_correct === true).length}/
                      {questions.length} câu · Sai{" "}
                      {questions.filter((q) => graded[q.id]?.is_correct !== true).length} câu
                    </p>
                    <p className="text-xs leading-relaxed">
                      Lần 1 chỉ thông báo câu nào Đúng, câu nào Sai (chưa mở đáp án). Em có thể ôn lại Lý thuyết rồi bấm “Luyện lại Lần 2” để làm lại từ đầu; xong Lần 2 hệ thống sẽ mở đáp án chính xác.
                    </p>
                  </>
                )}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              className="w-full shrink-0 sm:w-auto"
              disabled={startingFocus}
              onClick={() => void handleStartFocusAttempt()}
            >
              <Play className="h-3.5 w-3.5" />
              {objectiveUnlocked ? "Nộp / Sửa Tự luận (Lần 2)" : "Luyện lại Lần 2"}
            </Button>
          </div>

          {/* Per-question Right / Wrong Quick Jump Chips */}
          <div
            className={cn(
              "flex flex-wrap items-center gap-1.5 border-t pt-2.5",
              objectiveUnlocked
                ? "border-status-success-border/70"
                : "border-status-warning-border/70"
            )}
          >
            {questions.map((q) => {
              const isRight = graded[q.id]?.is_correct === true;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => {
                    document
                      .getElementById(`ex-q-${q.id}`)
                      ?.scrollIntoView({ behavior: "smooth", block: "center" });
                  }}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-opacity hover:opacity-85",
                    isRight
                      ? "border-status-success-border bg-status-success-bg text-status-success-text"
                      : "border-status-error-border bg-status-error-bg text-status-error-text"
                  )}
                >
                  {isRight ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  Câu {q.question_number}: {isRight ? "Đúng" : "Sai"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Final Locked Score Summary after Attempt 2 (or 100%) */}
      {isLocked && data?.session && (
        <div className="space-y-3 rounded-2xl border border-status-info-border bg-status-info-bg p-5 text-status-info-text">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5" />
              <h2 className="text-base font-semibold">
                Đã hoàn thành bài tập ({attemptsUsed}/2 lượt)
              </h2>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums">
              {data.session.final_score ?? 0} / {data.session.max_score} đ
            </span>
          </div>

          {data.latestAttempt && (
            <div className="grid grid-cols-2 gap-2 pt-1 sm:grid-cols-4">
              <div className="rounded-xl bg-surface/80 px-3 py-2 text-xs">
                <span className="block text-ink-muted">I. Trắc nghiệm</span>
                <strong className="font-mono text-sm text-ink-primary">
                  {data.latestAttempt.score_mcq} đ
                </strong>
              </div>
              <div className="rounded-xl bg-surface/80 px-3 py-2 text-xs">
                <span className="block text-ink-muted">II. Đúng – Sai</span>
                <strong className="font-mono text-sm text-ink-primary">
                  {data.latestAttempt.score_true_false} đ
                </strong>
              </div>
              <div className="rounded-xl bg-surface/80 px-3 py-2 text-xs">
                <span className="block text-ink-muted">III. Trả lời ngắn</span>
                <strong className="font-mono text-sm text-ink-primary">
                  {data.latestAttempt.score_short_answer} đ
                </strong>
              </div>
              <div className="rounded-xl bg-surface/80 px-3 py-2 text-xs">
                <span className="block text-ink-muted">IV. Tự luận AI</span>
                <strong className="font-mono text-sm text-ink-primary">
                  {data.latestAttempt.score_written} đ
                </strong>
              </div>
            </div>
          )}

          <p className="flex items-center gap-1.5 text-xs">
            <Info className="h-3.5 w-3.5 shrink-0" />
            Bài làm đã được khóa cố định. Đáp án chuẩn và lời giải chi tiết đã mở bên dưới từng câu hỏi.
          </p>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="rounded-xl border border-status-error-border bg-status-error-bg px-4 py-3 text-xs text-status-error-text"
        >
          {submitError}
        </div>
      )}

      {/* 4 Parts of the Exercise */}
      <fieldset
        disabled={inputsReadOnly}
        className="space-y-6 disabled:opacity-95"
      >
        <MultipleChoicePart
          questions={mcqQuestions}
          drafts={drafts}
          graded={objectiveGraded}
          isSessionLocked={objectiveUnlocked}
          attemptsUsed={objectiveAttemptsUsed}
          onSelect={handleSelectMcq}
        />

        <TrueFalsePart
          questions={tfQuestions}
          drafts={drafts}
          graded={objectiveGraded}
          isSessionLocked={objectiveUnlocked}
          attemptsUsed={objectiveAttemptsUsed}
          onSelectSub={handleSelectTrueFalse}
        />

        <ShortAnswerPart
          questions={saQuestions}
          drafts={drafts}
          graded={objectiveGraded}
          isSessionLocked={objectiveUnlocked}
          attemptsUsed={objectiveAttemptsUsed}
          onChangeText={handleChangeShortAnswer}
        />

        <WrittenUploadPart
          unitId={unitId}
          questions={writtenQuestions}
          drafts={drafts}
          graded={writtenGraded}
          isSessionLocked={isLocked}
          attemptsUsed={writtenAttemptsUsed}
          onUpdateImages={handleUpdateWrittenImages}
        />
      </fieldset>

      {/* Bottom Submit Action */}
      {!isLocked && isFocusing && (
        <Card className="flex flex-col items-center justify-between gap-3 p-5 sm:flex-row">
          <div className="text-center sm:text-left">
            <p className="text-sm font-semibold text-ink-primary">
              {attemptsUsed === 0
                ? "Sẵn sàng nộp Lần 1?"
                : "Sẵn sàng nộp Lần 2 (Lượt cuối cùng)?"}
            </p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-xs text-ink-muted sm:justify-start">
              <Sparkles className="h-3.5 w-3.5 text-primary" />
              Phần I–III chấm ngay lập tức · Phần IV tự luận được AI Vision chấm theo đáp án đề gốc
            </p>
          </div>
          <Button
            type="button"
            size="lg"
            className="w-full sm:w-auto"
            disabled={submitting}
            onClick={() => void handleSubmit()}
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang chấm bài...
              </>
            ) : (
              <>
                <Send className="h-4 w-4" />
                {attemptsUsed === 0 ? "Nộp bài Lần 1" : "Nộp bài Lần 2 & Xem lời giải"}
              </>
            )}
          </Button>
        </Card>
      )}
    </div>
  );
}
