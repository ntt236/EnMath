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
