"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  School,
  Search,
  User,
} from "lucide-react";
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

function normalizeSearchText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

export function StudentPinGate({ initialClasses }: StudentPinGateProps) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = React.useState<string>(
    initialClasses.length === 1 ? initialClasses[0].id : ""
  );
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>("");
  const [studentDropdownOpen, setStudentDropdownOpen] = React.useState(false);
  const [studentQuery, setStudentQuery] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  const selectedClass = React.useMemo(
    () => initialClasses.find((c) => c.id === selectedClassId) ?? null,
    [initialClasses, selectedClassId]
  );

  const students = React.useMemo(
    () => selectedClass?.students ?? [],
    [selectedClass]
  );

  const selectedStudent = React.useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  const filteredStudents = React.useMemo(() => {
    const q = normalizeSearchText(studentQuery);
    if (!q) return students;
    return students.filter((s) =>
      normalizeSearchText(s.full_name).includes(q)
    );
  }, [students, studentQuery]);

  const isStep1Done = Boolean(selectedClassId);
  const isStep2Unlocked = isStep1Done && students.length > 0;
  const isStep2Done = Boolean(selectedStudentId);
  const canSubmit = isStep1Done && isStep2Done && !submitting;

  // Close searchable student dropdown on outside click or Escape
  React.useEffect(() => {
    if (!studentDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setStudentDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setStudentDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [studentDropdownOpen]);

  // Focus quick search input when dropdown opens
  React.useEffect(() => {
    if (studentDropdownOpen) {
      window.setTimeout(() => searchInputRef.current?.focus(), 30);
    } else {
      setStudentQuery("");
    }
  }, [studentDropdownOpen]);

  const handleClassChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedClassId(e.target.value);
    setSelectedStudentId("");
    setStudentDropdownOpen(false);
    setStudentQuery("");
    setErrorMsg(null);
  };

  const handlePickStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setStudentDropdownOpen(false);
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
      <div className="rounded-xl border border-status-warning-border bg-status-warning-bg p-4 text-sm text-status-warning-text">
        <p className="font-medium">Chưa có danh sách lớp học nào được tạo</p>
        <p className="mt-1 text-xs leading-relaxed">
          Giáo viên cần tạo lớp và nhập danh sách học sinh trước khi học sinh đăng nhập.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {/* Step 1: Class Select (Active Blue Badge #2563EB) */}
      <div className="space-y-2">
        <label
          htmlFor="class-select"
          className="flex items-center gap-2 text-xs font-semibold text-slate-800"
        >
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#2563EB] font-mono text-[11px] font-bold text-white shadow-sm shadow-blue-600/20">
            {isStep1Done ? <Check className="h-3 w-3" /> : "1"}
          </span>
          <span>Lớp học</span>
        </label>
        <div className="relative">
          <School className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
          <select
            id="class-select"
            value={selectedClassId}
            onChange={handleClassChange}
            className={cn(
              "h-11 w-full appearance-none rounded-xl border bg-white pl-10 pr-9 text-base font-medium text-slate-900 transition-all sm:text-sm",
              isStep1Done
                ? "border-blue-200 hover:border-blue-300"
                : "border-slate-200 hover:border-slate-300",
              "focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            )}
          >
            <option value="">Chọn lớp của em (vd: Lớp 9/1)</option>
            {initialClasses.map((cls) => (
              <option key={cls.id} value={cls.id}>
                Lớp {cls.name} ({cls.students.length} học sinh)
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Step 2: Searchable Student Picker (Active when Class selected, Locked otherwise) */}
      <div ref={dropdownRef} className="space-y-2">
        <label
          id="student-picker-label"
          className={cn(
            "flex items-center gap-2 text-xs font-semibold transition-colors",
            isStep2Unlocked ? "text-slate-800" : "text-slate-400"
          )}
        >
          <span
            className={cn(
              "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold transition-colors",
              isStep2Unlocked
                ? "bg-[#2563EB] text-white shadow-sm shadow-blue-600/20"
                : "bg-slate-100 text-slate-400"
            )}
          >
            {isStep2Done ? <Check className="h-3 w-3" /> : "2"}
          </span>
          <span>Họ và tên học sinh</span>
        </label>

        <div className="relative">
          <button
            type="button"
            disabled={!isStep2Unlocked}
            aria-labelledby="student-picker-label"
            aria-expanded={studentDropdownOpen}
            onClick={() => setStudentDropdownOpen((prev) => !prev)}
            className={cn(
              "flex h-11 w-full items-center justify-between gap-2 rounded-xl border px-3.5 text-left text-base transition-all sm:text-sm",
              !isStep2Unlocked
                ? "cursor-not-allowed border-slate-200/80 bg-slate-50 text-slate-400"
                : studentDropdownOpen
                  ? "border-[#2563EB] bg-white text-slate-900 ring-2 ring-blue-600/15"
                  : isStep2Done
                    ? "border-blue-200 bg-white font-medium text-slate-900 hover:border-blue-300"
                    : "border-slate-200 bg-white text-slate-500 hover:border-slate-300"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {!isStep2Unlocked ? (
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
              ) : (
                <User
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isStep2Done ? "text-blue-600" : "text-slate-400"
                  )}
                />
              )}
              <span className="truncate">
                {!isStep1Done
                  ? "Chọn lớp ở bước 1 trước"
                  : students.length === 0
                    ? "Lớp chưa có danh sách học sinh"
                    : selectedStudent
                      ? selectedStudent.full_name
                      : "Chọn hoặc gõ tìm họ tên của em"}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150",
                studentDropdownOpen && "rotate-180 text-[#2563EB]"
              )}
            />
          </button>

          {/* Searchable Pre-Populated Student List Popover */}
          {studentDropdownOpen && isStep2Unlocked && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_12px_32px_rgba(15,23,42,0.10)]">
              <div className="border-b border-slate-100 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={studentQuery}
                    onChange={(e) => setStudentQuery(e.target.value)}
                    placeholder={`Gõ tên để lọc trong ${students.length} học sinh...`}
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none sm:text-xs"
                  />
                </div>
              </div>

              <ul
                role="listbox"
                className="max-h-56 overflow-y-auto py-1"
              >
                {filteredStudents.length === 0 ? (
                  <li className="px-3.5 py-4 text-center text-xs text-slate-400">
                    Không tìm thấy tên &ldquo;{studentQuery}&rdquo; trong lớp
                  </li>
                ) : (
                  filteredStudents.map((stu) => {
                    const isPicked = stu.id === selectedStudentId;
                    return (
                      <li key={stu.id} role="option" aria-selected={isPicked}>
                        <button
                          type="button"
                          onClick={() => handlePickStudent(stu.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 px-3.5 py-2 text-left text-sm transition-colors",
                            isPicked
                              ? "bg-blue-50 font-semibold text-[#2563EB]"
                              : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                          )}
                        >
                          <span className="truncate">{stu.full_name}</span>
                          {isPicked && (
                            <Check className="h-4 w-4 shrink-0 text-[#2563EB]" />
                          )}
                        </button>
                      </li>
                    );
                  })
                )}
              </ul>
            </div>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-status-error-border bg-status-error-bg px-3.5 py-2.5 text-xs text-status-error-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Primary CTA Button with Tactile Disabled vs Ready State */}
      <div className="pt-1">
        <button
          type="submit"
          disabled={!canSubmit}
          className={cn(
            "inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl text-sm font-medium transition-all",
            canSubmit
              ? "bg-[#2563EB] text-white shadow-sm shadow-blue-600/20 hover:bg-[#1D4ED8] active:scale-[0.99]"
              : "cursor-not-allowed border border-slate-200/80 bg-slate-100 text-slate-400"
          )}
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
        </button>
      </div>
    </form>
  );
}
