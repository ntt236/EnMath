"use client";

import * as React from "react";

interface RealLifeSceneSvgProps {
  questionNumber: number;
}

/**
 * Illustrated SVG scenes for Game 3 (Math in Real Life — Toán học quanh ta):
 * Supermarket, pens, notebooks, VND price tags, and movie/receipt calculations.
 */
export function RealLifeSceneSvg({ questionNumber }: RealLifeSceneSvgProps) {
  // Q3: 2 pens x 10,000 VND each
  if (questionNumber === 3) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1.5 text-xs font-medium text-ink-secondary">
          Tình huống siêu thị · Mua 2 cây bút (10.000 VND / cây)
        </span>
        <svg viewBox="0 0 360 130" className="h-32 w-full max-w-md">
          {/* Pen 1 */}
          <g transform="translate(36, 28)">
            <rect x="0" y="16" width="84" height="16" rx="4" fill="#EFF6FF" stroke="#2563EB" strokeWidth={2} />
            <polygon points="84,16 102,24 84,32" fill="#2563EB" />
            <rect x="10" y="12" width="22" height="4" rx="2" fill="#0D9488" />
            <rect x="6" y="42" width="90" height="24" rx="6" fill="#FFFBEB" stroke="#FDE68A" strokeWidth={1.5} />
            <text x="51" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
              10.000 VND
            </text>
          </g>

          <text x="160" y="58" textAnchor="middle" fontSize="20" fontWeight="700" fill="#64748B">
            +
          </text>

          {/* Pen 2 */}
          <g transform="translate(182, 28)">
            <rect x="0" y="16" width="84" height="16" rx="4" fill="#EFF6FF" stroke="#2563EB" strokeWidth={2} />
            <polygon points="84,16 102,24 84,32" fill="#2563EB" />
            <rect x="10" y="12" width="22" height="4" rx="2" fill="#0D9488" />
            <rect x="6" y="42" width="90" height="24" rx="6" fill="#FFFBEB" stroke="#FDE68A" strokeWidth={1.5} />
            <text x="51" y="58" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
              10.000 VND
            </text>
          </g>

          {/* Total badge */}
          <rect x="296" y="34" width="54" height="42" rx="10" fill="#ECFDF5" stroke="#A7F3D0" strokeWidth={1.5} />
          <text x="323" y="52" textAnchor="middle" fontSize="10" fontWeight="600" fill="#065F46">
            TOTAL
          </text>
          <text x="323" y="67" textAnchor="middle" fontSize="12" fontWeight="700" fill="#065F46">
            ? VND
          </text>
        </svg>
      </div>
    );
  }

  // Q7: 2 notebooks (10,000 VND each) + 1 pen = 25,000 VND
  if (questionNumber === 7) {
    return (
      <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
        <span className="mb-1.5 text-xs font-medium text-ink-secondary">
          Hóa đơn văn phòng phẩm · 2 quyển vở + 1 cây bút = 25.000 VND
        </span>
        <svg viewBox="0 0 380 135" className="h-32 w-full max-w-md">
          {/* Notebook 1 */}
          <g transform="translate(18, 22)">
            <rect x="0" y="0" width="52" height="62" rx="6" fill="#EFF6FF" stroke="#2563EB" strokeWidth={2} />
            <line x1="10" y1="0" x2="10" y2="62" stroke="#2563EB" strokeWidth={1.5} />
            <line x1="18" y1="20" x2="44" y2="20" stroke="#94A3B8" strokeWidth={1.5} />
            <line x1="18" y1="32" x2="44" y2="32" stroke="#94A3B8" strokeWidth={1.5} />
            <text x="26" y="80" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">
              10.000 VND
            </text>
          </g>

          {/* Notebook 2 */}
          <g transform="translate(82, 22)">
            <rect x="0" y="0" width="52" height="62" rx="6" fill="#EFF6FF" stroke="#2563EB" strokeWidth={2} />
            <line x1="10" y1="0" x2="10" y2="62" stroke="#2563EB" strokeWidth={1.5} />
            <line x1="18" y1="20" x2="44" y2="20" stroke="#94A3B8" strokeWidth={1.5} />
            <line x1="18" y1="32" x2="44" y2="32" stroke="#94A3B8" strokeWidth={1.5} />
            <text x="26" y="80" textAnchor="middle" fontSize="10" fontWeight="700" fill="#1E293B">
              10.000 VND
            </text>
          </g>

          <text x="150" y="58" textAnchor="middle" fontSize="18" fontWeight="700" fill="#64748B">
            +
          </text>

          {/* 1 Pen */}
          <g transform="translate(166, 36)">
            <rect x="0" y="8" width="58" height="14" rx="4" fill="#F0FDFA" stroke="#0D9488" strokeWidth={2} />
            <polygon points="58,8 72,15 58,22" fill="#0D9488" />
            <rect x="2" y="34" width="68" height="22" rx="6" fill="#FFFBEB" stroke="#FDE68A" strokeWidth={1.5} />
            <text x="36" y="49" textAnchor="middle" fontSize="11" fontWeight="700" fill="#92400E">
              ? VND
            </text>
          </g>

          <text x="252" y="58" textAnchor="middle" fontSize="18" fontWeight="700" fill="#64748B">
            =
          </text>

          {/* Receipt Total */}
          <g transform="translate(268, 22)">
            <rect x="0" y="0" width="96" height="68" rx="10" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.8} />
            <text x="48" y="24" textAnchor="middle" fontSize="10" fontWeight="600" fill="#64748B">
              HÓA ĐƠN
            </text>
            <line x1="14" y1="32" x2="82" y2="32" stroke="#E2E8F0" strokeWidth={1.5} />
            <text x="48" y="52" textAnchor="middle" fontSize="13" fontWeight="700" fill="#2563EB">
              25.000 VND
            </text>
          </g>
        </svg>
      </div>
    );
  }

  // Supermarket / Cinema / Everyday shopping banner for Q1, Q2, Q4, Q5, Q6, Q8
  const labels: Record<number, { title: string; badge: string; sub: string }> = {
    1: {
      title: "Quầy thu ngân siêu thị",
      badge: "TOTAL = Tổng tiền (VND)",
      sub: "Đọc từ khóa trên hóa đơn mua sắm",
    },
    2: {
      title: "Giỏ hàng hai món đồ",
      badge: "x + y = 10",
      sub: "Tổng hai số lượng (Sum)",
    },
    4: {
      title: "So sánh giá vé & sách",
      badge: "Nhiều hơn 3 (More than)",
      sub: "Chuyển câu lời văn sang phương trình",
    },
    5: {
      title: "Tình huống tổng và hiệu",
      badge: "Tổng = 12 · Hiệu = 4",
      sub: "Lập hệ phương trình từ 2 dữ kiện",
    },
    6: {
      title: "Tính toán đơn hàng",
      badge: "x + y = 12 ; x − y = 4",
      sub: "Giải hệ tìm giá trị từng món",
    },
    8: {
      title: "Quy trình nhân viên tính toán",
      badge: "Bước 1: Chọn ẩn số",
      sub: "Lập hệ phương trình giải bài toán thực tế",
    },
  };
  const meta = labels[questionNumber] ?? labels[1];

  return (
    <div className="flex flex-col items-center rounded-xl border border-line bg-surface-subtle/60 p-4">
      <span className="mb-1.5 text-xs font-medium text-ink-secondary">
        {meta.title} · {meta.sub}
      </span>
      <svg viewBox="0 0 380 112" className="h-28 w-full max-w-md">
        {/* Supermarket counter */}
        <rect x="20" y="20" width="94" height="72" rx="10" fill="#EFF6FF" stroke="#2563EB" strokeWidth={1.8} />
        <rect x="20" y="20" width="94" height="20" rx="10" fill="#2563EB" />
        <text x="67" y="34" textAnchor="middle" fontSize="10" fontWeight="700" fill="#FFFFFF">
          MINI MART
        </text>
        {/* Books / ticket icons inside */}
        <rect x="34" y="48" width="22" height="30" rx="3" fill="#FFFFFF" stroke="#2563EB" strokeWidth={1.5} />
        <rect x="64" y="54" width="36" height="22" rx="4" fill="#FFFBEB" stroke="#F59E0B" strokeWidth={1.5} />
        <text x="82" y="68" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="#92400E">
          VÉ / VND
        </text>

        {/* Arrow */}
        <line x1="126" y1="56" x2="156" y2="56" stroke="#94A3B8" strokeWidth={2} />
        <polygon points="164,56 154,51 154,61" fill="#94A3B8" />

        {/* Data card */}
        <rect x="174" y="22" width="186" height="68" rx="12" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.8} />
        <text x="267" y="47" textAnchor="middle" fontSize="12" fontWeight="700" fill="#1E293B">
          {meta.badge}
        </text>
        <text x="267" y="70" textAnchor="middle" fontSize="10.5" fill="#0D9488" fontWeight="600">
          Đơn vị tiền tệ: Việt Nam đồng (VND)
        </text>
      </svg>
    </div>
  );
}
