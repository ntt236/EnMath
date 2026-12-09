# 01. Kế Hoạch Kiến Trúc Hệ Thống & Cấu Trúc Dự Án (Project Architecture Plan)

> **Dự án:** Nền tảng Học Toán Lớp 9 bằng Tiếng Anh (Song ngữ Anh – Việt) — Trường THCS Nguyễn Phú Hường  
> **Giáo trình nguồn:** Toán 9 – Bộ sách *Kết nối tri thức với cuộc sống* (4 Chương, 12 Bài học, 12 Trò chơi tương tác)  
> **Triết lý thiết kế:** Calm Minimalist EdTech (lấy cảm hứng từ *ForumFlash* & *Notion*)  
> **Tech Stack:** Next.js 15 (App Router, TypeScript) · Tailwind CSS · Supabase (PostgreSQL, Auth, Storage, RLS) · KaTeX · TanStack Table · Vision & Text AI (Gemini 2.5 Flash / OpenAI GPT-4o)

---

## 1. Tổng Quan Phạm Vi & Kiểm Kê Tài Nguyên Nguồn

Dữ liệu nguồn tại `C:\Users\Admin\Downloads\gửi Triều\gửi Triều` đã được kiểm kê thực tế gồm **4 Chương, 12 Bài học (16 tiểu mục học tập), 72 từ vựng kèm IPA, 12 trò chơi chuyên biệt và 19 tệp hình ảnh**:

| Chương | Tên Chương (EN / VI) | Số bài | Các bài học trong thư mục nguồn | Ghi chú cấu trúc phát hiện từ `.docx` |
| :--- | :--- | :---: | :--- | :--- |
| **Chương 1** | **Linear Equations and Systems of Linear Equations in Two Variables** *(Phương trình và hệ phương trình bậc nhất hai ẩn)* | 3 | Bài 1, Bài 2, Bài 3 | Mỗi bài gồm 1 tiểu mục (4 từ vựng, Lý thuyết, Ví dụ, 4 dạng bài I–IV, Đáp án). |
| **Chương 2** | **Linear Equations and Linear Inequalities in One Variable** *(Phương trình và bất phương trình bậc nhất một ẩn)* | 3 | Bài 4, Bài 5, Bài 6 | **Bài 4 & Bài 6 gồm 2 tiểu mục** (mỗi tiểu mục có bộ từ vựng, lý thuyết, bài tập I–IV và đáp án riêng). |
| **Chương 3** | **Square Roots and Cube Roots** *(Căn bậc hai và căn bậc ba)* | 4 | Bài 7, Bài 8, Bài 9, Bài 10 | Mỗi bài gồm 6 từ vựng, tiêu đề phần II/III là *"Trắc nghiệm đúng – sai"* / *"Trắc nghiệm trả lời ngắn"*, có 6 câu phần I. |
| **Chương 4** | **Right Triangle Trigonometry** *(Hệ thức lượng trong tam giác vuông)* | 2 | Bài 11, Bài 12 | **Bài 11 & Bài 12 gồm 2 tiểu mục**, có **hình vẽ hình học nhúng** (`image1.png`) và bảng giá trị lượng giác đặc biệt (30°, 45°, 60°). |

**Tài sản đồ họa & trò chơi kèm theo:**
- `logo THCS NGuyễn Phú Hường.jpg`: Logo trường hiển thị tại Header và màn hình đăng nhập.
- `Logo_Mau_Moi_Chuong_{1..4}_Toan_9.png` (4 ảnh): Ảnh bìa/biểu tượng cho 4 chương.
- `Logo_Mau_Moi_Bai_{01..12}_Toan_9.png` (12 ảnh): Ảnh đại diện cho 12 bài học.
- Ảnh nhúng trong `.docx`: 2 hình vẽ tam giác vuông trong Bài 11 và Bài 12.
- `Câu lệnh thiết kế 12 trò chơi.docx`: Bộ đề và luật chơi chi tiết cho 12 mini-game tương ứng 1-1 với 12 bài học (mỗi game 8 câu hỏi/thử thách).

---

## 2. Kiến Trúc Tổng Thể Hệ Thống (System Architecture)

```mermaid
flowchart TB
    subgraph Client["Client Layer (Next.js App Router + React 19 + Tailwind CSS)"]
        StudentUI["Student Portal\n(PIN Gate · Flashcard · Theory · 2-Attempt Quiz · 12 Games)"]
        TeacherUI["Teacher Dashboard\n(Roster/PIN · TanStack Analytics · Photo Drawer · AI Report)"]
        WebSpeech["Web Speech API / Audio TTS\n(Phát âm IPA EN-GB / EN-US)"]
        KaTeX["KaTeX Math Renderer\n(Công thức toán sắc nét)"]
    end

    subgraph NextServer["Application & API Layer (Next.js Route Handlers + Server Actions)"]
        AuthGate["Dual Auth Middleware\n• Student: Signed JWT HttpOnly Cookie (Class+Name+PIN)\n• Teacher: Supabase Auth SSR Session"]
        QuizEngine["Anti-Cheat Quiz Engine\n• Ẩn đáp án khi attempts < 2\n• Chấm tự động Phần I, II, III\n• Khóa câu đúng sau Lần 1\n• Mở lời giải sau Lần 2"]
        AIGrader["AI Vision Grading Service\n(Chấm ảnh bài tự luận Phần IV Anh/Việt)"]
        AIEvaluator["AI Pedagogical Evaluator\n(Đánh giá học sinh & lớp cho Giáo viên)"]
    end

    subgraph Supabase["Backend as a Service (Supabase)"]
        PG[("PostgreSQL + RLS\n14 bảng chuẩn hóa + RPC")]
        SupaAuth["Supabase Auth\n(Tài khoản Giáo viên / Admin)"]
        SupaStorage["Supabase Storage\n• lesson-assets (Public)\n• student-submissions (Private Signed URL)"]
    end

    subgraph ExternalAI["AI Provider (Server-side Only)"]
        VisionLLM["Gemini 2.5 Flash / GPT-4o\n(Structured JSON Output)"]
    end

    StudentUI --> WebSpeech
    StudentUI --> KaTeX
    StudentUI --> AuthGate
    TeacherUI --> AuthGate
    AuthGate --> QuizEngine
    AuthGate --> AIGrader
    AuthGate --> AIEvaluator
    QuizEngine --> PG
    AIGrader --> SupaStorage
    AIGrader --> VisionLLM
    AIGrader --> PG
    AIEvaluator --> PG
    AIEvaluator --> VisionLLM
    TeacherUI --> SupaAuth
```

---

## 3. Tech Stack & Thư Viện Chuẩn Hóa

| Hạng mục | Công nghệ / Thư viện | Vai trò & Lý do lựa chọn |
| :--- | :--- | :--- |
| **Framework** | `Next.js 15` (App Router) + `TypeScript` | SSR/RSC cho tốc độ tải nhanh, API Routes bảo mật khóa AI và logic chấm bài ở phía server, deploy 1-click lên Vercel. |
| **Styling & UI** | `Tailwind CSS v3/v4` + `lucide-react` + `clsx` + `tailwind-merge` | Áp dụng chính xác bộ Design Tokens *Calm Minimalist EdTech*; dùng component primitive nhẹ (Radix UI Dialog/Tabs/Select/Drawer) không phình bundle. |
| **Typography** | `Inter` (UI/Văn bản) + `JetBrains Mono` (PIN 4 số, đồng hồ `tabular-nums`, công thức) | Rõ ràng, chuẩn tiếng Việt có dấu, chống nhảy số khi đồng hồ đếm thời gian làm bài. |
| **Toán học (Math)** | `katex` + `react-katex` | Render công thức toán (`\sqrt{A^2}`, `\frac{a}{b}`, `\sin\alpha`, hệ phương trình) siêu nhanh, đồng bộ cỡ chữ với văn bản. |
| **Database & Backend** | `@supabase/supabase-js` + `@supabase/ssr` | PostgreSQL kèm RLS, Auth cho giáo viên, Storage lưu ảnh bài làm tự luận & ảnh minh họa bài học. |
| **Phiên Học Sinh** | `jose` (JWT HS256 ký ở server lưu trong `HttpOnly`, `SameSite=Lax` Cookie) | Cho phép học sinh vào học bằng `Lớp + Tên có sẵn + PIN 4 số` mà **không cần email/mật khẩu** nhưng vẫn chống giả mạo request. |
| **Bảng Dữ Liệu GV** | `@tanstack/react-table` | Bảng thống kê giáo viên có lọc lớp, sắp xếp điểm/thời gian, tìm học sinh, xuất CSV/Excel. |
| **Nén & Xem Ảnh** | `browser-image-compression` + zoom viewer nhẹ | Nén ảnh chụp bài tự luận từ điện thoại (5–8MB xuống < 600KB) trước khi tải lên Supabase Storage. |
| **Validation** | `zod` | Kiểm tra schema đầu vào API, đầu ra JSON từ AI chấm bài và AI đánh giá. |
| **AI SDK** | `@google/genai` (khuyến nghị Gemini 2.5 Flash cho tốc độ & chi phí tối ưu) hoặc `openai` | Hỗ trợ Vision (đọc chữ viết tay toán học Anh/Việt) và Structured Outputs (`responseSchema`). |
| **Ingestion Tool** | Script Python/Node (`scripts/ingest-docx.py`) | Bóc tách tự động 12 file `.docx` + file 12 game sang JSON sạch để seed vào Supabase, tránh nhập tay sai công thức. |

---

## 4. Kiến Trúc Phân Quyền Kép & Cơ Chế Chống Gian Lận

### 4.1. Luồng Xác Thực Học Sinh (Zero-Friction PIN Gate)
1. Học sinh mở trang chủ `/` → màn hình thẻ gọn ở trung tâm (`max-w-md`).
2. **Bước 1 — Chọn Lớp:** Dropdown tải danh sách lớp đang hoạt động (`9A1`, `9A2`, ...) từ endpoint công khai `GET /api/public/classes`.
3. **Bước 2 — Chọn Họ và Tên:** Dropdown hiển thị danh sách học sinh thuộc lớp đã chọn (`GET /api/public/classes/[classId]/students` — **chỉ trả về `id` và `full_name`**, tuyệt đối không trả về PIN hay hash PIN). **Khóa ô nhập tự do** để tránh học sinh tự tạo tên giả hoặc gõ sai chính tả.
4. **Bước 3 — Nhập Mã PIN 4 Số:** 4 ô OTP (`inputMode="numeric"`, font `JetBrains Mono`) do giáo viên cấp (ví dụ ngày sinh `1508`).
5. **Xác thực & Chống dò PIN (Anti-Brute-Force):**
   - Client gửi `{ studentId, pin }` tới `POST /api/auth/student/login`.
   - Server gọi hàm RPC Supabase kiểm tra `bcrypt` hash (hoặc `scrypt`) của PIN.
   - Nếu nhập sai quá **5 lần trong 10 phút** (lưu `failed_pin_attempts` + `pin_locked_until`), tạm khóa đăng nhập học sinh đó 10 phút và báo giáo viên có thể mở khóa/đổi PIN.
   - Nếu đúng, server cấp **Signed JWT** chứa `{ role: 'student', studentId, classId, fullName, className, sessionVersion }` đặt vào cookie `HttpOnly`, `Secure`, `SameSite=Lax`.

### 4.2. Luồng Xác Thực Giáo Viên
- Truy cập `/teacher/login`, đăng nhập bằng Email + Mật khẩu thông qua **Supabase Auth**.
- Middleware kiểm tra bảng `teachers` (`user_id = auth.uid()`) để xác nhận quyền giáo viên (`teacher` hoặc `admin`).
- Giáo viên có toàn quyền quản lý lớp phụ trách, nhập danh sách học sinh + PIN, xem thống kê, xem ảnh bài tự luận, chỉnh sửa điểm tự luận và chạy AI đánh giá.

### 4.3. Cơ Chế Chống Gian Lận & Luật 2 Lần Làm Bài (Server-Authoritative)
- **Không bao giờ gửi đáp án về trình duyệt sớm:** API `GET /api/lessons/[lessonId]/exercises` sử dụng `SUPABASE_SERVICE_ROLE_KEY` ở server, lọc bỏ hoàn toàn các cột `correct_answer`, `explanation_vi`, `grading_rubric` nếu `attempt_count < 2`.
- **Chấm bài hoàn toàn ở Server:**
  - Khi học sinh bấm **"Bắt đầu làm bài"**, server tạo bản ghi `exercise_sessions` (ghi `started_at = now()`, khóa đồng hồ phía server, không tin vào đồng hồ máy tính học sinh).
  - **Lần nộp 1 (`attempt_number = 1`):**
    - Server chấm Phần I (MCQ), Phần II (4 ý Đúng/Sai độc lập `a,b,c,d`), Phần III (Trả lời ngắn chuẩn hóa chuỗi/toán học), và gọi AI Vision chấm Phần IV (Tự luận).
    - Server trả về: trạng thái `is_correct` từng câu/ý, điểm tạm thời, nhận xét AI cho Phần IV — **vẫn KHÔNG trả đáp án đúng của câu sai**.
    - Các câu làm đúng được đánh dấu `locked = true` (khóa xanh); các câu sai được tô đỏ và mở lại để học sinh sửa ở Lần 2.
  - **Lần nộp 2 (`attempt_number = 2`):**
    - Học sinh chỉ cần sửa những câu đã sai ở Lần 1 (các câu đúng ở Lần 1 được giữ nguyên điểm và không thể sửa).
    - Server chấm lại các câu đã sửa, chốt điểm cuối cùng (`final_score`), chốt tổng thời gian làm bài (`total_duration_seconds`), khóa toàn bộ bài làm (`is_locked = true`).
    - **Mở khóa lời giải chi tiết (`--status-info`):** Từ lúc này API mới trả về đáp án chuẩn, lời giải tiếng Việt và câu tiếng Anh mẫu cho toàn bộ đề.
  - **Chặn làm lần 3 ở tầng Database:** Constraint `CHECK (attempt_number IN (1, 2))` và `UNIQUE (session_id, attempt_number)` đảm bảo dù học sinh dùng DevTools gọi lại API cũng không thể nộp lần 3.

---

## 5. Cấu Trúc Thư Mục Dự Án (Next.js App Router)

```text
d:\Study-math\
├── docs/                                  # Tài liệu kế hoạch chi tiết (5 file .md)
│   ├── 01-PROJECT-ARCHITECTURE-PLAN.md
│   ├── 02-SUPABASE-SCHEMA-PLAN.md
│   ├── 03-CURRICULUM-CONTENT-AND-GAMES-PLAN.md
│   ├── 04-AI-GRADING-AND-TEACHER-ANALYTICS-PLAN.md
│   └── 05-UI-UX-DESIGN-SYSTEM-AND-ROADMAP.md
├── scripts/                               # Pipeline bóc tách nội dung .docx & seed DB
│   ├── ingest-docx.py                     # Đọc 12 bài .docx + 12 game -> JSON chuẩn hóa
│   ├── seed-supabase.ts                   # Đẩy dữ liệu JSON + ảnh lên Supabase DB & Storage
│   └── data/                              # File JSON trung gian để review trước khi seed
│       ├── chapters.json
│       ├── lessons.json
│       ├── vocabulary.json
│       ├── exercises.json
│       └── games.json
├── public/
│   └── images/
│       └── school-logo.jpg                # Logo THCS Nguyễn Phú Hường
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql        # Enums, 14 Tables, Indexes, Constraints
│   │   ├── 0002_rls_policies.sql          # Row Level Security cho Teacher & Storage
│   │   └── 0003_rpc_functions.sql         # Verify PIN, Analytics Views, Helper RPCs
│   └── seed.sql                           # Dữ liệu mẫu lớp học & học sinh test
├── src/
│   ├── app/
│   │   ├── layout.tsx                     # Font Inter + JetBrains Mono, KaTeX CSS
│   │   ├── globals.css                    # Design Tokens & CSS Variables (Calm Minimalist)
│   │   ├── page.tsx                       # Zero-Friction Gate (Chọn Lớp → Tên → PIN 4 số)
│   │   ├── (student)/
│   │   │   ├── layout.tsx                 # Header tối giản h-14 + Badge học sinh + Logout
│   │   │   ├── courses/
│   │   │   │   └── page.tsx               # Tổng quan 4 Chương – 12 Bài + thanh tiến độ
│   │   │   └── lessons/
│   │   │       └── [slug]/
│   │   │           └── page.tsx           # Không gian bài học 4 Tab ngang (1→2→3→4)
│   │   ├── (teacher)/
│   │   │   ├── teacher/
│   │   │   │   ├── login/page.tsx         # Đăng nhập Giáo viên (Supabase Auth)
│   │   │   │   ├── layout.tsx             # Sidebar tối giản cho Giáo viên
│   │   │   │   ├── page.tsx               # Tổng quan Dashboard & KPI Cards
│   │   │   │   ├── classes/page.tsx       # Quản lý Lớp, Danh sách HS & Mã PIN 4 số (Import CSV)
│   │   │   │   ├── analytics/page.tsx     # Bảng thống kê @tanstack/react-table + Lọc chi tiết
│   │   │   │   └── students/
│   │   │   │       └── [studentId]/page.tsx # Hồ sơ chi tiết HS + Bài làm + AI Đánh giá
│   │   └── api/
│   │       ├── public/
│   │       │   └── classes/route.ts       # Lấy danh sách lớp & tên HS (ẩn PIN)
│   │       ├── auth/
│   │       │   ├── student/
│   │       │   │   ├── login/route.ts     # Xác thực PIN 4 số + cấp HttpOnly JWT
│   │       │   │   └── logout/route.ts
│   │       │   └── teacher/               # Callback Supabase Auth
│   │       ├── student/
│   │       │   ├── progress/route.ts      # Lưu tiến độ Từ vựng (Đã nhớ / Chưa thuộc) & Lý thuyết
│   │       │   ├── exercises/
│   │       │   │   ├── [lessonId]/route.ts        # Lấy đề thi (ẩn đáp án nếu < 2 lần)
│   │       │   │   ├── start/route.ts             # Bắt đầu tính giờ làm bài
│   │       │   │   ├── upload-written/route.ts    # Cấp Signed Upload URL cho ảnh tự luận
│   │       │   │   └── submit/route.ts            # Nộp bài Lần 1 / Lần 2 + Gọi AI chấm Phần IV
│   │       │   └── games/
│   │       │       └── score/route.ts     # Lưu điểm & huy hiệu Mini-Game
│   │       └── teacher/
│   │           ├── classes/route.ts       # CRUD lớp & học sinh + tạo/reset PIN
│   │           ├── import-students/route.ts # Import hàng loạt CSV/XLSX
│   │           ├── submissions/
│   │           │   └── [answerId]/override/route.ts # GV chấm lại / ghi chú bài tự luận
│   │           └── ai-evaluate/route.ts   # Tạo báo cáo AI đánh giá học sinh / lớp
│   ├── components/
│   │   ├── ui/                            # Button, Card, Badge, Tabs, Select, Drawer, Modal
│   │   ├── math/
│   │   │   └── MathText.tsx               # Parser render văn bản pha trộn LaTeX ($...$) qua KaTeX
│   │   ├── auth/
│   │   │   └── StudentPinGate.tsx         # Màn hình 3 bước Chọn Lớp → Tên → 4 ô OTP PIN
│   │   ├── lesson/
│   │   │   ├── LessonHeader.tsx           # Breadcrumb + 4 Tab ngang (Từ vựng|Lý thuyết|Bài tập|Game)
│   │   │   ├── VocabFlashcardDeck.tsx     # Flashcard 3D + IPA + Nút Loa TTS + Đã nhớ/Chưa thuộc
│   │   │   ├── BilingualTheoryView.tsx    # Bố cục editorial max-w-3xl song ngữ + bảng + hình vẽ
│   │   │   └── exercise/
│   │   │       ├── ExerciseWorkspace.tsx  # Sticky Bar (Lần làm 1/2 + Đồng hồ) + Điều phối 4 phần
│   │   │       ├── MultipleChoicePart.tsx # Phần I: Trắc nghiệm A/B/C/D
│   │   │       ├── TrueFalsePart.tsx      # Phần II: Đúng – Sai (4 ý a, b, c, d)
│   │   │       ├── ShortAnswerPart.tsx    # Phần III: Trả lời ngắn
│   │   │       └── WrittenUploadPart.tsx  # Phần IV: Nộp ảnh + Xem trước + Kết quả AI chấm
│   │   ├── games/
│   │   │   ├── GameShell.tsx              # Khung chung: Intro → Hướng dẫn → Chơi → Tổng kết + Huy hiệu
│   │   │   ├── GameRenderer.tsx           # Router chọn đúng cơ chế cho 12 trò chơi
│   │   │   └── mechanics/                 # Các module cơ chế game tái sử dụng
│   │   │       ├── QuizDoorMechanic.tsx   # Game 1, 2, 3, 8 (Thám tử, 4 cánh cửa, Đời sống, Kho báu)
│   │   │       ├── StepPuzzleMechanic.tsx # Game 4 (Sắp xếp bước giải & tìm lỗi sai)
│   │   │       ├── TrueFalseLightMechanic.tsx # Game 5 (Đèn xanh / Đèn đỏ)
│   │   │       ├── NumberLineMechanic.tsx # Game 6 (Trục số SVG tròn rỗng/đặc)
│   │   │       ├── MemoryFlipMechanic.tsx # Game 7 (Lật cặp thẻ căn bậc hai)
│   │   │       ├── DragClassifyMechanic.tsx # Game 9 (Kéo thả Đã rút gọn / Chưa rút gọn)
│   │   │       ├── SpinWheelMechanic.tsx  # Game 10, 11 (Vòng quay 8 ô không trùng lặp)
│   │   │       └── GeometrySceneMechanic.tsx # Game 11, 12 (SVG Tam giác vuông & tình huống thực tế)
│   │   └── teacher/
│   │       ├── AnalyticsTable.tsx         # Bảng @tanstack/react-table
│   │       ├── WrittenReviewDrawer.tsx    # Drawer phóng to ảnh bài tự luận + AI feedback + Override
│   │       ├── StudentPinTable.tsx        # Quản lý lớp & mã PIN
│   │       └── AiEvaluationPanel.tsx      # Giao diện hiển thị báo cáo đánh giá sư phạm từ AI
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts                  # Browser client (Teacher)
│   │   │   ├── server.ts                  # Server client (SSR cookies)
│   │   │   └── admin.ts                   # Service Role client (chỉ chạy server)
│   │   ├── auth/
│   │   │   ├── student-session.ts         # Ký & xác thực JWT cookie học sinh
│   │   │   └── pin-crypto.ts              # Hash & verify PIN 4 số an toàn
│   │   ├── grading/
│   │   │   ├── short-answer-normalizer.ts # Chuẩn hóa toán học cho Phần III (dấu −, phân số, độ °)
│   │   │   └── ai-vision-grader.ts        # Prompt + Zod schema chấm bài tự luận qua ảnh
│   │   ├── ai/
│   │   │   └── student-evaluator.ts       # Prompt + Zod schema đánh giá học sinh cho GV
│   │   └── speech/
│   │       └── tts.ts                     # Wrapper Web Speech API (en-GB / en-US) + fallback
│   ├── types/
│   │   ├── database.ts                    # Generated Supabase TypeScript types
│   │   ├── curriculum.ts                  # Types cho Bài học, Từ vựng, Bài tập, Game
│   │   └── grading.ts                     # Types cho AI Vision & Evaluation
│   └── middleware.ts                      # Bảo vệ route /(student) và /(teacher)
├── next.config.ts
├── tailwind.config.ts
├── package.json
└── .env.local.example
```

---

## 6. Biến Môi Trường Bắt Buộc (`.env.local.example`)

```env
# Supabase (Chuẩn Publishable / Secret key mới)
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_<publishable-key>
SUPABASE_SECRET_KEY=sb_secret_<secret-key>

# Student Session JWT (Tối thiểu 32 ký tự ngẫu nhiên)
STUDENT_SESSION_SECRET=<random-64-hex-string>

# AI Provider (Chấm ảnh tự luận & Đánh giá học sinh)
AI_PROVIDER=gemini
GEMINI_API_KEY=<google-ai-studio-api-key>
# Hoặc fallback OpenAI:
# OPENAI_API_KEY=<openai-api-key>
```

---

## 7. Giải Quyết Đặc Thù Bài Học Có 2 Tiểu Mục (Bài 4, 6, 11, 12)

Qua phân tích 12 file `.docx`, có **4 bài học** (Bài 4, 6, 11, 12) chứa **2 tiểu mục** (mỗi tiểu mục có bảng từ vựng, lý thuyết và bộ 4 dạng bài tập riêng). Kiến trúc xử lý gọn gàng như sau:
- Ở cấp điều hướng chính vẫn giữ đúng **4 Chương – 12 Bài học** khớp với 12 logo và 12 trò chơi.
- Bên trong 4 bài học có 2 tiểu mục, tại Tab `1. Từ vựng`, `2. Lý thuyết` và `3. Bài tập`, hiển thị **Segmented Pill nhỏ ở đầu trang**: `Phần 1` | `Phần 2` (ví dụ Bài 4: *4.1 Phương trình bậc nhất một ẩn* và *4.2 Phương trình tích & chứa ẩn ở mẫu*).
- Mỗi tiểu mục (`lesson_units`) có bộ bài tập độc lập với luật **2 lần làm bài riêng** để bài tập không bị quá dài (mỗi lượt ~15–20 phút phù hợp học sinh lớp 9), trong khi Tab `4. Game` dùng chung 1 trò chơi tương tác tổng hợp cho cả bài.
