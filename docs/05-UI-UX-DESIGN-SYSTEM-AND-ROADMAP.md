# 05. Hệ Thống Thiết Kế UI/UX (Calm Minimalist EdTech) & Lộ Trình Triển Khai

> **Triết lý chủ đạo:** **Calm Minimalist EdTech** (lấy cảm hứng từ *ForumFlash* và *Notion*) — tối giản, dịu mắt, trực quan, tôn vinh nội dung toán học và từ vựng tiếng Anh.  
> **Quy tắc cấm tuyệt đối:** Không dark mode lòe loẹt, không gradient tím/xanh neon, không đổ bóng dày, không glassmorphism rối mắt.

---

## 1. Hệ Thống Design Tokens & CSS Variables Chuẩn Hóa

### 1.1. Tệp `src/app/globals.css` (Khai Báo Đầy Đủ 5 Nhóm Token)

```css
@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  /* 1. Surface & Elevation Tokens (Màu nền & Bề mặt phân tầng) */
  --bg-canvas: #F8F9FA;
  --bg-surface: #FFFFFF;
  --bg-surface-subtle: #F1F5F9;
  --bg-surface-hover: rgba(226, 232, 240, 0.5);
  --shadow-card: 0 1px 3px 0 rgba(15, 23, 42, 0.04), 0 1px 2px -1px rgba(15, 23, 42, 0.02);

  /* 2. Brand & Interactive State Tokens (Màu chủ đạo & Trạng thái tương tác) */
  --color-primary: #2563EB;
  --color-primary-hover: #1D4ED8;
  --color-primary-active: #1E40AF;
  --color-primary-foreground: #FFFFFF;
  --color-primary-soft: #EFF6FF;
  --color-accent-teal: #0D9488;

  /* 3. Typography & Contrast Tokens (Chuẩn tương phản WCAG AA >= 4.5:1) */
  --text-primary: #1E293B;
  --text-secondary: #475569;
  --text-muted: #64748B;
  --text-disabled: #94A3B8;

  /* 4. Border, Divider & Focus Ring Tokens */
  --border-default: #E2E8F0;
  --border-strong: #CBD5E1;
  --border-active: #2563EB;
  --ring-focus: rgba(37, 99, 235, 0.25);

  /* 5. Semantic Feedback Tokens (Phản hồi học tập — Pastel dịu) */
  --status-success-bg: #ECFDF5;
  --status-success-border: #A7F3D0;
  --status-success-text: #065F46;

  --status-error-bg: #FEF2F2;
  --status-error-border: #FECACA;
  --status-error-text: #991B1B;

  --status-warning-bg: #FFFBEB;
  --status-warning-border: #FDE68A;
  --status-warning-text: #92400E;

  --status-info-bg: #F0F9FF;
  --status-info-border: #BAE6FD;
  --status-info-text: #075985;
}

@layer base {
  html,
  body {
    background-color: var(--bg-canvas);
    color: var(--text-primary);
    font-feature-settings: "cv02", "cv03", "cv04", "cv11";
    -webkit-font-smoothing: antialiased;
  }

  /* Focus ring truy cập thống nhất toàn app */
  *:focus-visible {
    outline: none;
    box-shadow: 0 0 0 3px var(--ring-focus);
  }
}

/* Tiện ích Flashcard 3D */
.perspective-1000 {
  perspective: 1000px;
}
.preserve-3d {
  transform-style: preserve-3d;
}
.backface-hidden {
  backface-visibility: hidden;
}
.rotate-y-180 {
  transform: rotateY(180deg);
}
```

### 1.2. Tệp `tailwind.config.ts` (Ánh Xạ Đầy Đủ Token)

```ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      colors: {
        canvas: "var(--bg-canvas)",
        surface: {
          DEFAULT: "var(--bg-surface)",
          subtle: "var(--bg-surface-subtle)",
          hover: "var(--bg-surface-hover)",
        },
        primary: {
          DEFAULT: "var(--color-primary)",
          hover: "var(--color-primary-hover)",
          active: "var(--color-primary-active)",
          foreground: "var(--color-primary-foreground)",
          soft: "var(--color-primary-soft)",
        },
        accent: {
          teal: "var(--color-accent-teal)",
        },
        ink: {
          primary: "var(--text-primary)",
          secondary: "var(--text-secondary)",
          muted: "var(--text-muted)",
          disabled: "var(--text-disabled)",
        },
        line: {
          DEFAULT: "var(--border-default)",
          strong: "var(--border-strong)",
          active: "var(--border-active)",
        },
        status: {
          success: {
            bg: "var(--status-success-bg)",
            border: "var(--status-success-border)",
            text: "var(--status-success-text)",
          },
          error: {
            bg: "var(--status-error-bg)",
            border: "var(--status-error-border)",
            text: "var(--status-error-text)",
          },
          warning: {
            bg: "var(--status-warning-bg)",
            border: "var(--status-warning-border)",
            text: "var(--status-warning-text)",
          },
          info: {
            bg: "var(--status-info-bg)",
            border: "var(--status-info-border)",
            text: "var(--status-info-text)",
          },
        },
      },
      boxShadow: {
        card: "var(--shadow-card)",
        focus: "0 0 0 3px var(--ring-focus)",
      },
      borderRadius: {
        card: "12px",
        flashcard: "16px",
      },
    },
  },
  plugins: [],
};

export default config;
```

---

## 2. Đặc Tả Bố Cục & Trải Nghiệm Từng Màn Hình (ForumFlash Style)

### 2.1. Màn Hình Vào Lớp — Zero-Friction Gate (`/`)
- Nền `--bg-canvas` (`#F8F9FA`), 1 thẻ gọn ở giữa màn hình (`max-w-md`, nền `--bg-surface`, viền `1px` `--border-default`, bóng `--shadow-card`, `rounded-2xl`, padding `32px`).
- Đầu thẻ: Logo trường `THCS Nguyễn Phú Hường` (48×48px) + tên nền tảng *Math9 English* + phụ đề *"Học Toán 9 Song Ngữ"*.
- **3 bước nối tiếp rõ ràng:**
  1. **Chọn Lớp:** Dropdown chuẩn (chọn `9A1`, `9A2`...).
  2. **Chọn Họ và Tên:** Dropdown hiển thị danh sách có sẵn của lớp (có thanh tìm nhanh bên trong dropdown nhưng **chỉ cho chọn mục có sẵn, cấm nhập tự do**).
  3. **Nhập Mã PIN 4 Số:** 4 ô vuông độc lập (`w-14 h-14`), font `JetBrains Mono` cỡ lớn, tự động nhảy sang ô tiếp theo khi gõ số, hỗ trợ Backspace & Paste, hiển thị vòng sáng `--ring-focus` (`ring-2`).
- Cuối thẻ: 1 liên kết nhỏ màu `--text-muted`: *"Bạn là Giáo viên? Đăng nhập tại đây →"* dẫn tới `/teacher/login`.

### 2.2. Header Tối Giản & Thanh 4 Tab Ngang Trong Bài Học
- **Header (`h-14` / 56px):** Cố định trên cùng (`sticky top-0 z-30`), nền `--bg-surface`, viền dưới `1px solid var(--border-default)`.
  - **Trái:** Logo nhỏ + Tên web + Breadcrumb ngắn gọn (`Chương 1 / Bài 1`).
  - **Phải:** Thẻ tên học sinh dạng pill (`--bg-surface-subtle`, viền `--border-default`): `Lớp 9A1 • Nguyễn Văn A` + nút đăng xuất nhỏ.
- **Thanh 4 Tab Ngang (ForumFlash Style):** Đặt ngay dưới Header bài học, căn giữa `max-w-3xl`:
  - `1. Từ vựng` → `2. Lý thuyết` → `3. Bài tập` → `4. Game`
  - Tab đang mở: chữ `--color-primary`, gạch chân `2px` `--color-primary` hoặc nền pill `--color-primary-soft`.
  - Tab chưa mở: nền `--bg-surface-subtle` / trong suốt, chữ `--text-secondary`, hover nhẹ `--bg-surface-hover`.
  - Nếu là Bài 4, 6, 11, 12 (có 2 tiểu mục): hiển thị thêm thanh chuyển gọn `Phần 1 | Phần 2` ngay dưới thanh 4 Tab.

### 2.3. Tab 1 — Thẻ Từ Vựng Flashcard 3D
- Căn giữa khung `max-w-xl`, thẻ bo góc `rounded-2xl` (`min-h-[340px]`), bóng `--shadow-card`, viền `--border-default`.
- **Mặt trước:**
  - Thuật ngữ tiếng Anh cỡ lớn (`text-3xl font-semibold text-ink-primary`).
  - Phiên âm IPA (`font-mono text-base text-ink-muted`, vd `/ˌkəʊɪˈfɪʃənt/`).
  - Cụm nút phát âm giống Google Dịch: **Nút Loa chính** (nền `--color-primary-soft`, chữ `--color-primary`), **Nút Nghe chậm (0.75x)**, và toggle nhỏ **UK / US**.
  - Gợi ý nhỏ dưới đáy thẻ: *"Bấm vào thẻ hoặc nhấn Space để lật xem nghĩa"*.
- **Mặt sau:**
  - Nghĩa tiếng Việt nổi bật (`text-2xl font-semibold`).
  - Ví dụ công thức toán render bằng `KaTeX` trong khung `--bg-surface-subtle`.
  - Ảnh minh họa nhỏ gọn từ thư mục bài học.
- **Thanh đánh giá dưới thẻ (2 nút lớn ngang bằng nhau):**
  - `Chưa thuộc` (nền `--status-error-bg`, viền `--status-error-border`, chữ `--status-error-text`)
  - `Đã nhớ` (nền `--status-success-bg`, viền `--status-success-border`, chữ `--status-success-text`)

### 2.4. Tab 2 — Lý Thuyết & Tab 3 — Bài Tập (Bố Cục Editorial `max-w-3xl`)
- **Tab 2 (Lý thuyết):** Thẻ Mục tiêu → Khối Song ngữ EN/VI (có nút loa đọc đoạn EN) → Bảng công thức & Hình vẽ SVG/PNG → Khối Ví dụ mẫu + Mẫu câu tiếng Anh → Nút chuyển thẳng sang *"Làm bài tập →"*.
- **Tab 3 (Bài tập):**
  - **Sticky Bar trạng thái (`top-14`):** Hiện badge `Lần làm: 1/2` (hoặc `Lần làm cuối: 2/2` dùng `--status-warning`), đồng hồ đếm thời gian `12:45` dùng `font-mono tabular-nums`, và số câu đã điền `7/8`.
  - **4 phần tách biệt rõ ràng bằng tiêu đề thẻ:**
    - **Phần I (A/B/C/D):** Các ô lựa chọn viền `--border-default`, hover `--border-strong`, khi chọn chuyển nền `--color-primary-soft` + viền `1.5px` `--border-active`.
    - **Phần II (Đúng – Sai):** Đề dẫn chung + bảng 4 dòng `a, b, c, d`, mỗi dòng có 2 nút pill `Đúng (True)` / `Sai (False)`.
    - **Phần III (Trả lời ngắn):** Input gọn với `ring-focus` rõ ràng, hỗ trợ thanh phím nhanh ký hiệu toán (`√`, `≥`, `≤`, `°`, `±`, `/`) cho học sinh dùng điện thoại.
    - **Phần IV (Tự luận nộp ảnh):** Vùng kéo thả / chụp ảnh (`--bg-surface-subtle`, viền nét đứt `--border-strong`), xem trước ảnh thumbnail có nút xóa/chụp lại, hiển thị spinner nhẹ khi AI Vision đang chấm.
  - **Trạng thái sau Lần 1:** Câu đúng khóa xanh (`--status-success`), câu sai tô đỏ (`--status-error`), hiện gợi ý nhẹ của AI (không lộ đáp án) + Banner `--status-warning` nhắc làm Lần 2.
  - **Trạng thái sau Lần 2:** Toàn bộ input chuyển khóa (`--text-disabled`), mở **Khung Lời Giải Chi Tiết (`--status-info`)** bên dưới từng câu hỏi.

### 2.5. Dashboard Giáo Viên (`/teacher/*`)
- Layout sidebar trái gọn (`w-56`, nền `--bg-surface`, viền phải `--border-default`), nội dung chính trên nền `--bg-canvas`.
- 4 thẻ KPI chỉ số tối giản → Bộ lọc lớp/bài → Bảng `@tanstack/react-table` có phân trang, sắp xếp cột, màu chữ `tabular-nums`.
- Bấm vào bất kỳ dòng học sinh nào → mở **Drawer bên phải** xem chi tiết từng lần làm, phóng to/xoay ảnh tự luận, chỉnh sửa điểm AI và bấm tab **AI Đánh Giá** để xem hoặc tạo mới báo cáo sư phạm.

---

## 3. Lộ Trình Triển Khai Chi Tiết (Implementation Roadmap)

| Giai đoạn | Thời lượng dự kiến | Hạng mục công việc cụ thể | Tiêu chí nghiệm thu (Definition of Done) |
| :--- | :---: | :--- | :--- |
| **Phase 1: Khởi tạo & Design System** | Ngày 1–2 | • Khởi tạo Next.js 15 + TypeScript + Tailwind CSS.<br>• Cài đặt font `Inter`, `JetBrains Mono`, `katex`, `lucide-react`, `@supabase/ssr`, `zod`, `jose`.<br>• Nạp chuẩn toàn bộ Design Tokens vào `globals.css` & `tailwind.config.ts`.<br>• Xây bộ UI primitives (`Button`, `Card`, `Badge`, `Tabs`, `Drawer`, `MathText`). | Giao diện mẫu hiển thị chuẩn màu Calm Minimalist, KaTeX render đẹp phân số/căn bậc hai/hệ PT trên cả desktop và mobile. |
| **Phase 2: Supabase Schema & Ingestion Học Liệu** | Ngày 3–4 | • Chạy 3 migration SQL (`0001`, `0002`, `0003`) trên Supabase.<br>• Tạo 2 Storage buckets (`lesson-assets`, `student-submissions`).<br>• Viết & chạy `scripts/ingest-docx.py` bóc tách 12 file `.docx` + 12 game + 19 ảnh.<br>• Kiểm duyệt JSON & chạy `scripts/seed-supabase.ts`. | Toàn bộ 4 Chương, 12 Bài (16 tiểu mục), 72 từ vựng có IPA, toàn bộ đề & đáp án I–IV, 12 game và 19 ảnh lên đủ Supabase không sai công thức. |
| **Phase 3: Xác Thực Kép & Cổng Học Sinh (Tab 1 & Tab 2)** | Ngày 5–6 | • Xây Zero-Friction PIN Gate (`/`) + API `verify_student_pin` + HttpOnly JWT + chống brute-force.<br>• Xây trang Danh sách 4 Chương – 12 Bài (`/courses`) có thanh tiến độ.<br>• Xây Header + 4-Tab Bar + Tab 1 Flashcard 3D + IPA Audio TTS (UK/US, chậm 0.75x).<br>• Xây Tab 2 Lý thuyết song ngữ + bảng & hình vẽ. | Học sinh chọn Lớp → Tên → PIN 4 số vào học mượt; nghe phát âm chuẩn; lật thẻ lưu `Đã nhớ`/`Chưa thuộc` lên DB; khóa nhập tên tự do hoạt động đúng. |
| **Phase 4: Engine Bài Tập 2 Lần & AI Vision Chấm Ảnh (Tab 3)** | Ngày 7–9 | • Xây API `GET exercises` (ẩn đáp án khi `< 2` lần), `POST start`, `POST upload-written`, `POST submit`.<br>• Hoàn thiện UI 4 dạng bài + Sticky Bar đồng hồ & lượt làm.<br>• Tích hợp `short-answer-normalizer` và **Gemini 2.5 Flash Vision** chấm ảnh Phần IV (EN/VI).<br>• Kiểm thử luật: Lần 1 khóa câu đúng / mở câu sai (không lộ đáp án); Lần 2 khóa hết & mở lời giải `--status-info`. | Học sinh làm bài 2 lần đúng luật; chụp ảnh bài giải viết tay bằng tiếng Việt hoặc tiếng Anh được AI chấm đúng theo đáp án gốc; không thể dùng DevTools để xem đáp án trước hoặc nộp lần 3. |
| **Phase 5: Engine 12 Trò Chơi Tương Tác (Tab 4)** | Ngày 10–12 | • Xây `GameShell` (Intro → Guide → Play → Summary + Huy hiệu).<br>• Xây 8 module cơ chế tương tác (`QuizDoor`, `StepPuzzle`, `TrueFalseLight`, `NumberLine` SVG, `MemoryFlip`, `DragClassify`, `SpinWheel` không lặp, `GeometryScene` SVG).<br>• Kết nối dữ liệu cả 12 trò chơi + lưu điểm vào `game_sessions`. | Cả 12 trò chơi chạy mượt trên desktop/tablet/mobile, đúng nguyên văn 8 câu/game, không lặp câu ở vòng quay, có giải thích tiếng Việt sau mỗi câu và trao huy hiệu. |
| **Phase 6: Teacher Dashboard & AI Đánh Giá Học Sinh** | Ngày 13–15 | • Xây đăng nhập Giáo viên (Supabase Auth) + Quản lý Lớp & Import CSV danh sách HS + PIN 4 số.<br>• Xây bảng thống kê `@tanstack/react-table` (lượt làm, điểm Lần 1/2, thời gian phút, từ vựng, game) + Xuất CSV.<br>• Xây Drawer xem ảnh tự luận (phóng to/xoay) + Teacher Override Score.<br>• Xây API & giao diện **AI Đánh giá học sinh** + mẫu tin nhắn phụ huynh. | Giáo viên quản lý được lớp/PIN, theo dõi đầy đủ chi tiết từng em, xem & sửa điểm ảnh tự luận, và tạo được báo cáo AI đánh giá sát với dữ liệu thực tế. |
| **Phase 7: Kiểm Thử Toàn Diện & Deploy Production** | Ngày 16 | • Kiểm thử bảo mật RLS, kiểm thử tải đồng thời 45 học sinh 1 lớp nộp bài cùng lúc.<br>• Kiểm thử responsive trên điện thoại (chụp ảnh bài tập trực tiếp từ camera).<br>• Deploy lên **Vercel** kết nối Supabase Production + cấu hình biến môi trường. | Website chạy ổn định trên domain production, tốc độ tải < 1.5s, không lỗi console, sẵn sàng đưa vào giảng dạy tại THCS Nguyễn Phú Hường. |

---

## 4. Danh Sách Kiểm Tra Chất Lượng Trước Khi Bàn Giao (Pre-Launch Checklist)

- [ ] **Bảo mật & Chống gian lận:** Gọi trực tiếp `GET /api/student/exercises/[unitId]` khi `attempts_used = 0` và `1` → kiểm tra Network Tab chắc chắn **không hề chứa** `answer_key` hay `explanation_vi`.
- [ ] **Bảo mật PIN:** Thử nhập sai PIN 5 lần → xác nhận tài khoản tự khóa 10 phút và giáo viên mở khóa lại được trong 1 cú click.
- [ ] **Chính xác toán học:** Kiểm tra đủ 16 tiểu mục × 4 phần bài tập và 12 game xem công thức KaTeX có bị vỡ ký tự hay lệch đáp án so với 12 file `.docx` gốc không.
- [ ] **Phát âm IPA:** Kiểm tra loa phát âm hoạt động trên Chrome Desktop, Safari iOS và Chrome Android.
- [ ] **Chấm ảnh tự luận:** Thử 4 tình huống: (1) Bài viết tay tiếng Việt đúng, (2) Bài viết tay tiếng Anh đúng, (3) Bài làm sai bước giữa ở Lần 1 (kiểm tra AI không lộ đáp án), (4) Ảnh mờ/lệch đề.
- [ ] **Thẩm mỹ Calm Minimalist:** Không có bất kỳ gradient neon, dark mode lạc quẻ hay shadow đậm nào; tỷ lệ tương phản chữ đạt chuẩn WCAG AA (`>= 4.5:1`).
