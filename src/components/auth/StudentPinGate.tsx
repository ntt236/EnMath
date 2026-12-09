"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

export interface PublicClassItem {
  id: string;
  name: string;
  academic_year: string;
  students: Array<{ id: string; full_name: string }>;
}

interface StudentPinGateProps {
  initialClasses: PublicClassItem[];
}

export function StudentPinGate({ initialClasses }: StudentPinGateProps) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = React.useState<string>(
    initialClasses.length === 1 ? initialClasses[0].id : ""
  );
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const selectedClass = React.useMemo(
    () => initialClasses.find((c) => c.id === selectedClassId) ?? null,
    [initialClasses, selectedClassId]
  );

  const students = selectedClass?.students ?? [];
  const canSubmit =
    Boolean(selectedClassId) && Boolean(selectedStudentId) && !submitting;

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedClassId(e.target.value);
    setSelectedStudentId("");
    setErrorMsg(null);
  };

  const handleStudentChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedStudentId(e.target.value);
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/auth/student/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: selectedStudentId }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Không thể vào lớp lúc này.");
        setSubmitting(false);
        return;
      }

      router.push("/courses");
      router.refresh();
    } catch {
      setErrorMsg("Không thể kết nối máy chủ. Vui lòng thử lại.");
      setSubmitting(false);
    }
  };

  if (initialClasses.length === 0) {
    return (
      <div className="rounded-lg border border-status-warning-border bg-status-warning-bg p-4 text-sm text-status-warning-text">
        <p className="font-medium">Chưa có danh sách lớp học nào được tạo</p>
        <p className="mt-1 text-xs leading-relaxed">
          Giáo viên cần tạo lớp và nhập danh sách học sinh trước khi học sinh đăng nhập.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Step 1: Class Select */}
      <div className="space-y-1.5">
        <label
          htmlFor="class-select"
          className="flex items-center gap-2 text-xs font-semibold text-ink-primary"
        >
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary-soft font-mono text-[11px] font-bold text-primary">
            1
          </span>
          <span>Lớp học</span>
        </label>
        <div className="relative">
          <select
            id="class-select"
            value={selectedClassId}
            onChange={handleClassChange}
            className={cn(
              "h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-base text-ink-primary transition-colors sm:text-sm",
              "hover:border-slate-300 focus:border-primary focus:outline-none focus:shadow-focus"
            )}
          >
            <option value="">Chọn lớp học (vd: Lớp 9A1)</option>
            {initialClasses.map((cls) => (
              <option key={cls.id} value={cls.id}>
                Lớp {cls.name} ({cls.students.length} học sinh)
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        </div>
      </div>

      {/* Step 2: Student Select (Strictly Pre-populated, No Manual Typing) */}
      <div className="space-y-1.5">
        <label
          htmlFor="student-select"
          className="flex items-center gap-2 text-xs font-semibold text-ink-primary"
        >
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-primary-soft font-mono text-[11px] font-bold text-primary">
            2
          </span>
          <span>Họ và tên học sinh</span>
        </label>
        <div className="relative">
          <select
            id="student-select"
            value={selectedStudentId}
            onChange={handleStudentChange}
            disabled={!selectedClassId || students.length === 0}
            className={cn(
              "h-11 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3.5 pr-9 text-base text-ink-primary transition-colors sm:text-sm",
              "hover:border-slate-300 focus:border-primary focus:outline-none focus:shadow-focus",
              "disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-ink-disabled"
            )}
          >
            <option value="">
              {!selectedClassId
                ? "Vui lòng chọn lớp ở bước 1 trước"
                : students.length === 0
                  ? "Lớp chưa có danh sách học sinh"
                  : "Chọn đúng họ tên trong danh sách lớp"}
            </option>
            {students.map((stu) => (
              <option key={stu.id} value={stu.id}>
                {stu.full_name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
        </div>
        <p className="text-[11px] text-ink-muted">
          Danh sách lấy trực tiếp từ lớp của giáo viên (khóa nhập tay).
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-status-error-border bg-status-error-bg px-3 py-2.5 text-xs text-status-error-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Step 3: Enter Classroom */}
      <div className="pt-1">
        <Button
          type="submit"
          size="lg"
          disabled={!canSubmit}
          className="w-full rounded-lg"
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang vào lớp học...
            </>
          ) : (
            <>
              Vào lớp học
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
