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
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileImage,
  Loader2,
  Search,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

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
  };
  rows: AnalyticsRow[];
}

type StatusPillKey = "all" | "attempted" | "not_attempted" | "needs_review";

const columnHelper = createColumnHelper<AnalyticsRow>();

export function TeacherAnalyticsDashboard() {
  const [data, setData] = React.useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = React.useState(true);

  // "default" lets API auto-select first class + latest active lesson in 1 round-trip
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
        // Sync "default" sentinels to concrete IDs returned by server without triggering a second fetch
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

  // Reset pagination to page 1 when filters/search/class/unit change
  React.useEffect(() => {
    setPagination((prev) => ({ ...prev, pageIndex: 0 }));
  }, [classId, unitId, statusFilter, searchQuery]);

  const activeClassId =
    classId === "default" ? (data?.selectedClassId ?? "") : classId === "all" ? "" : classId;
  const activeUnitId =
    unitId === "default"
      ? (data?.selectedUnitId ?? 0)
      : unitId === "all"
        ? 0
        : Number(unitId || 0);
  const isSingleUnitMode = activeUnitId > 0;
  const isAllClassesView = !activeClassId;

  const rawRows = React.useMemo(() => data?.rows ?? [], [data?.rows]);

  // Pill counters (before status pill filter, scoped to current class + lesson + search)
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
        (r) => r.pendingWrittenReviews > 0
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
      return searchFilteredRows.filter((r) => r.pendingWrittenReviews > 0);
    }
    return searchFilteredRows;
  }, [searchFilteredRows, statusFilter]);

  const columns = React.useMemo(
    () => [
      columnHelper.accessor("studentCode", {
        id: "student",
        header: "Học sinh",
        sortingFn: (rowA, rowB) => {
          const codeA = rowA.original.studentCode || "";
          const codeB = rowB.original.studentCode || "";
          if (codeA && codeB) {
            const cmp = codeA.localeCompare(codeB, "vi", {
              numeric: true,
              sensitivity: "base",
            });
            if (cmp !== 0) return cmp;
          }
          return rowA.original.fullName.localeCompare(
            rowB.original.fullName,
            "vi"
          );
        },
        cell: (info) => {
          const row = info.row.original;
          return (
            <Link
              href={`/teacher/students/${row.studentId}?tab=submissions`}
              className="group flex items-center gap-2 whitespace-nowrap"
            >
              {row.studentCode && (
                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-500">
                  {row.studentCode}
                </span>
              )}
              <span className="font-medium text-ink-primary transition-colors group-hover:text-primary">
                {row.fullName}
              </span>
              {isAllClassesView && (
                <span className="rounded border border-slate-200 bg-canvas px-1.5 py-0.2 text-[10px] font-medium text-ink-muted">
                  {row.className}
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
            return (
              <Badge
                variant={
                  r.unitsCompleted > 0
                    ? "success"
                    : r.unitsAttempted > 0
                      ? "warning"
                      : "default"
                }
                className="font-mono text-[11px]"
              >
                {r.attemptsDisplay}
              </Badge>
            );
          },
        }
      ),
      columnHelper.accessor("attempt1Score", {
        header: isSingleUnitMode ? "Điểm Lần 1" : "Điểm TB Lần 1",
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums text-ink-secondary">
            {info.getValue() !== null ? `${info.getValue()}` : "—"}
          </span>
        ),
      }),
      columnHelper.accessor("finalScore", {
        header: isSingleUnitMode ? "Điểm Lần 2 (Chốt)" : "Điểm TB tích lũy",
        cell: (info) => {
          const r = info.row.original;
          const score = info.getValue();
          return (
            <div className="flex items-center gap-1.5 font-mono tabular-nums">
              <span className="text-sm font-semibold text-ink-primary">
                {score !== null ? `${score}` : "—"}
              </span>
              {r.improvement > 0 && (
                <span className="rounded bg-status-success-bg px-1.5 py-0.5 text-[10px] font-semibold text-status-success-text">
                  +{r.improvement}
                </span>
              )}
            </div>
          );
        },
      }),
      columnHelper.accessor("totalMinutes", {
        header: "Thời gian (phút)",
        cell: (info) => (
          <span className="font-mono text-xs tabular-nums text-ink-secondary">
            {info.getValue()} phút
          </span>
        ),
      }),
      columnHelper.accessor("badgesEarned", {
        header: "Huy hiệu Game",
        cell: (info) => {
          const count = info.getValue();
          return (
            <span
              className={cn(
                "whitespace-nowrap font-mono text-xs tabular-nums",
                count > 0 ? "font-semibold text-accent-teal" : "text-ink-muted"
              )}
            >
              {count} huy hiệu
            </span>
          );
        },
      }),
      columnHelper.display({
        id: "actions",
        header: "Thao tác",
        cell: (info) => {
          const r = info.row.original;
          return (
            <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
              <Link
                href={`/teacher/students/${r.studentId}?tab=submissions`}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-ink-primary transition-colors hover:border-slate-300 hover:bg-slate-50"
              >
                <FileImage className="h-3.5 w-3.5 text-primary" />
                Bài &amp; Ảnh
                {r.pendingWrittenReviews > 0 && (
                  <span className="ml-0.5 rounded-full bg-status-warning-bg px-1.5 font-mono text-[10px] text-status-warning-text">
                    {r.pendingWrittenReviews}
                  </span>
                )}
              </Link>
              <Link
                href={`/teacher/students/${r.studentId}?tab=ai_eval`}
                className="inline-flex h-7 items-center justify-center gap-1 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-ink-secondary transition-colors hover:border-accent-teal/40 hover:bg-status-success-bg/40 hover:text-ink-primary"
              >
                <Sparkles className="h-3.5 w-3.5 text-accent-teal" />
                Nhận xét AI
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
        label: "Cần chấm tự luận",
        count: pillCounts.needs_review,
      },
    ];

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-ink-primary sm:text-2xl">
            Thống kê Học tập &amp; Đánh giá AI
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Theo dõi nhanh theo từng lớp, từng bài học hoặc tổng hợp cả khóa — tối ưu cho quy mô nhiều lớp (80–90 học sinh).
          </p>
        </div>

        <Button
          type="button"
          variant="secondary"
          size="md"
          disabled={visibleRows.length === 0}
          onClick={handleExportCsv}
        >
          <Download className="h-4 w-4" />
          Xuất bảng điểm (.csv)
        </Button>
      </div>

      {/* 4 Compact KPI Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Tỷ lệ làm bài</span>
            <Users className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
            {kpis?.completionRate ?? 0}%
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Tổng số {kpis?.totalStudents ?? 0} học sinh
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>
              {isSingleUnitMode ? "Điểm TB bài này" : "Điểm TB tích lũy"}
            </span>
            <TrendingUp className="h-4 w-4 text-accent-teal" />
          </div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold tabular-nums text-ink-primary">
              {kpis?.avgFinalScore ?? 0}
            </span>
            <span className="text-xs text-ink-muted">/ 10</span>
            {(kpis?.avgImprovement ?? 0) > 0 && (
              <Badge variant="success" className="py-0 text-[10px]">
                +{kpis?.avgImprovement}đ Lần 2
              </Badge>
            )}
          </div>
          <p className="mt-0.5 text-xs text-ink-muted">
            {isSingleUnitMode
              ? "Điểm chốt sau 2 lượt làm"
              : "Trung bình các bài đã làm"}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Thời gian TB</span>
            <Clock className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
            {kpis?.avgStudyMinutes ?? 0}{" "}
            <span className="font-sans text-sm font-normal text-ink-muted">
              phút
            </span>
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Tính theo đồng hồ máy chủ
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between text-xs font-medium text-ink-muted">
            <span>Cần chấm tự luận</span>
            <AlertCircle
              className={cn(
                "h-4 w-4",
                (kpis?.pendingWrittenReviews ?? 0) > 0
                  ? "text-status-warning-text"
                  : "text-ink-muted"
              )}
            />
          </div>
          <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-ink-primary">
            {kpis?.pendingWrittenReviews ?? 0}
          </p>
          <p className="mt-0.5 text-xs text-ink-muted">
            Ảnh mờ hoặc AI cần GV rà soát
          </p>
        </Card>
      </div>

      {/* Unified Toolbar: Direct Class Tabs + Search/Lesson Selector + Status Filter Pills */}
      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
        {/* Row 1: Direct Class Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => setClassId("all")}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
              isAllClassesView
                ? "border-primary bg-primary text-white"
                : "border-slate-200 bg-white text-ink-secondary hover:border-slate-300 hover:bg-slate-50 hover:text-ink-primary"
            )}
          >
            <span>Tất cả</span>
            <span
              className={cn(
                "rounded px-1.5 py-0.2 font-mono text-[11px]",
                isAllClassesView
                  ? "bg-white/20 text-white"
                  : "bg-slate-100 text-slate-500"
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
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors",
                  isActive
                    ? "border-primary bg-primary text-white"
                    : "border-slate-200 bg-white text-ink-secondary hover:border-slate-300 hover:bg-slate-50 hover:text-ink-primary"
                )}
              >
                <span>Lớp {cls.name}</span>
                <span
                  className={cn(
                    "rounded px-1.5 py-0.2 font-mono text-[11px]",
                    isActive
                      ? "bg-white/20 text-white"
                      : "bg-slate-100 text-slate-500"
                  )}
                >
                  {cls.studentCount}
                </span>
              </button>
            );
          })}
        </div>

        {/* Row 2: Search + Per-Lesson / Aggregate Mode Selector */}
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm nhanh theo mã HS hoặc họ tên..."
              className="h-9 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-ink-primary focus:border-primary focus:outline-none sm:text-sm"
            />
          </div>

          <select
            value={activeUnitId > 0 ? String(activeUnitId) : "all"}
            onChange={(e) => setUnitId(e.target.value)}
            aria-label="Chọn bài học hoặc chế độ tổng hợp"
            className="h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-ink-primary focus:border-primary focus:outline-none sm:w-auto sm:min-w-[290px] sm:max-w-md sm:text-sm"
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

        {/* Row 3: Quick Status Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5">
          {statusPills.map((pill) => {
            const active = statusFilter === pill.key;
            return (
              <button
                key={pill.key}
                type="button"
                onClick={() => setStatusFilter(pill.key)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  active
                    ? "border-primary/40 bg-primary-soft text-primary"
                    : "border-slate-200 bg-canvas text-ink-secondary hover:border-slate-300 hover:bg-slate-50 hover:text-ink-primary"
                )}
              >
                <span>{pill.label}</span>
                <span
                  className={cn(
                    "font-mono text-[11px]",
                    active ? "text-primary" : "text-ink-muted"
                  )}
                >
                  ({pill.count})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Student Table with Pagination */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-14 text-sm text-ink-muted">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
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
                      className="border-b border-slate-200 bg-canvas text-xs font-semibold text-ink-secondary"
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
                              "select-none whitespace-nowrap px-4 py-2.5",
                              canSort && "cursor-pointer hover:text-ink-primary",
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
                        className="px-4 py-10 text-center text-sm text-ink-muted"
                      >
                        Không có học sinh nào khớp bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    table.getRowModel().rows.map((row) => (
                      <tr
                        key={row.id}
                        className="transition-colors hover:bg-slate-50/80"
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
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-canvas/50 px-4 py-3 text-xs text-ink-secondary">
              {/* <div>
                Hiển thị{" "}
                <strong className="font-mono text-ink-primary">
                  {startRow}–{endRow}
                </strong>{" "}
                trên{" "}
                <strong className="font-mono text-ink-primary">
                  {totalFiltered}
                </strong>{" "}
                học sinh
              </div> */}

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5">
                  <span className="text-ink-muted">Mỗi trang:</span>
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
                          "rounded-md px-2 py-0.5 font-mono text-[11px] font-medium transition-colors",
                          currentPageSize === opt.value
                            ? "bg-primary-soft text-primary"
                            : "text-ink-muted hover:text-ink-primary"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {pageCount > 1 && (
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-[11px] text-ink-muted">
                      Trang {currentPageIndex + 1}/{pageCount}
                    </span>
                    <button
                      type="button"
                      disabled={!table.getCanPreviousPage()}
                      onClick={() => table.previousPage()}
                      aria-label="Trang trước"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 disabled:opacity-40"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={!table.getCanNextPage()}
                      onClick={() => table.nextPage()}
                      aria-label="Trang tiếp"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-ink-secondary hover:bg-slate-50 disabled:opacity-40"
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
