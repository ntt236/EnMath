"use client";

import * as React from "react";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Plus,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

interface StudentRow {
  id: string;
  student_code: string | null;
  full_name: string;
  last_login_at: string | null;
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

  // Detect optional header row (e.g. "STT, Họ tên, Lớp" or "Họ và tên, Lớp")
  const firstCells = splitCsvLine(lines[0]);
  const lowerFirst = firstCells.map((c) => c.toLowerCase());
  const looksLikeHeader = lowerFirst.some((c) =>
    /^(stt|tt|họ\s*(và\s*)?tên|ho\s*(va\s*)?ten|tên\s*học\s*sinh|full[_\s]?name|lớp|lop|class)$/.test(
      c
    )
  );

  if (looksLikeHeader) {
    startIdx = 1;
    lowerFirst.forEach((c, idx) => {
      if (/(họ|ho|tên|ten|name)/.test(c) && !/(lớp|lop|class|stt)/.test(c)) {
        nameCol = idx;
      } else if (/(lớp|lop|class)/.test(c)) {
        classCol = idx;
      }
    });
  }

  const parsed: ParsedStudentCsvRow[] = [];

  for (let i = startIdx; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    if (cells.length === 0) continue;

    let fullName = "";
    let className = "";

    if (nameCol !== -1) {
      fullName = cells[nameCol] ?? "";
      className = classCol !== -1 ? cells[classCol] ?? "" : "";
    } else if (cells.length >= 3 && /^\d+$/.test(cells[0])) {
      // Format: STT, Họ tên, Lớp
      fullName = cells[1] ?? "";
      className = cells[2] ?? "";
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

    if (fullName.length >= 2) {
      parsed.push({
        fullName,
        className: className || undefined,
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
  const [savingStudent, setSavingStudent] = React.useState(false);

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
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setNotice({
        type: "success",
        text: `Đã thêm học sinh ${fullName.trim()} vào lớp ${activeClass?.name ?? ""}.`,
      });
      setFullName("");
      setStudentCode("");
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
      "\uFEFFSTT,Họ tên,Lớp\n1,Nguyễn Minh Anh,9A1\n2,Trần Gia Bảo,9A1\n3,Lê Thị Thu Hà,9A2\n";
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
                Hỗ trợ cả 2 kiểu: <code className="font-mono">STT, Họ tên, Lớp</code> hoặc{" "}
                <code className="font-mono">Họ tên, Lớp</code> (có thể nhập nhiều lớp cùng 1 file).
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
                          {r.className ?? activeClass?.name ?? "—"}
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
          </div>

          {/* Right: Student Roster Table */}
          <Card className="overflow-hidden lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-subtle/60 px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-ink-primary">
                  {activeClass
                    ? `Danh sách Lớp ${activeClass.name} (${activeClass.students.length} học sinh)`
                    : "Danh sách Học sinh"}
                </h2>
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-status-error-border bg-white px-2.5 py-1.5 text-xs font-medium text-status-error-text transition-colors hover:bg-status-error-bg disabled:opacity-50"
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

            <div className="divide-y divide-line">
              {!activeClass || activeClass.students.length === 0 ? (
                <p className="p-8 text-center text-sm text-ink-muted">
                  Chưa có học sinh nào trong lớp này. Hãy import file CSV định dạng{" "}
                  <code className="font-mono">STT, Họ tên, Lớp</code> bên trái.
                </p>
              ) : (
                activeClass.students.map((stu, idx) => (
                  <div
                    key={stu.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm hover:bg-surface-hover/50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-ink-muted">
                          {String(idx + 1).padStart(2, "0")}.
                        </span>
                        <span className="font-medium text-ink-primary">
                          {stu.full_name}
                        </span>
                        {stu.student_code && (
                          <span className="font-mono text-[11px] text-ink-muted">
                            ({stu.student_code})
                          </span>
                        )}
                      </div>
                      <p className="pl-6 text-[11px] text-ink-muted">
                        {stu.last_login_at
                          ? `Đăng nhập gần nhất: ${new Date(stu.last_login_at).toLocaleString("vi-VN")}`
                          : "Chưa vào học lần nào"}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleDeactivate(stu)}
                      title="Xóa khỏi lớp"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-transparent text-ink-muted hover:border-status-error-border hover:bg-status-error-bg hover:text-status-error-text"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
