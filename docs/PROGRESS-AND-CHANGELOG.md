# Nhật Ký Tiến Trình Triển Khai & Xử Lý Lỗi (Progress & Changelog)

> **Mục đích file này:** Ghi nhận liên tục tiến trình triển khai qua từng Phase, toàn bộ sai sót/lỗi kỹ thuật phát hiện trong quá trình xây dựng, so sánh **Trước / Sau khi sửa**, cảnh báo dữ liệu nguồn cần chú ý và kết quả kiểm thử thực tế.

---

## 1. Bảng Theo Dõi Tiến Độ Tổng Thể

| Phase | Mô tả | Trạng thái | Kết quả xác minh |
| :--- | :--- | :---: | :--- |
| **Phase 0** | Kiểm kê học liệu gốc & Lập 5 tài liệu kế hoạch (`docs/01`–`05`) + Cấu hình `.env.local` | ✅ Hoàn thành | Tách rõ `VERTEX_API_KEYS` (`AQ.*`) & `GEMINI_API_KEYS` (`AIza*`), chuẩn key Supabase mới. |
| **Phase 1** | Khởi tạo Next.js 15 + Tailwind CSS + Design System *Calm Minimalist EdTech* + UI/Math Primitives | ✅ Hoàn thành | `npm run typecheck` & `npm run build` đều PASS (`0 errors`), KaTeX + 5 nhóm Design Tokens đầy đủ. |
| **Phase 2** | Supabase SQL Migrations (`0001`–`0004` + `RUN_ALL_IN_SQL_EDITOR.sql`) + Ingestion 12 `.docx` & 12 Games + Seed Script | ✅ Hoàn thành (Live Verified) | Đã đẩy và kiểm định trực tiếp trên Supabase live: **4 Chương, 12 Bài, 16 Tiểu mục, 72 Từ vựng, 143 Câu hỏi, 12 Games (96 câu), 19 Ảnh** lên Storage `lesson-assets`. Kiểm định chống gian lận (`scripts/verify-supabase.py`): `anon` đọc được `chapters`/`vocabulary_items` (`200`), bị chặn tuyệt đối `exercise_questions` & `students` (`401`). |
| **Phase 3** | Xác thực kép (Zero-Friction PIN Gate) + Cổng học sinh (Tab 1 Từ vựng + Tab 2 Lý thuyết) | ✅ Hoàn thành (Build Verified + Demo Class 9A1 Live) | Đã dựng đầy đủ Zero-Friction PIN Gate 3 bước (`/`), Middleware + Cookie `HttpOnly` JWT, Header `h-14` tối giản, trang `/courses` (4 Chương – 12 Bài), trang `/lessons/[slug]` 4 Tab ngang + chuyển `Phần 1 \| Phần 2`, Tab 1 Flashcard 3D + IPA + phát âm UK/US (chậm 0.7x) + lưu DB, Tab 2 Lý thuyết song ngữ + bảng + hình vẽ. Đã seed lớp test `9A1` qua RPC `upsert_student_with_pin`. |
| **Phase 4** | Engine Bài tập 2 lần làm + AI Vision Gateway chấm ảnh Phần IV (Tab 3) | ✅ Hoàn thành (Live Verified) | Đã hoàn thiện đủ 4 dạng bài tập (I. MCQ, II. Đúng–Sai 4 ý khóa độc lập, III. Trả lời ngắn chuẩn hóa 12/12 test PASS, IV. Nộp ảnh tự luận nén WebP + AI Vision chấm song ngữ Anh/Việt), luật 2 lượt chống gian lận phía server, Sticky Bar đồng hồ `tabular-nums`, và test live AI Gateway thành công (`gemini-3-flash-preview`). |
| **Phase 5** | Engine 12 Mini-Games tương tác (Tab 4) | ✅ Hoàn thành (Typecheck Verified) | Đã dựng hoàn chỉnh `GameShell` 4 màn hình (`START / NEXT / BACK / REPLAY`, `CORRECT! / TRY AGAIN!`, giải thích tiếng Việt, huy hiệu `--color-accent-teal`), lưu điểm & huy hiệu thật qua `/api/student/games/score`, cùng đầy đủ cơ chế tương tác riêng cho cả 12 trò chơi (ghép cặp, 4 cánh cửa, đèn Đúng/Sai, trục số SVG, lật thẻ căn bậc hai, bản đồ 8 trạm, kéo thả phân loại, vòng quay 8 ô không trùng lặp, khối lập phương & 4 cảnh hình học SVG). |
| **Phase 6** | Teacher Dashboard (`@tanstack/react-table`), Quản lý PIN, Drawer xem ảnh & AI Đánh giá | ✅ Hoàn thành (Typecheck Verified) | Đã dựng đầy đủ đăng nhập Giáo viên (Supabase Auth `/teacher/login`), quản lý Lớp & Mã PIN 4 số (`/teacher/classes` — thêm 1 em, nhập hàng loạt từ Excel/CSV + xuất Phiếu PIN, đổi PIN, mở khóa PIN), bảng thống kê `@tanstack/react-table` (`/teacher` — KPIs, lọc lớp/bài, xuất CSV), Drawer xem ảnh bài tự luận (Zoom/Xoay 90° + Giáo viên chấm lại điểm & tự tính lại tổng) và **AI Đánh giá học sinh** (kèm mẫu tin nhắn phụ huynh sao chép 1 click). |
| **Phase 7** | Kiểm thử tải lớp đông, bảo mật RLS & Deploy Vercel + Supabase Production | ⏳ Kế tiếp | |

---

## 2. Nhật Ký Sai Sót, Điều Chỉnh & So Sánh Trước / Sau (Issue & Fix Log)

### [LOG-001] 4 bài học chứa 2 tiểu mục trong cùng 1 file `.docx` & khác biệt tiêu đề Chương 3
- **Thời điểm:** Phase 0 (Kiểm kê học liệu nguồn)
- **Vấn đề:** Bài 4, 6, 11, 12 mỗi file `.docx` chứa 2 bộ hoàn chỉnh *(Từ vựng + Lý thuyết + Đề I–IV + Đáp án)*. Chương 3 (Bài 7–10) ghi tiêu đề *"II. Trắc nghiệm đúng – sai"* thay vì *"II. Đúng – sai"*.
- **Trước khi sửa:** Nếu ánh xạ trực tiếp `lessons -> questions` sẽ trùng số câu `1..8`, quá dài cho 1 phiên làm bài, và parser bỏ sót Phần II/III của Chương 3.
- **Sau khi sửa:** Tách bảng `lesson_units` (16 tiểu mục thuộc 12 bài); giữ gọn điều hướng 4 Chương – 12 Bài; dùng regex linh hoạt trong `scripts/ingest-docx.py` khớp cả 2 kiểu tiêu đề.

### [LOG-002] Chuẩn API Key mới của Supabase & Phân tách 2 loại Google AI Key
- **Thời điểm:** Phase 0 (Cấu hình `.env.local`)
- **Vấn đề:** Supabase dùng chuẩn mới `sb_publishable_...` / `sb_secret_...`; 5 AI key cung cấp gồm **2 key `AQ.*` (Vertex AI Express Mode)** và **3 key `AIza*` (Gemini Developer API)** dùng 2 endpoint khác nhau.
- **Trước khi sửa:** Gộp chung 5 key vào 1 biến sẽ khiến 2 key `AQ.*` lỗi `400 API key not valid`.
- **Sau khi sửa:** Tách `VERTEX_API_KEYS` và `GEMINI_API_KEYS` trong `.env.local`; xây `src/lib/ai/gateway.ts` tự nhận diện tiền tố (`AQ.` → `vertexai: true`, `AIza` → `vertexai: false`), tự động failover chéo 2 pool, Circuit Breaker cooldown 60s và giới hạn concurrency (`AI_MAX_CONCURRENCY=6`).

### [LOG-003] Bài 12 Tiểu mục 1 dùng tiêu đề `"ĐÁP SỐ"` thay vì `"ĐÁP ÁN"`
- **Thời điểm:** Phase 2 (Chạy thử `scripts/ingest-docx.py` lần 1)
- **Vấn đề:** Lần chạy đầu báo `Missing answers (15)` tập trung toàn bộ ở `L12U1` (và số câu bị nhân đôi thành 15 câu) vì tác giả file Word ghi **`ĐÁP SỐ`** thay vì **`ĐÁP ÁN`**.
- **Trước khi sửa:** Regex `^ĐÁP ÁN\b|^Đáp án\b` không tách được khối đáp án của Bài 12 Phần 1, khiến phần đáp án bị nuốt nhầm thành câu hỏi mới không có đáp án.
- **Sau khi sửa:** Mở rộng regex thành `^(ĐÁP ÁN|Đáp án|ĐÁP SỐ|Đáp số)\b` trong `scripts/ingest-docx.py`. Kết quả chạy lại: **`Missing answers (0)`** trên toàn bộ 143 câu hỏi.

### [LOG-004] 6 câu trắc nghiệm (Phần I) bị thiếu đáp án A/B/C/D do bảng 2×2 và xuống dòng
- **Thời điểm:** Phase 2 (Kiểm định cấu trúc `lessons.json`)
- **Vấn đề:** Kiểm tra tự động `len(options) != 4` phát hiện 6 câu lỗi:
  - 5 câu (`L2U1Q2`, `L5U1Q2`, `L6U1Q3`, `L11U1Q1`, `L11U1Q3`) trình bày 4 phương án A/B/C/D trong **bảng Word 2×2**, bị parser xếp nhầm vào bảng lý thuyết.
  - 1 câu (`L12U2Q3`) viết `A... B...` trên dòng 1 và `C... D...` trên dòng 2, parser chỉ bắt dòng bắt đầu bằng `A.`.
- **Trước khi sửa:** 5 câu trên hiển thị 0 lựa chọn A/B/C/D, 1 câu chỉ có 2 lựa chọn A/B.
- **Sau khi sửa:** Khi đang ở `mode == "part1"`, các bảng có ô bắt đầu bằng `[A-D]. ` được chuyển thành phương án câu hỏi; mở rộng regex dòng phương án từ `^A\.\s+` sang `^[A-D]\.\s+`. Kết quả kiểm định lại: **`MCQ/TF structure errors: []`** (0 lỗi trên 100% câu MCQ và True/False).

### [LOG-005] Lỗi TypeScript strict mode ở `src/lib/supabase/server.ts`
- **Thời điểm:** Phase 1/2 (`npm run typecheck`)
- **Vấn đề:** Tham số `cookiesToSet` trong `setAll(cookiesToSet)` của `@supabase/ssr` bị báo `TS7006: implicitly has an 'any' type`.
- **Trước khi sửa:** `tsc --noEmit` thất bại với 4 lỗi implicit `any`.
- **Sau khi sửa:** Khai báo tường minh kiểu `Array<{ name: string; value: string; options?: CookieOptions }>` từ `@supabase/ssr`. Kết quả: `tsc --noEmit` và `next build` đạt `0 errors`.

### [LOG-006] Lỗi `Node.js 20 detected without native WebSocket support` khi chạy Supabase Client
- **Thời điểm:** Phase 2 (Chạy thử `npm run seed:supabase` trên Node `v20.20.2`)
- **Vấn đề:** `@supabase/supabase-js` v2.49+ khởi tạo `RealtimeClient` đòi hỏi `WebSocket` toàn cục (chỉ có mặc định từ Node 22+, chưa có sẵn trên Node 20).
- **Trước khi sửa:** Chạy `npm run seed:supabase` (và các API server gọi `createSupabaseAdminClient` trên Node 20) bị crash ngay lúc khởi tạo client.
- **Sau khi sửa:** Cài đặt `ws` + `@types/ws` và truyền `realtime: { transport: WebSocket }` (có kiểm tra fallback `globalThis.WebSocket` nếu chạy trên Node 22/Vercel) vào cả `scripts/seed-supabase.ts` và `src/lib/supabase/admin.ts`. Test lại `npm run seed:supabase` kết nối thành công tới Supabase live!

### [LOG-007] Lỗi `42501 permission denied for table chapters` sau khi chạy SQL trên Supabase
- **Thời điểm:** Phase 2 (Chạy `npm run seed:supabase` ngay sau khi chạy `RUN_ALL_IN_SQL_EDITOR.sql`)
- **Vấn đề:** Kiểm tra trực tiếp REST & Storage API xác nhận 2 bucket (`lesson-assets`, `student-submissions`) và 14 bảng đã tạo thành công, nhưng Supabase trả lỗi Postgres `42501` (`permission denied for table chapters` cho cả `service_role` và `anon`) do các dự án Supabase đời mới không tự động cấp `GRANT` bảng mới tạo trong schema `public` cho role API.
- **Trước khi sửa:** Các file `0001`–`0003` chỉ có `CREATE TABLE` và `CREATE POLICY` (RLS) mà chưa có câu lệnh `GRANT` ở tầng PostgreSQL Role, khiến API bị chặn ở lớp phân quyền bảng trước khi tới RLS.
- **Sau khi sửa:** Tạo thêm [0004_grants.sql](file:///d:/Study-math/supabase/migrations/0004_grants.sql) và gộp vào [RUN_ALL_IN_SQL_EDITOR.sql](file:///d:/Study-math/supabase/RUN_ALL_IN_SQL_EDITOR.sql): cấp `ALL` cho `service_role`, cấp đúng quyền tối thiểu (`SELECT` 5 bảng học liệu không nhạy cảm) cho `anon`, và cấp quyền quản lý lớp/chấm bài có kiểm soát RLS cho `authenticated` (Giáo viên). Đã chạy seed & verify live PASS 100%.

### [LOG-008] Cảnh báo Edge Runtime `CompressionStream` từ barrel import `jose` trong Middleware
- **Thời điểm:** Phase 3 (`npm run build`)
- **Vấn đề:** `src/middleware.ts` nhập `verifyStudentSessionToken` từ `student-session.ts` vốn dùng `import { SignJWT, jwtVerify } from "jose"`, kéo theo module `jwe_decrypt.js` gây cảnh báo Edge Runtime (`CompressionStream`) và phình bundle middleware lên `39.9 kB`.
- **Trước khi sửa:** Build thành công nhưng phát sinh 2 warning Edge Runtime cho `jose/dist/webapi/lib/deflate.js`.
- **Sau khi sửa:** Đổi sang subpath import chuẩn tree-shaking `jose/jwt/sign` và `jose/jwt/verify` trong [student-session.ts](file:///d:/Study-math/src/lib/auth/student-session.ts), loại bỏ hoàn toàn module JWE khỏi Edge Middleware.

### [LOG-009] Nâng cấp hiển thị Logo trường THCS Nguyễn Phú Hường & 16 Ảnh bìa Chương/Bài
- **Thời điểm:** Phase 3 (Phản hồi trực quan giao diện)
- **Vấn đề:** Logo trường (`school-logo.jpg`, dạng phù hiệu tròn) và 16 ảnh minh họa Chương/Bài (`chapter-1..4.png`, `lesson-01..12.png`, dạng poster vuông 1:1 sắc nét có công thức toán & hình vẽ trường học) ban đầu bị thu nhỏ chỉ `48×48px` và `28×28px`, chưa làm nổi bật bản sắc trường và giá trị trực quan của học liệu.
- **Trước khi sửa:** Màn hình `/` chỉ có 1 cột thẻ nhỏ với logo vuông `56px` bị cắt viền; trang `/courses` chỉ hiện thumbnail `48×48px`; đầu bài học `/lessons/[slug]` chưa hiện ảnh bìa bài học; mặt sau Flashcard ảnh chỉ `40×40px`.
- **Sau khi sửa:**
  - Màn hình `/`: Chuyển sang bố cục 2 cột cân đối (`max-w-5xl`), phóng to phù hiệu tròn trường `96×96px` (`object-contain`, không cắt chữ *"TRƯỜNG THCS NGUYỄN PHÚ HƯỜNG • 1977 HÒA TIẾN"*) kèm **Gallery 4 ảnh bìa Chương** nổi bật bên trái thẻ PIN Gate.
  - Header `h-14`: Nâng logo lên `36×36px` bo tròn kèm phụ đề *THCS Nguyễn Phú Hường*.
  - Trang `/courses`: Thêm banner chào mừng kèm logo trường `80×80px`, nâng ảnh bìa Chương lên `144×144px` và chuyển toàn bộ 12 thẻ Bài học sang **Editorial Cover Card** hiển thị trọn khung vuông `aspect-square` của ảnh bài học (`hover:scale-[1.02]`).
  - Trang `/lessons/[slug]` & Flashcard 3D: Hiển thị ảnh bìa bài `96×96px` ngay header bài học và tăng ảnh minh họa mặt sau Flashcard lên `80×80px`. Vẫn giữ tuyệt đối bảng màu *Calm Minimalist EdTech* (`#F8F9FA`, `#FFFFFF`, `#2563EB`, `#0D9488`, `#E2E8F0`).

### [LOG-010] Chuyển từ "Lộ trình 4 bước tuần tự" sang "Học sinh tự do tùy chọn học phần"
- **Thời điểm:** Phase 3 (Điều chỉnh theo yêu cầu giáo viên/người dùng)
- **Trước khi sửa:** Giao diện ghi *"Lộ trình 4 bước: 1. Từ vựng → 2. Lý thuyết → 3. Bài tập → 4. Game"* và đánh số `1.` `2.` `3.` `4.` trên các tab tạo cảm giác bắt buộc đi theo thứ tự.
- **Sau khi sửa:** Bỏ đánh số thứ tự ép buộc trên thanh tab (`Từ vựng`, `Lý thuyết`, `Bài tập`, `Game`), cập nhật mô tả trên `/courses` thành tự do chọn học phần em muốn, không khóa bất kỳ tab nào.

### [LOG-011] Kiểm định trực tiếp 5 API Key AI & Cập nhật Model `gemini-3-flash-preview`
- **Thời điểm:** Phase 4 (Chạy `scripts/verify-phase4.ts` kiểm thử live AI Gateway)
- **Vấn đề phát hiện khi gọi API thật:**
  1. Model `gemini-2.5-flash` và `gemini-2.5-flash-lite` trả lỗi **`404 NOT_FOUND`** (đã ngừng cấp cho tài khoản mới trên Google AI Studio).
  2. Kiểm tra sức khỏe từng key trong 5 key cung cấp:
     - `GEMINI #1 (AIzaSyCOF0...)`: **`403`** (*reported as leaked* — Google đã thu hồi).
     - `GEMINI #2 (AIzaSyD785...)` & `GEMINI #3 (AIzaSyCOpd...)`: **Sống 100% (`200 OK`)** với `gemini-3-flash-preview`.
     - `VERTEX #1 (AQ.Ab8RN6J...)` & `VERTEX #2 (AQ.Ab8RN6I...)`: **`403`** (*Agent Platform / Vertex AI API chưa được bật* trên GCP Project `916301660879` và `478926014508`).
- **Trước khi sửa:** Mọi yêu cầu chấm ảnh tự luận đều sẽ bị lỗi `404` do gọi `gemini-2.5-flash` và mất thời gian thử lại các key `403`.
- **Sau khi sửa:**
  - Cập nhật `AI_PRIMARY_MODEL=gemini-3-flash-preview` và `AI_FALLBACK_MODEL=gemini-3.1-flash-lite-preview` trong `.env.local`, `.env.local.example` và `src/lib/ai/gateway.ts`.
  - Loại key `AIzaSyCOF0...` đã bị thu hồi; tạm tắt `VERTEX_API_KEYS` (ghi chú sẵn hướng dẫn bật API trên GCP khi muốn kích hoạt lại); bổ sung `if (slot.disabled) continue;` để bỏ qua ngay key hỏng trên vòng model dự phòng.
  - Chạy lại `npx tsx scripts/verify-phase4.ts`: **`[PASS] slot=gemini_developer-1 | model=gemini-3-flash-preview | response="OK"`**.

### [LOG-012] Lỗi `23502 null value in column "needs_teacher_review"` khi nộp bài lần đầu
- **Thời điểm:** Phase 4 (Kiểm thử nộp bài thật trên trình duyệt `/api/student/exercises/submit`)
- **Nguyên nhân:** Khi gọi bulk `insert(rows)` vào Supabase PostgREST, các phần tử Phần IV (Tự luận) có trường `needs_teacher_review`, còn các phần tử Phần I, II, III không truyền trường này. PostgREST tự động điền giá trị `null` cho các cột bị thiếu khóa trên cùng một mảng insert, ghi đè mất `DEFAULT false` của PostgreSQL và vi phạm ràng buộc `NOT NULL`.
- **Trước khi sửa:** Nộp bài báo `500` sau khi AI Vision đã chấm xong, đồng thời để lại dòng `exercise_attempts` mồ côi nếu không dọn.
- **Sau khi sửa:**
  - Chuẩn hóa đầy đủ 3 trường `ai_feedback_vi: null`, `ai_grading_details: null`, `needs_teacher_review: false` trên mọi phần tử Phần I, II, III trong [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts).
  - Thêm cơ chế tự dọn bản ghi `exercise_attempts` chưa hoàn tất cùng `(session_id, attempt_number)` trước khi chèn và rollback ngay nếu chèn `attempt_answers` lỗi → học sinh bấm nộp lại sẽ chạy mượt ngay lập tức!

### [LOG-013] Sửa lỗi đồng hồ bài tập & đáp án đang điền bị reset khi chuyển sang Tab khác (Lý thuyết / Từ vựng / Game)
- **Thời điểm:** Phase 4 (Kiểm thử trải nghiệm chuyển tab trong bài học)
- **Nguyên nhân:** `LessonWorkspace` unmount `ExerciseWorkspace` mỗi khi `activeTab !== "exercise"` và `ExerciseWorkspace` đặt lại `setElapsedSeconds(0)` mỗi lần mount lại.
- **Trước khi sửa:** Học sinh đang làm bài tập, bấm quay sang Tab `Lý thuyết` xem lại công thức rồi quay lại `Bài tập` thì đồng hồ chạy lại từ `00:00` và các câu đang chọn chưa nộp bị xóa trắng.
- **Sau khi sửa:**
  1. Trong [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Giữ `ExerciseWorkspace` luôn mounted sau lần mở đầu tiên và chỉ ẩn/hiện bằng CSS (`hidden` / `block`) khi chuyển tab → giữ nguyên tức thì đồng hồ, câu đang làm và ảnh đã tải lên.
  2. Trong [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): Tính đồng hồ theo mốc thời gian thực (`session.started_at` từ server cho Lần 1 và mốc lưu trong `sessionStorage` cộng dồn với `total_duration_seconds` cho Lần 2) + tự lưu nháp đáp án vào `sessionStorage`, nên kể cả khi học sinh bấm `F5` tải lại trang thì thời gian và bài làm vẫn tiếp tục chính xác, không bị reset!

### [LOG-014] Bổ sung Chế độ Tập trung làm bài (Exam Focus Mode) — Khóa chuyển tab cho tới khi Nộp bài
- **Thời điểm:** Phase 4 (Theo yêu cầu chống quay cóp / tập trung khi làm bài tập)
- **Trước khi sửa:** Học sinh đang làm bài tập vẫn có thể bấm sang Tab `Lý thuyết`, `Từ vựng` hoặc bấm Logo quay về `/courses`.
- **Sau khi sửa:**
  - Thêm màn hình xác nhận **"Bắt đầu làm bài (Lần 1)"** (và **"Bắt đầu sửa bài (Lần 2)"** sau khi xem xong kết quả Lần 1).
  - Ngay khi vào Focus Mode: khóa toàn bộ tab `Từ vựng`, `Lý thuyết`, `Game` (hiện icon ổ khóa), khóa chuyển `Phần 1 | Phần 2`, khóa link quay về `/courses` và nút đăng xuất trên [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx), đồng thời bật cảnh báo trình duyệt (`beforeunload`) nếu đóng tab.
  - Nếu lỡ `F5` giữa chừng, [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx) tự động khôi phục thẳng vào đúng tab Bài tập ở chế độ Tập trung cùng đồng hồ và đáp án nháp.
  - Chỉ mở khóa toàn bộ các tab ngay sau khi học sinh bấm **Nộp bài**.

### [LOG-015] Nâng cấp bộ chấm Trả lời ngắn (Phần III) nhận diện phương trình rút gọn tương đương (`6+y=10`, `4−k =1`) & làm rõ hộp đáp án
- **Thời điểm:** Phase 4 (Phản hồi kiểm thử Câu 5 & Câu 6 Bài 1)
- **Vấn đề:** Khi học sinh viết phương trình 1 ẩn rút gọn dính liền không dấu cách như `6+y=10` hoặc `4−k =1` (hoặc chuỗi suy ra `6+y=10 => y=4`), bộ chuẩn hóa cũ chỉ so sánh chuỗi trực tiếp với `"4"` / `"3"` nên chấm `Chưa đúng`. Đồng thời hộp đáp án viết liền `Đáp án chuẩn: 4. 6 + y = 10.` dễ gây hiểu nhầm.
- **Trước khi sửa:** `6+y=10` vs `["4"]` → `false`; `4−k =1` vs `["3"]` → `false`.
- **Sau khi sửa:**
  - Bổ sung bộ giải phương trình bậc nhất 1 ẩn an toàn (recursive-descent parser thuần không dùng `eval`) trong [short-answer-normalizer.ts](file:///d:/Study-math/src/lib/grading/short-answer-normalizer.ts): tự giải `6+y=10` → `4`, `4−k =1` → `3`, `-3x=12` → `-4`, hỗ trợ mũi tên suy ra (`=>`, `->`, `suy ra`), đồng thời vẫn từ chối phương trình sai (`4-k=2`) và từ chối chép lại đề 2 ẩn (`3x+y=10`).
  - Tách rõ 2 dòng **Đáp án chuẩn** (in badge `font-mono`) và **Giải thích** trong [ShortAnswerPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/ShortAnswerPart.tsx).
  - Kiểm định tự động: **20/20 test cases PASS**.

### [LOG-016] Mở rộng chuẩn hóa Trả lời ngắn cho TOÀN BỘ 34 câu Phần III trên cả 12 bài học
- **Thời điểm:** Phase 4 (Kiểm kê toàn diện 34 câu hỏi Phần III trên cả 4 Chương)
- **Vấn đề phát hiện khi rà soát toàn bộ 34 câu:** Ngoài dạng phương trình dính liền (`4- k =1`, `4- k=1`, `6+y=10`, `2y+2=10`, `3x+2=-8`), các bài học khác còn có:
  1. Bất đẳng thức / bất phương trình (`a < 4` vs `4 > a` vs `3a < 12`; `x ≥ −3` vs `x>=-3` vs `-4x<=12`).
  2. Nhiều nghiệm (`x = −3 hoặc x = 3` vs `±3` vs `+-3` vs `-3; 3`).
  3. Căn thức (`6√3` vs `6sqrt(3)`, `√21/6` vs `√(21)/6`, `(√7 + 2)/3` vs `(2+√7)/3`).
  4. Đơn vị dính liền với số (`8m`, `6,9m`, `3m`) trước đó chưa được tách vì `\b` không khớp giữa số và chữ `m`.
  5. Đáp án chữ song ngữ (`Vô số / Infinitely many`) học sinh có thể chỉ gõ 1 ngôn ngữ (`Vô số` hoặc `Infinitely many`).
- **Sau khi sửa:** Nâng cấp toàn diện [short-answer-normalizer.ts](file:///d:/Study-math/src/lib/grading/short-answer-normalizer.ts) xử lý trọn vẹn cả 8 nhóm định dạng trên, siết `tolerance = 0.005` (tránh nhận nhầm `7/24` cho `7/25`), sửa ranh giới regex Unicode cho `"67 độ"`, và chạy kiểm thử tự động [test-all-34-short-answers.ts](file:///d:/Study-math/scripts/test-all-34-short-answers.ts): **204/204 assertions trên toàn bộ 34 câu Phần III của cả 12 bài PASS 100%**.

### [LOG-017] Chuẩn hóa tiêu chí AI Vision chấm Tự luận (Đúng đáp số đạt trọn điểm + Điểm thưởng Tiếng Anh `+0.25đ`) & Kiểm thử trực tiếp với 3 ảnh bài làm
- **Thời điểm:** Phase 4 (Theo yêu cầu tiêu chí chấm tự luận thực tế)
- **Thay đổi trong [ai-vision-grader.ts](file:///d:/Study-math/src/lib/grading/ai-vision-grader.ts) & [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx):**
  - Bắt buộc AI thực hiện 3 bước: `transcribed_work` (đọc chữ trong ảnh) → `extracted_final_answer` (rút trích đáp số cuối của học sinh) → so sánh toán học với đáp án gốc trong đề (`is_final_answer_correct`).
  - **Đúng đáp số = Trọn điểm gốc (`base_score = max_points`)**, hoàn toàn không bắt buộc Anh hay Việt.
  - **Có câu/giải thích Tiếng Anh đúng ý Toán = Cộng thưởng `+0.25đ`** (`english_bonus_awarded = true`, hiển thị badge xanh ngọc `+0.25đ thưởng Tiếng Anh` rõ ràng, tổng điểm toàn bài tập giới hạn trần `10.0đ`).
- **Kết quả kiểm thử trực tiếp trên ảnh thật ([test-ai-vision-grading.ts](file:///d:/Study-math/scripts/test-ai-vision-grading.ts), model `gemini-3-flash-preview`):**
  - Ảnh 1 (Tiếng Việt thuần, đúng đáp số): `1.5/1.5đ`, thưởng `+0đ` → **PASS**.
  - Ảnh 2 (Có câu Tiếng Anh, đúng đáp số): `1.5đ` gốc + `+0.25đ` thưởng = `1.75đ` → **PASS**.
  - Ảnh 3 (Sai đáp số): `0/1.5đ`, gợi ý Lần 1 chỉ ra lỗi tính `1+2` và `2(1)-2` **không hề lộ đáp số `(3; 1)`** → **PASS**.

### [LOG-018] Bỏ bước nhập mã PIN, thêm nút Upload File `.CSV` thực sự và thêm Trang Quản Lý Tài Liệu & Bài Học (`/teacher/curriculum`)
- **Thời điểm:** Phase 6 (Điều chỉnh trực tiếp theo phản hồi giáo viên)
- **Thay đổi Trước / Sau:**
  1. **Bỏ bước nhập mã PIN 4 số:** Học sinh vào `/` chỉ cần **2 bước: Chọn Lớp → Chọn đúng Họ tên trong danh sách cố định (vẫn khóa nhập tay) → Vào học ngay** ([StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx), [api/auth/student/login/route.ts](file:///d:/Study-math/src/app/api/auth/student/login/route.ts)). Giáo viên quản lý lớp không còn phải tạo/nhớ/đặt lại PIN.
  2. **Thêm Upload File `.CSV` thật tại `/teacher/classes`:** Bổ sung khung chọn tệp `.csv` từ máy tính, nút tải **File CSV mẫu (`Mau_Danh_Sach_Hoc_Sinh.csv`)**, tự đọc chuẩn UTF-8/BOM (bỏ qua dòng tiêu đề & cột STT nếu có), đếm trước số học sinh hợp lệ và nhập hàng loạt trong 1 click ([ClassPinManager.tsx](file:///d:/Study-math/src/components/teacher/ClassPinManager.tsx)).
  3. **Thêm khu vực Quản lý Tài liệu & Bài học (`/teacher/curriculum`):** Cho phép Giáo viên chỉnh sửa Lý thuyết song ngữ Anh–Việt, **tải ảnh tài liệu/sơ đồ minh họa lên Supabase Storage**, thêm Từ vựng IPA vào Flashcard 3D, thêm Câu hỏi bài tập (Trắc nghiệm / Trả lời ngắn / Tự luận AI) và tạo thêm Phần học/Tài liệu ôn tập mới ([CurriculumManager.tsx](file:///d:/Study-math/src/components/teacher/CurriculumManager.tsx), [api/teacher/curriculum/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/route.ts), [upload-asset/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/upload-asset/route.ts)).

### [LOG-019] Bổ sung tính năng Tạo Chương mới (Chương 5+) & Tạo Bài học mới (Bài 13+) kèm ảnh bìa
- **Thời điểm:** Phase 6 (Mở rộng chương trình giảng dạy không giới hạn 4 Chương – 12 Bài)
- **Thay đổi:**
  - Tạo migration [0005_unlock_chapter_lesson_limits.sql](file:///d:/Study-math/supabase/migrations/0005_unlock_chapter_lesson_limits.sql) (gỡ giới hạn `BETWEEN 1 AND 4` / `BETWEEN 1 AND 12` → `> 0`) và gộp vào [RUN_ALL_IN_SQL_EDITOR.sql](file:///d:/Study-math/supabase/RUN_ALL_IN_SQL_EDITOR.sql).
  - Bổ sung action `create_chapter` và `create_lesson` (tự tạo Phần 1 sẵn sàng soạn nội dung) trong [api/teacher/curriculum/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/route.ts) và hỗ trợ `mode=cover` trong [upload-asset/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/upload-asset/route.ts).
  - Nâng cấp Tab **"Tạo Chương / Bài mới"** trong [CurriculumManager.tsx](file:///d:/Study-math/src/components/teacher/CurriculumManager.tsx) với 3 biểu mẫu riêng: Tạo Chương mới, Tạo Bài học mới (có tải ảnh bìa), và Tạo Phần học bổ sung.

### [LOG-020] Xây dựng tính năng Import trực tiếp file Word (`.docx`) trên trình duyệt (100% TypeScript / Vercel Serverless)
- **Thời điểm:** Phase 6 (Theo yêu cầu tự động xử lý file `.docx` ngay trên giao diện Giáo viên)
- **Kiến trúc:**
  - Xây dựng bộ parser thuần TypeScript bằng `jszip` tại [docx-parser.ts](file:///d:/Study-math/src/lib/curriculum/docx-parser.ts) (không phụ thuộc Python, chạy mượt khi deploy Vercel) hỗ trợ đủ: tách 1–2 tiểu mục, bảng từ vựng IPA, lý thuyết song ngữ + bảng + hình vẽ nhúng `word/media/*`, 4 dạng bài tập I–IV (kể cả bảng phương án 2×2), và `ĐÁP ÁN` / `ĐÁP SỐ`.
  - Kiểm định tự động trên **toàn bộ 12 file `.docx` gốc** ([test-ts-docx-parser.ts](file:///d:/Study-math/scripts/test-ts-docx-parser.ts)): đạt **100% tương đương Python parser** (`16 units, 72 vocab, 143 questions, 2 media, 0 warnings, 0 structure errors` — đã phát hiện và xử lý luôn lỗi ranh giới Unicode `\b` sau chữ `Ố` trong `ĐÁP SỐ`).
  - Tạo API 2 bước Xem trước (`preview`) & Lưu (`commit`) tại [import-docx/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/import-docx/route.ts) và tích hợp Tab mặc định **"Import .DOCX tự động"** vào `/teacher/curriculum` ([CurriculumManager.tsx](file:///d:/Study-math/src/components/teacher/CurriculumManager.tsx)).

### [LOG-021] Chuẩn hóa Import CSV học sinh đúng mẫu `STT (tùy chọn), Họ tên, Lớp` & Tự động tạo lớp
- **Thời điểm:** Phase 6 (Điều chỉnh theo định dạng CSV thực tế của trường)
- **Thay đổi:**
  - Nâng cấp [ClassPinManager.tsx](file:///d:/Study-math/src/components/teacher/ClassPinManager.tsx): tự động nhận diện cả 2 dạng `STT, Họ tên, Lớp` và `Họ tên, Lớp` (kèm dòng tiêu đề tùy chọn, dấu phẩy/chấm phẩy/tab, tiền tố `"Lớp 9A1"`), hiển thị bảng xem trước 4 dòng đầu + danh sách lớp phát hiện được, và cập nhật nút tải `Mau_Danh_Sach_Hoc_Sinh.csv` đúng cột `STT,Họ tên,Lớp`.
  - Nâng cấp [import-students/route.ts](file:///d:/Study-math/src/app/api/teacher/import-students/route.ts): cho phép nhập nhiều lớp trong cùng 1 file CSV và **tự động tạo lớp mới** trên Supabase nếu cột `Lớp` trong CSV chưa tồn tại.

### [LOG-022] Tinh gọn phần Từ vựng Flashcard 3D (bỏ nút Đã thuộc / Chưa thuộc)
- **Thời điểm:** Phase 6 (Điều chỉnh theo yêu cầu tối giản trải nghiệm học sinh)
- **Thay đổi:** Gỡ bỏ nút đánh giá `Đã nhớ` / `Chưa thuộc` và nhãn trạng thái trên [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx) & [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx), giữ nguyên trải nghiệm lật thẻ 3D mượt, phát âm IPA (UK/US & nghe chậm 0.7x) và bảng danh sách từ vựng gọn sạch.

### [LOG-023] Sửa nút "Nghe chậm" (0.5x) trên Chrome/Edge & Bỏ khung hình minh họa mặt sau Flashcard
- **Thời điểm:** Phase 6 (Kiểm thử thực tế trên trình duyệt)
- **Nguyên nhân nút Nghe chậm không rõ tốc độ:** Giọng cloud `Google ...` trên Chrome thường bỏ qua `rate=0.7`, đồng thời gọi `speechSynthesis.cancel()` và `speak()` trong cùng 1 tick dễ bị Chrome nuốt tốc độ.
- **Sau khi sửa:**
  - Nâng cấp [tts.ts](file:///d:/Study-math/src/lib/speech/tts.ts): thêm độ trễ `40ms` sau `cancel()`, ưu tiên giọng local OS (`localService = true` vốn tuân thủ chuẩn `rate`), giảm tốc độ chậm xuống `0.5x` kèm ngắt nhịp nhẹ giữa các từ ghép, và pre-warm danh sách giọng đọc khi tải trang.
  - Cập nhật [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx): bỏ khung ảnh minh họa mặt sau thẻ để giao diện gọn gàng tối đa, bổ sung nút **Nghe chậm (0.5x)** ở cả mặt trước, mặt sau và từng dòng trong bảng từ vựng.

### [LOG-024] Sửa lỗi hiển thị ký tự phiên âm IPA (thiếu 13/19 glyph trên `JetBrains Mono`) bằng font chuyên dụng `Noto Sans` (`font-ipa`)
- **Thời điểm:** Phase 6 (Kiểm tra toàn bộ 72 mục `vocabulary_items` trên Supabase DB & phân tích bảng `cmap` của Google Fonts)
- **Kết quả kiểm tra dữ liệu gốc:** Toàn bộ 72 phiên âm `ipa_uk` trong DB đúng chuẩn Oxford/Cambridge UK IPA, không bị lỗi encoding.
- **Nguyên nhân thực tế khiến ký tự phiên âm bị lệch/xấu/sai dáng:**
  1. Thẻ Flashcard & Bảng từ vựng dùng `font-mono` (`JetBrains Mono`), mà bảng `cmap` của `JetBrains Mono` **thiếu 13/19 ký tự IPA** (`ɑ, ɒ, ɔ, ɜ, ɡ, ɪ, ʃ, ʊ, ʌ, ʒ, ˈ, ˌ, ː`), đồng thời `layout.tsx` thiếu subset `"latin-ext"` (IPA Extensions `U+0250–U+02AF` & `ˈ ˌ ː ŋ`) và `"greek"` (`θ`), khiến trình duyệt phải fallback chắp vá giữa nhiều font khác nhau.
  2. `globals.css` bật `font-feature-settings: "cv11"` (single-story `a`) khiến chữ `a` thường giống ký tự `ɑ` trong IPA.
- **Sau khi sửa:**
  - Nạp font `Noto_Sans` (`subsets: ["latin", "latin-ext", "greek", "vietnamese"]`, độ phủ **19/19 ký tự IPA — 100%**) vào [layout.tsx](file:///d:/Study-math/src/app/layout.tsx), bổ sung `"latin-ext", "greek"` cho `Inter`, khai báo `font-ipa` trong [tailwind.config.ts](file:///d:/Study-math/tailwind.config.ts) và đặt `font-feature-settings: normal` cho `.font-ipa` trong [globals.css](file:///d:/Study-math/src/app/globals.css).
  - Chuyển toàn bộ hiển thị/nhập IPA sang `font-ipa` tại [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx) và [CurriculumManager.tsx](file:///d:/Study-math/src/components/teacher/CurriculumManager.tsx).

### [LOG-025] Khóa Mini-Game 1 lượt chơi duy nhất (Server + UI) & Hoàn thiện đúng 100% thiết kế 12 trò chơi theo `Câu lệnh thiết kế 12 trò chơi.docx`
- **Thời điểm:** Phase 6 (Rà soát toàn bộ 12 trò chơi đối chiếu trực tiếp file `.docx` gốc)
- **Thay đổi Trước / Sau:**
  1. **Khóa 1 lượt chơi duy nhất:** [api/student/games/score/route.ts](file:///d:/Study-math/src/app/api/student/games/score/route.ts) kiểm tra `game_sessions` theo `student_id + game_id` trước khi lưu và chặn trùng (`409`); [lessons/[slug]/page.tsx](file:///d:/Study-math/src/app/(student)/lessons/[slug]/page.tsx) truyền `completedSession` xuống [GameShell.tsx](file:///d:/Study-math/src/components/games/GameShell.tsx) để hiển thị kết quả đã chốt và bỏ nút `REPLAY` khi đã hoàn thành.
  2. **Làm giàu dữ liệu 96/96 câu hỏi & đồng bộ live Supabase (`lesson_games`):** Tạo [enrich-12-games-data.py](file:///d:/Study-math/scripts/enrich-12-games-data.py) bổ sung **12 bộ từ khóa Anh–Việt**, **96 bản dịch `prompt_vi`**, và **96 lời giải thích chi tiết kèm công thức KaTeX (`explanation_vi`)** trong khi giữ nguyên 100% nguyên văn câu hỏi/đáp án gốc.
  3. **Bổ sung & nâng cấp đầy đủ các mechanic tương tác đặc thù:**
     - **Game 2 (`FourDoorsBanner`):** hiệu ứng mở khóa từng cánh cửa sau mỗi 2 câu và chỉ hiện `MISSION COMPLETED!` khi đúng đủ 8/8 câu.
     - **Game 3 ([RealLifeSceneSvg.tsx](file:///d:/Study-math/src/components/games/mechanics/RealLifeSceneSvg.tsx)):** vẽ minh họa siêu thị, 2 cây bút 10.000 VND, hóa đơn 2 vở + 1 bút = 25.000 VND kèm bản dịch tiếng Việt & đơn vị VND.
     - **Game 4 ([EquationPuzzleWidget.tsx](file:///d:/Study-math/src/components/games/mechanics/EquationPuzzleWidget.tsx)):** Câu 2 tương tác sắp xếp 3 bước giải `3(x+2)=12`; Câu 4 tương tác bấm tìm trực tiếp vị trí lỗi sai `+ 3` trong `2(x+3)=2x+3`.
     - **Game 5 ([GameShell.tsx](file:///d:/Study-math/src/components/games/GameShell.tsx)):** hiệu ứng đèn xanh (`TRUE`) / đèn đỏ (`FALSE`) chỉ bật sáng sau khi học sinh chọn (không lộ đáp án) + thanh 5 từ vựng song ngữ.
     - **Game 6 ([NumberLineSvg.tsx](file:///d:/Study-math/src/components/games/mechanics/NumberLineSvg.tsx)):** trục số tương tác cho phép thử đặt chấm rỗng `○` / chấm đặc `●` và hướng mũi tên `←`/`→`, kèm bảng ký hiệu Q5.
     - **Game 7 ([MemoryFlipWarmup.tsx](file:///d:/Study-math/src/components/games/mechanics/MemoryFlipWarmup.tsx)):** thẻ lật 3D thực thụ cho 4 cặp `25–5`, `49–7`, `64–8`, `81–9` (+10đ/cặp, xáo ngẫu nhiên, chúc mừng từng cặp).
     - **Game 8 ([TreasureMapSvg.tsx](file:///d:/Study-math/src/components/games/mechanics/TreasureMapSvg.tsx)):** bản đồ kho báu uốn lượn 8 trạm có nhân vật di chuyển + rương kho báu mở tỏa sáng + danh hiệu `RADICAL MASTER`.
     - **Game 9 ([DragClassifyWarmup.tsx](file:///d:/Study-math/src/components/games/mechanics/DragClassifyWarmup.tsx)):** bổ sung công thức đưa thừa số ra ngoài dấu căn & thu gọn căn thức đồng dạng.
     - **Game 10 & 11 ([SpinWheelSvg.tsx](file:///d:/Study-math/src/components/games/mechanics/SpinWheelSvg.tsx), [TrigSideMatchWarmup.tsx](file:///d:/Study-math/src/components/games/mechanics/TrigSideMatchWarmup.tsx)):** khối lập phương đổi số liệu theo từng câu Q1–Q8; Game 11 thêm màn ghép từ vựng tiếng Anh vào 3 cạnh tam giác vuông trước khi quay vòng quay 4 chủ đề (khóa nút `BACK` khi đã mở ô để chống né câu).
     - **Game 12 ([GeometrySceneSvg.tsx](file:///d:/Study-math/src/components/games/mechanics/GeometrySceneSvg.tsx)):** vẽ đủ hình đúng góc & kích thước cho Q3 (`10 cm, 30°`), Q4 (`6 cm, 60°`), Q5 (thang `5 m` – tường `3 m`), Q6 (cây – bóng `6 m, 45°`), Q8 (tòa nhà `10 m, 45°` + người quan sát) kèm phép tính tiếng Việt chi tiết.

### [LOG-026] Nâng bật hệ thống tiêu đề Chương trên trang `/courses` và trang chi tiết bài học `/lessons/[slug]`
- **Thời điểm:** Phase 6 (Tinh chỉnh trực quan phân cấp Chương – Bài theo Calm Minimalist EdTech)
- **Thay đổi:**
  - [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx): Nâng cấp banner từng Chương với nền xanh học thuật dịu `bg-primary-soft/70`, thanh nhấn trái đậm `border-l-[6px] border-l-primary`, nhãn `CHƯƠNG X` nền xanh chữ trắng đậm, tiêu đề Việt `text-xl sm:text-2xl font-extrabold`, tiêu đề Anh sắc nét `text-primary/90`, watermark số chương tinh tế và badge tiến độ hoàn thành theo chương.
  - [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx) & [lessons/[slug]/page.tsx](file:///d:/Study-math/src/app/(student)/lessons/[slug]/page.tsx): Hiển thị dải nhãn Chương nổi bật ngay trên đầu tiêu đề bài học để định vị rõ bài học thuộc Chương nào.

### [LOG-027] Phase 7 — Kiểm thử Bảo mật RLS, Tải đồng thời 45 học sinh & Rà soát sửa lỗi Responsive Mobile + Camera chụp bài
- **Thời điểm:** Phase 7 (Kiểm thử thực tế trên Live Supabase + Rà soát UI điện thoại 360px–430px)
- **1. Kết quả kiểm thử Bảo mật RLS & Tải 45 học sinh đồng thời ([test-phase7-security-and-load.ts](file:///d:/Study-math/scripts/test-phase7-security-and-load.ts)) — `27/27 PASS, 0 FAIL`:**
  - **RLS & Storage (`21/21 PASS`):** 5 bảng nội dung công khai trả `200`; toàn bộ 10 bảng nhạy cảm (`exercise_questions` chứa `answer_key`, `students`, `classes`, `exercise_sessions`, `exercise_attempts`, `attempt_answers`, `game_sessions`, `student_vocab_progress`, `ai_student_evaluations`, `teachers`) chặn `anon` đọc/ghi/xóa (`401`); bucket `student-submissions` chặn đọc/upload trái phép.
  - **Load Test 45 học sinh đồng thời (`4/4 PASS`):**
    - 45 học sinh START cùng lúc: `45/45 OK` trong `658ms` (`p50=258ms, p95=380ms, max=656ms`).
    - 45 học sinh SUBMIT Lần 1 cùng lúc (`360` dòng `attempt_answers` + chấm tự động + cập nhật session): `45/45 OK` trong `557ms` (`p50=423ms, p95=545ms, max=554ms`), 0 lỗi deadlock/race condition.
    - 45 học sinh lưu điểm Mini-Game cùng lúc: `45/45 OK` trong `193ms`.
    - Dọn dẹp lớp test tạm hoàn tất (`0` bản ghi thừa).
  - **AI Concurrency Queue (`2/2 PASS`):** 45 request tự luận đồng thời điều tiết mượt qua trần `AI_MAX_CONCURRENCY = 6` (`peakActive = 6`, `45/45 OK`).
- **2. Rà soát & sửa toàn diện Responsive Điện thoại (360px–430px) + Camera chụp bài trực tiếp:**
  - [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx): Tách riêng 2 nút chạm lớn (`min-h-[52px]`): **Chụp ảnh bằng Camera** (`capture="environment"` mở thẳng camera sau trên iOS/Android) và **Chọn ảnh có sẵn**, bổ sung fallback nén JPEG cho iOS Safari cũ và hộp phóng to xem rõ ảnh bài làm (lightbox) trước khi nộp AI chấm.
  - [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx): Co giãn gọn logo (`36px` mobile / `44px` desktop), cắt gọn text không tràn ngang trên 360px, giữ nút Đăng xuất dễ chạm (`36px`).
  - [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): 4 tab bài học dàn đều `grid-cols-4` vừa khít 100% bề rộng điện thoại (không bị cắt/cuộn ngang), thanh chuyển Phần 1/Phần 2 tự xếp dọc `grid-cols-1` trên mobile.
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx), [ShortAnswerPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/ShortAnswerPart.tsx), [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Thu gọn sticky timer bar trên mobile, đặt `text-base sm:text-sm` cho input/select chống iOS Safari auto-zoom, nâng kích thước phím ký hiệu toán nhanh lên `36×36px` chuẩn chạm ngón tay, nút Nộp bài full-width trên điện thoại.
  - [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx), [BilingualTheoryView.tsx](file:///d:/Study-math/src/components/lesson/BilingualTheoryView.tsx), [MathText.tsx](file:///d:/Study-math/src/components/math/MathText.tsx), [globals.css](file:///d:/Study-math/src/app/globals.css), [layout.tsx](file:///d:/Study-math/src/app/layout.tsx), [Drawer.tsx](file:///d:/Study-math/src/components/ui/Drawer.tsx), [GameShell.tsx](file:///d:/Study-math/src/components/games/GameShell.tsx) & các widget mini-game: Chống tràn ngang công thức KaTeX dài (`max-w-full overflow-x-auto` + `overflow-x: clip` giữ `sticky`), xuất chuẩn `viewport`, tối ưu lưới thẻ nhớ / ghép cặp / 4 cánh cửa trên màn 360px.

### [LOG-028] Sửa định tuyến AI Gateway cho key định dạng mới `AQ.*` của Google AI Studio & Kích hoạt đủ 5/5 key live
- **Nguyên nhân:** Google AI Studio cấp key mới mang tiền tố `AQ.*` chạy trực tiếp trên Gemini Developer API (`generativelanguage.googleapis.com`), nhưng [gateway.ts](file:///d:/Study-math/src/lib/ai/gateway.ts) trước đó tự ép tiền tố `AQ.*` sang `vertexai: true` (Vertex AI yêu cầu Billing → lỗi `403`).
- **Sau khi sửa:** [gateway.ts](file:///d:/Study-math/src/lib/ai/gateway.ts) tôn trọng đúng biến môi trường (`GEMINI_API_KEYS` → Gemini Developer API, `VERTEX_API_KEYS` → Vertex AI Express). Đưa cả **5/5 key live** (3 `AQ.*` + 2 `AIza*`) vào `GEMINI_API_KEYS` trong [.env.local](file:///d:/Study-math/.env.local) và nâng `AI_MAX_CONCURRENCY=8`. Kiểm thử trực tiếp cả 5 slot luân phiên qua `aiGateway` đều trả về `200 OK`.

### [LOG-029] Tối ưu tốc độ chuyển Tab Bài tập (`0ms` tức thì) & Loại bỏ Waterfall query trên Vercel
- **Nguyên nhân chậm trước đó:** Bấm sang Tab Bài tập mới bắt đầu mount `ExerciseWorkspace` → gọi API `/api/student/exercises/[unitId]` (gây độ trễ cold start trên Vercel + 4 vòng query tuần tự với Supabase) và bấm "Bắt đầu làm bài" lại phải đợi thêm 1 vòng API `/start`.
- **Sau khi tối ưu:**
  - Tạo loader chung không waterfall [load-unit-exercise.ts](file:///d:/Study-math/src/lib/exercises/load-unit-exercise.ts): gộp `exercise_attempts` + `attempt_answers(*)` trong **1 PostgREST join** và nạp hàng loạt tất cả tiểu mục trong 1 lượt song song (vẫn strip 100% `answer_key` & `explanation_vi` khi `!is_locked`). Benchmark thực tế: `395ms` cho 2 tiểu mục cùng lúc, `answerKeyLeaked = false`.
  - Preload sẵn `initialExerciseData` ngay trong SSR [lessons/[slug]/page.tsx](file:///d:/Study-math/src/app/(student)/lessons/[slug]/page.tsx) (đồng thời bỏ query thừa `student_vocab_progress` ở cả `/lessons/[slug]` và `/courses`, gộp `game_sessions` chạy song song).
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): hydrate tức thì từ `initialData` (**`0ms`** khi chuyển tab Bài tập, 0 network call thừa) + **Optimistic Start (`0ms`)** mở bài ngay khi bấm Bắt đầu và đồng bộ `/start` chạy nền.
  - [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx): chuyển `browser-image-compression` sang dynamic `import()` chỉ tải khi học sinh chọn/chụp ảnh bài Tự luận.

### [LOG-030] Sửa lỗi xung đột dynamic slug Next.js App Router (`'answerId' !== 'studentId'`)
- **Nguyên nhân:** Cùng cấp thư mục `src/app/api/teacher/submissions/` tồn tại 2 thư mục động khác tên (`[studentId]` và `[answerId]`), vi phạm quy tắc routing của Next.js App Router.
- **Sau khi sửa:** Di chuyển endpoint chấm lại điểm của giáo viên sang [src/app/api/teacher/answers/[answerId]/override/route.ts](file:///d:/Study-math/src/app/api/teacher/answers/%5BanswerId%5D/override/route.ts), xóa thư mục xung đột `submissions/[answerId]` và cập nhật lời gọi tương ứng trong [StudentDetailDrawer.tsx](file:///d:/Study-math/src/components/teacher/StudentDetailDrawer.tsx).

### [LOG-031] Siết chặt phản hồi Lần 1 (chỉ hiện câu Đúng / Sai, chưa lộ gợi ý hay đáp án) — Xong 2 lần mới mở đáp án chính xác
- **Thay đổi:**
  - [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts): Chỉ khóa sớm ở Lần 1 khi 100% câu đều đúng (`every(r => r.is_correct === true)`), tránh trường hợp điểm thưởng Tiếng Anh `+0.25đ` bù vào câu sai làm khóa sớm.
  - [load-unit-exercise.ts](file:///d:/Study-math/src/lib/exercises/load-unit-exercise.ts) & [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx): Khi `!isLocked` (sau Lần 1), ẩn toàn bộ `feedback_vi`, `ai_meta`, `extracted_final_answer`, lời giải chính thức và đáp án chuẩn — chỉ trả trạng thái **Đúng / Sai** để học sinh tự làm lại.
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): Bổ sung bảng chip tổng hợp nhanh Lần 1 (`Câu 1: Đúng ✓` xanh / `Câu 2: Sai ✗` đỏ), bấm vào cuộn thẳng tới câu sai cần sửa; hoàn thành Lần 2 mới mở đầy đủ điểm chi tiết, đáp án chính xác và lời giải.
  - [MultipleChoicePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/MultipleChoicePart.tsx) & [TrueFalsePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/TrueFalsePart.tsx): Sửa lỗi UI tô đỏ nhầm đáp án mới chọn khi học sinh đổi lựa chọn trong Lần 2.

### [LOG-032] Bỏ cơ chế khóa câu đúng sau khi nộp Lần 1
- **Thay đổi:** Gỡ bỏ việc khóa (`disabled` / `locked_from_attempt_1`) các câu làm đúng sau Lần 1 ở cả backend [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts) lẫn giao diện 4 phần bài tập ([MultipleChoicePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/MultipleChoicePart.tsx), [TrueFalsePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/TrueFalsePart.tsx), [ShortAnswerPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/ShortAnswerPart.tsx), [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx), [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx)). Lần 1 chỉ gắn nhãn Đúng / Sai, học sinh vẫn có thể chỉnh sửa tự do bất kỳ câu nào trong Lần 2 (riêng ảnh Phần IV chỉ tái sử dụng kết quả AI nếu giữ nguyên ảnh cũ).

### [LOG-033] Tái thiết kế Dashboard & Danh sách bài học (`/courses`) theo phong cách Crisp Editorial
- **Thay đổi:**
  - Siết bo góc toàn hệ thống nguyên thủy: [Card.tsx](file:///d:/Study-math/src/components/ui/Card.tsx) chuyển sang `rounded-lg` (`8px`) không bóng nặng (chỉ viền `1px solid #E2E8F0`); [Badge.tsx](file:///d:/Study-math/src/components/ui/Badge.tsx), [Button.tsx](file:///d:/Study-math/src/components/ui/Button.tsx) và [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx) chuyển sang `rounded-md` (`6px`).
  - [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx): Gỡ bỏ Hero Banner lớn và 3 thẻ KPI tách rời → gộp thành **1 thanh tóm tắt tiến độ 1 dòng ngang** (`Họ tên • Lớp` trái | `Từ vựng | Bài tập | Huy hiệu` phải + thanh tiến độ `4px`); tiêu đề từng Chương chuyển sang **Editorial Header** (nhãn `CHƯƠNG X • N BÀI HỌC`, tiêu đề Việt đậm, phụ đề Anh `#64748B`, gạch dưới mảnh `border-b`); danh sách bài học chuyển sang **thẻ ngang có cấu trúc** với thumbnail vuông `64×64px` (`rounded-md`, crop trung tâm bỏ chữ thừa) + nhãn `Bài X` + tiêu đề song ngữ + trạng thái + nút `Vào học →`.

### [LOG-034] Tái thiết kế toàn hệ thống UI/UX theo phong cách **ovice.com** (Japanese Modern Clean SaaS)
- **Hệ màu & Bo góc chuẩn ovice ([globals.css](file:///d:/Study-math/src/app/globals.css), [tailwind.config.ts](file:///d:/Study-math/tailwind.config.ts), [Card.tsx](file:///d:/Study-math/src/components/ui/Card.tsx), [Button.tsx](file:///d:/Study-math/src/components/ui/Button.tsx), [Badge.tsx](file:///d:/Study-math/src/components/ui/Badge.tsx), [Drawer.tsx](file:///d:/Study-math/src/components/ui/Drawer.tsx)):**
  - Nền chính `#FFFFFF`, phân khu `#F7F8FA` / `#F1F3F6`, Brand Primary `#1E6EF4` (hover `#1557C7`), Soft Tint `#EBF3FF` & `#E6F7F2`, chữ `#111827` / `#4B5563` / `#6B7280`, viền mảnh `1px solid #E5E7EB` không đổ bóng đậm (`--shadow-card: none`).
  - Thẻ bài học / câu hỏi / flashcard bo `rounded-xl` (`12px`); nút bấm, ô nhập, badge bo `rounded-lg` (`8px`).
- **Màn hình học sinh & Learning Zones ([StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx), [page.tsx](file:///d:/Study-math/src/app/page.tsx), [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx)):**
  - Topbar phẳng `h-14` + thanh trạng thái 1 dòng ngang tối giản ngay dưới header.
  - Phân khu từng Chương xen kẽ nền `#FFFFFF` / `#F7F8FA` với nhãn `CHƯƠNG 01` màu `#1E6EF4` và lưới 3 cột (`grid-cols-3 gap-5`) gồm thẻ phẳng có icon vector tối giản (không chữ thừa), thanh tiến độ 4 phần và nút `Vào học →`.
- **Workspace 4 tab & Teacher Admin Table ([LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx), [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx), [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx), [TeacherShell.tsx](file:///d:/Study-math/src/components/teacher/TeacherShell.tsx), [TeacherAnalyticsDashboard.tsx](file:///d:/Study-math/src/components/teacher/TeacherAnalyticsDashboard.tsx)):**
  - 4 Underline Tabs (`1. Từ vựng | 2. Lý thuyết | 3. Bài tập | 4. Game`), Flashcard phẳng kèm nút `Chưa thuộc` / `Đã nhớ`, sticky bar Bài tập `top-14` khớp header `h-14`, khung lời giải `#EBF3FF`.
  - Bảng thống kê Giáo viên theo ovice Admin Table (`py-3.5`, đường kẻ ngang mảnh, tách cột rõ: Tên học sinh, Lớp, Số lần làm, Điểm số, Thời gian làm (phút), nút mở Side Drawer xem ảnh tự luận).

### [LOG-035] Khôi phục hoàn toàn giao diện UI cũ (Calm Minimalist EdTech)
- **Thay đổi:** Hoàn nguyên toàn bộ 20 file giao diện về bản **Calm Minimalist EdTech** (`#F8F9FA`, `#FFFFFF`, `#2563EB`, `#0D9488`, `#1E293B`, `#E2E8F0`) với logo trường tròn nổi bật, ảnh bìa vuông Chương/Bài học, banner tiêu đề Chương nổi bật `[LOG-026]`, Flashcard bỏ nút Đã nhớ/Chưa thuộc `[LOG-022]`, giữ nguyên toàn bộ các bản sửa logic & hiệu năng (`[LOG-023]`–`[LOG-032]`).

### [LOG-036] Giảm độ chói màu (Soft Academic Blue) & Căn đối xứng trục ngang giữa Header và Phần chính
- **Thay đổi:**
  - [globals.css](file:///d:/Study-math/src/app/globals.css): Hạ độ bão hòa xanh chủ đạo từ `#2563EB` → `#3B6EC2` (hover `#2F5CA8`, soft tint `#EDF3FC`), teal dịu `#2A8C82`, nền dịu `#F4F6F9`, mực chữ êm mắt `#243041` / `#526075` / `#738296`.
  - [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx), [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx) & [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Đồng nhất toàn bộ trục chiều ngang `max-w-5xl px-4 sm:px-6` để mép trái/phải của Header, Hero, Banner Chương, Lưới Bài học và trang Bài học thẳng hàng 100%; cân đối hai bên Hero Banner và làm dịu banner tiêu đề Chương (bỏ viền xanh chồng 2 lớp và watermark lệch phải).

### [LOG-037] Sửa tận gốc lỗi Header bị trong suốt xuyên ảnh do biến màu hex không tương thích Tailwind v3 opacity modifier
- **Nguyên nhân:** Các biến CSS trong `globals.css` trước đó khai báo dạng hex (`#FFFFFF`) kết hợp `var(--bg-surface)` trong `tailwind.config.ts`, nên mọi class có độ mờ (`/95`, `/70`, `/55`) sinh ra CSS không hợp lệ → trình duyệt bỏ qua màu nền biến Header thành trong suốt (`transparent`) làm ảnh bài học xuyên mờ qua chữ khi cuộn trang.
- **Sau khi sửa:**
  - Chuyển toàn bộ biến màu trong [globals.css](file:///d:/Study-math/src/app/globals.css) sang kênh RGB (`255 255 255`) và dùng `rgb(var(--...) / <alpha-value>)` trong [tailwind.config.ts](file:///d:/Study-math/tailwind.config.ts) để 100% các lớp opacity trong toàn bộ dự án hoạt động chuẩn.
  - Chuyển nền [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx) và thanh sticky timer trong [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx) sang nền trắng đục `100%` (`bg-surface`), bỏ `backdrop-blur` xuyên ảnh và thêm viền dưới sắc nét.

### [LOG-038] Thu gọn Lesson Workspace Header (tiết kiệm >40% chiều cao) & Tái cấu trúc Vocabulary Deck kiểu ForumFlash
- **Thay đổi:**
  - [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Bỏ ảnh thumbnail vuông và các badge viên thuốc thừa (`Bài X`, `Gồm 2 phần học`); gộp toàn bộ đầu trang vào Topbar gọn `h-14` (`← Chương X` + tiêu đề chữ thường sắc nét `Bài X: ...` + phụ đề tiếng Anh + `Lớp • Họ tên`) và thanh **4 Underline Tabs** ngay bên dưới.
  - [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx): Gom `Phần 1 / Phần 2`, giọng `UK / US` và bộ đếm `1 / 4` lên 1 hàng ngang duy nhất kèm thanh tiến độ `4px`; Flashcard phẳng `rounded-xl` với 2 nút `Nghe (1.0x)` và `Chậm (0.5x)` bo `rounded-lg`; hàng điều hướng ForumFlash `[← Trước] | [Chưa thuộc] [Đã nhớ ✓] | [Tiếp →]` đồng bộ trạng thái icon trực tiếp xuống bảng từ vựng bên dưới (`rounded-lg`).
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): Căn chỉnh sticky bar xuống `top-14` khớp Topbar `h-14` mới.

### [LOG-039] Tái thiết kế trang chủ (`/`) gọn sạch dạng Editorial Portal (loại bỏ cảm giác AI template)
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx): Gỡ bỏ Masthead banner nặng có watermark mờ, bỏ lặp logo 3 lần, bỏ lưới 4 poster sặc sỡ và 3 thẻ feature marketing. Chuyển sang bố cục 1 màn hình cân đối: Topbar mỏng `h-14` (`THCS Nguyễn Phú Hường` trái | `Giáo viên đăng nhập →` phải), thân trang chia 2 cột gồm mục lục 4 chương dạng giáo trình bên trái và khung đăng nhập phẳng `rounded-xl` bên phải.
  - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Làm gọn form chọn Lớp & Họ tên với bo góc `rounded-lg`, bỏ các nhãn/số thứ tự rườm rà.

### [LOG-040] Lần 2 làm lại hoàn toàn từ đầu (đề trắng mới tinh, không hiện đáp án hay đánh dấu Đúng/Sai của Lần 1)
- **Thay đổi:**
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): Sau khi nộp Lần 1 (`!isFocusing`), hệ thống hiển thị cảnh báo và báo rõ câu nào Đúng / Sai. Ngay khi học sinh bấm **Làm lại Lần 2** (`isFreshAttempt2`), toàn bộ `drafts` được xóa trắng (`{}`), ẩn banner kết quả Lần 1 và không truyền `graded` Lần 1 xuống 4 phần bài tập — học sinh làm lại hoàn toàn từ đầu (`0/8 câu`) rồi mới nộp Lần 2 để mở đáp án chính xác.
  - [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts): Chấm độc lập mới 100% toàn bộ các câu ở Lần 2 (bỏ cơ chế tái sử dụng bài cũ từ Lần 1).

### [LOG-041] Không lưu hay điền sẵn bất kỳ lựa chọn nào của Lần 1 trên giao diện làm lại
- **Nguyên nhân:** Các component 4 phần bài tập trước đó có fallback `drafts[q.id] ?? prevGrade?.submitted_payload` và `sessionStorage` còn lưu key nháp cũ nên đáp án đã chọn ở Lần 1 vẫn hiện lại.
- **Sau khi sửa:** [MultipleChoicePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/MultipleChoicePart.tsx), [TrueFalsePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/TrueFalsePart.tsx), [ShortAnswerPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/ShortAnswerPart.tsx), [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx) chỉ hiển thị bài nộp từ server khi `isSessionLocked === true` (xong 2 lần); [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx) đổi key nháp `v2` và xóa sạch nháp cũ Lần 1 để các ô chọn/nhập/ảnh trống hoàn toàn sau Lần 1 và khi làm Lần 2.

### [LOG-042] Chuẩn hóa đáp án chữ trả lời ngắn (VD: `"vô số nghiệm"`, `"vo so nghiem"`, `"hệ có vô số nghiệm"`, `"infinitely many solutions"`)
- **Nguyên nhân:** Regex `\bnghiệm\b` trong JS không khớp đúng với ký tự tiếng Việt có dấu `ệ`, và chưa khử dấu / nhóm đồng nghĩa cho các đáp án chữ song ngữ (`Vô số / Infinitely many`).
- **Sau khi sửa:** Nâng cấp [short-answer-normalizer.ts](file:///d:/Study-math/src/lib/grading/short-answer-normalizer.ts) khử dấu tiếng Việt trước khi gỡ từ đệm (`hệ có`, `nghiệm`, `solutions`) và bổ sung nhóm đồng nghĩa Toán học song ngữ (vô số nghiệm / vô nghiệm / nghiệm duy nhất). Đã kiểm thử lại toàn bộ 34 câu Phần III + các biến thể `"vô số nghiệm"` đều PASS 100%.

### [LOG-043] Đồng bộ màu nền & chiều rộng Header khớp hoàn toàn với phần Main (bỏ dải trắng kéo dài toàn màn hình)
- **Nguyên nhân:** Thanh `<header>` màu trắng `#FFFFFF` kéo full-width 100% màn hình lệch màu rõ với hai bên lề nền `#F4F6F9` của `<main>` trên màn hình rộng.
- **Sau khi sửa:** Chuyển [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx), [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx) và [page.tsx](file:///d:/Study-math/src/app/page.tsx) sang kiểu **Contained Header** nằm gọn trong đúng trục `max-w-5xl` trên nền `bg-canvas` liền mạch từ trên xuống dưới; thanh 4 tab bài học căn gọn trong `max-w-5xl` và sticky bar của [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx) căn khớp tại `top-[74px]`.

### [LOG-044] Tinh chỉnh Header gọn nút Thoát, gộp 3 thẻ thống kê thành 1 thanh ngang & đồng bộ khung phẳng Chương
- **Thay đổi:**
  - [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx) & [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Bỏ hoàn toàn đường viền xanh trên cùng màn hình, dùng thẻ phẳng `rounded-xl border border-slate-200 bg-white` thẳng mép với `<main>`, đổi nút đăng xuất cạnh badge `Lớp • Họ tên` sang nút có viền nhẹ và chữ rõ ràng `[Thoát ↪]` (`text-xs text-slate-500 hover:text-red-600`).
  - [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx): Gom 3 thẻ KPI cũ thành 1 thanh tổng hợp ngang duy nhất (`bg-white border border-slate-200 rounded-xl px-5 py-3.5 mb-6`) chia 3 cột bằng `divide-x divide-slate-200` để đẩy Chương 1 lên sát tầm nhìn đầu tiên; gỡ bỏ viền xanh dày cạnh trái và ảnh bìa nhỏ chứa chữ thừa ở tiêu đề các Chương, đồng nhất toàn bộ khung thẻ phẳng `bg-white border border-slate-200 rounded-xl`.

### [LOG-045] Tái thiết kế Trang chủ (`/`) chuẩn lưới ovice (Full-width Aligned Topbar, nhãn số bài học từng chương & luồng vào lớp học)
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx): Chuyển Header trang chủ sang thanh toàn chiều rộng `w-full h-16 bg-white border-b border-slate-200` với container `max-w-5xl mx-auto px-4 sm:px-6` thẳng hàng tuyệt đối với 2 cột nội dung bên dưới (`lg:grid-cols-12 gap-10 items-start`); truy vấn động số bài học theo từng chương từ bảng `lessons` và gắn nhãn căn phải `X bài` (`text-xs font-medium text-slate-400 bg-slate-100 px-2 py-0.5 rounded`) ở cuối mỗi dòng chương (`01`–`04`) khớp tổng `12 bài học`; đặt thẻ **Vào lớp học** ở cột phải `lg:col-span-5 order-first lg:order-none` full-width thẳng mép phải nút `Giáo viên đăng nhập →`.
  - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Trình bày rõ ràng theo chiều dọc các bước chọn **1. Lớp học** (dropdown), **2. Họ và tên học sinh** (dropdown khóa nhập tay từ danh sách lớp) và nút hành động **Vào lớp học →** (giữ nguyên luồng không cần mã PIN).

### [LOG-046] Xóa dòng footer dưới thẻ đăng nhập & căn cân đối chiều cao 2 cột Trang chủ (`/`)
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx) & [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Xóa dòng `Trường THCS Nguyễn Phú Hường · Thành lập 1977` bên dưới thẻ đăng nhập; căn giữa khối 2 cột trong màn hình (`flex flex-1 items-center`) và cân bằng tỷ lệ chiều cao cột trái (tiêu đề 1 dòng gọn + danh sách 4 chương `py-2.5`) với cột phải (thẻ **Vào lớp học** `p-6 sm:p-7`, `space-y-5`, `items-center gap-12`) để hai bên đối xứng gọn gàng.

### [LOG-047] Ẩn cột giới thiệu chương trình trên Mobile — chỉ hiển thị thẻ "Vào lớp học"
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx): Ẩn hoàn toàn cột trái trên màn hình nhỏ (`hidden lg:block lg:col-span-7`) và căn giữa thẻ **Vào lớp học** (`mx-auto w-full max-w-md lg:col-span-5 lg:max-w-none`) để học sinh mở bằng điện thoại chọn lớp và họ tên ngay lập tức mà không cần cuộn trang.

### [LOG-048] Cổng Giáo viên Quản lý bài nộp ảnh tập trung & Chấm lại khi AI sai sót (`/teacher/submissions`)
- **Thay đổi:**
  - Tạo API tập trung [written-submissions/route.ts](file:///d:/Study-math/src/app/api/teacher/written-submissions/route.ts) truy vấn toàn bộ bài nộp tự luận bằng ảnh của các lớp giáo viên phụ trách, ký hàng loạt Signed URL (`createSignedUrls`), lọc theo Lớp / Bài học / Trạng thái (`Bài có ảnh`, `Cần GV rà soát`, `AI chấm chưa tối đa`, `GV đã chấm lại`) và tìm theo tên học sinh.
  - Tạo giao diện chấm ảnh tập trung [WrittenSubmissionsManager.tsx](file:///d:/Study-math/src/components/teacher/WrittenSubmissionsManager.tsx) + trang [teacher/submissions/page.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/submissions/page.tsx) gắn vào thanh điều hướng [TeacherShell.tsx](file:///d:/Study-math/src/components/teacher/TeacherShell.tsx): phóng to/thu nhỏ, xoay 90°, mở ảnh toàn màn hình, đối chiếu đề bài + đáp án chuẩn + nội dung OCR & nhận xét AI Vision, chọn nhanh điểm (`0đ`, `50%`, `Trọn điểm`, `+0.25đ TA`), nhập lời phê hoặc 1-click **Xác nhận AI chấm đúng**.
  - Nâng cấp [answers/[answerId]/override/route.ts](file:///d:/Study-math/src/app/api/teacher/answers/[answerId]/override/route.ts): hỗ trợ cả `override` (ghi đè điểm + tính lại tổng điểm `exercise_attempts` và `exercise_sessions` an toàn không làm ghi đè `final_score` Lần 2 khi sửa Lần 1) và `approve` (xác nhận AI đúng, gỡ cờ `needs_teacher_review`).
  - Nâng cấp [WrittenUploadPart.tsx](file:///d:/Study-math/src/components/lesson/exercise/WrittenUploadPart.tsx): hiển thị rõ nhãn **Giáo viên đã chấm lại** kèm điểm chính thức và lời phê của giáo viên cho học sinh ngay cả khi AI không trả feedback.

### [LOG-049] Chuyển Hồ sơ chi tiết học sinh từ Side Drawer sang trang riêng đầy đủ (`/teacher/students/[studentId]`)
- **Thay đổi:**
  - Tạo trang riêng [teacher/students/[studentId]/page.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/students/[studentId]/page.tsx) và giao diện toàn trang [StudentDetailPage.tsx](file:///d:/Study-math/src/components/teacher/StudentDetailPage.tsx) có nút `← Quay lại Thống kê`, 2 tab gạch chân (`Bài làm & Ảnh tự luận` | `AI Đánh giá học sinh`), lưới 2 cột rộng rãi xem ảnh tự luận + chấm lại điểm và báo cáo AI.
  - Cập nhật [TeacherAnalyticsDashboard.tsx](file:///d:/Study-math/src/components/teacher/TeacherAnalyticsDashboard.tsx) và [WrittenSubmissionsManager.tsx](file:///d:/Study-math/src/components/teacher/WrittenSubmissionsManager.tsx) điều hướng thẳng sang `/teacher/students/[studentId]?tab=submissions` hoặc `?tab=ai_eval` thay vì mở Drawer đè lên bảng; giữ trạng thái active sidebar tại [TeacherShell.tsx](file:///d:/Study-math/src/components/teacher/TeacherShell.tsx).

### [LOG-050] Nâng cấp trang Thống kê Giáo viên tối ưu quy mô 80–90 học sinh (Class Tabs, Filter Pills, tách chế độ Bài/Khóa & Phân trang)
- **Thay đổi:**
  - [analytics/route.ts](file:///d:/Study-math/src/app/api/teacher/analytics/route.ts): Trả về sĩ số từng lớp (`studentCount`) + `totalAllStudents` cho thanh Class Tabs; tự động chọn mặc định lớp đầu tiên (`classId=default`) và bài học có lượt nộp gần nhất (`unitId=default`, fallback Chương 1 - Bài 1) chỉ trong 1 request; sắp xếp tự nhiên tăng dần theo Mã HS (`01 → 42`).
  - [TeacherAnalyticsDashboard.tsx](file:///d:/Study-math/src/components/teacher/TeacherAnalyticsDashboard.tsx): Chuyển dropdown lớp sang hàng **Tab chọn lớp trực tiếp** (`[Tất cả (N)] | [Lớp 9A1 (42)] | [Lớp 9A2 (42)]`); thêm hàng **Filter Pills** (`Tất cả`, `Đã làm bài`, `Chưa làm bài`, `Cần chấm tự luận`) kèm đếm trực tiếp; tách rõ tiêu đề cột giữa chế độ **Xem theo từng bài** (`Lượt làm`, `Điểm Lần 1`, `Điểm Lần 2 (Chốt)`) và **Tổng hợp cả khóa** (`Tiến độ X/16 bài`, `Điểm TB Lần 1`, `Điểm TB tích lũy`) với cột **Thao tác** (`[Bài & Ảnh]` + `[Nhận xét AI]`); nén hàng bảng còn 1 dòng gọn (`py-2.5`: `[Mã HS]` monospace + Họ tên) và thêm thanh **Phân trang** (`15 / 30 / Tất cả` mỗi trang).

### [LOG-051] Bỏ thống kê số từ vựng đã thuộc khỏi bảng Thống kê Giáo viên & file CSV xuất điểm
- **Thay đổi:**
  - [TeacherAnalyticsDashboard.tsx](file:///d:/Study-math/src/components/teacher/TeacherAnalyticsDashboard.tsx): Đổi cột `Từ vựng / Game` thành **`Huy hiệu Game`** (`X huy hiệu`) và bỏ cột `TuVungDaThuoc` trong file `.csv` xuất điểm.
  - [analytics/route.ts](file:///d:/Study-math/src/app/api/teacher/analytics/route.ts): Gỡ bỏ truy vấn thừa vào bảng `student_vocab_progress` giúp API thống kê tải nhanh hơn.

### [LOG-052] Bổ sung tính năng Xóa lớp học tại `/teacher/classes`
- **Thay đổi:**
  - [classes/route.ts](file:///d:/Study-math/src/app/api/teacher/classes/route.ts): Thêm action `delete_class` kiểm tra quyền sở hữu `teacher_id` và xóa sạch lớp (`ON DELETE CASCADE` toàn bộ học sinh & dữ liệu bài làm thuộc lớp, cho phép tạo lại cùng tên lớp nếu cần).
  - [ClassPinManager.tsx](file:///d:/Study-math/src/components/teacher/ClassPinManager.tsx): Thêm nút **`Xóa lớp <Tên lớp>`** kèm hộp thoại xác nhận rõ số học sinh trước khi xóa ngay trên thanh tiêu đề danh sách lớp.

### [LOG-053] Cập nhật niên khóa mặc định & dữ liệu lớp hiện có sang `2026-2027`
- **Thay đổi:**
  - Đổi mặc định `2025-2026` → `2026-2027` trong [classes/route.ts](file:///d:/Study-math/src/app/api/teacher/classes/route.ts), [import-students/route.ts](file:///d:/Study-math/src/app/api/teacher/import-students/route.ts), [seed-demo-class.ts](file:///d:/Study-math/scripts/seed-demo-class.ts), [0001_initial_schema.sql](file:///d:/Study-math/supabase/migrations/0001_initial_schema.sql) và [RUN_ALL_IN_SQL_EDITOR.sql](file:///d:/Study-math/supabase/RUN_ALL_IN_SQL_EDITOR.sql).
  - Đồng bộ trực tiếp các lớp hiện có (`9/1`, `9/2`) trên Supabase sang `academic_year = '2026-2027'`.

### [LOG-054] Tối ưu hóa toàn diện hiệu năng Web, API, Cache & Vercel Singapore Region (`sin1`)
- **Thay đổi:**
  - Tạo tầng cache học liệu dùng chung [curriculum-cache.ts](file:///d:/Study-math/src/lib/cache/curriculum-cache.ts) (`unstable_cache` TTL 5 phút + `invalidateCurriculumCache()` tự xóa cache ngay khi giáo viên thêm/sửa học liệu tại [curriculum/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/route.ts) và [import-docx/route.ts](file:///d:/Study-math/src/app/api/teacher/curriculum/import-docx/route.ts)):
    - Trang chủ [page.tsx](file:///d:/Study-math/src/app/page.tsx): Gộp `classes` + `students` thành 1 truy vấn join duy nhất song song với mục lục 4 chương đã cache.
    - Trang danh sách bài [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx): Giảm từ 7 truy vấn DB xuống chỉ còn **2 truy vấn tiến độ nhỏ** của học sinh.
    - Trang chi tiết bài học [lessons/[slug]/page.tsx](file:///d:/Study-math/src/app/(student)/lessons/[slug]/page.tsx) & [load-unit-exercise.ts](file:///d:/Study-math/src/lib/exercises/load-unit-exercise.ts): Giảm từ 5 vòng truy vấn nối tiếp xuống **1 vòng song song duy nhất**, truyền sẵn câu hỏi từ cache và chỉ chọn cột cần thiết.
    - API thống kê [analytics/route.ts](file:///d:/Study-math/src/app/api/teacher/analytics/route.ts) & [written-submissions/route.ts](file:///d:/Study-math/src/app/api/teacher/written-submissions/route.ts): Dùng cache học liệu và gộp truy vấn `attempt_answers` + `exercise_attempts!inner` thành 1 query duy nhất.
  - Bọc `React.cache()` cho [student-session.ts](file:///d:/Study-math/src/lib/auth/student-session.ts) và [teacher-auth.ts](file:///d:/Study-math/src/lib/auth/teacher-auth.ts) chống xác thực trùng lặp giữa Layout và Page.
  - Bổ sung Skeleton Loading tức thì `0ms` tại [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx), [lessons/[slug]/loading.tsx](file:///d:/Study-math/src/app/(student)/lessons/[slug]/loading.tsx), [teacher/loading.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/loading.tsx).
  - Tối ưu [next.config.ts](file:///d:/Study-math/next.config.ts) (`avif/webp`, `compress`, `optimizePackageImports`) và tạo [vercel.json](file:///d:/Study-math/vercel.json) đặt serverless region tại **`sin1` (Singapore)** gần Việt Nam nhất kèm `maxDuration: 60s` cho các route AI Vision / AI Đánh giá / Import DOCX.

### [LOG-055] Đổi email tài khoản Giáo viên sang `hanhle@enmath.edu.vn`
- **Thay đổi:**
  - Cập nhật trực tiếp email trong Supabase Auth (`auth.users`) và bảng `public.teachers` (giữ nguyên UUID nên toàn bộ lớp `9/1`, `9/2` và dữ liệu bài làm không thay đổi); đã xác thực đăng nhập trực tiếp `HTTP 200 OK`.
  - Cập nhật placeholder trang đăng nhập [teacher/login/page.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/login/page.tsx) và [seed-demo-class.ts](file:///d:/Study-math/scripts/seed-demo-class.ts).

### [LOG-056] Tái thiết kế màn hình đăng nhập Học sinh phong cách Modern Calm EdTech (Dot-Grid + Searchable Student Picker)
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx): Bỏ danh sách 4 chương dài dòng trên trang chủ (giảm thêm truy vấn thừa); phủ nền `#F8FAFC` kết hợp họa tiết lưới chấm tọa độ mảnh `radial-gradient` `24×24px`; nâng cấp cột trái (chỉ hiện trên desktop, mobile vẫn tập trung 100% vào thẻ đăng nhập) với 3 inline feature pills (`Phát âm IPA UK/US`, `Lý thuyết song ngữ`, `Luyện đề 2 lượt`); thiết kế thẻ **Vào lớp học** nổi nhẹ (`rounded-2xl shadow-[0_8px_30px_rgb(15,23,42,0.04)]`) kèm cụm icon `GraduationCap` + nhãn `CỔNG HỌC SINH`.
  - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Bước 1 chọn lớp có icon trường học + badge số `1` xanh `#2563EB`; Bước 2 nâng cấp thành dropdown lọc nhanh tên tiếng Việt có/không dấu trong danh sách 40+ học sinh (khóa nhập tay, bỏ dòng ghi chú thừa); nút **Vào lớp học →** chuyển mượt giữa trạng thái khóa (`bg-slate-100 text-slate-400`) và sẵn sàng (`bg-[#2563EB] hover:bg-[#1D4ED8] text-white`).

### [LOG-057] Bỏ hiển thị sĩ số trong dropdown lớp, nâng vị trí & phóng to khung đăng nhập Trang chủ (`/`)
- **Thay đổi:**
  - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Chỉ hiển thị `Lớp {name}` (bỏ `(X học sinh)`), tăng kích thước input/dropdown/nút lên `h-12 text-[15px]` và đổi placeholder lọc tên thành `"Gõ tên để lọc nhanh..."`.
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx): Đẩy khối nội dung lên cao hơn (`pt-8 sm:pt-12 lg:pt-20`, bỏ căn giữa dọc màn hình), mở rộng khung `max-w-6xl` và tăng cỡ chữ tiêu đề (`48px`), thẻ đăng nhập (`p-7 sm:p-8`) để giao diện thoáng và nổi bật hơn.

### [LOG-058] Mở ngay đáp án & lời giải khi học sinh làm đúng 100% Trắc nghiệm (Phần I–III) ở Lần 1; sai thì luyện lại Lần 2
- **Thay đổi:**
  - [load-unit-exercise.ts](file:///d:/Study-math/src/lib/exercises/load-unit-exercise.ts): Tính `objectiveAllCorrect` cho toàn bộ các câu Trắc nghiệm (Phần I MCQ, Phần II Đúng/Sai, Phần III Trả lời ngắn). Khi làm đúng 100% ở Lần 1 sẽ mở ngay `answer_key`, `explanation_vi` và `submitted_payload` cho Phần I–III; nếu có bất kỳ câu nào sai vẫn ẩn đáp án để học sinh luyện lại Lần 2.
  - [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts): Nếu học sinh đã đúng 100% Phần I–III ở Lần 1 và bấm làm tiếp Lần 2 để nộp/sửa Phần IV (Tự luận), máy chủ tự giữ nguyên kết quả 100% Phần I–III (`locked_from_attempt_1: true`); nếu Lần 1 sai Trắc nghiệm thì Lần 2 vẫn làm lại độc lập từ đầu.
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx) & [MultipleChoicePart.tsx](file:///d:/Study-math/src/components/lesson/exercise/MultipleChoicePart.tsx): Hiển thị banner chúc mừng mở đáp án ngay khi đúng hết Trắc nghiệm ở Lần 1, đồng thời giữ nút **`Nộp / Sửa Tự luận (Lần 2)`** (nếu còn Phần IV) hoặc **`Luyện lại Lần 2`** (nếu còn câu Trắc nghiệm sai).

### [LOG-059] Chốt luật 100% toàn bài ở Lần 1 → hoàn thành & mở đáp án luôn; sai ≥ 1 câu bất kỳ → chỉ báo Đúng/Sai và làm lại Lần 2 từ đầu
- **Thay đổi:**
  - [load-unit-exercise.ts](file:///d:/Study-math/src/lib/exercises/load-unit-exercise.ts), [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts), [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): Bỏ tách mở riêng Phần I–III. Chỉ khi học sinh đúng 100% tất cả các câu trong đề ở Lần 1 (`isNowLocked = true`) mới kết thúc luôn (không cần làm Lần 2) và mở toàn bộ đáp án + lời giải kèm banner chúc mừng xanh; nếu sai bất kỳ 1 câu nào ở Lần 1 thì chỉ hiển thị câu Đúng / Sai (không mở bất kỳ đáp án nào) để học sinh xem lại và làm lại Lần 2 hoàn toàn từ đầu.

### [LOG-060] Sắp xếp danh sách học sinh chuẩn sổ điểm Việt Nam theo Tên cuối (`An → Bảo → Bình...`)
- **Thay đổi:**
  - Thêm hàm dùng chung `compareVietnameseStudentName` (`Tên cuối → Họ → Tên đệm` dùng `Intl.Collator("vi")`) tại [utils.ts](file:///d:/Study-math/src/lib/utils.ts).
  - Áp dụng đồng bộ toàn hệ thống: Trang chủ [page.tsx](file:///d:/Study-math/src/app/page.tsx), API công khai [public/classes/route.ts](file:///d:/Study-math/src/app/api/public/classes/route.ts), Quản lý lớp [teacher/classes/route.ts](file:///d:/Study-math/src/app/api/teacher/classes/route.ts), Thống kê Giáo viên [teacher/analytics/route.ts](file:///d:/Study-math/src/app/api/teacher/analytics/route.ts) và [TeacherAnalyticsDashboard.tsx](file:///d:/Study-math/src/components/teacher/TeacherAnalyticsDashboard.tsx).

### [LOG-061] Chuẩn hóa phát âm giọng Anh – Anh (UK `en-GB`) đồng nhất mọi trình duyệt & chế độ Đọc bình thường / Đọc chậm
- **Nguyên nhân:** `window.speechSynthesis` phụ thuộc hoàn toàn vào bộ giọng cài sẵn trên từng máy/trình duyệt (nhiều máy Windows/Android không có giọng `en-GB` nên tự rơi về giọng Mỹ US hoặc đọc khác nhau giữa các thiết bị).
- **Sau khi sửa:**
  - Tạo API phát âm chuẩn UK [api/tts/route.ts](file:///d:/Study-math/src/app/api/tts/route.ts) trả về âm thanh MP3 giọng Anh – Anh (`tl=en-GB`, có `ttsspeed=0.24` cho chế độ chậm) và cache vĩnh viễn tại Vercel Edge CDN (`Cache-Control: immutable`).
  - Nâng cấp [tts.ts](file:///d:/Study-math/src/lib/speech/tts.ts) khóa cố định giọng UK `en-GB`, cache Blob URL trên RAM (`0ms` khi bấm nghe lại), hỗ trợ đọc chậm rõ ràng (`playbackRate = 0.78`, `preservesPitch = true`) và tự fallback về `speechSynthesis` chỉ khi mất mạng.
  - Tinh gọn [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx) chỉ giữ duy nhất giọng **UK** cùng 2 nút **`Đọc bình thường`** và **`Đọc chậm`**, đồng bộ nhãn ở [page.tsx](file:///d:/Study-math/src/app/page.tsx) và [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx).

### [LOG-062] Tái thiết kế Trang chủ (`/`) phong cách Gamified EdTech tươi sáng + 4 Huy hiệu Chương học (chạy local chưa push)
- **Thay đổi:**
  - Sao chép 4 ảnh logo chương gốc vào `public/images/chapters/chapter-{1..4}.png`.
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx): Topbar học đường tươi sáng `h-16 bg-[#1E5BB8] text-white` (logo tròn trường + **Toán 9 Song Ngữ • THCS Nguyễn Phú Hường** + badge `Math 9 Bilingual` + nút `Giáo viên đăng nhập →` viền trắng mờ) trên nền tổng thể `#F4F7FB`.
  - Tạo [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) & cập nhật [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Khối Banner ngang 2 cột gồm minh họa vector Toán học + tiêu đề **Chinh phục Toán 9 bằng Tiếng Anh! 🚀** + 3 nhãn pastel (`🔊 Phát âm IPA`, `📐 Lý thuyết Song ngữ`, `🎮 Mini-Game Toán`) bên trái, thẻ **Vào lớp học** 2 bước (`Bắt đầu học ngay 🚀`) bên phải; bên dưới là lưới **KHÁM PHÁ 4 CHƯƠNG HỌC** (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6`) hiển thị logo chương `w-32 h-32`, chỉ hiện tiêu đề tiếng Anh (tránh lặp chữ tiếng Việt trong ảnh), số bài, thanh tiến độ và nút `Vào học ngay →` tự cuộn mượt + highlight khung chọn tên nếu học sinh chưa chọn tên.

### [LOG-063] Tinh chỉnh Hero Banner 3 cột kèm minh họa học sinh khăn quàng đỏ & phóng to nổi bật 4 ảnh Chương (chạy local chưa push)
- **Thay đổi:**
  - Tạo ảnh minh họa 2 học sinh THCS Việt Nam (khăn quàng đỏ + ký hiệu Toán học nền trắng) lưu tại `public/images/hero-students.jpg`.
  - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) & [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Bố trí lại Hero Banner ngang 3 cột khớp mẫu (`Ảnh học sinh` | `Chinh phục Toán 9 bằng Tiếng Anh! 🚀` + 3 nhãn pastel xanh/vàng/tím | thẻ trắng nổi `🎓 Vào lớp học` gọn gàng với 2 bước chọn lớp & lọc tên); ở khu vực **KHÁM PHÁ 4 CHƯƠNG HỌC** phóng to 4 ảnh chương toàn khung vuông `aspect-square` sắc nét nổi bật và bỏ hoàn toàn nhãn số bài học cùng thanh tiến độ, chỉ giữ ảnh chương + tiêu đề tiếng Anh + nút `Vào học ngay →`.

### [LOG-064] Tái thiết kế Màn hình học `/courses` đồng bộ Gamified EdTech tươi sáng (chạy local chưa push)
- **Thay đổi:**
  - [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx): Chuyển Topbar sang thanh học đường `h-16 bg-[#1E5BB8] text-white` đồng bộ hoàn toàn với Trang chủ (logo tròn trường + **Toán 9 Song Ngữ • THCS Nguyễn Phú Hường** + badge `Math 9 Bilingual` bên trái; thẻ tên học sinh nền trắng mờ + nút `Thoát ↪` bên phải).
  - Tạo [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx) & cập nhật [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx), [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx):
    - Thay 3 thẻ KPI lớn bằng **1 thanh ngang trắng duy nhất** (`⭐ Tiến độ học tập của em` | `72 Từ vựng IPA` | `X/16 Bài tập` + thanh progress | `X/12 Huy hiệu`).
    - Đầu chương gồm ảnh logo chương `w-14 h-14` + tiêu đề song ngữ + hàng **4 nút chuyển chương nhanh** (`Chương 1`–`Chương 4`, hỗ trợ `?chapter=`).
    - Lưới thẻ bài học 3 cột có nhãn trạng thái pastel góc trên phải (`Hoàn thành ✓`, `Đang làm (1/2)`, `Chưa học`), logo bài học `w-32 h-32` ở trung tâm, tiêu đề song ngữ gọn, **Stepper 4 bước mini** (`1. Từ vựng — 2. Lý thuyết — 3. Bài tập — 4. Game`) và nút **`Vào học bài →`** xanh `#2563EB`.

### [LOG-065] Tái thiết kế đồng bộ toàn bộ giao diện học sinh sang Pop-EdTech / Neo-Brutalist Playful theo mockup & `prompt.txt` (chạy local chưa push)
- **Tài nguyên hình ảnh tách nền:**
  - Tách nền trong suốt (flood-fill nền trắng bên ngoài, giữ nguyên chi tiết áo trắng & nền tròn trong huy hiệu) từ 5 ảnh gốc trong `Downloads` lưu vào `public/images/hero-students.png` và `public/images/chapters/chapter-{1..4}.png` (ánh xạ đúng `(2)` → Chương 4 tím `sin/tan`, `(3)` → Chương 3 vàng `√x/∛y`); sao chép đủ 12 ảnh bài học vào `public/images/lessons/lesson-01.png`..`lesson-12.png`.
- **Thay đổi giao diện:**
  - Tạo [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx) vẽ các họa tiết SVG Toán học siêu nét (`π`, thước kẻ, ngôi sao, compa, `±`, đường lượn sóng) ở hai bên lề trên nền chuyển sắc ấm → tím oải hương (`bg-gradient-to-br from-[#FFFBEB] via-[#F8FAFC] to-[#F3E8FF]`).
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx), [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) & [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx):
    - Topbar chuyển sắc `from-[#1D4ED8] via-[#4338CA] to-[#7E22CE]` viền đáy `border-b-2 border-slate-900`, badge vàng chanh `Math 9 Bilingual` và nút tím Neo-Brutalist `Giáo viên đăng nhập →`.
    - Banner trung tâm đa sắc tím → xanh → cam đào (`border-2 border-slate-900 shadow-[6px_6px_0px_#1E1B4B]`) với `/images/hero-students.png`, họa tiết SVG tên lửa/cúp vàng/xu/bút chì, tiêu đề nổi khối trắng + vàng `#FDE047`, 3 nhãn tính năng 1 hàng (`🔊 Phát âm IPA`, `📐 Lý thuyết Song ngữ`, `🎮 Mini-Game Toán`) và thẻ **Vào lớp học** 2 bước (không cần PIN) có dải đầu Cam San Hô `#FF5733` + nút 3D vàng nắng `#FACC15` **`Bắt đầu học ngay 🚀`**.
    - Lưới **KHÁM PHÁ 4 CHƯƠNG HỌC ✨** gồm 4 thẻ viền màu dày `2px` + đổ bóng khối cứng đồng màu (Xanh Dương `#2563EB`, Xanh Ngọc `#10B981`, Vàng Cam `#F59E0B`, Tím Hồng `#9333EA`), huy hiệu tròn tách nền `w-28 h-28`, tiêu đề song ngữ, badge số bài học, thanh tiến độ và nút `Vào học ngay →`.
  - Đồng bộ hoàn toàn phong cách Pop-EdTech vào [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx), [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx), [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx), [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx) và [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx) (Topbar chuyển sắc, nút quay lại Chương vàng nắng, thanh 4 Tab viền đậm Neo-Brutalist, giữ nguyên Focus Mode khóa tab khi đang làm bài tập và phát âm UK `en-GB`).

### [LOG-066] Tinh chỉnh 4 chi tiết nền lưới ô ly vở toán, 4 thẻ chương pastel, bố cục Banner & Sticker lề (chạy local chưa push)
- **Thay đổi:**
  - **Nền trang chuyển sắc 3 màu + lưới ô ly vở toán (`inline style` chống purge Tailwind):** Áp dụng trực tiếp `linear-gradient(120deg, #FEF08A 0%, #DBEAFE 50%, #E9D5FF 100%)` kết hợp lưới ô ly `32px × 32px` (`rgba(79, 70, 229, 0.09)`) và inline gradient cho Topbar/Hero tại [page.tsx](file:///d:/Study-math/src/app/page.tsx), [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx), [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx), [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx), [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx) và [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx).
  - **4 Thẻ Chương học:** Tô nền pastel toàn thân thẻ (`#EFF6FF`, `#ECFDF5`, `#FFFBEB`, `#FAF5FF`) kèm viền màu dày `2px`, bóng khối `5px 5px`, dùng thẻ `<img>` trực tiếp (`w-28 h-28 mx-auto object-contain mb-3 drop-shadow-sm`, kèm `?v=2` chống cache ảnh chữ nhật cũ), hiển thị đầy đủ `0/X bài hoàn thành`, thanh progress ngang và nút full-width `Vào học ngay →` màu đậm ở đáy thẻ.
  - **Bố cục ảnh trong Hero Banner:** Phóng to [hero-students.png](file:///d:/Study-math/public/images/hero-students.png) (`w-60 md:w-72 h-auto object-contain mix-blend-normal`); tạo ảnh nền trong suốt [banner-rewards.png](file:///d:/Study-math/public/images/banner-rewards.png) (cúp vàng, đồng xu, bút chì, tia sáng) và đặt gọn trong vùng riêng bên trái thẻ **Vào lớp học** (`hidden lg:block w-28 xl:w-32 self-center`), không đè lên viền thẻ.
  - **Sticker Toán học hai bên lề:** Nâng cấp [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx) với các thẻ sticker nền trắng viền đen dày (`h-14 w-14`–`h-16 w-16`, `bg-white p-2 rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_#0F172A]`) nổi bật trên nền lưới ô ly.

### [LOG-067] Sửa lỗi đè nút trong Hero Banner & bỏ khung nền trắng các icon lề khớp ảnh mẫu `tttr9y` (chạy local chưa push)
- **Nguyên nhân:** Khung `max-w-6xl` quá hẹp cho 4 khối ngang trong Banner khiến chữ tiêu đề xuống 4 dòng và nút `Mini-Game Toán` bị cắt dưới thẻ **Vào lớp học**; các icon lề bọc khung trắng viền đen bị thô so với ảnh mẫu.
- **Sau khi sửa:**
  - [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx): Bỏ toàn bộ hộp nền trắng, vẽ các biểu tượng Toán học (`π`, thước kẻ, ngôi sao, thước đo góc, compa, `±`, đường sóng, `√`, confetti và cụm chấm bi) tô màu nổi viền đen `#0F172A` trực tiếp trên nền giống ảnh mẫu.
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx) & [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx): Mở rộng khung lên `max-w-[1240px]`, căn lại tỷ lệ 4 cột Banner (`hero-students` `228px` | cột chữ trung tâm `~467px` giữ tiêu đề gọn đúng 2 dòng & 3 nhãn trên 1 hàng không tràn | `banner-rewards.png` `92px` | thẻ **Vào lớp học** `305px`) và làm dịu sắc nền chuyển sắc 3 màu + lưới ô ly vở toán đồng bộ tại [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx), [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx) và [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx).

### [LOG-068] Tinh chỉnh CSS 3 cột Banner, phóng to ảnh học sinh chạm đáy kèm tên lửa lớn & trạng thái nút xám/vàng (chạy local chưa push)
- **Thay đổi:**
  - [hero-students.png](file:///d:/Study-math/public/images/hero-students.png): Ghép tên lửa lớn có đuôi lửa trực tiếp phía sau cặp học sinh (xóa đồ thị nhỏ trùng vị trí & xóa icon tên lửa rời góc trên) và cắt sát cạnh đáy để thân học sinh chạm khít viền đáy Banner.
  - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) & [page.tsx](file:///d:/Study-math/src/app/page.tsx): Dùng lưới 12 cột (`grid-cols-1 lg:grid-cols-12 gap-4 items-center px-6 md:px-8 pt-4 pb-0`): Cột 1 (`lg:col-span-4 self-end`) chứa ảnh học sinh lớn (`w-72 md:w-80 -mb-1`), Cột 2 (`lg:col-span-5 py-6`) mở rộng tiêu đề (`text-3xl lg:text-[36px]`) lấp đầy khoảng giữa, Cột 3 (`lg:col-span-3 py-5 flex items-center justify-end relative`) tách thoáng cụm cúp vàng & bút chì (`mr-6 w-28 xl:w-32`) ở vùng chuyển sắc hồng – cam bên trái thẻ **Vào lớp học**.
  - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Nút **`Bắt đầu học ngay 🚀`** chuyển sang xám rõ ràng (`bg-slate-200 text-slate-500 border-2 border-slate-400 cursor-not-allowed`) khi chưa chọn lớp/tên và bật sáng vàng rực viền đen (`bg-[#FACC15] hover:bg-[#FDE047] border-2 border-slate-900 shadow-[3px_3px_0px_#0F172A]`) khi đã chọn xong tên.

### [LOG-069] Chuyển Banner sang CSS Grid 4 rãnh độc lập chống chồng icon tuyệt đối & nâng cấp nền đa lớp (chạy local chưa push)
- **Nguyên nhân:** Ở cấu trúc cũ, Cột 3 (`lg:col-span-3`, rộng ~295px) chứa đồng thời ảnh cúp vàng (`128px + 24px`) và thẻ đăng nhập (`310px`) tổng `462px`, làm ảnh cúp vàng & bút chì tràn ngược sang trái đè trực tiếp lên chữ `bằng`, `mini-game` và nhãn `Mini-Game Toán`.
- **Sau khi sửa:**
  - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx):
    - Đổi sang CSS Grid 4 rãnh độc lập `xl:grid-cols-[270px_minmax(0,1fr)_104px_305px]` (`xl:gap-5`) và 3 rãnh trên màn hình nhỏ hơn `lg:grid-cols-[235px_minmax(0,1fr)_295px]`, đảm bảo từng khối (**2 học sinh** | **Tiêu đề + 3 nhãn** | **Cúp vàng & bút chì** | **Thẻ Vào lớp học**) có không gian riêng biệt, không thể giao nhau ở mọi độ phân giải.
    - Nâng cấp nền Banner thành hệ màu đa lớp chuẩn độ tương phản WCAG AA+: chuyển sắc 5 điểm (`#6D28D9 → #4F46E5 → #6366F1 → #F48C72 → #FDBA74`), 3 vùng sáng `radial-gradient`, mây mờ translucent và các chấm confetti SVG nằm trọn ở lớp nền `z-0`.

### [LOG-070] Kiểm chứng tự động bằng Chrome DevTools MCP & khắc phục 6 lỗi UI/UX chuẩn quốc tế (`1440×900`, `1280×800`, `390×844`)
- **6 lỗi phát hiện từ đo DOM thực tế vòng 1 & cách khắc phục:**
  1. **Dropdown chọn tên học sinh bị cắt cụt (Nghiêm trọng):** Bị `overflow-hidden` của thẻ đăng nhập & Hero Banner che mất toàn bộ danh sách tên. Đã nâng cấp [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx) render dropdown qua `ReactDOM.createPortal(..., document.body)` với tọa độ `position: fixed`, `z-index: 9999` và tự lật hướng theo viewport.
  2. **Chồng `-2.56px` giữa nhãn `Mini-Game Toán` và cúp vàng ở `1280×800`:** Đã tinh chỉnh rãnh Grid tại [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) thành `xl:grid-cols-[256px_minmax(0,1fr)_98px_300px]` và thay emoji độ tương phản thấp bằng bộ icon Lucide viền tối (`Volume2`, `Ruler`, `Gamepad2`).
  3. **Icon lề thò ra sau thẻ ở `1280×800`:** Chuyển breakpoint [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx) sang `min-[1400px]:block` để chỉ hiển thị khi có khoảng lề trống thực sự.
  4. **Lệch hàng ngang nhãn số bài giữa 4 thẻ Chương:** Thêm `min-h-[38px]` (tiêu đề Việt) và `min-h-[32px]` (phụ đề Anh) giúp cả 4 nhãn thẳng hàng tuyệt đối cùng 1 pixel (`top: 720.5px`).
  5. **SVG tia sáng bị kéo dãn dọc trên mobile `390×844`:** Đổi `preserveAspectRatio="xMidYMid slice"` + `hidden sm:block`.
  6. **Lỗi `404 /favicon.ico` trên Console:** Thêm [icon.jpg](file:///d:/Study-math/src/app/icon.jpg) từ logo trường THCS Nguyễn Phú Hường (`HTTP 200 OK`).
- **Kết quả kiểm chứng vòng 2 trên Chrome thực tế:** PASS 100% — khoảng cách giữa 4 rãnh Banner đều chính xác **`+20.00px`** (`xOverlap = 0`) tại cả `1440×900` & `1280×800`; dropdown Portal hiển thị đầy đủ 6 dòng có thể bấm trực tiếp trên cả desktop & mobile; `scrollWidth = 390 <= 390` trên mobile; `0` lỗi 404/Console.

### [LOG-071] Tách thoáng hoàn toàn cụm cúp vàng, đồng xu & bút chì (`banner-rewards.png`) không dính chùm và xác minh lại bằng Chrome DevTools (chạy local chưa push)
- **Thay đổi:**
  - Vẽ lại [banner-rewards.png](file:///d:/Study-math/public/images/banner-rewards.png) theo khổ cao thoáng (`340×700`, 4× supersampled) tách rời hoàn toàn dải ruy-băng, cúp vàng (trên), đồng xu nhỏ (giữa-trên), bút chì nghiêng (giữa-dưới) và đồng xu lớn (dưới-trái) trải đều theo đúng chiều cao thẻ **Vào lớp học** (`238px`), loại bỏ hoàn toàn tình trạng dính chùm.
  - Cập nhật Track 3 trong [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) lên `116px` (`h-[238px] w-auto max-w-[116px]`, `?v=4`).
- **Kiểm chứng Chrome DevTools thực tế:** `naturalWidth: 340`, `naturalHeight: 700`; khoảng hở giữa 4 rãnh đều đạt chuẩn và `xOverlap = 0` ở cả `1440×900` (`+20px / +33.09px từ Pill 3 / +20.2px`) lẫn `1280×800` (`+20px / +18.09px từ Pill 3 / +20.2px`).

### [LOG-072] Thay nền Hero Banner bằng ảnh minh họa mây & lưới tọa độ `banner-bg.webp` (chạy local chưa push)
- **Thay đổi:**
  - Chuyển đổi & tối ưu ảnh gốc thành [banner-bg.webp](file:///d:/Study-math/public/images/banner-bg.webp) (`1800×772`, `45 KB`) và áp dụng trực tiếp vào nền khối Banner trong [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) (`backgroundSize: "cover"`, `backgroundPosition: "center"`), đồng thời gỡ bỏ các lớp SVG mây/confetti vẽ tay thừa.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900`):** `GET /images/banner-bg.webp?v=1` trả `200 OK`, `0` lỗi Console/404, độ tương phản chữ trắng/vàng sắc nét và bố cục hòa hợp tự nhiên.

### [LOG-073] Phóng to ảnh 2 học sinh tràn đều trọn chiều cao Banner (`304×306px`) & kiểm chứng trên Chrome DevTools (chạy local chưa push)
- **Thay đổi:**
  - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx): Bỏ `pt` trên desktop (`lg:pt-0`) cho khung Banner, mở rộng Track 1 lên `296px` (`xl:w-[304px] -ml-2 -mb-1 self-stretch items-end`) và cân 4 rãnh `xl:grid-cols-[296px_minmax(0,1fr)_104px_296px]` (`xl:gap-4`).
- **Kiểm chứng Chrome DevTools thực tế:**
  - `hero-students` đạt `304×306px` đúng bằng chiều cao Banner `306px` (cách viền trên đúng `2px`, chạm sát viền đáy `-2px`), hết hoàn toàn khoảng trống phía trên.
  - Khoảng hở 4 rãnh đều `+16px` (`xOverlap = 0`) tại cả `1440×900` (Pill 3 cách cúp `+34.89px`, toàn bộ trang khớp gọn trong `900px` không cần cuộn) lẫn `1280×800` (Pill 3 cách cúp `+19.89px`).

### [LOG-074] Tích hợp 9 icon PNG trong suốt (`public/images/doodles/`) neo sát khung nội dung `max-w-7xl` & kiểm chứng `1440×900` / `1920×1080` (chạy local chưa push)
- **Thay đổi:**
  - Sao chép và cắt gọn đúng vùng ảnh trong suốt cho đủ 9 tệp PNG (`pi`, `ruler`, `star`, `protractor`, `compass`, `plus-minus`, `wave-yellow`, `wave-green`, `sqrt`) vào `public/images/doodles/`.
  - Viết lại [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx): bỏ `position: fixed` dính cứng vào mép màn hình, chuyển sang `position: absolute` neo theo khung trung tâm `max-w-7xl` để toàn bộ icon ôm sát Banner & 4 thẻ Chương (`10px–20px`) và cuộn mượt theo trang ở mọi màn hình rộng (`min-[1380px]:block`).
- **Kiểm chứng Chrome DevTools thực tế:** Toàn bộ 10/10 ảnh tải `200 OK`, khoảng cách sát khung đạt chính xác `10px–20px` (không bị trôi ra rìa ngoài ở `1920×1080`), `anyOverlapsContent = false`, `scrollWidth === innerWidth` (`0` thanh cuộn ngang, `0` lỗi Console).

### [LOG-075] Nâng cấp `MathDoodleBackground` rải bất đối xứng 14 sticker + chuyển động trôi lệch pha & mở khoảng thở `1024px` (chạy local chưa push)
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx) & [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx): Đổi khung nội dung sang `max-w-4xl xl:max-w-6xl mx-auto px-4` để mở khoảng lề rộng thoáng ở cả màn hình `1024px` (`lg`), cân lại Grid 3 rãnh (`lg: 198px / 1fr / 268px`) và 4 rãnh (`xl: 262px / 1fr / 94px / 282px`) chống chồng lấn, chuẩn hóa `min-h-[52px]` tiêu đề chương và rút gọn placeholder [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx) thành `"Chọn lớp học (vd: 9/1)"`.
  - [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx) & [globals.css](file:///d:/Study-math/src/app/globals.css): Hiển thị từ `md:block`, rải 14 sticker bất đối xứng thụt thò tự nhiên (6 bên trái, 8 bên phải, gồm đủ 9 PNG trong `/images/doodles/` và 4 mảnh confetti), gán chuyển động trôi bồng bềnh lệch pha (`doodle-float-a`/`b`, biên độ `translateY(-6px)` + xoay `±3deg`, 14 cặp `animationDuration` `4.1s–7.4s` & `animationDelay` `-0.2s–-3.4s` độc lập, tôn trọng `prefers-reduced-motion: reduce`).
- **Kiểm chứng Chrome DevTools thực tế (`1024×768`, `1280×800`, `1440×900`):** PASS 100% — `0` thanh cuộn ngang, `0px` chồng lấn trong Banner (`+16px` tại `1024px`, `+14px` và Pill 3 cách cúp `+28.16px` tại `1280px` & `1440px`), cả 14 sticker hiển thị rõ và trôi lệch pha độc lập trên cả 3 độ phân giải.

### [LOG-076] Dịu màu nền gradient & thẻ bài học trang `/courses` chống chóa mắt (chạy local chưa push)
- **Thay đổi:**
  - [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx) & [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx): Chuyển nền chuyển sắc từ tông sáng chóa `#FEF9C3 → #EFF6FF → #F3E8FF` sang tông dịu mắt có độ sâu ấm–lạnh `linear-gradient(135deg, #ECE4CE 0%, #D9E5F7 50%, #E1D9F5 100%)` kết hợp lưới ô ly mảnh `rgba(67, 56, 202, 0.075)`.
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx): Đổi nền thanh tiến độ & nút chuyển chương từ trắng gắt `#FFFFFF` sang `#F8FAFC/95`, đồng thời phủ nền pastel dịu theo từng chương (`#F2F6FF`, `#EFFBF5`, `#FEF9EC`, `#F8F3FF`) lên các thẻ bài học và đồng bộ chiều rộng `max-w-4xl xl:max-w-6xl`.

### [LOG-077] Tái thiết kế khác biệt hoàn toàn không gian học `/courses` (nền 4 sắc dịu mắt, 10 icon thành tích riêng, Chapter Studio Hero & Quest Cards) + kiểm chứng Chrome DevTools (chạy local chưa push)
- **Thay đổi:**
  - Tạo [CoursesStudyBackground.tsx](file:///d:/Study-math/src/components/courses/CoursesStudyBackground.tsx) gồm 10 biểu tượng học tập & thành tích riêng biệt hoàn toàn với trang chủ (mũ tốt nghiệp, sách song ngữ mở, tia sét, nhãn `A+`, cúp vàng mini, huy chương, tay cầm game, hồng tâm, sao kim cương, tên lửa mini) rải bất đối xứng với chuyển động trôi lệch pha (`4.4s–7.3s`); sửa triệt để lỗi Tailwind v3 `w-13` → `w-[52px]` phát hiện qua Chrome DevTools.
  - [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx) & [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx): Áp dụng nền chuyển sắc 4 màu rực rỡ dịu mắt Hồng – Tím – Xanh Trời – Bạc Hà (`linear-gradient(135deg, #FBCFE8 0%, #DDD6FE 34%, #BAE6FD 68%, #A7F3D0 100%)`) kèm chấm tọa độ mềm `26px`.
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx): Thiết kế **Chapter Studio Hero** tự đổi dải gradient theo từng chương (Xanh dương / Xanh ngọc / Cam hổ phách / Tím hồng) tích hợp sẵn 4 tab chuyển chương, 3 pill thống kê và thanh tiến độ riêng của chương; chuyển lưới bài học sang **Quest Cards** nền kem dịu `#FFFEFA` có dải tiêu đề màu trên cùng (`BÀI 01..12`), lưới học phần 2×2 (`Từ vựng`, `Lý thuyết`, `Bài tập`, `Mini-Game`) và nút 3D nổi khối.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900` & `1024×768`):** PASS 100% — cả 10/10 icon học tập kích thước chuẩn (`37–71px`), chuyển màu mượt qua Chương 1 → Chương 2 → Chương 4, toàn bộ trang khớp gọn 100% không có thanh cuộn thừa ở cả `1440×900` lẫn `1024×768`, `0` lỗi Console/404.

### [LOG-078] Đồng bộ nền lưới `32px × 32px` + gradient `/courses` tự đổi động theo màu chủ đạo 4 Chương ngoài trang chủ (chạy local chưa push)
- **Thay đổi:**
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx), [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx), [courses/loading.tsx](file:///d:/Study-math/src/app/(student)/courses/loading.tsx): Chuyển wrapper toàn trang vào `CoursesDashboardClient` dùng nền lưới ô ly `32px × 32px` kết hợp gradient tự đổi động khi bấm chuyển tab Chương, khớp 100% màu chủ đạo ngoài trang chủ:
    - **Chương 1 (Xanh Dương `#2563EB`):** lưới `rgba(37, 99, 235, 0.11)` + `#BFDBFE → #DBEAFE → #C7D2FE`.
    - **Chương 2 (Xanh Ngọc `#10B981`):** lưới `rgba(16, 185, 129, 0.13)` + `#A7F3D0 → #D1FAE5 → #99F6E4`.
    - **Chương 3 (Vàng Cam `#F59E0B`):** lưới `rgba(217, 119, 6, 0.13)` + `#FDE68A → #FEF3C7 → #FED7AA`.
    - **Chương 4 (Tím Hồng `#9333EA`):** lưới `rgba(147, 51, 234, 0.12)` + `#DDD6FE → #F3E8FF → #FBCFE8`.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900`):** PASS 100% qua cả 4 Chương — lưới `32px × 32px`, gradient nền, Hero Studio và thanh tiêu đề/nút thẻ bài học đồng bộ tức thì theo đúng mã màu chủ đạo, `0` lỗi Console/404, `0` tràn ngang.

### [LOG-079] Tách thanh Chương ra khỏi Banner, làm dịu màu nút/gradient, phóng to ảnh Chương & Bài học và random 14 icon Margin Framing (chạy local chưa push)
- **Thay đổi:**
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx):
    - Tách 4 tab chuyển chương (`Chương 1..4`) và 3 pill thống kê (`72 từ IPA`, `X/16 bài tập`, `X/12 huy hiệu`) lên hàng riêng phía trên Banner.
    - Làm dịu sắc độ gradient Banner và màu nút (Xanh dương `#356CE0 → #4C7FE8`, Xanh ngọc `#1E9871 → #30B086`, Vàng cam `#D5872A → #E39B3E`, Tím `#844BD2 → #9E63E4`), giữ nguyên nền lưới `32px × 32px` đổi động theo từng chương.
    - Phóng to logo tròn của Chương (`112×112px`, dùng `<img>` kèm `?v=4` chống cache ảnh cũ của Next.js) kèm nút nhanh **`Bắt đầu / Tiếp tục Bài XX →`** phía trên khung tiến độ; phóng to ảnh từng Bài học lên **`176×176px`** căn giữa ở đầu thẻ bài học với màu thẻ/nút theo trạng thái (`Hoàn thành`, `Đang học`, `Sẵn sàng học`).
  - [CoursesStudyBackground.tsx](file:///d:/Study-math/src/components/courses/CoursesStudyBackground.tsx): Xây dựng lớp trang trí **Margin Framing / Peripheral Scatter + Asymmetric Floating Doodles + Ambient Confetti** gồm 14 vị trí bất đối xứng và 9 mảnh confetti nền, tự **random từ kho 18 icon die-cut** (π, compa, thước kẻ, thước đo góc, máy tính 4 phím, bút chì, cúp, `%`, `±`, `√`, sao, mũ tốt nghiệp, sách song ngữ, `A+`, tay cầm game, huy chương, tên lửa) mỗi lần vào trang và mỗi khi đổi Chương.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900`):** PASS 100% — thanh Chương tách riêng phía trên Banner (`gap: 16px`), toàn bộ trang khớp gọn `1440×900` không tràn ngang/dọc, cả 14 icon random thay đổi tức thì khi chuyển Chương 1 → Chương 2 → Chương 4, `0` lỗi Console/404.

### [LOG-080] Tích hợp lớp 14 icon random Margin Framing & nền lưới đổi theo Chương cho `/lessons/[slug]` + kiểm chứng Chrome DevTools (chạy local chưa push)
- **Thay đổi:**
  - [CoursesStudyBackground.tsx](file:///d:/Study-math/src/components/courses/CoursesStudyBackground.tsx): Mở rộng hỗ trợ `seedKey` (băm deterministic cho SSR + random trên client mỗi khi đổi bài/tab) và chế độ `subtle` (`opacity-85`) dịu mắt khi đọc bài học.
  - [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Áp dụng nền lưới `32px × 32px` đồng bộ theo `chapterNumber` (khớp 4 Chương của `/courses`) và nhúng `<CoursesStudyBackground seedKey="lesson-{chapter}-{lesson}-{activeTab}" subtle />` để 14 sticker die-cut + 9 mảnh confetti random ở hai bên lề mỗi khi vào bài hoặc chuyển giữa 4 tab (`Từ vựng`, `Lý thuyết`, `Bài tập`, `Game`).
- **Kiểm chứng Chrome DevTools thực tế (`1440×900`):** PASS 100% — xác nhận logo tròn Chương 1 (`?v=4`) sắc nét trên `/courses`; tại `/lessons/lesson-01-linear-equations-two-variables`, cả 14 icon + 9 confetti hiển thị dịu (`opacity: 0.85`), kích thước gọn (`<= 68px`), không đè lên `<main>` (`anyOverlapsMain = false`), đổi random tức thì khi chuyển tab `Từ vựng` → `Lý thuyết`, `0` tràn ngang, `0` lỗi Console/404.

### [LOG-081] Thu gọn khung neo 14 icon trên `/lessons/[slug]` về `max-w-[1220px]` ôm sát không gian học bài (chạy local chưa push)
- **Thay đổi:**
  - [CoursesStudyBackground.tsx](file:///d:/Study-math/src/components/courses/CoursesStudyBackground.tsx) & [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Thêm prop `frameClassName="max-w-[1220px]"` và `visibilityClassName="hidden xl:block"` cho trang học bài để kéo 14 sticker die-cut + 9 mảnh confetti lại gần khung học bài (`23px–62px` tính từ thanh 4 Tab) đồng nhất với `/courses` thay vì dạt ra sát mép ngoài màn hình.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900` & `1280×800`):** PASS 100% — khoảng cách tới thanh 4 Tab cố định `23.3px–62.1px` trên cả 2 độ phân giải, `anyOverlapsContent = false`, `0` tràn ngang.

### [LOG-082] Xóa toàn bộ icon trang trí trong trang học bài `/lessons/[slug]` & nâng cấp đồng bộ 14 icon die-cut random cho Trang chủ `/` (chạy local chưa push)
- **Thay đổi:**
  - [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx): Gỡ hoàn toàn lớp icon hai bên lề để học sinh tập trung 100% khi học từ vựng, đọc lý thuyết, làm bài tập và chơi game (chỉ giữ nền lưới `32px × 32px` đổi dịu theo Chương).
  - [MathDoodleBackground.tsx](file:///d:/Study-math/src/components/MathDoodleBackground.tsx): Nâng cấp Trang chủ `/` dùng chung hệ thống 14 sticker die-cut random + 9 mảnh confetti nền (**Margin Framing / Peripheral Scatter + Asymmetric Floating Doodles**) đồng bộ ngôn ngữ thị giác với `/courses`.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900`):** PASS 100% — Trang chủ `/` hiển thị sắc nét đủ 14 icon + 9 confetti (`<= 67.2px`, `anyOverlapsMain = false`, `0` lỗi Console/404); trang bài học `/lessons/[slug]` có `0` icon trang trí (`distraction-free`), nền lưới theo Chương sạch sẽ.

### [LOG-083] Làm ảnh thẻ bài học `/courses` tràn viền `aspect-square` & tinh gọn 4 thẻ Chương Trang chủ `/` (chạy local chưa push)
- **Thay đổi:**
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx): Đưa ảnh minh họa từng bài học lên ngay dưới dải tiêu đề `BÀI XX` với khung **tràn viền toàn chiều ngang thẻ** (`aspect-square w-full border-b-2 border-slate-900`, `object-cover`), không cắt mất chữ/công thức trong ảnh gốc 1:1.
  - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx): Lược bỏ hoàn toàn nhãn số bài học (`X bài học`), dòng `0/X bài hoàn thành` và thanh progress trên 4 thẻ Chương ở màn hình chưa đăng nhập (`/`), chỉ giữ huy hiệu tròn chương, tên chương song ngữ và nút **`Vào học ngay →`**.
- **Kiểm chứng Chrome DevTools thực tế (`1440×900`):** PASS 100% — trên `/`, cả 4 thẻ Chương thẳng hàng tuyệt đối (`height: 315.6px`, `0` nhãn số bài/tiến độ, vừa khít `1440×900`); trên `/courses`, ảnh bài học phủ trọn `354.8×353.6px` đúng bằng bề ngang thẻ (`allFullBleed = true`, tỷ lệ `1:1` không méo), `0` lỗi Console/404.

### [LOG-084] Tối ưu hóa toàn diện giao diện Mobile (`375×812` & `390×844`) cho Trang chủ `/` và `/courses`
- **Thay đổi:**
  - [page.tsx](file:///d:/Study-math/src/app/page.tsx) & [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx): Thu gọn Topbar mobile xuống `h-14`, logo `32×32px`, tiêu đề `13px` không bị cắt và rút gọn nút bên phải trên mobile thành `Giáo viên →` (`sm:` giữ nguyên `Giáo viên đăng nhập →`), chừa khoảng thoáng `> 110px` trên màn hình `375px`.
  - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx): Thu nhỏ ảnh 2 học sinh trên mobile từ `256px` xuống `144px` (`w-36 sm:w-48`), gọn nhịp chữ/pill (`22px`) và icon 4 thẻ Chương (`w-20 h-20`) để toàn bộ Hero Banner cùng nút **`Bắt đầu học ngay 🚀`** hiển thị trọn ngay màn hình đầu tiên không cần cuộn (`bottom: 642.5px <= 812px`).
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx): Thu gọn logo tròn Chương trong Banner xuống `68×68px` trên mobile (`sm:h-28 sm:w-28`) để tiêu đề Chương thoáng rộng hơn, giữ ảnh bài học tràn viền `1:1`.
- **Kiểm chứng Chrome DevTools thực tế (`375×812` & `390×844`):** PASS 100% — `"Toán 9 Song Ngữ"` không bị tràn/cắt (`truncated = false`, cách nút `110px–125px`), nút `Bắt đầu học ngay` nằm trọn trên màn hình đầu tiên, `scrollWidth === innerWidth` (`0` tràn ngang), `0` lỗi Console/404.

### [LOG-085] Gộp 4 nút Chương & 3 pill thống kê thành 2 hàng gọn trên mobile + đổi nhãn logo mobile sang `Math 9 Bilingual`
- **Thay đổi:**
  - [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx): Đổi 4 nút `Chương 1..4` sang `grid-cols-4 gap-1.5` (nằm trọn 1 hàng trên mobile) và 3 pill thống kê (`72 từ IPA`, `X/16 bài tập`, `X/12 huy hiệu`) sang `grid-cols-3 gap-1.5` (nằm trọn 1 hàng cân đối trên mobile).
  - [StudentHeader.tsx](file:///d:/Study-math/src/components/layout/StudentHeader.tsx) & [page.tsx](file:///d:/Study-math/src/app/page.tsx): Hiển thị nhãn **`Math 9 Bilingual`** cạnh logo trường trên màn hình mobile (`< sm`).

### [LOG-086] Tích hợp hệ thống âm thanh kịch tính Web Audio API (Nhạc nền BGM + Bộ SFX Combo) cho toàn bộ 12 Mini-Games
- **Thay đổi:**
  - Tạo engine âm thanh thuần Web Audio API (`0 KB` tải mạng, độ trễ `0ms`, không phụ thuộc file ngoài) tại [game-sound.ts](file:///d:/Study-math/src/lib/audio/game-sound.ts):
    - **Nhạc nền kịch tính 124 BPM (`startBgm`/`stopBgm`):** Vòng lặp hòa âm kiểu Kahoot/Quizizz (bass + synth nhẹ + hi-hat giữ nhịp), tự bật khi bấm `START`, tự tắt khi kết thúc/rời màn chơi hoặc ẩn tab trình duyệt.
    - **Bộ SFX đầy đủ:** Khởi động (`playStart`), chọn đúng tăng tông theo chuỗi combo (`playCorrect(streak)` kèm hiệu ứng overtone khi chuỗi ≥ 3 + badge `🔥 xN`), chọn sai (`playWrong`), lật thẻ (`playFlip`), ghép cặp/kéo thả đúng (`playMatch`), vòng quay chậm dần theo gia tốc (`playWheelSpin`), kèn chiến thắng khi đạt huy hiệu (`playVictory`) và giai điệu động viên (`playComplete`).
    - Lưu tùy chọn bật/tắt riêng cho **Nhạc nền** và **SFX** trong `localStorage`.
  - Tích hợp toàn diện vào [GameShell.tsx](file:///d:/Study-math/src/components/games/GameShell.tsx) (thêm 2 nút bật/tắt `Nhạc` & `SFX` trên thanh HUD + hiển thị chuỗi `🔥 x2+`) cùng đủ 6 cơ chế tương tác: [SpinWheelSvg.tsx](file:///d:/Study-math/src/components/games/mechanics/SpinWheelSvg.tsx), [MemoryFlipWarmup.tsx](file:///d:/Study-math/src/components/games/mechanics/MemoryFlipWarmup.tsx), [MatchPairsWidget.tsx](file:///d:/Study-math/src/components/games/mechanics/MatchPairsWidget.tsx), [DragClassifyWarmup.tsx](file:///d:/Study-math/src/components/games/mechanics/DragClassifyWarmup.tsx), [TrigSideMatchWarmup.tsx](file:///d:/Study-math/src/components/games/mechanics/TrigSideMatchWarmup.tsx) và [EquationPuzzleWidget.tsx](file:///d:/Study-math/src/components/games/mechanics/EquationPuzzleWidget.tsx).

### [LOG-087] Khóa tiến độ tuần tự theo Bài & Chương + Nút chuyển nhanh sang Bài / Chương tiếp theo (chạy local chưa push)
- **Thay đổi:**
  - Tạo bộ tính toán tiến độ tuần tự dùng chung tại [progression.ts](file:///d:/Study-math/src/lib/curriculum/progression.ts): Bài 1 luôn mở; Bài $k$ chỉ mở khi hoàn thành toàn bộ tiểu mục bài tập của các bài trước đó (`exercise_sessions.is_locked = true`); Chương $c$ chỉ mở khi hoàn thành trọn bộ bài học của Chương $c - 1$.
  - **Chặn vượt rào phía server & API:** [lessons/[slug]/page.tsx](file:///d:/Study-math/src/app/(student)/lessons/[slug]/page.tsx) tự động redirect về `/courses?chapter=<đang_mở>&locked=<số_bài>` nếu học sinh gõ thẳng URL bài bị khóa; [api/student/exercises/start/route.ts](file:///d:/Study-math/src/app/api/student/exercises/start/route.ts) trả `403` nếu gọi API khởi tạo bài tập của bài chưa mở khóa.
  - **Giao diện khóa Bài & Chương trên `/courses`:** [courses/page.tsx](file:///d:/Study-math/src/app/(student)/courses/page.tsx) và [CoursesDashboardClient.tsx](file:///d:/Study-math/src/components/courses/CoursesDashboardClient.tsx) hiển thị biểu tượng ổ khóa `🔒` trên Tab Chương bị khóa, banner thông báo rõ điều kiện mở Chương kèm nút quay về bài đang mở, thẻ Bài bị khóa phủ lớp mờ + nhãn `🔒 Hoàn thành Bài X để mở` và khóa nút bấm, tự động mở đúng Chương chứa bài học hiện tại của học sinh.
  - **Nút chuyển thẳng sang Bài / Chương tiếp theo (không cần quay lại trang Chương):** Cập nhật [LessonWorkspace.tsx](file:///d:/Study-math/src/components/lesson/LessonWorkspace.tsx), [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx) và [GameShell.tsx](file:///d:/Study-math/src/components/games/GameShell.tsx) để ngay khi học sinh hoàn thành xong bài tập (cập nhật live qua callback `onUnitLocked` không cần tải lại trang), hiển thị thanh chúc mừng kèm nút **`Sang Bài X: ... →`** (hoặc **`Sang Chương Y — Bài X →`** khi chuyển chương) ở cả workspace và màn hình tổng kết Mini-Game; với các bài có 2 tiểu mục (`Bài 4, 6, 11, 12`), nếu mới xong 1 phần sẽ hiện nút nhắc **`Làm tiếp Phần còn lại →`** để đủ điều kiện mở bài kế tiếp.

### [LOG-088] Xử lý triệt để lỗi 500 (`23505 duplicate key`) khi `/exercises/start` và `/exercises/submit` chạy song song
- **Nguyên nhân:** Khi học sinh bấm bắt đầu làm bài và nộp bài nhanh trong lúc `POST /api/student/exercises/start` đang khởi tạo, cả `/start` và `/submit` cùng thấy chưa có dòng `exercise_sessions` rồi cùng gọi `INSERT (student_id, unit_id)` khiến 1 request dính lỗi trùng khóa duy nhất Postgres `23505` và trả về `500`.
- **Sau khi sửa:** Bổ sung xử lý idempotent bắt mã `23505` và đọc lại phiên đã được request song song tạo thành công tại cả [start/route.ts](file:///d:/Study-math/src/app/api/student/exercises/start/route.ts) và [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts), đảm bảo luôn trả `200 OK` trong mọi tình huống đua request.

### [LOG-089] Bóc tách tài liệu PDF 18 trang từ vựng (12 Bài) và đồng bộ trực tiếp lên Supabase (`72 → 168` từ vựng IPA + `121` câu ví dụ KaTeX)
- **Thay đổi:**
  - Tạo script đồng bộ [sync-pdf-vocab.mjs](file:///d:/Study-math/scripts/sync-pdf-vocab.mjs) để hợp nhất toàn bộ 18 trang bảng *Key Vocabulary* (12 Bài học) vào [lessons.json](file:///d:/Study-math/scripts/data/lessons.json) và đẩy thẳng lên bảng `vocabulary_items` trên Supabase live:
    - Bảo toàn toàn bộ từ vựng cũ không trùng lặp; tự động gộp/nâng cấp các từ trùng nghĩa để không trùng thẻ flashcard; tách các ô gộp nhiều thuật ngữ ở Bài 7–10 thành từng thẻ độc lập và nối các dòng bị ngắt trang (trang 8→9, 10→11, 12→13, 14→15).
    - Hiệu đính 4 lỗi chính tả/toán học phát hiện trong PDF gốc (Bài 1: sửa `$x+3y=3$` → `$x+3y=2$` cho đúng nghiệm $(2,0)$ và $\left(x, \frac{2-x}{3}\right)$; Bài 2: `in terms y` → `in terms of $y$`; Bài 3: `system of equations` từ `phương trình` → `hệ phương trình`; Bài 11: `complementar y angles` → `complementary angles`).
    - Tổng số từ vựng trên Supabase tăng từ **`72` → `168` từ** (`+96` từ ròng), trong đó **`121` từ** có câu ví dụ toán học định dạng KaTeX (`example_math_latex`).
  - Cập nhật [seed-supabase.ts](file:///d:/Study-math/scripts/seed-supabase.ts) lưu kèm cột `example_math_latex` khi seed lại DB.
  - Nâng cấp [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx): bổ sung bộ lọc `cleanTermForSpeech()` loại bỏ ký hiệu từ loại `(n)`, `(v)`, `(adj)` và chuẩn hóa dấu `/` / `…` trước khi phát giọng UK TTS; mở rộng chiều cao thẻ 3D (`min-h-[320px]`) kèm nhãn **`Ví dụ (Example)`** ở mặt sau và hiển thị câu ví dụ KaTeX ngay dưới bảng từ vựng tham khảo.

### [LOG-090] Sửa lỗi tràn viền mặt sau Flashcard 3D trên mobile & giữ thanh đầu thẻ gọn 1 hàng
- **Nguyên nhân:** Mặt trước và mặt sau Flashcard dùng `absolute inset-0` trong khung cố định `min-h-[320px]`, khiến thẻ có câu ví dụ dài trên màn hình mobile bị tràn dòng hướng dẫn xuống dưới viền thẻ; đồng thời nút phát âm trên mặt sau hiển thị nguyên cụm từ dài gây gãy dòng nhãn `NGHĨA TIẾNG VIỆT`.
- **Sau khi sửa:** Chuyển khung 3D trong [VocabFlashcardDeck.tsx](file:///d:/Study-math/src/components/lesson/VocabFlashcardDeck.tsx) sang bố cục **CSS Grid chồng 1×1 (`grid` + `col-start-1 row-start-1`)** để thẻ tự giãn chiều cao theo mặt dài hơn (tuyệt đối không tràn viền), thêm `pointer-events-none` cho mặt khuất, thêm `-webkit-backface-visibility: hidden` trong [globals.css](file:///d:/Study-math/src/app/globals.css) cho iOS Safari, và giữ thanh tiêu đề mặt sau gọn trên 1 hàng (`whitespace-nowrap` + `truncate` cho nút nghe).

### [LOG-091] Sửa lỗi `400 Dữ liệu nộp bài không hợp lệ` khi học sinh mở dở bài từ các ngày trước (`elapsedSeconds > 7200`)
- **Nguyên nhân:** Khi học sinh bấm làm bài nhưng thoát ra chưa nộp, rồi **hơn 2 giờ (hoặc vài ngày) sau** quay lại làm tiếp (như ảnh thực tế đồng hồ chạy tới `3724:07` = ~223.447 giây tính từ `started_at` cũ), `ExerciseWorkspace` gửi `elapsedSeconds > 7200` lên `POST /api/student/exercises/submit`. Schema Zod cũ chặn cứng `max(7200)` nên trả lỗi `400 Bad Request: Dữ liệu nộp bài không hợp lệ`.
- **Sau khi sửa:**
  - [submit/route.ts](file:///d:/Study-math/src/app/api/student/exercises/submit/route.ts): Nới `elapsedSeconds` nhận giá trị số không âm và tự giới hạn an toàn về `7200` giây ở server khi lưu `duration_seconds`, đồng thời dùng `.nullish()` cho các trường đáp án tùy chọn (`selected_key`, `sub_answers`, `raw_text`, `image_paths`) và log chi tiết lỗi Zod nếu có.
  - [ExerciseWorkspace.tsx](file:///d:/Study-math/src/components/lesson/exercise/ExerciseWorkspace.tsx): Nếu phiên chưa nộp lượt 1 có `started_at` cũ hơn 2 giờ, đồng hồ bắt đầu đếm lại từ thời điểm học sinh quay lại làm bài (không hiển thị giờ ảo hàng nghìn phút) và luôn chặn `elapsedSeconds <= 7200` trước khi gửi.

### [LOG-092] Tái thiết kế UI Khu vực Giáo viên & Trang bị đầy đủ quyền Quản trị / Xử lý sự cố toàn hệ thống
- **Thay đổi:**
  - **Thiết kế lại toàn bộ khung giao diện Giáo viên (Full-Width Topbar + Sub-Nav):**
    - [TeacherShell.tsx](file:///d:/Study-math/src/components/teacher/TeacherShell.tsx): Thay thế sidebar trái chật hẹp bằng thanh Header xanh đồng bộ thương hiệu trường + dải 5 tab ngang (`Thống kê & Bảng điểm`, `Bài nộp tự luận`, `Quản trị & Xử lý lỗi`, `Lớp học & Học sinh`, `Kho Học liệu`), mở rộng không gian hiển thị bảng lên `max-w-7xl` và thêm nút mở nhanh Trang Học sinh.
    - [login/page.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/login/page.tsx): Làm mới màn hình đăng nhập Giáo viên trên nền lưới chấm tọa độ kèm nút bật/tắt xem mật khẩu.
    - [TeacherAnalyticsDashboard.tsx](file:///d:/Study-math/src/components/teacher/TeacherAnalyticsDashboard.tsx): Bổ sung dải cảnh báo sự cố live (lỗi AI / bài chờ duyệt), bộ thẻ KPI mới, gắn badge `Lỗi AI` ngay trên dòng học sinh, khôi phục thống kê phân trang `Hiển thị X–Y trên Z học sinh` và nút vào nhanh tab **`Quản lý`** từng em.
  - **Xây dựng Trung tâm Quản trị & Khắc phục Sự cố (`/teacher/incidents`):**
    - [recovery.ts](file:///d:/Study-math/src/lib/teacher/recovery.ts), [incidents/route.ts](file:///d:/Study-math/src/app/api/teacher/incidents/route.ts), [TeacherIncidentsCenter.tsx](file:///d:/Study-math/src/components/teacher/TeacherIncidentsCenter.tsx) & [incidents/page.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/incidents/page.tsx):
      - Kiểm tra sức khỏe kết nối trực tiếp Supabase & Cổng AI (độ trễ ms, model đang chạy, số lượng key).
      - Liệt kê toàn bộ câu tự luận **`ai_failed`** / **`needs_teacher_review`** với nút **`Chấm lại AI`** từng bài hoặc **`Chấm lại tất cả lỗi AI`** hàng loạt.
      - Phát hiện và dọn các phiên mở đề > 2 giờ chưa nộp (`0/2`) hoặc phiên treo thời gian kịch trần (`>= 7200s`).
      - Bảng can thiệp nhanh theo từng học sinh (mở khóa lộ trình tuần tự tới Bài 1..12, mở lại Lượt 2, reset 0/2, buộc đăng xuất thiết bị, reset toàn bộ tiến độ).
  - **Mở rộng toàn quyền xử lý trong Hồ sơ Học sinh, Chấm ảnh & Lớp học:**
    - [manage/route.ts](file:///d:/Study-math/src/app/api/teacher/students/[studentId]/manage/route.ts), [students/[studentId]/page.tsx](file:///d:/Study-math/src/app/(teacher)/teacher/students/[studentId]/page.tsx) & [StudentDetailPage.tsx](file:///d:/Study-math/src/components/teacher/StudentDetailPage.tsx): Cho phép Giáo viên **mở lại Lượt 2**, **reset bài về 0/2**, **chốt hoàn thành để mở bài kế**, **chấm lại AI**, **sửa điểm trực tiếp cả Phần I–III lẫn Phần IV**, sửa họ tên/mã HS/chuyển lớp và mở khóa lộ trình ở tab **`Quản trị & Xử lý lỗi`**.
    - [WrittenSubmissionsManager.tsx](file:///d:/Study-math/src/components/teacher/WrittenSubmissionsManager.tsx) & [written-submissions/route.ts](file:///d:/Study-math/src/app/api/teacher/written-submissions/route.ts): Thêm bộ lọc `Lỗi AI chưa chấm` và nút **`Chấm lại bằng AI`** trực tiếp khi duyệt ảnh.
    - [ClassPinManager.tsx](file:///d:/Study-math/src/components/teacher/ClassPinManager.tsx) & [classes/route.ts](file:///d:/Study-math/src/app/api/teacher/classes/route.ts): Thêm tính năng đổi tên lớp, lọc nhanh danh sách lớp, sửa tên/mã HS và chuyển lớp tại chỗ.

### [LOG-093] Kích hoạt lại xác thực Mã PIN 4 số phía học sinh + Quản lý PIN phía giáo viên + Cập nhật Slogan mới
- **Thay đổi:**
  - **Xác thực 3 bước phía Học sinh (`Lớp → Họ tên → Mã PIN 4 số`):**
    - [login/route.ts](file:///d:/Study-math/src/app/api/auth/student/login/route.ts): Bắt buộc kiểm tra `pin` gồm đúng 4 chữ số qua RPC `verify_student_pin` trên Supabase (băm bcrypt, thông báo số lần thử còn lại khi sai và tự động khóa 10 phút sau 5 lần nhập sai liên tiếp).
    - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Bổ sung Bước 3 nhập **Mã PIN 4 số** (`inputMode="numeric"`, `maxLength={4}`, nút hiện/ẩn mật khẩu), tự động focus sau khi chọn tên và tích hợp luồng bấm thẻ Chương ở [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx).
  - **Quản lý & Mở khóa PIN toàn diện phía Giáo viên:**
    - [manage/route.ts](file:///d:/Study-math/src/app/api/teacher/students/[studentId]/manage/route.ts): Bổ sung action `set_pin` (đặt lại PIN 4 số qua RPC `upsert_student_with_pin`) và `unlock_pin`.
    - [ClassPinManager.tsx](file:///d:/Study-math/src/components/teacher/ClassPinManager.tsx): Hỗ trợ nhập cột `PIN` trong file CSV mẫu (`STT, Họ tên, Lớp, PIN`), ô nhập PIN 4 số khi thêm nhanh 1 học sinh, nút **`Đổi PIN`** tại chỗ từng dòng và huy hiệu **`Khóa PIN`** + **`Mở khóa PIN`**.
    - [StudentDetailPage.tsx](file:///d:/Study-math/src/components/teacher/StudentDetailPage.tsx) & [TeacherIncidentsCenter.tsx](file:///d:/Study-math/src/components/teacher/TeacherIncidentsCenter.tsx) + [incidents/route.ts](file:///d:/Study-math/src/app/api/teacher/incidents/route.ts): Thêm mục đổi/reset mã PIN và danh sách cảnh báo học sinh đang bị khóa PIN để giáo viên mở khóa chỉ bằng 1 click.
  - **Cập nhật Slogan & Thương hiệu học liệu số:**
    - [GamifiedLandingClient.tsx](file:///d:/Study-math/src/components/home/GamifiedLandingClient.tsx) & [layout.tsx](file:///d:/Study-math/src/app/layout.tsx): Hiển thị nhãn **`Website học liệu số “Toán 9 song ngữ”`** cùng slogan **`Chinh phục Toán 9 – Mở rộng tư duy bằng tiếng Anh`** trên Hero Banner và metadata trang web.

### [LOG-094] Hỗ trợ đặt chung 1 mã PIN cho cả lớp hoặc toàn bộ tất cả học sinh
- **Thay đổi:**
  - [classes/route.ts](file:///d:/Study-math/src/app/api/teacher/classes/route.ts): Thêm action `bulk_set_pin` (`scope: "class" | "all"`, `pin` 4 chữ số) cho phép giáo viên áp dụng đồng loạt 1 mã PIN chung cho toàn bộ học sinh của 1 lớp hoặc toàn trường (xử lý song song qua RPC `upsert_student_with_pin`, đồng thời tự động mở khóa mọi tài khoản từng bị khóa PIN).
  - [ClassPinManager.tsx](file:///d:/Study-math/src/components/teacher/ClassPinManager.tsx): Thêm thẻ **Đặt chung 1 mã PIN cho tất cả học sinh** kèm nút `Áp dụng Lớp X` và `Áp dụng TẤT CẢ các lớp`.
  - [StudentPinGate.tsx](file:///d:/Study-math/src/components/auth/StudentPinGate.tsx): Gọn placeholder ô mật khẩu thành `Nhập mã PIN 4 số`.

---

## 3. Cảnh Báo Dữ Liệu Nguồn Cần Giáo Viên Bổ Sung (Source Document Audit)

### [DATA-NOTE-001] File Word gốc Bài 4 – Tiểu mục 2 bị thiếu đề bài câu 4, 5, 6, 7, 8
- **Tệp nguồn:** `CHAPTER 2 .../LESSON 4. EQUATIONS REDUCIBLE TO LINEAR EQUATIONS IN ONE VARIABLE.docx` (phần *PHƯƠNG TRÌNH TÍCH VÀ PHƯƠNG TRÌNH CHỨA ẨN Ở MẪU*).
- **Hiện trạng trong file Word gốc:**
  - Phần đề bài chỉ có **Phần I (Câu 1, 2, 3)** rồi nhảy thẳng xuống mục **`ĐÁP ÁN`**.
  - Tuy nhiên, mục **`ĐÁP ÁN`** bên dưới vẫn có đáp án của **Câu 4 (a–d), Câu 5, Câu 6, Câu 7, Câu 8**!
- **Cách hệ thống đang xử lý tạm thời:**
  - `scripts/ingest-docx.py` giữ nguyên trung thực 3 câu trắc nghiệm có trong đề và tự động quy đổi thang điểm 3 câu về đủ **10.0 điểm** để học sinh vẫn làm được bình thường, không gây lỗi crash.
  - Khi giáo viên bổ sung đề bài Câu 4–8 vào file `.docx` gốc, chỉ cần chạy lại `npm run ingest:docx` và `npm run seed:supabase` là dữ liệu sẽ tự động cập nhật đầy đủ.

---

## 4. Tệp Đã Tạo & Trạng Thái Sẵn Sàng Cho Bước Kế Tiếp

- **Hạ tầng Next.js + Design System:** `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `src/app/globals.css`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/components/ui/{Button,Card,Badge,Drawer}.tsx`, `src/components/math/MathText.tsx`.
- **Supabase & AI Core:** `src/lib/supabase/{client,server,admin}.ts`, `src/lib/auth/student-session.ts`, `src/lib/ai/gateway.ts`, `src/types/curriculum.ts`.
- **SQL Migrations:** `supabase/migrations/0001_initial_schema.sql`, `0002_rls_policies.sql`, `0003_rpc_functions.sql`, và bản gộp 1-click **`supabase/RUN_ALL_IN_SQL_EDITOR.sql`**.
- **Dữ liệu đã bóc tách sạch:** `scripts/data/{chapters,lessons,games}.json` + 19 ảnh trong `public/assets/{logos,chapters,lessons,diagrams}/` + script `scripts/seed-supabase.ts`.

### Việc cần làm tiếp (Chuyển giao sang Phase 3):
1. Dán nội dung file `supabase/RUN_ALL_IN_SQL_EDITOR.sql` vào **Supabase Dashboard → SQL Editor → Run** (1 lần duy nhất).
2. Chạy lệnh `npm run seed:supabase` để đẩy toàn bộ 4 Chương, 12 Bài, 16 Tiểu mục, 72 Từ vựng, 143 Câu hỏi, 12 Mini-Games và 19 ảnh lên Supabase.
3. Triển khai **Phase 3**: Màn hình Zero-Friction PIN Gate (`/`) + API xác thực PIN + Trang danh sách Chương/Bài (`/courses`) + Không gian bài học 4 Tab (Tab 1 Flashcard 3D IPA TTS & Tab 2 Lý thuyết song ngữ).
