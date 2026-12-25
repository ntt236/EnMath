"use client";

import * as React from "react";
import Link from "next/link";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getPaginationRowModel,
  flexRender,
  createColumnHelper,
  type SortingState,
  type PaginationState,
} from "@tanstack/react-table";
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileImage,
  Loader2,
  Search,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  Wrench,
} from "lucide-react";
import { cn, compareVietnameseStudentName } from "@/lib/utils";

export interface AnalyticsRow {
  studentId: string;
  fullName: string;
  studentCode: string;
  classId: string;
  className: string;
  unitsAttempted: number;
  unitsCompleted: number;
  attemptsUsed: number;
  attemptsDisplay: string;
  attempt1Score: number | null;
  finalScore: number | null;
  improvement: number;
  totalMinutes: number;
  badgesEarned: number;
  pendingWrittenReviews: number;
  aiFailedCount?: number;
  hasAiEval: boolean;
  lastLoginAt: string | null;
}

interface AnalyticsPayload {
  classes: Array<{
    id: string;
    name: string;
    academic_year?: string;
    studentCount: number;
  }>;
  totalAllStudents: number;
  selectedClassId: string;
  selectedUnitId: number;
  units: Array<{ id: number; label: string }>;
  kpis: {
    totalStudents: number;
    completionRate: number;
    avgFinalScore: number;
    avgImprovement: number;
    avgStudyMinutes: number;
    pendingWrittenReviews: number;
    aiFailedCount?: number;
  };
  rows: AnalyticsRow[];
}

type StatusPillKey = "all" | "attempted" | "not_attempted" | "needs_review";

const columnHelper = createColumnHelper<AnalyticsRow>();

export function TeacherAnalyticsDashboard() {
  const [data, setData] = React.useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  const [classId, setClassId] = React.useState<string>("default");
  const [unitId, setUnitId] = React.useState<string>("default");
  const skipNextFetchRef = React.useRef(false);
  const [statusFilter, setStatusFilter] = React.useState<StatusPillKey>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pagination, setPagination] = React.useState<PaginationState>({
    pageIndex: 0,
    pageSize: 15,
  });

  const loadAnalytics = React.useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (classId) qs.set("classId", classId);
      if (unitId) qs.set("unitId", unitId);
      const res = await fetch(`/api/teacher/analytics?${qs.toString()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = (await res.json()) as AnalyticsPayload;
        setData(json);
        if (classId === "default" || unitId === "default") {
          skipNextFetchRef.current = true;
          if (classId === "default") {
            setClassId(json.selectedClassId || "all");
          }
          if (unitId === "default") {
            setUnitId(
              json.selectedUnitId > 0 ? String(json.selectedUnitId) : "all"
            );
          }
        }
      }
    } finally {
      setLoading(false);
    }
  }, [classId, unitId]);

  React.useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }
    void loadAnalytics();
  }, [loadAnalytics]);

  React.useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [classId, unitId, statusFilter, searchQuery]);

  const activeClassId =
    classId === "default"
      ? (data?.selectedClassId ?? "")
      : classId === "all"
        ? ""
        : classId;
  const activeUnitId =
    unitId === "default"
      ? (data?.selectedUnitId ?? 0)
      : unitId === "all"
        ? 0
        : Number(unitId || 0);
  const isSingleUnitMode = activeUnitId > 0;
  const isAllClassesView = !activeClassId;

  const rawRows = React.useMemo(() => data?.rows ?? [], [data?.rows]);

  const searchFilteredRows = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rawRows;
    return rawRows.filter(
      (r) =>
        r.fullName.toLowerCase().includes(q) ||
        r.studentCode.toLowerCase().includes(q) ||
        r.className.toLowerCase().includes(q)
    );
  }, [rawRows, searchQuery]);

  const pillCounts = React.useMemo(
    () => ({
      all: searchFilteredRows.length,
      attempted: searchFilteredRows.filter((r) => r.unitsAttempted > 0).length,
      not_attempted: searchFilteredRows.filter((r) => r.unitsAttempted === 0)
        .length,
      needs_review: searchFilteredRows.filter(
        (r) => r.pendingWrittenReviews > 0 || (r.aiFailedCount ?? 0) > 0
      ).length,
    }),
    [searchFilteredRows]
  );

  const visibleRows = React.useMemo(() => {
    if (statusFilter === "attempted") {
      return searchFilteredRows.filter((r) => r.unitsAttempted > 0);
    }
    if (statusFilter === "not_attempted") {
      return searchFilteredRows.filter((r) => r.unitsAttempted === 0);
    }
    if (statusFilter === "needs_review") {
      return searchFilteredRows.filter(
        (r) => r.pendingWrittenReviews > 0 || (r.aiFailedCount ?? 0) > 0
      );
    }
    return searchFilteredRows;
  }, [searchFilteredRows, statusFilter]);

  const columns = React.useMemo(
    () => [
      columnHelper.accessor("fullName", {
        id: "student",
        header: "Học sinh",
        sortingFn: (rowA, rowB) =>
          compareVietnameseStudentName(
            rowA.original.fullName,
            rowB.original.fullName
          ),
        cell: (info) => {
          const row = info.row.original;
          return (
            <Link
              href={`/teacher/students/${row.studentId}?tab=submissions`}
              className="group flex items-center gap-2 whitespace-nowrap"
            >
              {row.studentCode && (
                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600">
                  {row.studentCode}
                </span>
              )}
              <span className="font-semibold text-slate-900 transition-colors group-hover:text-[#2563EB]">
                {row.fullName}
              </span>
              {isAllClassesView && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                  {row.className}
                </span>
              )}
              {(row.aiFailedCount ?? 0) > 0 && (
                <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold text-red-700 ring-1 ring-red-200">
                  Lỗi AI ({row.aiFailedCount})
                </span>
              )}
            </Link>
          );
        },
      }),
      columnHelper.accessor(
        (row) => (isSingleUnitMode ? row.attemptsUsed : row.unitsCompleted),
        {
          id: "progress",
          header: isSingleUnitMode ? "Lượt làm" : "Tiến độ",
          cell: (info) => {
            const r = info.row.original;
            const tone =
              r.unitsCompleted > 0
                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                : r.unitsAttempted > 0
                  ? "bg-amber-50 text-amber-800 ring-amber-200"
                  : "bg-slate-100 text-slate-600 ring-slate-200";
            return (
              <span
                className={cn(
                  "inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ring-1",
                  tone
                )}
              >
                {r.attemptsDisplay}
              </span>
            );
          },
        }
      ),
      columnHelper.accessor("attempt1Score", {
        header: isSingleUnitMode ? "Điểm Lần 1" : "TB Lần 1",
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums text-slate-600">
            {info.getValue() !== null ? `${info.getValue()}` : "—"}
          </span>
        ),
      }),
      columnHelper.accessor("finalScore", {
        header: isSingleUnitMode ? "Điểm Chốt" : "TB Tích lũy",
        cell: (info) => {
          const r = info.row.original;
          const score = info.getValue();
          return (
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <span className="text-sm font-bold text-slate-900">
                {score !== null ? `${score}` : "—"}
              </span>
              {r.improvement > 0 && (
                <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  +{r.improvement}
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("totalMinutes", {
        header: "Thời gian",
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums text-slate-600">
            {info.getValue()} phút
          </span>
        ),
      }),
      columnHelper.accessor("badgesEarned", {
        header: "Huy hiệu",
        cell: (info) => {
          const count = info.getValue();
          return (
            <span
              className={cn(
                "whitespace-nowrap font-mono text-xs tabular-nums",
                count > 0 ? "font-semibold text-teal-700" : "text-slate-400"
              )}
            >
              {count} huy hiệu
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác & Xử lý",
        cell: (info) => {
          const r = info.row.original;
          return (
            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
              <Link
                href={`/teacher/students/${r.studentId}?tab=submissions`}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <FileImage className="h-3.5 w-3.5 text-[#2563EB]" />
                Bài &amp; Ảnh
                {r.pendingWrittenReviews > 0 && (
                  <span className="ml-0.5 rounded-full bg-amber-100 px-1.5 font-mono text-[10px] font-semibold text-amber-800">
                    {r.pendingWrittenReviews}
                  </span>
                )}
              </Link>
              <Link
                href={`/teacher/students/${r.studentId}?tab=ai_eval`}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-teal-300 hover:bg-teal-50/50"
              >
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                Nhận xét AI
              </Link>
              <Link
                href={`/teacher/students/${r.studentId}?tab=admin`}
                title="Mở khóa bài, reset lượt làm hoặc sửa thông tin"
                className="inline-flex h-7 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-600 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-[#1D4ED8]"
              >
                <Wrench className="h-3.5 w-3.5" />
                <span className="hidden xl:inline">Quản lý</span>
              </Link>
            </div>
          );
        },
      }),
    ],
    [isSingleUnitMode, isAllClassesView]
  );

  const table = useReactTable({
    data: visibleRows,
    columns,
    state: { sorting, pagination },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  });

  const handleExportCsv = () => {
    if (visibleRows.length === 0) return;
    const progressCol = isSingleUnitMode ? "LuotLam" : "TienDo";
    const finalCol = isSingleUnitMode ? "DiemLan2Chot" : "DiemTBTichLuy";
    const header = `MaHS,HoTen,Lop,${progressCol},DiemLan1,${finalCol},TienBo,ThoiGianPhut,HuyHieuGame\n`;
    const body = visibleRows
      .map(
        (r) =>
          `"${r.studentCode}","${r.fullName.replace(/"/g, '""')}","${r.className}","${r.attemptsDisplay}",${r.attempt1Score ?? ""},${r.finalScore ?? ""},${r.improvement},${r.totalMinutes},${r.badgesEarned}`
      )
      .join("\n");
    const blob = new Blob(["\uFEFF" + header + body], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Bang_Thong_Ke_Math9_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const kpis = data?.kpis;
  const totalFiltered = visibleRows.length;
  const pageCount = Math.max(1, table.getPageCount());
  const currentPageIndex = table.getState().pagination.pageIndex;
  const currentPageSize = table.getState().pagination.pageSize;
  const startRow =
    totalFiltered === 0 ? 0 : currentPageIndex * currentPageSize + 1;
  const endRow = Math.min(
    totalFiltered,
    (currentPageIndex + 1) * currentPageSize
  );

  const statusPills: Array<{
    key: StatusPillKey;
    label: string;
    count: number;
  }> = [
    { key: "all", label: "Tất cả", count: pillCounts.all },
    { key: "attempted", label: "Đã làm bài", count: pillCounts.attempted },
    {
      key: "not_attempted",
      label: "Chưa làm bài",
      count: pillCounts.not_attempted,
    },
    {
      key: "needs_review",
      label: "Cần chấm / Lỗi AI",
      count: pillCounts.needs_review,
    },
  ];

  const aiFailedTotal = kpis?.aiFailedCount ?? 0;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Thống kê Học tập &amp; Đánh giá AI
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Theo dõi nhanh tiến độ từng lớp, từng bài học và can thiệp trực tiếp khi học sinh gặp sự cố.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/teacher/incidents"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50"
          >
            <ShieldAlert className="h-4 w-4 text-[#2563EB]" />
            Xử lý sự cố
          </Link>
          <button
            type="button"
            disabled={visibleRows.length === 0}
            onClick={handleExportCsv}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#2563EB] px-4 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Xuất bảng điểm (.csv)
          </button>
        </div>
      </div>

      {/* Live Error / Review Alert Strip */}
      {(aiFailedTotal > 0 || (kpis?.pendingWrittenReviews ?? 0) > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs text-amber-900">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            <span>
              {aiFailedTotal > 0 && (
                <strong>{aiFailedTotal} bài tự luận bị lỗi AI</strong>
              )}
              {aiFailedTotal > 0 && (kpis?.pendingWrittenReviews ?? 0) > 0 && " · "}
              {(kpis?.pendingWrittenReviews ?? 0) > 0 && (
                <strong>
                  {kpis?.pendingWrittenReviews} bài tự luận cần giáo viên rà soát
                </strong>
              )}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {aiFailedTotal > 0 && (
              <Link
                href="/teacher/incidents"
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
              >
                Chấm lại AI ngay →
              </Link>
            )}
            {(kpis?.pendingWrittenReviews ?? 0) > 0 && (
              <Link
                href="/teacher/submissions"
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100"
              >
                Mở duyệt ảnh →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* 4 Clean KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Tỷ lệ làm bài
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#2563EB]">
              <Users className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {kpis?.completionRate ?? 0}%
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Tổng số {kpis?.totalStudents ?? 0} học sinh
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              {isSingleUnitMode ? "Điểm TB bài này" : "Điểm TB tích lũy"}
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <TrendingUp className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-bold tabular-nums text-slate-900">
              {kpis?.avgFinalScore ?? 0}
            </span>
            <span className="text-xs text-slate-400">/ 10</span>
            {(kpis?.avgImprovement ?? 0) > 0 && (
              <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                +{kpis?.avgImprovement}đ Lần 2
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            {isSingleUnitMode
              ? "Điểm chốt sau 2 lượt làm"
              : "Trung bình các bài đã làm"}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Thời gian TB
            </span>
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Clock className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {kpis?.avgStudyMinutes ?? 0}{" "}
            <span className="font-sans text-sm font-normal text-slate-500">
              phút
            </span>
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Tính theo đồng hồ máy chủ
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">
              Cần chấm / Lỗi AI
            </span>
            <span
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-xl",
                (kpis?.pendingWrittenReviews ?? 0) + aiFailedTotal > 0
                  ? "bg-amber-50 text-amber-600"
                  : "bg-slate-100 text-slate-500"
              )}
            >
              <AlertCircle className="h-4 w-4" />
            </span>
          </div>
          <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-slate-900">
            {(kpis?.pendingWrittenReviews ?? 0) + aiFailedTotal}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Ảnh mờ hoặc AI cần GV rà soát
          </p>
        </div>
      </div>

      {/* Unified Filter Toolbar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        {/* Class Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setClassId("all")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              isAllClassesView
                ? "border-[#2563EB] bg-[#2563EB] text-white"
                : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
            )}
          >
            <span>Tất cả</span>
            <span
              className={cn(
                "rounded px-1.5 font-mono text-[11px]",
                isAllClassesView
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-600"
              )}
            >
              {data?.totalAllStudents ?? 0}
            </span>
          </button>

          {(data?.classes ?? []).map((cls) => {
            const isActive = activeClassId === cls.id;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => setClassId(cls.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
                  isActive
                    ? "border-[#2563EB] bg-[#2563EB] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                )}
              >
                <span>Lớp {cls.name}</span>
                <span
                  className={cn(
                    "rounded px-1.5 font-mono text-[11px]",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {cls.studentCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + Lesson Selector */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo mã HS hoặc họ tên..."
              className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-900 focus:border-[#2563EB] focus:bg-white focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={activeUnitId > 0 ? String(activeUnitId) : "all"}
            onChange={(e) => setUnitId(e.target.value)}
            aria-label="Chọn bài học hoặc chế độ tổng hợp"
            className="h-9 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 focus:border-[#2563EB] focus:outline-none sm:w-auto sm:min-w-[300px] sm:max-w-md sm:text-sm"
          >
            <option value="all">
              Tổng hợp tất cả {data?.units.length || 16} bài học
            </option>
            {(data?.units ?? []).map((u) => (
              <option key={u.id} value={String(u.id)}>
                {u.label}
              </option>
            ))}
          </select>
        </div>

        {/* Status Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {statusPills.map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-blue-200 bg-blue-50 font-semibold text-[#1D4ED8]"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:border-slate-300 hover:bg-slate-100"
                )}
              >
                <span>{pill.label}</span>
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    active ? "text-[#1D4ED8]" : "text-slate-400"
                  )}
                >
                  ({pill.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
            Đang tải bảng thống kê...
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  {table.getHeaderGroups().map((hg) => (
                    <tr
                      key={hg.id}
                      className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold text-slate-600"
                    >
                      {hg.headers.map((header) => {
                        const canSort = header.column.getCanSort();
                        return (
                          <th
                            key={header.id}
                            onClick={
                              canSort
                                ? header.column.getToggleSortingHandler()
                                : undefined
                            }
                            className={cn(
                              "select-none whitespace-nowrap px-4 py-3",
                              canSort && "cursor-pointer hover:text-slate-900",
                              header.id === "actions" && "text-right"
                            )}
                          >
                            <span
                              className={cn(
                                "inline-flex items-center gap-1",
                                header.id === "actions" && "justify-end"
                              )}
                            >
                              {flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                              {canSort && (
                                <ArrowUpDown className="h-3 w-3 opacity-60" />
                              )}
                            </span>
                          </th>
                        );
                      })}
                    </tr>
                  ))}
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {table.getRowModel().rows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={columns.length}
                        className="px-4 py-12 text-center text-sm text-slate-500"
                      >
                        Không có học sinh nào khớp bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-blue-50/35"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id} className="px-4 py-2.5">
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-xs text-slate-600">
              <div>
                Hiển thị{" "}
                <strong className="font-mono text-slate-900">
                  {startRow}–{endRow}
                </strong>{" "}
                trên{" "}
                <strong className="font-mono text-slate-900">
                  {totalFiltered}
                </strong>{" "}
                học sinh
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">Mỗi trang:</span>
                  <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">
                    {[
                      { label: "15", value: 15 },
                      { label: "30", value: 30 },
                      { label: "Tất cả", value: 9999 },
                    ].map((opt) => (
                      <button
                        key={opt.label}
                        type="button"
                        onClick={() =>
                          setPagination({ pageIndex: 0, pageSize: opt.value })
                        }
                        className={cn(
                          "rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold transition-colors",
                          currentPageSize === opt.value
                            ? "bg-blue-50 text-[#1D4ED8]"
                            : "text-slate-500 hover:text-slate-900"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {pageCount > 1 && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-slate-500">
                      Trang {currentPageIndex + 1}/{pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={!table.getCanPreviousPage()}
                      onClick={() => table.previousPage()}
                      aria-label="Trang trước"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!table.getCanNextPage()}
                      onClick={() => table.nextPage()}
                      aria-label="Trang tiếp"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
