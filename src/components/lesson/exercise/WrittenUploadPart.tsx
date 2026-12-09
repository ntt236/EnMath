"use client";

import * as React from "react";
import {
  Camera,
  CheckCircle2,
  Expand,
  ImagePlus,
  Info,
  Loader2,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { MathText } from "@/components/math/MathText";
import { cn } from "@/lib/utils";
import type {
  DraftAnswerState,
  ExerciseQuestionClient,
  GradedAnswerRecord,
  UploadedImageItem,
} from "./types";

interface WrittenUploadPartProps {
  unitId: number;
  questions: ExerciseQuestionClient[];
  drafts: Record<string, DraftAnswerState>;
  graded: Record<string, GradedAnswerRecord>;
  isSessionLocked: boolean;
  attemptsUsed: number;
  onUpdateImages: (questionId: string, images: UploadedImageItem[]) => void;
}

export function WrittenUploadPart({
  unitId,
  questions,
  drafts,
  graded,
  isSessionLocked,
  attemptsUsed,
  onUpdateImages,
}: WrittenUploadPartProps) {
  const [uploadingQ, setUploadingQ] = React.useState<string | null>(null);
  const [uploadError, setUploadError] = React.useState<Record<string, string>>(
    {}
  );
  const [lightboxUrl, setLightboxUrl] = React.useState<string | null>(null);

  if (questions.length === 0) return null;

  const compressMobilePhoto = async (rawFile: File): Promise<{ blob: Blob; ext: string }> => {
    // Lazy-load imageCompression only when student actually picks/takes a photo
    const { default: imageCompression } = await import("browser-image-compression");

    // Primary path: compress to lightweight WebP (<450KB, max 1600px)
    try {
      const compressed = await imageCompression(rawFile, {
        maxSizeMB: 0.45,
        maxWidthOrHeight: 1600,
        useWebWorker: true,
        fileType: "image/webp",
      });
      return { blob: compressed, ext: "webp" };
    } catch {
      // Fallback for older iOS Safari WebP canvas limitations -> JPEG
      try {
        const compressedJpg = await imageCompression(rawFile, {
          maxSizeMB: 0.55,
          maxWidthOrHeight: 1600,
          useWebWorker: false,
          fileType: "image/jpeg",
        });
        return { blob: compressedJpg, ext: "jpg" };
      } catch {
        // Last resort: send original image if under 4.5MB
        if (rawFile.size <= 4.5 * 1024 * 1024) {
          return { blob: rawFile, ext: rawFile.name.split(".").pop() || "jpg" };
        }
        throw new Error(
          "Ảnh quá lớn hoặc định dạng không hỗ trợ. Em hãy chụp lại ảnh ở chế độ thường nhé."
        );
      }
    }
  };

  const handleFilePick = async (
    q: ExerciseQuestionClient,
    files: FileList | null,
    currentImages: UploadedImageItem[]
  ) => {
    if (!files || files.length === 0) return;

    const maxImages = q.question_payload.allow_max_images ?? 3;
    const remaining = maxImages - currentImages.length;
    if (remaining <= 0) {
      setUploadError((prev) => ({
        ...prev,
        [q.id]: `Tối đa ${maxImages} ảnh cho mỗi câu tự luận.`,
      }));
      return;
    }

    setUploadingQ(q.id);
    setUploadError((prev) => ({ ...prev, [q.id]: "" }));

    const nextImages = [...currentImages];

    try {
      const selected = Array.from(files).slice(0, remaining);
      for (const rawFile of selected) {
        const { blob, ext } = await compressMobilePhoto(rawFile);

        const form = new FormData();
        form.append("file", blob, `written_q${q.question_number}.${ext}`);
        form.append("unitId", String(unitId));
        form.append("questionNumber", String(q.question_number));

        const res = await fetch("/api/student/exercises/upload-written", {
          method: "POST",
          body: form,
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error ?? "Tải ảnh thất bại.");
        }

        nextImages.push({
          path: data.path,
          previewUrl: data.previewUrl,
        });
      }

      onUpdateImages(q.id, nextImages);
    } catch (err) {
      setUploadError((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : "Không thể tải ảnh lên.",
      }));
    } finally {
      setUploadingQ(null);
    }
  };

  const handleRemoveImage = (
    qId: string,
    currentImages: UploadedImageItem[],
    indexToRemove: number
  ) => {
    const updated = currentImages.filter((_, i) => i !== indexToRemove);
    onUpdateImages(qId, updated);
  };

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="text-base font-semibold text-ink-primary">
            IV. Tự luận · Written Problems (AI Chấm Ảnh)
          </h3>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
            Trình bày ra giấy bằng <strong>tiếng Việt hoặc tiếng Anh đều được</strong> (đúng đáp số đạt trọn điểm gốc · viết thêm câu tiếng Anh được <strong>+0.25đ thưởng</strong>)
          </p>
        </div>
        <Badge variant="primary" className="shrink-0">
          <Sparkles className="h-3 w-3" />
          AI Vision
        </Badge>
      </div>

      <div className="space-y-4">
        {questions.map((q) => {
          const prevGrade = graded[q.id];
          const isCorrectFromPrev =
            attemptsUsed >= 1 && prevGrade?.is_correct === true;
          const isNeedsFixAfterAtt1 =
            attemptsUsed === 1 &&
            !isSessionLocked &&
            prevGrade?.is_correct === false;
          // Do NOT lock correct answers after Attempt 1 — only lock once session is finalized
          const disabled = isSessionLocked;

          const images: UploadedImageItem[] = isSessionLocked
            ? prevGrade?.image_previews ?? []
            : drafts[q.id]?.images ?? [];
          const maxImages = q.question_payload.allow_max_images ?? 3;
          const isUploading = uploadingQ === q.id;
          const isFull = images.length >= maxImages;

          return (
            <Card
              key={q.id}
              id={`ex-q-${q.id}`}
              className={cn(
                "scroll-mt-36 p-4 sm:p-5",
                isCorrectFromPrev &&
                  "border-status-success-border bg-status-success-bg/30",
                isNeedsFixAfterAtt1 && "border-status-error-border"
              )}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-semibold text-primary">
                    Câu {q.question_number}
                  </span>
                  <span className="font-mono text-[11px] text-ink-muted">
                    ({q.points}đ)
                  </span>
                  {isCorrectFromPrev && (
                    <Badge variant="success" className="py-0 text-[11px]">
                      <CheckCircle2 className="h-3 w-3" />
                      {isSessionLocked
                        ? `Đạt ${prevGrade?.score_awarded}/${q.points}đ`
                        : "Đúng"}
                    </Badge>
                  )}
                  {isNeedsFixAfterAtt1 && prevGrade && (
                    <Badge variant="error" className="py-0 text-[11px]">
                      Sai · Hãy làm lại và chụp lại ở Lần 2
                    </Badge>
                  )}
                  {isSessionLocked && prevGrade && !isCorrectFromPrev && (
                    <Badge variant="info" className="py-0 text-[11px]">
                      Điểm: {prevGrade.score_awarded}/{q.points}đ
                    </Badge>
                  )}
                </div>

                <p className="text-[15px] font-medium text-ink-primary">
                  <MathText text={q.prompt_en} />
                </p>
                {q.prompt_vi && (
                  <p className="text-sm text-ink-secondary">
                    <MathText text={q.prompt_vi} />
                  </p>
                )}
              </div>

              {/* Mobile-First Dual Upload Controls: Direct Rear Camera + Photo Library */}
              {!disabled && (
                <div className="mt-4 space-y-2">
                  {isUploading ? (
                    <div className="flex items-center justify-center gap-2.5 rounded-xl border border-primary/30 bg-primary-soft/60 px-4 py-4 text-xs font-medium text-primary">
                      <Loader2 className="h-5 w-5 animate-spin" />
                      <span>Đang nén nhẹ và tải ảnh bài giải lên hệ thống...</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {/* Direct Rear Camera Capture Button (capture="environment") */}
                      <label
                        className={cn(
                          "flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-primary bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-card transition-colors active:bg-primary-active hover:bg-primary-hover",
                          isFull && "pointer-events-none opacity-50"
                        )}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          disabled={isUploading || isFull}
                          className="hidden"
                          onChange={(e) => {
                            void handleFilePick(q, e.target.files, images);
                            e.target.value = "";
                          }}
                        />
                        <Camera className="h-5 w-5 shrink-0" />
                        <span>Chụp ảnh bằng Camera</span>
                      </label>

                      {/* Gallery / Desktop File Picker Button */}
                      <label
                        className={cn(
                          "flex min-h-[52px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border border-dashed border-line-strong bg-surface-subtle px-4 py-3 text-sm font-medium text-ink-primary transition-colors hover:border-primary hover:bg-primary-soft/40",
                          isFull && "pointer-events-none opacity-50"
                        )}
                      >
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          disabled={isUploading || isFull}
                          className="hidden"
                          onChange={(e) => {
                            void handleFilePick(q, e.target.files, images);
                            e.target.value = "";
                          }}
                        />
                        <ImagePlus className="h-5 w-5 shrink-0 text-primary" />
                        <span>
                          Chọn ảnh có sẵn ({images.length}/{maxImages})
                        </span>
                      </label>
                    </div>
                  )}

                  <p className="text-[11px] leading-relaxed text-ink-muted">
                    Mẹo chụp trên điện thoại: Đặt vở nơi đủ sáng, giữ thẳng máy và chụp rõ đáp số cuối cùng. Ảnh tự động nén nhẹ cho 4G/Wi-Fi lớp học.
                  </p>

                  {uploadError[q.id] && (
                    <p className="text-xs font-medium text-status-error-text">
                      {uploadError[q.id]}
                    </p>
                  )}
                </div>
              )}

              {/* Uploaded Image Thumbnails with Tap-to-Zoom Preview */}
              {images.length > 0 && (
                <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                  {images.map((img, idx) => (
                    <div
                      key={img.path}
                      className="group relative overflow-hidden rounded-xl border border-line bg-surface-subtle"
                    >
                      {img.previewUrl ? (
                        <button
                          type="button"
                          onClick={() => setLightboxUrl(img.previewUrl ?? null)}
                          className="relative block w-full text-left"
                          aria-label={`Xem phóng to ảnh bài làm ${idx + 1}`}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.previewUrl}
                            alt={`Bài tự luận Câu ${q.question_number} - Ảnh ${idx + 1}`}
                            className="h-36 w-full object-cover sm:h-40"
                          />
                          <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 rounded-md bg-ink-primary/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                            <Expand className="h-3 w-3" />
                            Xem rõ
                          </span>
                        </button>
                      ) : (
                        <div className="flex h-36 items-center justify-center text-xs text-ink-muted">
                          Ảnh đã lưu
                        </div>
                      )}
                      {!disabled && (
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(q.id, images, idx)}
                          title="Xóa ảnh"
                          aria-label="Xóa ảnh"
                          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface/95 text-status-error-text shadow-card transition-colors hover:bg-status-error-bg"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* AI / Teacher Grading Feedback Card — Unlocked ONLY after Attempt 2 (isSessionLocked) */}
              {isSessionLocked &&
                prevGrade &&
                (prevGrade.feedback_vi ||
                  prevGrade.grading_status === "teacher_overridden" ||
                  prevGrade.teacher_comment) && (
                  <div
                    className={cn(
                      "mt-4 rounded-xl border p-3.5 text-xs leading-relaxed",
                      prevGrade.is_correct
                        ? "border-status-success-border bg-status-success-bg text-status-success-text"
                        : "border-status-warning-border bg-status-warning-bg text-status-warning-text"
                    )}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <Sparkles className="h-3.5 w-3.5" />
                        {prevGrade.grading_status === "teacher_overridden"
                          ? `Giáo viên đã chấm lại: ${prevGrade.score_awarded}/${q.points}đ`
                          : `AI chấm bài: ${prevGrade.score_awarded}/${q.points}đ`}
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {prevGrade.grading_status === "teacher_overridden" && (
                          <span className="rounded-full border border-primary/30 bg-primary-soft px-2 py-0.5 text-[10px] font-semibold text-primary">
                            Điểm chính thức từ Giáo viên
                          </span>
                        )}
                        {prevGrade.ai_meta?.english_bonus_awarded && (
                          <span className="rounded-full border border-accent-teal/30 bg-accent-teal/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-accent-teal">
                            +{prevGrade.ai_meta.english_bonus_points ?? 0.25}đ thưởng Tiếng Anh
                          </span>
                        )}
                        {prevGrade.ai_meta?.detected_language && (
                          <span className="rounded-full bg-surface/80 px-2 py-0.5 font-mono text-[10px] uppercase">
                            {prevGrade.ai_meta.detected_language}
                          </span>
                        )}
                      </div>
                    </div>
                    {prevGrade.ai_meta?.extracted_final_answer && (
                      <p className="mt-1.5 text-[11px]">
                        <span className="font-semibold">Đáp số AI đọc được:</span>{" "}
                        <span className="rounded bg-surface/80 px-1.5 py-0.5 font-mono">
                          {prevGrade.ai_meta.extracted_final_answer}
                        </span>
                      </p>
                    )}
                    {prevGrade.feedback_vi && (
                      <p className="mt-1.5">{prevGrade.feedback_vi}</p>
                    )}

                    {isSessionLocked &&
                      prevGrade.ai_meta?.step_checks &&
                      prevGrade.ai_meta.step_checks.length > 0 && (
                        <ul className="mt-2 space-y-1 border-t border-current/15 pt-2">
                          {prevGrade.ai_meta.step_checks.map((st, sIdx) => (
                            <li key={sIdx} className="flex items-start gap-1.5">
                              <CheckCircle2
                                className={cn(
                                  "mt-0.5 h-3.5 w-3.5 shrink-0",
                                  st.passed ? "opacity-100" : "opacity-40"
                                )}
                              />
                              <span>
                                <strong>{st.step_name}:</strong> {st.note_vi}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}

                    {prevGrade.teacher_comment && (
                      <p className="mt-2 border-t border-current/15 pt-2 font-medium">
                        Lời phê của Giáo viên: {prevGrade.teacher_comment}
                      </p>
                    )}
                  </div>
                )}

              {/* Official Reference Solution unlocked ONLY after Attempt 2 */}
              {isSessionLocked && q.answer_key?.reference_solution_vi && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-status-info-border bg-status-info-bg px-3.5 py-3 text-xs text-status-info-text">
                  <Info className="mt-0.5 h-4 w-4 shrink-0" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold">Lời giải chính thức:</p>
                    <p className="leading-relaxed">
                      <MathText text={q.answer_key.reference_solution_vi} />
                    </p>
                    {q.answer_key.sample_english_sentence && (
                      <p className="pt-1 font-medium">
                        Câu tiếng Anh gợi ý:{" "}
                        <em>“{q.answer_key.sample_english_sentence}”</em>
                      </p>
                    )}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {/* Fullscreen Tap-to-Zoom Lightbox for checking photo clarity on mobile */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink-primary/80 p-4"
          onClick={() => setLightboxUrl(null)}
          role="dialog"
          aria-modal="true"
          aria-label="Xem ảnh bài làm phóng to"
        >
          <button
            type="button"
            onClick={() => setLightboxUrl(null)}
            className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-surface text-ink-primary shadow-card"
            aria-label="Đóng ảnh"
          >
            <X className="h-5 w-5" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxUrl}
            alt="Ảnh bài làm phóng to"
            className="max-h-[85vh] max-w-full rounded-xl bg-surface object-contain"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </section>
  );
}
