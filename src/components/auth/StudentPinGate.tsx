"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  KeyRound,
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
  submitLabel?: string;
  compact?: boolean;
  bannerStyle?: boolean;
  popBrutalist?: boolean;
  pinInputRef?: React.RefObject<HTMLInputElement | null>;
  onSelectedStudentChange?: (studentId: string) => void;
  onPinChange?: (pin: string) => void;
}

function normalizeSearchText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .trim();
}

export function StudentPinGate({
  initialClasses,
  submitLabel = "Vào lớp học",
  compact = false,
  bannerStyle = false,
  popBrutalist = false,
  pinInputRef,
  onSelectedStudentChange,
  onPinChange,
}: StudentPinGateProps) {
  const router = useRouter();
  const [selectedClassId, setSelectedClassId] = React.useState<string>(
    initialClasses.length === 1 ? initialClasses[0].id : ""
  );
  const [selectedStudentId, setSelectedStudentId] = React.useState<string>("");
  const [pin, setPin] = React.useState<string>("");
  const [showPin, setShowPin] = React.useState(false);
  const [studentDropdownOpen, setStudentDropdownOpen] = React.useState(false);
  const [studentQuery, setStudentQuery] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const dropdownRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const portalMenuRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  const internalPinRef = React.useRef<HTMLInputElement>(null);
  const activePinRef = pinInputRef ?? internalPinRef;

  const [menuStyle, setMenuStyle] = React.useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);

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
  const isPinValid = /^[0-9]{4}$/.test(pin);
  const canSubmit = isStep1Done && isStep2Done && isPinValid && !submitting;

  // Compute viewport-anchored portal coordinates so dropdown is never clipped by overflow-hidden parents
  React.useEffect(() => {
    if (!studentDropdownOpen) {
      setMenuStyle(null);
      return;
    }

    const updatePosition = () => {
      const trigger = triggerRef.current;
      if (!trigger) return;
      const rect = trigger.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom - 12;
      const spaceAbove = rect.top - 12;
      const openUpward = spaceBelow < 220 && spaceAbove > spaceBelow;
      const maxHeight = Math.max(
        160,
        Math.min(280, openUpward ? spaceAbove - 6 : spaceBelow - 6)
      );
      const top = openUpward
        ? Math.max(12, rect.top - maxHeight - 6)
        : rect.bottom + 6;
      setMenuStyle({
        top,
        left: Math.max(8, Math.min(rect.left, window.innerWidth - rect.width - 8)),
        width: rect.width,
        maxHeight,
      });
    };

    updatePosition();
    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
    };
  }, [studentDropdownOpen]);

  // Close searchable student dropdown on outside click or Escape
  React.useEffect(() => {
    if (!studentDropdownOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      const inTrigger = dropdownRef.current?.contains(target) ?? false;
      const inPortal = portalMenuRef.current?.contains(target) ?? false;
      if (!inTrigger && !inPortal) {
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
    setPin("");
    onSelectedStudentChange?.("");
    onPinChange?.("");
    setStudentDropdownOpen(false);
    setStudentQuery("");
    setErrorMsg(null);
  };

  const handlePickStudent = (studentId: string) => {
    setSelectedStudentId(studentId);
    setPin("");
    onSelectedStudentChange?.(studentId);
    onPinChange?.("");
    setStudentDropdownOpen(false);
    setErrorMsg(null);
    window.setTimeout(() => activePinRef.current?.focus(), 40);
  };

  const handlePinInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digitsOnly = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
    setPin(digitsOnly);
    onPinChange?.(digitsOnly);
    if (errorMsg) setErrorMsg(null);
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
        body: JSON.stringify({ studentId: selectedStudentId, pin }),
      });

      const data = await res.json();

      if (!res.ok) {
        setErrorMsg(data.error ?? "Không thể đăng nhập lúc này.");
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
    <form
      onSubmit={handleSubmit}
      className={bannerStyle ? "space-y-2.5" : compact ? "space-y-4" : "space-y-5"}
    >
      {/* Step 1: Class Select */}
      <div className={bannerStyle ? "" : "space-y-2"}>
        {!bannerStyle && (
          <label
            htmlFor="class-select"
            className="flex items-center gap-2 text-sm font-semibold text-slate-800"
          >
            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#2563EB] font-mono text-[11px] font-bold text-white shadow-sm shadow-blue-600/20">
              {isStep1Done ? <Check className="h-3 w-3" /> : "1"}
            </span>
            <span>Lớp học</span>
          </label>
        )}
        <div className="relative">
          <School className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2563EB]" />
          <select
            id="class-select"
            aria-label="Chọn lớp học"
            value={selectedClassId}
            onChange={handleClassChange}
            className={cn(
              "w-full appearance-none rounded-xl bg-white pl-10 pr-9 font-semibold text-slate-900 transition-all",
              bannerStyle ? "h-10 text-sm" : "h-12 text-base sm:text-[15px]",
              popBrutalist
                ? "border-2 border-slate-900 hover:bg-slate-50 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                : cn(
                    "border",
                    isStep1Done
                      ? "border-blue-200 hover:border-blue-300"
                      : "border-slate-200 hover:border-slate-300",
                    "focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                  )
            )}
          >
            <option value="">Chọn lớp học</option>
            {initialClasses.map((cls) => (
              <option key={cls.id} value={cls.id}>
                Lớp {cls.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      {/* Step 2: Searchable Student Picker */}
      <div ref={dropdownRef} className={bannerStyle ? "" : "space-y-2"}>
        {!bannerStyle && (
          <label
            id="student-picker-label"
            className={cn(
              "flex items-center gap-2 text-sm font-semibold transition-colors",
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
        )}

        <div className="relative">
          <button
            ref={triggerRef}
            type="button"
            disabled={!isStep2Unlocked}
            aria-label="Chọn họ và tên học sinh"
            aria-expanded={studentDropdownOpen}
            onClick={() => setStudentDropdownOpen((prev) => !prev)}
            className={cn(
              "flex w-full items-center justify-between gap-2 rounded-xl px-3.5 text-left transition-all",
              bannerStyle ? "min-h-[42px] py-1.5 text-sm" : "h-12 text-base sm:text-[15px]",
              popBrutalist
                ? !isStep2Unlocked
                  ? "cursor-not-allowed border-2 border-slate-300 bg-slate-50 text-slate-400"
                  : studentDropdownOpen
                    ? "border-2 border-[#2563EB] bg-white text-slate-900 ring-2 ring-blue-600/20"
                    : "border-2 border-slate-900 bg-white font-semibold text-slate-900 hover:bg-slate-50"
                : !isStep2Unlocked
                  ? "cursor-not-allowed border border-slate-200/80 bg-slate-50 text-slate-400"
                  : studentDropdownOpen
                    ? "border border-[#2563EB] bg-white text-slate-900 ring-2 ring-blue-600/15"
                    : isStep2Done
                      ? "border border-blue-200 bg-white font-medium text-slate-900 hover:border-blue-300"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
            )}
          >
            <span className="flex min-w-0 items-center gap-2.5">
              {!isStep2Unlocked ? (
                <Lock className="h-4 w-4 shrink-0 text-slate-400" />
              ) : (
                <User
                  className={cn(
                    "h-4 w-4 shrink-0",
                    isStep2Done ? "text-[#2563EB]" : "text-blue-500"
                  )}
                />
              )}
              <span
                className={cn(
                  "truncate",
                  bannerStyle && "text-sm",
                  selectedStudent
                    ? "font-semibold text-slate-900"
                    : isStep2Unlocked
                      ? "font-medium text-slate-700"
                      : "text-slate-400"
                )}
              >
                {!isStep1Done
                  ? "Chọn lớp ở bước 1 trước"
                  : students.length === 0
                    ? "Lớp chưa có học sinh"
                    : selectedStudent
                      ? selectedStudent.full_name
                      : "Chọn họ và tên của em"}
              </span>
            </span>
            <ChevronDown
              className={cn(
                "h-4 w-4 shrink-0 text-slate-400 transition-transform duration-150",
                studentDropdownOpen && "rotate-180 text-[#2563EB]"
              )}
            />
          </button>

          {/* Searchable Pre-Populated Student List Portal (never clipped by overflow-hidden ancestors) */}
          {studentDropdownOpen &&
            isStep2Unlocked &&
            menuStyle &&
            typeof document !== "undefined" &&
            createPortal(
              <div
                ref={portalMenuRef}
                style={{
                  position: "fixed",
                  top: `${menuStyle.top}px`,
                  left: `${menuStyle.left}px`,
                  width: `${menuStyle.width}px`,
                  zIndex: 9999,
                }}
                className={cn(
                  "overflow-hidden rounded-xl bg-white",
                  popBrutalist
                    ? "border-2 border-slate-900 shadow-[4px_4px_0px_#0F172A]"
                    : "border border-slate-200 shadow-[0_12px_32px_rgba(15,23,42,0.14)]"
                )}
              >
                <div className="border-b border-slate-100 p-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={studentQuery}
                      onChange={(e) => setStudentQuery(e.target.value)}
                      placeholder="Gõ tên để lọc nhanh..."
                      className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-base text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:bg-white focus:outline-none sm:text-sm"
                    />
                  </div>
                </div>

                <ul
                  role="listbox"
                  style={{ maxHeight: `${Math.max(110, menuStyle.maxHeight - 54)}px` }}
                  className="overflow-y-auto py-1"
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
              </div>,
              document.body
            )}
        </div>
      </div>

      {/* Step 3: 4-Digit PIN Password Input */}
      <div className={bannerStyle ? "" : "space-y-2"}>
        {!bannerStyle && (
          <label
            htmlFor="student-pin-input"
            className={cn(
              "flex items-center gap-2 text-sm font-semibold transition-colors",
              isStep2Done ? "text-slate-800" : "text-slate-400"
            )}
          >
            <span
              className={cn(
                "inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-bold transition-colors",
                isStep2Done
                  ? "bg-[#2563EB] text-white shadow-sm shadow-blue-600/20"
                  : "bg-slate-100 text-slate-400"
              )}
            >
              {isPinValid ? <Check className="h-3 w-3" /> : "3"}
            </span>
            <span>Mã PIN (Mật khẩu 4 số)</span>
          </label>
        )}

        <div className="relative">
          <KeyRound
            className={cn(
              "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
              isStep2Done ? "text-[#2563EB]" : "text-slate-400"
            )}
          />
          <input
            ref={activePinRef}
            id="student-pin-input"
            type={showPin ? "text" : "password"}
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={4}
            autoComplete="one-time-code"
            disabled={!isStep2Done}
            value={pin}
            onChange={handlePinInput}
            placeholder={
              !isStep2Done
                ? "Chọn họ tên ở bước 2 trước"
                : "Nhập mã PIN 4 số"
            }
            aria-label="Nhập mã PIN 4 chữ số"
            className={cn(
              "w-full rounded-xl pl-10 pr-10 font-mono text-sm font-semibold transition-all placeholder:font-sans placeholder:font-normal placeholder:tracking-normal",
              bannerStyle ? "h-10" : "h-12 text-base sm:text-[15px]",
              pin.length > 0 && "tracking-[0.35em]",
              popBrutalist
                ? !isStep2Done
                  ? "cursor-not-allowed border-2 border-slate-300 bg-slate-50 text-slate-400 placeholder:text-slate-400"
                  : "border-2 border-slate-900 bg-white text-slate-900 placeholder:text-slate-400 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                : !isStep2Done
                  ? "cursor-not-allowed border border-slate-200/80 bg-slate-50 text-slate-400"
                  : "border border-slate-200 bg-white text-slate-900 focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            )}
          />
          {isStep2Done && (
            <button
              type="button"
              onClick={() => setShowPin((prev) => !prev)}
              aria-label={showPin ? "Ẩn mã PIN" : "Hiện mã PIN"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            >
              {showPin ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-status-error-border bg-status-error-bg px-3 py-2 text-xs font-medium text-status-error-text"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Primary CTA Button */}
      <div className="pt-0.5">
        <button
          type="submit"
          disabled={!canSubmit}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-xl transition-all",
            popBrutalist
              ? cn(
                  "h-11 text-sm font-extrabold",
                  canSubmit
                    ? "border-2 border-slate-900 bg-[#FACC15] text-slate-950 shadow-[3px_3px_0px_#0F172A] hover:bg-[#FDE047] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none"
                    : "cursor-not-allowed border-2 border-slate-400 bg-slate-200 text-slate-500 shadow-none"
                )
              : cn(
                  "font-semibold",
                  bannerStyle ? "h-11 text-sm" : "h-12 text-[15px]",
                  canSubmit
                    ? "bg-[#2563EB] text-white shadow-sm shadow-blue-600/25 hover:bg-[#1D4ED8] active:scale-[0.99]"
                    : bannerStyle
                      ? "cursor-not-allowed bg-[#2563EB]/60 text-white/95"
                      : "cursor-not-allowed border border-slate-200/80 bg-slate-100 text-slate-400"
                )
          )}
        >
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Đang kiểm tra PIN...
            </>
          ) : (
            <>
              <span>{submitLabel}</span>
              {!submitLabel.includes("🚀") && <ArrowRight className="h-4 w-4" />}
            </>
          )}
        </button>
      </div>
    </form>
  );
}
