# 04. Kế Hoạch AI Chấm Bài Tự Luận (Ảnh) & Phân Tích Đánh Giá Giáo Viên

> **Mục tiêu:**
> 1. Chấm chính xác ảnh chụp bài giải tự luận viết tay (Phần IV) của học sinh lớp 9 bằng **tiếng Anh hoặc tiếng Việt đều được**, đối chiếu trực tiếp với **đáp án chuẩn trong file đề gốc**.
> 2. Cung cấp cho Giáo viên **bảng thống kê toàn diện** (số lần làm, điểm Lần 1 vs Lần 2, thời gian làm tính bằng phút, ảnh bài tự luận) và **trợ lý AI đánh giá học sinh** mang tính sư phạm cao.

---

## 1. Luồng AI Chấm Bài Tự Luận Qua Ảnh (Part IV — Written Problems)

### 1.1. Quy Trình End-to-End (Chống Nghẽn & Đảm Bảo Độ Chính Xác)

```mermaid
sequenceDiagram
    actor HS as Học sinh
    participant UI as Next.js Client
    participant API as Next.js Server API
    participant ST as Supabase Storage (Private)
    participant AI as Vision LLM (Gemini 2.5 Flash)
    participant DB as Supabase PostgreSQL

    HS->>UI: Chọn/chụp ảnh bài làm tự luận (1–3 ảnh/câu)
    UI->>UI: Nén ảnh WebP (< 600KB, max 1600px) & Hiển thị Preview
    UI->>API: POST /api/student/exercises/upload-written
    API->>ST: createSignedUploadUrl(path)
    ST-->>UI: Signed Upload URL
    UI->>ST: PUT ảnh WebP trực tiếp lên Storage
    HS->>UI: Bấm "Nộp bài (Lần 1 / Lần 2)"
    UI->>API: POST /api/student/exercises/submit (kèm image_paths)
    API->>DB: Chấm ngay Phần I, II, III (Auto-Graded)
    API->>ST: Tải ảnh dạng Buffer/Base64 (hoặc Signed URL ngắn hạn)
    API->>DB: Đọc prompt + answer_key (reference_solution_vi & rubric)
    API->>AI: Gửi ảnh + Đề bài + Đáp án chuẩn (Structured JSON Output)
    AI-->>API: JSON { transcribed_work, is_correct, score, step_feedback, hint_for_retry }
    API->>DB: Lưu attempt_answers + cập nhật tổng điểm exercise_attempts/sessions
    API-->>UI: Trả kết quả (Lần 1: chỉ gửi gợi ý sửa sai, KHÔNG lộ đáp án gốc; Lần 2: mở toàn bộ lời giải)
```

### 1.2. Quy Tắc Sư Phạm Khi AI Chấm Ảnh (Song Ngữ Anh / Việt)
- **Chấp nhận đa ngôn ngữ:** Học sinh trình bày bằng **tiếng Việt**, **tiếng Anh**, hoặc **song ngữ (giải tiếng Việt + câu kết luận tiếng Anh)** đều được chấm điểm toán học công bằng như nhau. Không trừ điểm lỗi chính tả tiếng Anh nhỏ nếu lập luận và kết quả toán đúng.
- **Đối chiếu trực tiếp với đáp án gốc:** System Prompt luôn đính kèm `prompt_en`, `prompt_vi`, `reference_solution_vi`, `sample_english_sentence`, và `max_points` lấy trực tiếp từ bảng `exercise_questions`.
- **Chấp nhận cách giải tương đương:** Ví dụ giải hệ phương trình bằng phương pháp thế hay cộng đại số đều đúng nếu các bước đại số hợp lệ và kết quả khớp nghiệm gốc.
- **Chống lộ đáp án ở Lần 1:**
  - Nếu `attempt_number === 1` và học sinh làm sai/thiếu bước: trường `student_feedback_vi` của AI **chỉ chỉ ra bước bị sai hoặc thiếu điều kiện** (vd: *"Em bị nhầm dấu khi chuyển vế ở dòng thứ 2, hãy kiểm tra lại phép tính trước khi nộp lần 2"*), **tuyệt đối không tiết lộ đáp số cuối cùng**.
  - Nếu `attempt_number === 2`: mở khóa nhận xét đầy đủ kèm lời giải chính thức (`--status-info`).
- **Xử lý ảnh mờ / ảnh không liên quan:** Nếu AI phát hiện ảnh quá mờ không đọc được chữ, ảnh trắng, hoặc ảnh chụp không phải bài toán tương ứng → trả `image_quality: "unreadable"` hoặc `"off_topic"`, `score_awarded = 0`, kèm thông báo nhẹ để học sinh chụp lại rõ hơn (ở Lần 1 vẫn còn cơ hội chụp lại ở Lần 2).

### 1.3. Schema Đầu Ra Bắt Buộc Của Vision AI (`Zod Schema`)

```ts
import { z } from "zod";

export const WrittenGradingSchema = z.object({
  image_quality: z.enum(["clear", "partially_readable", "unreadable", "off_topic"]),
  detected_language: z.enum(["vi", "en", "bilingual", "unknown"]),
  transcribed_work: z.string().describe("Nội dung bài giải viết tay AI đọc được (kèm công thức LaTeX nếu có)"),
  is_final_answer_correct: z.boolean(),
  score_awarded: z.number().min(0).describe("Điểm chấm trong thang [0, max_points], làm tròn bước 0.25"),
  confidence: z.number().min(0).max(1),
  step_checks: z.array(
    z.object({
      step_name: z.string(),
      passed: z.boolean(),
      note_vi: z.string(),
    })
  ),
  english_sentence_check: z.object({
    present: z.boolean(),
    comment_vi: z.string(),
  }),
  feedback_for_attempt_1_vi: z
    .string()
    .describe("Nhận xét gợi mở chỉ ra chỗ sai NHƯNG KHÔNG tiết lộ đáp án đúng"),
  feedback_final_vi: z
    .string()
    .describe("Nhận xét chi tiết đầy đủ cho Lần 2 và hiển thị cho Giáo viên"),
});
```

### 1.4. Kiến Trúc AI Gateway Chịu Tải Lớp Đông (Dual-Endpoint Failover + Batching + Queue)

Để phục vụ 45–200 học sinh nộp bài gần như đồng thời cuối tiết mà vẫn **ổn định, nhanh và chấm chuẩn xác**, toàn bộ lời gọi AI đi qua một lớp điều phối trung tâm (`src/lib/ai/gateway.ts`) gồm **4 cơ chế cốt lõi**:

1. **Tách Biệt Chính Xác 2 Endpoint Độc Lập (`Vertex AI` & `Gemini Developer API`):**
   - **Pool 1 — Vertex AI Express Mode (`VERTEX_API_KEYS`, tiền tố `AQ.*`):** Khởi tạo qua `@google/genai` với `new GoogleGenAI({ vertexai: true, apiKey })` (gọi `aiplatform.googleapis.com`).
   - **Pool 2 — Gemini AI Studio (`GEMINI_API_KEYS`, tiền tố `AIza*`):** Khởi tạo với `new GoogleGenAI({ apiKey })` (gọi `generativelanguage.googleapis.com`).
   - Gateway **tự động kiểm tra tiền tố** khi khởi tạo để tránh gọi sai endpoint gây lỗi `400 API key not valid`, đồng thời hưởng lợi từ việc 2 hệ thống có **hạn mức quota tách biệt hoàn toàn**.

2. **Gộp Câu Tự Luận Trong Cùng Lượt Nộp (Batch Vision Grading):**
   - Mỗi tiểu mục có 2 câu tự luận (Câu 7 & Câu 8). Thay vì gọi 2 request riêng biệt, server đóng gói ảnh + đề + đáp án chuẩn của cả 2 câu vào **1 request Vision duy nhất** trả về mảng JSON theo `question_id` → **giảm ngay 50% RPM** và giữ ngữ cảnh nhất quán.

3. **Chấm Tức Thì Phần I–III + Hàng Đợi Bất Đồng Bộ Cho Phần IV (Async Queue):**
   - Khi 45 học sinh bấm nộp cùng lúc, Phần I, II, III được chấm và trả kết quả trong `< 200ms`.
   - Phần IV lập tức ghi vào `attempt_answers` với `grading_status = 'ai_pending'` (không bao giờ mất bài hay timeout).
   - Server điều phối chấm nền với giới hạn đồng thời `AI_MAX_CONCURRENCY = 6`, tự động đẩy kết quả về UI học sinh qua polling nhẹ (mỗi 2.5 giây cho đến khi xong).

4. **Health-Aware Failover, Circuit Breaker & Kiểm Soát Độ Chính Xác Toán Học:**
   - **Circuit Breaker theo từng key:** Nếu một key gặp `429 RESOURCE_EXHAUSTED` hoặc `503 UNAVAILABLE`, key đó vào trạng thái nghỉ (`cooldownUntil = now + 60s`) và request tự động chuyển sang key khỏe tiếp theo (ưu tiên chéo giữa Pool Vertex AI ↔ Pool Gemini AI Studio). Nếu gặp `401/403` (key hỏng/bị thu hồi), đánh dấu vô hiệu tạm thời và ghi log cảnh báo cho quản trị viên.
   - **Model Fallback:** Ưu tiên `gemini-2.5-flash` (đọc chữ viết tay & lập luận toán chính xác cao); chỉ chuyển sang `gemini-2.5-flash-lite` khi model chính tạm gián đoạn.
   - **Cấu hình độ chính xác chấm toán (`Accuracy Guardrails`):**
     - Thiết lập `temperature: 0.1` và ép **Structured JSON Output (`responseSchema`)** để điểm số nhất quán, không bị "ảo giác".
     - Validate chặt bằng **Zod**: ép `0 <= score_awarded <= max_points`, làm tròn bước `0.25`, bắt buộc có `transcribed_work` (chép lại bài học sinh trước khi chấm — kỹ thuật *Transcribe-then-Grade* giúp giảm mạnh lỗi chấm nhầm dấu âm/số mũ).
     - Tự động gắn cờ `needs_teacher_review = true` để nổi bật trên Dashboard Giáo viên nếu `confidence < 0.75` hoặc `image_quality !== 'clear'`.

### 1.5. Cơ Chế Dự Phòng & Quyền Chấm Lại Của Giáo Viên (Teacher Override)
- **Timeout & Retry:** Đặt timeout 25 giây/lần chấm, tự động thử tối đa 3 lần qua các key khỏe khác nhau kèm `exponential backoff`. Nếu toàn bộ pool đều lỗi mạng → lưu `grading_status = 'ai_failed'` để không làm mất bài nộp của học sinh; đồng thời hiện nút **"Chấm lại bằng AI"** hoặc **"Giáo viên chấm tay"** ngay trong Teacher Drawer.
- **Teacher Override:** Khi Giáo viên xem ảnh bài viết tay trong Drawer và thấy AI chấm chưa hợp lý (ví dụ chữ học sinh quá ngoáy), Giáo viên có thể nhập `teacher_override_score` + `teacher_comment`. Hệ thống tự động:
  1. Đặt `grading_status = 'teacher_overridden'`.
  2. Tính lại `exercise_attempts.score_written`, `total_score`, và `exercise_sessions.final_score`.

---

## 2. Thiết Kế Dashboard Thống Kê Cho Giáo Viên

### 2.1. Quản Lý Lớp Học & Mã PIN 4 Số (`/teacher/classes`)
- **Tạo lớp mới:** Nhập tên lớp (`9A1`, `9A2`...), năm học.
- **Nhập danh sách học sinh nhanh:**
  - Nhập từng em (Họ tên + Mã PIN 4 số tự nhập hoặc bấm nút *"Tạo ngẫu nhiên 4 số"*).
  - **Import hàng loạt từ Excel/CSV:** 2 cột `HoTen, MaPIN` (nếu bỏ trống `MaPIN` hệ thống tự sinh 4 số và cho phép tải về file **Phiếu Mã PIN Lớp 9A1 (.csv / in PDF)** để giáo viên phát riêng cho học sinh).
- **Quản trị bảo mật PIN:**
  - Nút **"Đặt lại PIN"** (cập nhật `pin_hash` mới + tăng `session_version` để đăng xuất ngay các thiết bị cũ).
  - Nút **"Mở khóa PIN"** nếu học sinh lỡ nhập sai 5 lần bị khóa 10 phút.

### 2.2. Bảng Thống Kê Chi Tiết (`@tanstack/react-table` tại `/teacher/analytics`)
- **4 Thẻ Chỉ Số Tổng Quan (KPI Cards — Calm Minimalist):**
  1. **Tỷ lệ hoàn thành bài tập:** VD `38/42 học sinh (90.5%)`
  2. **Điểm trung bình lớp:** VD `7.85 / 10` *(+1.4đ so với Lần 1)*
  3. **Thời gian làm bài trung bình:** VD `16.4 phút / bài`
  4. **Bài tự luận cần GV xem thêm:** Số bài có AI `confidence < 0.75` hoặc `ai_failed`.
- **Bộ Lọc (Filter Bar):** Chọn Lớp · Chọn Chương (1–4) · Chọn Bài (1–12) · Trạng thái (`Chưa làm`, `Đã làm 1/2`, `Hoàn thành 2/2`) · Tìm kiếm tên học sinh.
- **Các Cột Chính Trong Bảng `@tanstack/react-table`:**
  - Họ và tên học sinh
  - Lớp
  - Số lượt làm (`0/2`, `1/2`, `2/2` — gắn badge màu semantic)
  - Điểm Lần 1 (`tabular-nums`)
  - Điểm Lần 2 & Mức tiến bộ (`+1.5đ` màu xanh `--status-success`)
  - Điểm chi tiết 4 phần (`I: MC | II: T/F | III: SA | IV: Tự luận`)
  - Thời gian làm bài (phút:giây)
  - Độ thuộc từ vựng (`3/4 từ`) & Điểm Mini-Game (`70/80`)
  - Hành động: Nút **"Xem bài & Ảnh"** (mở Drawer) · Nút **"AI Đánh giá"**.
- **Xuất Báo Cáo:** Nút `Xuất Excel / CSV` tải bảng điểm chi tiết của lớp phục vụ sổ điểm trường.

### 2.3. Drawer Xem Chi Tiết Bài Làm & Ảnh Tự Luận (`WrittenReviewDrawer.tsx`)
- Mở trượt từ bên phải (`max-w-2xl`), nền `--bg-surface`, viền `--border-default`.
- Chuyển tab giữa **Lần 1** và **Lần 2** để giáo viên đối chiếu học sinh đã sửa sai như thế nào.
- Với Phần IV (Tự luận):
  - Trình xem ảnh có nút **Phóng to / Thu nhỏ / Xoay 90°** (rất cần khi học sinh chụp ngang tờ giấy).
  - Hiển thị song song: **Nội dung AI đọc được (`transcribed_work`)**, **Đáp án chuẩn**, **Nhận xét từng bước của AI**, **Độ tin cậy (`confidence`)**.
  - Form gọn để Giáo viên **sửa điểm (`Override Score`)** và để lại lời phê riêng.

---

## 3. Tính Năng AI Đánh Giá Học Sinh Trong Phần Giáo Viên

### 3.1. Dữ Liệu Đầu Vào Tổng Hợp Cho AI (Metrics Packet)
Khi giáo viên bấm **"Tạo đánh giá AI"** cho 1 học sinh (tại `/teacher/students/[studentId]`) hoặc **Đánh giá tổng quan cả lớp**, server gom gọn dữ liệu thực tế từ PostgreSQL (tuyệt đối không dùng dữ liệu giả):
- Điểm trung bình và điểm từng phần (I, II, III, IV) theo từng Chương/Bài.
- Mức cải thiện điểm từ Lần 1 sang Lần 2 (phát hiện học sinh có chịu sửa lỗi hay nộp vội).
- Thời gian làm bài từng bài so với trung bình lớp (phát hiện học sinh làm quá nhanh kiểu đoán bừa < 2 phút, hoặc làm rất lâu > 35 phút do hổng kiến thức).
- Danh sách câu sai lặp lại ở cả 2 lần làm và nhận xét AI từ bài tự luận (lỗi tính toán, lỗi đổi dấu bất đẳng thức, lỗi điều kiện xác định căn thức, thiếu câu tiếng Anh...).
- Danh sách từ vựng học sinh bấm **"Chưa thuộc"** nhiều lần và điểm các Mini-Game.

### 3.2. Cấu Trúc Báo Cáo Đánh Giá Sư Phạm (`Zod Schema`)

```ts
export const StudentEvaluationSchema = z.object({
  overall_level: z.enum(["xuất_sắc", "khá", "trung_bình", "cần_hỗ_trợ"]),
  summary_vi: z.string().describe("Đoạn nhận xét tổng quan 3–4 câu mang tính khích lệ và khách quan"),
  math_competency_analysis: z.array(
    z.object({
      chapter_name: z.string(),
      status: z.enum(["vững", "cần_củng_cố", "yếu"]),
      observation_vi: z.string(),
    })
  ),
  english_math_vocab_gap: z.array(
    z.object({
      term_en: z.string(),
      reason_vi: z.string(),
    })
  ),
  behavior_insights_vi: z
    .string()
    .describe("Phân tích thói quen làm bài dựa trên thời gian (phút) và sự tiến bộ giữa Lần 1 & Lần 2"),
  strengths: z.array(z.string()).min(2).max(4),
  weaknesses: z.array(z.string()).min(1).max(4),
  action_plan: z
    .array(
      z.object({
        priority: z.enum(["cao", "trung_bình"]),
        recommendation_vi: z.string(),
      })
    )
    .min(2)
    .max(4),
  parent_message_draft_vi: z
    .string()
    .describe("Tin nhắn ngắn 2–3 câu lịch sự để giáo viên có thể sao chép gửi phụ huynh"),
});
```

### 3.3. Lưu Trữ, Cache & Kiểm Soát Chi Phí AI
- Kết quả được lưu vào bảng `ai_student_evaluations` kèm `metrics_snapshot` và `created_at`.
- Nếu học sinh chưa có bài nộp mới kể từ lần đánh giá gần nhất, giao diện hiển thị ngay báo cáo đã lưu (0 tốn token) kèm nút **"Cập nhật đánh giá mới"** khi giáo viên muốn chạy lại.
- Ước tính chi phí với **Gemini 2.5 Flash**:
  - Chấm 1 ảnh tự luận (~1.500 input tokens + 400 output tokens) ≈ **\$0.0005 / câu** (2.000 lượt chấm tự luận chỉ tốn khoảng **\$1**).
  - Tạo 1 báo cáo AI đánh giá học sinh ≈ **\$0.0004 / báo cáo**.
