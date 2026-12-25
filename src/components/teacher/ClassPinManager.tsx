"use client";

import * as React from "react";
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  Unlock,
  Upload,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface StudentRow {
  id: string;
  student_code: string | null;
  full_name: string;
  last_login_at: string | null;
  failed_pin_attempts?: number;
  pin_locked_until?: string | null;
}

interface ClassItem {
  id: string;
  name: string;
  academic_year: string;
  students: StudentRow[];
}

export interface ParsedStudentCsvRow {
  fullName: string;
  className?: string;
  pin?: string;
}

function splitCsvLine(line: string): string[] {
  // Support comma, semicolon, or tab separated CSV/Excel paste
  const sep = line.includes("\t")
    ? "\t"
    : line.includes(";") && !line.includes(",")
      ? ";"
      : ",";

  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === sep && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result.map((s) => s.replace(/^"|"$/g, "").trim());
}

/**
 * Parses CSV / Excel paste in Vietnamese school formats:
 *  - With STT:    `STT, Họ tên, Lớp`  (e.g. `1, Nguyễn Văn An, 9A1`)
 *  - Without STT: `Họ tên, Lớp`       (e.g. `Nguyễn Văn An, 9A1`)
 *  - Single col:  `Họ tên`            (uses currently selected class)
 */
function parseStudentCsv(rawText: string): ParsedStudentCsvRow[] {
  const lines = rawText
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  let startIdx = 0;
  let nameCol = -1;
  let classCol = -1;
  let pinCol = -1;

  // Detect optional header row (e.g. "STT, Họ tên, Lớp, PIN")
  const firstCells = splitCsvLine(lines[0]);
  const lowerFirst = firstCells.map((c) => c.toLowerCase());
  const looksLikeHeader = lowerFirst.some((c) =>
    /^(stt|tt|họ\s*(và\s*)?tên|ho\s*(va\s*)?ten|tên\s*học\s*sinh|full[_\s]?name|lớp|lop|class|pin|mã\s*pin|mật\s*khẩu)$/.test(
      c
    )
  );

  if (looksLikeHeader) {
    startIdx = 1;
    lowerFirst.forEach((c, idx) => {
      if (/(họ|ho|tên|ten|name)/.test(c) && !/(lớp|lop|class|stt|pin)/.test(c)) {
        nameCol = idx;
      } else if (/(lớp|lop|class)/.test(c)) {
        classCol = idx;
      } else if (/(pin|mật\s*khẩu|mat\s*khau|password)/.test(c)) {
        pinCol = idx;
      }
    });
  }

  const parsed: ParsedStudentCsvRow[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    if (cells.length === 0) continue;

    let fullName = "";
    let className = "";
    let pin = "";

    if (nameCol !== -1) {
      fullName = cells[nameCol] ?? "";
      className = classCol !== -1 ? cells[classCol] ?? "" : "";
      pin = pinCol !== -1 ? cells[pinCol] ?? "" : "";
    } else if (cells.length >= 4 && /^\d+$/.test(cells[0])) {
      // Format: STT, Họ tên, Lớp, PIN
      fullName = cells[1] ?? "";
      className = cells[2] ?? "";
      pin = cells[3] ?? "";
    } else if (cells.length >= 3 && /^\d+$/.test(cells[0])) {
      // Format: STT, Họ tên, Lớp
      fullName = cells[1] ?? "";
      className = cells[2] ?? "";
    } else if (cells.length >= 3) {
      // Format: Họ tên, Lớp, PIN
      fullName = cells[0] ?? "";
      className = cells[1] ?? "";
      pin = cells[2] ?? "";
    } else if (cells.length === 2) {
      if (/^\d+$/.test(cells[0])) {
        // Format: STT, Họ tên (no class column)
        fullName = cells[1] ?? "";
      } else {
        // Format: Họ tên, Lớp
        fullName = cells[0] ?? "";
        className = cells[1] ?? "";
      }
    } else {
      // Single column: Họ tên
      fullName = cells[0] ?? "";
    }

    fullName = fullName.trim();
    className = className
      .trim()
      .replace(/^lớp\s+/i, "")
      .replace(/^lop\s+/i, "")
      .trim();
    const cleanedPin = pin.replace(/[^0-9]/g, "").slice(0, 4);

    if (fullName.length >= 2) {
      parsed.push({
        fullName,
        className: className || undefined,
        pin: /^[0-9]{4}$/.test(cleanedPin) ? cleanedPin : undefined,
      });
    }
  }

  return parsed;
}

export function ClassPinManager() {
  const [classes, setClasses] = React.useState<ClassItem[]>([]);
  const [selectedClassId, setSelectedClassId] = React.useState<string>("");
  const [loading, setLoading] = React.useState(true);
  const [notice, setNotice] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  // Create / delete class state
  const [newClassName, setNewClassName] = React.useState("");
  const [creatingClass, setCreatingClass] = React.useState(false);
  const [deletingClass, setDeletingClass] = React.useState(false);

  // Add single student form
  const [fullName, setFullName] = React.useState("");
  const [studentCode, setStudentCode] = React.useState("");
  const [newStudentPin, setNewStudentPin] = React.useState("0000");
  const [savingStudent, setSavingStudent] = React.useState(false);

  // Edit student / Reset PIN inline state
  const [rosterSearch, setRosterSearch] = React.useState("");
  const [editingStudentId, setEditingStudentId] = React.useState<string | null>(
    null
  );
  const [editStudentName, setEditStudentName] = React.useState("");
  const [editStudentCode, setEditStudentCode] = React.useState("");
  const [editStudentClassId, setEditStudentClassId] = React.useState("");
  const [savingEditStudent, setSavingEditStudent] = React.useState(false);
  const [pinEditingStudentId, setPinEditingStudentId] = React.useState<
    string | null
  >(null);
  const [pinDraftValue, setPinDraftValue] = React.useState("0000");
  const [savingPin, setSavingPin] = React.useState(false);

  // Shared bulk PIN state (set 1 PIN for a class or all students)
  const [sharedPinDraft, setSharedPinDraft] = React.useState("0000");
  const [savingBulkPin, setSavingBulkPin] = React.useState(false);

  // Rename class inline state
  const [renamingClass, setRenamingClass] = React.useState(false);
  const [renameClassValue, setRenameClassValue] = React.useState("");

  // CSV file + Bulk paste import
  const [bulkText, setBulkText] = React.useState("");
  const [csvFileName, setCsvFileName] = React.useState<string | null>(null);
  const [importing, setImporting] = React.useState(false);

  const loadClasses = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/classes", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        const list = (json.classes ?? []) as ClassItem[];
        setClasses(list);
        setSelectedClassId((prev) =>
          prev && list.some((c) => c.id === prev) ? prev : list[0]?.id ?? ""
        );
      }
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const activeClass = classes.find((c) => c.id === selectedClassId) ?? null;

  const parsedPreview = React.useMemo(
    () => parseStudentCsv(bulkText),
    [bulkText]
  );

  const detectedClasses = React.useMemo(() => {
    const set = new Set<string>();
    for (const r of parsedPreview) {
      if (r.className) set.add(r.className.toUpperCase());
    }
    return Array.from(set);
  }, [parsedPreview]);

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    setCreatingClass(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "create_class",
          name: newClassName.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setNewClassName("");
      setNotice({ type: "success", text: `Đã tạo lớp ${json.class.name}.` });
      await loadClasses();
      setSelectedClassId(json.class.id);
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Không thể tạo lớp.",
      });
    } finally {
      setCreatingClass(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClassId || !fullName.trim()) return;
    const finalPin = /^[0-9]{4}$/.test(newStudentPin) ? newStudentPin : "0000";
    setSavingStudent(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "upsert_student",
          classId: selectedClassId,
          fullName: fullName.trim(),
          studentCode: studentCode.trim() || undefined,
          pin: finalPin,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setNotice({
        type: "success",
        text: `Đã thêm học sinh ${fullName.trim()} vào lớp ${activeClass?.name ?? ""} (Mã PIN: ${finalPin}).`,
      });
      setFullName("");
      setStudentCode("");
      setNewStudentPin("0000");
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Không thể thêm học sinh.",
      });
    } finally {
      setSavingStudent(false);
    }
  };

  const handleCsvFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    const text = await file.text();
    setBulkText(text);
    e.target.value = "";
  };

  const handleDownloadSampleCsv = () => {
    const sample =
      "\uFEFFSTT,Họ tên,Lớp,PIN\n1,Nguyễn Minh Anh,9A1,0000\n2,Trần Gia Bảo,9A1,1234\n3,Lê Thị Thu Hà,9A2,0000\n";
    const blob = new Blob([sample], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "Mau_Danh_Sach_Hoc_Sinh.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleBulkImport = async () => {
    if (parsedPreview.length === 0) return;
    setImporting(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/import-students", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fallbackClassId: selectedClassId || "",
          rows: parsedPreview,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);

      setBulkText("");
      setCsvFileName(null);
      const clsList = (json.classesTouched ?? []).join(", ");
      const createdNote =
        json.createdClasses?.length > 0
          ? ` (Tự động tạo lớp mới: ${json.createdClasses.join(", ")})`
          : "";
      setNotice({
        type: "success",
        text: `Đã nhập thành công ${json.importedCount} học sinh vào lớp: ${clsList}${createdNote}.`,
      });
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Import thất bại.",
      });
    } finally {
      setImporting(false);
    }
  };

  const handleDeleteClass = async (cls: ClassItem) => {
    const confirmed = window.confirm(
      `Xóa vĩnh viễn Lớp ${cls.name} (${cls.students.length} học sinh) cùng toàn bộ dữ liệu bài làm của lớp này?\nThao tác không thể hoàn tác.`
    );
    if (!confirmed) return;

    setDeletingClass(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "delete_class", classId: cls.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể xóa lớp.");
      setNotice({
        type: "success",
        text: `Đã xóa vĩnh viễn Lớp ${cls.name}.`,
      });
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Không thể xóa lớp.",
      });
    } finally {
      setDeletingClass(false);
    }
  };

  const handleSaveEditStudent = async (studentId: string) => {
    if (editStudentName.trim().length < 2) return;
    setSavingEditStudent(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/teacher/students/${studentId}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_student",
          fullName: editStudentName.trim(),
          studentCode: editStudentCode.trim() || null,
          classId: editStudentClassId || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể cập nhật học sinh.");
      setNotice({
        type: "success",
        text: json.message ?? "Đã cập nhật thông tin học sinh.",
      });
      setEditingStudentId(null);
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi cập nhật học sinh.",
      });
    } finally {
      setSavingEditStudent(false);
    }
  };

  const handleSaveRenameClass = async (cls: ClassItem) => {
    if (!renameClassValue.trim()) return;
    try {
      const res = await fetch("/api/teacher/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rename_class",
          classId: cls.id,
          name: renameClassValue.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể đổi tên lớp.");
      setNotice({
        type: "success",
        text: `Đã đổi tên lớp thành ${renameClassValue.trim()}.`,
      });
      setRenamingClass(false);
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi đổi tên lớp.",
      });
    }
  };

  const handleSavePin = async (stu: StudentRow) => {
    if (!/^[0-9]{4}$/.test(pinDraftValue)) {
      setNotice({
        type: "error",
        text: "Mã PIN phải gồm đúng 4 chữ số (0–9).",
      });
      return;
    }
    setSavingPin(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/teacher/students/${stu.id}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "set_pin", pin: pinDraftValue }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể đặt mã PIN.");
      setNotice({
        type: "success",
        text: `Đã đổi mã PIN cho ${stu.full_name} thành ${pinDraftValue}.`,
      });
      setPinEditingStudentId(null);
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi đổi mã PIN.",
      });
    } finally {
      setSavingPin(false);
    }
  };

  const handleUnlockPin = async (stu: StudentRow) => {
    const res = await fetch("/api/teacher/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "unlock_student", studentId: stu.id }),
    });
    if (res.ok) {
      setNotice({
        type: "success",
        text: `Đã mở khóa nhập mã PIN cho ${stu.full_name}.`,
      });
      await loadClasses();
    }
  };

  const handleBulkSetPin = async (scope: "class" | "all") => {
    if (!/^[0-9]{4}$/.test(sharedPinDraft)) {
      setNotice({
        type: "error",
        text: "Mã PIN chung phải gồm đúng 4 chữ số (0–9).",
      });
      return;
    }
    const targetText =
      scope === "class" && activeClass
        ? `toàn bộ học sinh Lớp ${activeClass.name}`
        : "TẤT CẢ học sinh ở mọi lớp";
    if (
      !window.confirm(
        `Đặt chung mã PIN "${sharedPinDraft}" cho ${targetText}?`
      )
    ) {
      return;
    }

    setSavingBulkPin(true);
    setNotice(null);
    try {
      const res = await fetch("/api/teacher/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_set_pin",
          scope,
          pin: sharedPinDraft,
          ...(scope === "class" && activeClass ? { classId: activeClass.id } : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Không thể đặt mã PIN chung.");
      setNotice({
        type: "success",
        text: json.message ?? "Đã cập nhật mã PIN chung.",
      });
      await loadClasses();
    } catch (err) {
      setNotice({
        type: "error",
        text: err instanceof Error ? err.message : "Lỗi đặt mã PIN chung.",
      });
    } finally {
      setSavingBulkPin(false);
    }
  };

  const handleDeactivate = async (stu: StudentRow) => {
    if (!window.confirm(`Xóa học sinh "${stu.full_name}" khỏi danh sách lớp?`)) {
      return;
    }
    const res = await fetch("/api/teacher/classes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "deactivate_student", studentId: stu.id }),
    });
    if (res.ok) {
      setNotice({ type: "success", text: `Đã xóa ${stu.full_name} khỏi lớp.` });
      await loadClasses();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink-primary">
            Quản lý Lớp học &amp; Danh sách Học sinh
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Import file CSV định dạng{" "}
            <strong className="font-mono text-ink-primary">
              STT (tùy chọn), Họ tên, Lớp
            </strong>{" "}
            — hệ thống tự phân lớp và tự tạo lớp mới nếu chưa có.
          </p>
        </div>

        <form onSubmit={handleCreateClass} className="flex items-center gap-2">
          <input
            type="text"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder="Tên lớp mới (vd 9A2)"
            className="h-10 w-44 rounded-lg border border-line bg-surface px-3 text-sm text-ink-primary focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25"
          />
          <Button type="submit" size="md" disabled={creatingClass}>
            <Plus className="h-4 w-4" />
            Tạo lớp
          </Button>
        </form>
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

      {/* Class Selector Pills */}
      {classes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {classes.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-colors",
                cls.id === selectedClassId
                  ? "border-primary bg-primary-soft text-primary"
                  : "border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink-primary"
              )}
            >
              <Users className="h-4 w-4" />
              Lớp {cls.name}
              <span className="font-mono text-xs opacity-75">
                ({cls.students.length})
              </span>
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <Card className="flex items-center justify-center gap-2 p-10 text-sm text-ink-muted">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          Đang tải danh sách lớp...
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: CSV File Import + Single Add */}
          <div className="space-y-5 lg:col-span-5">
            {/* Import CSV Card */}
            <Card className="p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
                  <FileSpreadsheet className="h-4 w-4 text-primary" />
                  Import danh sách từ CSV / Excel
                </h2>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <Download className="h-3.5 w-3.5" />
                  File CSV mẫu
                </button>
              </div>
              <p className="mt-1 text-xs text-ink-muted">
                Hỗ trợ các định dạng:{" "}
                <code className="font-mono">STT, Họ tên, Lớp, PIN</code> hoặc{" "}
                <code className="font-mono">Họ tên, Lớp</code> (mặc định PIN{" "}
                <code className="font-mono">0000</code> nếu bỏ trống).
              </p>

              {/* Real CSV File Picker */}
              <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-line-strong bg-surface-subtle px-4 py-4 text-center transition-colors hover:border-primary hover:bg-primary-soft/40">
                <input
                  type="file"
                  accept=".csv,.txt,text/csv"
                  className="hidden"
                  onChange={(e) => void handleCsvFileUpload(e)}
                />
                <Upload className="h-5 w-5 text-primary" />
                <span className="mt-1.5 text-xs font-medium text-ink-primary">
                  {csvFileName
                    ? `Đã chọn: ${csvFileName}`
                    : "Bấm để chọn file .CSV từ máy tính"}
                </span>
                <span className="mt-0.5 text-[11px] text-ink-muted">
                  Hỗ trợ CSV UTF-8 xuất từ VNEDU / SMAS / Excel
                </span>
              </label>

              <textarea
                rows={5}
                value={bulkText}
                onChange={(e) => setBulkText(e.target.value)}
                placeholder={
                  "Hoặc dán trực tiếp từ Excel:\n1, Nguyễn Minh Anh, 9A1\n2, Trần Gia Bảo, 9A1\nLê Thị Thu Hà, 9A2"
                }
                className="mt-3 w-full rounded-xl border border-line bg-surface p-3 font-mono text-xs text-ink-primary focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25"
              />

              {/* Live Parsed Preview */}
              {parsedPreview.length > 0 && (
                <div className="mt-3 space-y-2 rounded-xl border border-line bg-canvas p-3 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-1 font-medium text-primary">
                    <span>Nhận diện {parsedPreview.length} học sinh</span>
                    {detectedClasses.length > 0 ? (
                      <span className="font-mono text-[11px]">
                        Lớp: {detectedClasses.join(", ")}
                      </span>
                    ) : activeClass ? (
                      <span className="font-mono text-[11px]">
                        Vào lớp đang chọn: {activeClass.name}
                      </span>
                    ) : null}
                  </div>
                  <div className="divide-y divide-line rounded-lg border border-line bg-surface">
                    {parsedPreview.slice(0, 4).map((r, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between px-2.5 py-1.5 text-[11px]"
                      >
                        <span className="truncate font-medium text-ink-primary">
                          {r.fullName}
                        </span>
                        <span className="font-mono text-ink-muted">
                          {r.className ?? activeClass?.name ?? "—"} · PIN{" "}
                          {r.pin ?? "0000"}
                        </span>
                      </div>
                    ))}
                    {parsedPreview.length > 4 && (
                      <div className="px-2.5 py-1 text-center text-[10px] text-ink-muted">
                        ... và {parsedPreview.length - 4} học sinh khác
                      </div>
                    )}
                  </div>
                </div>
              )}

              <Button
                type="button"
                className="mt-3 w-full"
                disabled={importing || parsedPreview.length === 0}
                onClick={() => void handleBulkImport()}
              >
                {importing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Đang nhập danh sách...
                  </>
                ) : (
                  `Nhập ${parsedPreview.length || ""} học sinh vào hệ thống`
                )}
              </Button>
            </Card>

            {/* Add 1 student */}
            {activeClass && (
              <Card className="p-5">
                <h2 className="text-sm font-semibold text-ink-primary">
                  Thêm nhanh 1 học sinh (Lớp {activeClass.name})
                </h2>
                <form onSubmit={handleAddStudent} className="mt-3 space-y-3">
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Họ và tên học sinh (vd Nguyễn Minh Anh)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <input
                    type="text"
                    value={studentCode}
                    onChange={(e) => setStudentCode(e.target.value)}
                    placeholder="Mã HS trong sổ điểm (tùy chọn)"
                    className="h-10 w-full rounded-lg border border-line bg-surface px-3 text-sm focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25"
                  />
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="new-student-pin"
                      className="shrink-0 text-xs font-medium text-slate-600"
                    >
                      Mã PIN (4 số):
                    </label>
                    <input
                      id="new-student-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={newStudentPin}
                      onChange={(e) =>
                        setNewStudentPin(
                          e.target.value.replace(/[^0-9]/g, "").slice(0, 4)
                        )
                      }
                      placeholder="0000"
                      className="h-10 flex-1 rounded-lg border border-line bg-surface px-3 font-mono text-sm font-semibold tracking-widest focus:border-line-active focus:outline-none focus:ring-2 focus:ring-primary/25"
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="secondary"
                    className="w-full"
                    disabled={savingStudent || fullName.trim().length < 2}
                  >
                    {savingStudent ? "Đang lưu..." : "Thêm học sinh"}
                  </Button>
                </form>
              </Card>
            )}

            {/* Shared PIN for entire class or all classes */}
            {classes.length > 0 && (
              <Card className="p-5">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-primary">
                  <KeyRound className="h-4 w-4 text-[#2563EB]" />
                  Đặt chung 1 mã PIN cho tất cả học sinh
                </h2>
                <p className="mt-1 text-xs text-ink-muted">
                  Tất cả học sinh có thể dùng chung 1 mật khẩu 4 số (mặc định ban đầu đang là{" "}
                  <code className="font-mono font-semibold text-slate-700">0000</code>).
                </p>
                <div className="mt-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="shared-bulk-pin"
                      className="shrink-0 text-xs font-medium text-slate-700"
                    >
                      Mã PIN chung:
                    </label>
                    <input
                      id="shared-bulk-pin"
                      type="text"
                      inputMode="numeric"
                      maxLength={4}
                      value={sharedPinDraft}
                      onChange={(e) =>
                        setSharedPinDraft(
                          e.target.value.replace(/[^0-9]/g, "").slice(0, 4)
                        )
                      }
                      placeholder="0000"
                      className="h-9 w-28 rounded-lg border border-slate-200 bg-white px-3 text-center font-mono text-sm font-bold tracking-widest focus:border-[#2563EB] focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeClass && (
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={savingBulkPin || !/^[0-9]{4}$/.test(sharedPinDraft)}
                        onClick={() => void handleBulkSetPin("class")}
                        className="rounded-lg text-xs"
                      >
                        Áp dụng Lớp {activeClass.name}
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="sm"
                      disabled={savingBulkPin || !/^[0-9]{4}$/.test(sharedPinDraft)}
                      onClick={() => void handleBulkSetPin("all")}
                      className="rounded-lg text-xs"
                    >
                      {savingBulkPin ? "Đang cập nhật..." : "Áp dụng TẤT CẢ các lớp"}
                    </Button>
                  </div>
                </div>
              </Card>
            )}
          </div>

          {/* Right: Student Roster Table */}
          <Card className="overflow-hidden rounded-2xl border-slate-200 shadow-sm lg:col-span-7">
            <div className="space-y-3 border-b border-line bg-slate-50/80 px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {activeClass && renamingClass ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        value={renameClassValue}
                        onChange={(e) => setRenameClassValue(e.target.value)}
                        className="h-8 w-28 rounded-lg border border-primary bg-white px-2 text-xs font-semibold text-ink-primary focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleSaveRenameClass(activeClass)}
                        className="h-8 rounded-lg bg-[#2563EB] px-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8]"
                      >
                        Lưu
                      </button>
                      <button
                        type="button"
                        onClick={() => setRenamingClass(false)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <h2 className="text-sm font-bold text-slate-900">
                        {activeClass
                          ? `Danh sách Lớp ${activeClass.name} (${activeClass.students.length} học sinh)`
                          : "Danh sách Học sinh"}
                      </h2>
                      {activeClass && (
                        <button
                          type="button"
                          onClick={() => {
                            setRenameClassValue(activeClass.name);
                            setRenamingClass(true);
                          }}
                          title="Đổi tên lớp"
                          className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </>
                  )}
                  {activeClass && (
                    <Badge variant="default">
                      Niên khóa {activeClass.academic_year}
                    </Badge>
                  )}
                </div>
                {activeClass && (
                  <button
                    type="button"
                    disabled={deletingClass}
                    onClick={() => void handleDeleteClass(activeClass)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-medium text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"
                  >
                    {deletingClass ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="h-3.5 w-3.5" />
                    )}
                    Xóa lớp {activeClass.name}
                  </button>
                )}
              </div>

              {activeClass && activeClass.students.length > 0 && (
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Lọc nhanh tên hoặc mã học sinh trong lớp..."
                    className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 focus:border-[#2563EB] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="divide-y divide-slate-100">
              {!activeClass || activeClass.students.length === 0 ? (
                <p className="p-8 text-center text-sm text-ink-muted">
                  Chưa có học sinh nào trong lớp này. Hãy import file CSV định dạng{" "}
                  <code className="font-mono">STT, Họ tên, Lớp</code> bên trái.
                </p>
              ) : (
                activeClass.students
                  .filter((s) => {
                    const q = rosterSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      s.full_name.toLowerCase().includes(q) ||
                      (s.student_code ?? "").toLowerCase().includes(q)
                    );
                  })
                  .map((stu, idx) => {
                    const isEditing = editingStudentId === stu.id;
                    const isEditingPin = pinEditingStudentId === stu.id;
                    const isPinLocked = Boolean(
                      stu.pin_locked_until &&
                        new Date(stu.pin_locked_until).getTime() > Date.now()
                    );
                    return (
                      <div
                        key={stu.id}
                        className="px-5 py-3 text-sm hover:bg-slate-50/80"
                      >
                        {isEditing ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              type="text"
                              value={editStudentName}
                              onChange={(e) => setEditStudentName(e.target.value)}
                              className="h-8 min-w-[170px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium focus:border-[#2563EB] focus:outline-none"
                              placeholder="Họ và tên"
                            />
                            <input
                              type="text"
                              value={editStudentCode}
                              onChange={(e) => setEditStudentCode(e.target.value)}
                              className="h-8 w-24 rounded-lg border border-slate-300 bg-white px-2 font-mono text-xs focus:border-[#2563EB] focus:outline-none"
                              placeholder="Mã HS"
                            />
                            <select
                              value={editStudentClassId}
                              onChange={(e) =>
                                setEditStudentClassId(e.target.value)
                              }
                              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-medium focus:border-[#2563EB] focus:outline-none"
                            >
                              {classes.map((c) => (
                                <option key={c.id} value={c.id}>
                                  Lớp {c.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              disabled={savingEditStudent}
                              onClick={() => void handleSaveEditStudent(stu.id)}
                              className="h-8 rounded-lg bg-[#2563EB] px-3 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                            >
                              Lưu
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingStudentId(null)}
                              className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600"
                            >
                              Hủy
                            </button>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-xs text-slate-400">
                                    {String(idx + 1).padStart(2, "0")}.
                                  </span>
                                  <Link
                                    href={`/teacher/students/${stu.id}`}
                                    className="font-semibold text-slate-900 hover:text-[#2563EB]"
                                  >
                                    {stu.full_name}
                                  </Link>
                                  {stu.student_code && (
                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-500">
                                      {stu.student_code}
                                    </span>
                                  )}
                                  {isPinLocked && (
                                    <span className="rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 ring-1 ring-red-200">
                                      Khóa PIN
                                    </span>
                                  )}
                                </div>
                                <p className="pl-6 text-[11px] text-slate-500">
                                  {stu.last_login_at
                                    ? `Đăng nhập gần nhất: ${new Date(stu.last_login_at).toLocaleString("vi-VN")}`
                                    : "Chưa vào học lần nào"}
                                </p>
                              </div>

                              <div className="flex items-center gap-1">
                                {isPinLocked && (
                                  <button
                                    type="button"
                                    onClick={() => void handleUnlockPin(stu)}
                                    title="Mở khóa PIN cho học sinh"
                                    className="inline-flex h-8 items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 text-[11px] font-semibold text-amber-800 hover:bg-amber-100"
                                  >
                                    <Unlock className="h-3 w-3" />
                                    Mở khóa PIN
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPinEditingStudentId(
                                      isEditingPin ? null : stu.id
                                    );
                                    setPinDraftValue("0000");
                                  }}
                                  title="Đặt / Đổi mã PIN 4 số"
                                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8]"
                                >
                                  <KeyRound className="h-3.5 w-3.5" />
                                  Đổi PIN
                                </button>
                                <Link
                                  href={`/teacher/students/${stu.id}?tab=admin`}
                                  title="Mở hồ sơ & xử lý lỗi"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-white hover:text-[#2563EB]"
                                >
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </Link>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingStudentId(stu.id);
                                    setEditStudentName(stu.full_name);
                                    setEditStudentCode(stu.student_code ?? "");
                                    setEditStudentClassId(activeClass.id);
                                  }}
                                  title="Sửa tên / mã HS / chuyển lớp"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-white hover:text-slate-900"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeactivate(stu)}
                                  title="Xóa khỏi lớp"
                                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-slate-400 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            {isEditingPin && (
                              <div className="ml-6 flex flex-wrap items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-2">
                                <span className="text-xs font-medium text-slate-700">
                                  PIN mới (4 số):
                                </span>
                                <input
                                  type="text"
                                  inputMode="numeric"
                                  maxLength={4}
                                  value={pinDraftValue}
                                  onChange={(e) =>
                                    setPinDraftValue(
                                      e.target.value.replace(/[^0-9]/g, "").slice(0, 4)
                                    )
                                  }
                                  className="h-7 w-24 rounded-md border border-slate-300 bg-white px-2 text-center font-mono text-xs font-bold tracking-widest focus:border-[#2563EB] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={
                                    savingPin || !/^[0-9]{4}$/.test(pinDraftValue)
                                  }
                                  onClick={() => void handleSavePin(stu)}
                                  className="h-7 rounded-md bg-[#2563EB] px-2.5 text-xs font-semibold text-white hover:bg-[#1D4ED8] disabled:opacity-50"
                                >
                                  {savingPin ? "Đang lưu..." : "Lưu PIN"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setPinEditingStudentId(null)}
                                  className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs text-slate-600"
                                >
                                  Đóng
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
