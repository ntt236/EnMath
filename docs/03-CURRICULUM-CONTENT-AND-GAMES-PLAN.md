# 03. Kế Hoạch Số Hóa Nội Dung Học Liệu & Thiết Kế 12 Trò Chơi Tương Tác

> **Nguồn học liệu:** Bộ giáo án Toán 9 song ngữ (*Kết nối tri thức với cuộc sống*)  
> **Mục tiêu:** Đảm bảo 100% nội dung từ 12 file `.docx`, 17 ảnh logo/minh họa, 2 ảnh hình học nhúng và file `Câu lệnh thiết kế 12 trò chơi.docx` được bóc tách chính xác, hiển thị chuẩn công thức toán KaTeX, phát âm IPA mượt mà và không sai lệch bất kỳ đề/đáp án nào.

---

## 1. Bản Đồ Chi Tiết 4 Chương – 12 Bài Học – 16 Tiểu Mục

| Chương | Bài | Tên bài học (EN / VI) | Số tiểu mục | Từ vựng | Ảnh / Bảng đặc biệt | Mini-Game (Tab 4) |
| :---: | :---: | :--- | :---: | :---: | :--- | :--- |
| **1** | **1** | Linear Equations & Systems in Two Variables *(PT & Hệ PT bậc nhất hai ẩn)* | 1 | 4 từ | `Logo_Mau_Moi_Bai_01_Toan_9.png` | **Equation Detective** *(Thám Tử Phương Trình)* |
| **1** | **2** | Solving Systems of Linear Equations *(Giải hệ bằng thế & cộng đại số)* | 1 | 4 từ | `Logo_Mau_Moi_Bai_02_Toan_9.png` + 1 bảng tóm tắt | **Mission: Solve the System** *(4 Cánh Cửa)* |
| **1** | **3** | Solving Word Problems Using Systems *(Giải toán bằng cách lập hệ PT)* | 1 | 4 từ | `Logo_Mau_Moi_Bai_03_Toan_9.png` | **Math in Real Life** *(Toán Học Quanh Ta)* |
| **2** | **4** | Equations Reducible to Linear Equations *(PT quy về PT bậc nhất một ẩn)* | **2** | 8 từ (4+4) | `Logo_Mau_Moi_Bai_04_Toan_9.png` | **Equation Puzzle Challenge** *(Xếp bước & Tìm lỗi)* |
| **2** | **5** | Inequalities and Their Properties *(Bất đẳng thức & tính chất thứ tự)* | 1 | 4 từ | `Logo_Mau_Moi_Bai_05_Toan_9.png` + 1 bảng tính chất | **True or False?** *(Đèn Xanh / Đèn Đỏ)* |
| **2** | **6** | Linear Inequalities in One Variable *(Bất phương trình bậc nhất một ẩn)* | **2** | 8 từ (4+4) | `Logo_Mau_Moi_Bai_06_Toan_9.png` + 1 bảng trục số | **Number Line Race** *(Đường Đua Trên Trục Số)* |
| **3** | **7** | Square Roots & Square Root Expressions *(Căn bậc hai & căn thức bậc hai)* | 1 | 6 từ | `Logo_Mau_Moi_Bai_07_Toan_9.png` | **Square Root Memory** *(Lật Thẻ Ghi Nhớ)* |
| **3** | **8** | Square Roots of Products & Quotients *(Khai căn tích & thương)* | 1 | 6 từ | `Logo_Mau_Moi_Bai_08_Toan_9.png` | **Radical Treasure Hunt** *(Truy Tìm Kho Báu)* |
| **3** | **9** | Simplifying Square Root Expressions *(Biến đổi & rút gọn căn thức)* | 1 | 6 từ | `Logo_Mau_Moi_Bai_09_Toan_9.png` | **Simplify It!** *(Kéo Thả Phân Loại Căn)* |
| **3** | **10** | Cube Roots & Cube Root Expressions *(Căn bậc ba & căn thức bậc ba)* | 1 | 6 từ | `Logo_Mau_Moi_Bai_10_Toan_9.png` | **Cube Root Challenge** *(Vòng Quay 8 Ô)* |
| **4** | **11** | Trigonometric Ratios of Acute Angles *(Tỉ số lượng giác góc nhọn)* | **2** | 8 từ (4+4) | `Logo_Mau_Moi_Bai_11_Toan_9.png` + `image1.png` + bảng góc 30°/45°/60° | **Trigonometry Wheel** *(Vòng Quay Lượng Giác)* |
| **4** | **12** | Relationships Between Sides & Angles *(Hệ thức giữa cạnh và góc)* | **2** | 8 từ (4+4) | `Logo_Mau_Moi_Bai_12_Toan_9.png` + `image1.png` | **The Geometry Explorer** *(Nhà Thám Hiểm Hình Học)* |

---

## 2. Pipeline Số Hóa Tự Động Từ `.docx` Sang Supabase (`scripts/ingest-docx.py`)

Vì các file `.docx` có khác biệt nhỏ giữa các chương (đã phát hiện khi kiểm kê), script bóc tách sẽ xử lý theo quy tắc rõ ràng thay vì nhập tay dễ lỗi:

1. **Tách Tiểu Mục (Sub-units):**
   - Quét theo block `Mục tiêu Toán` + bảng `Key vocabulary / Key Vocabulary` để tách tự động Bài 4, 6, 11, 12 thành 2 `lesson_units`.
2. **Chuẩn Hóa Tiêu Đề 4 Phần Bài Tập:**
   - Regex linh hoạt nhận cả 2 biến thể tiêu đề:
     - Phần I: `^I\.\s*(Trắc nghiệm nhiều lựa chọn|Nhiều lựa chọn)`
     - Phần II: `^II\.\s*(Trắc nghiệm )?Đúng\s*[–-]\s*sai`
     - Phần III: `^III\.\s*(Trắc nghiệm )?Trả lời ngắn`
     - Phần IV: `^IV\.\s*Tự luận`
   - Tách riêng phần `ĐÁP ÁN` / `Đáp án ...` nằm phía dưới để ghép chính xác vào cột `answer_key` và `explanation_vi` của từng câu hỏi (khớp theo số câu `1, 2, 3, 4a, 4b, 4c, 4d, 5, 6, 7, 8`).
3. **Chuyển Đổi Ký Hiệu Toán Học Sang LaTeX (KaTeX):**
   - Tự động chuyển các ký hiệu Unicode từ Word sang chuẩn LaTeX hiển thị đẹp:
     - `x²` → `$x^2$`, `√(A²)` → `$\sqrt{A^2}$`, `∛27` → `$\sqrt[3]{27}$`, `≥` → `$\ge$`, `≤` → `$\le$`, `≠` → `$\neq$`, `×` → `$\times$`, phân số dạng `√2/2` → `$\frac{\sqrt{2}}{2}$`, dấu góc `30°` → `$30^\circ$`.
   - Xuất ra file trung gian `scripts/data/*.json` để kiểm duyệt 1 lần trước khi chạy `scripts/seed-supabase.ts`.
4. **Trích Xuất Hình Ảnh Nhúng:**
   - Giải nén `word/media/image1.png` trong Bài 11 và Bài 12, kết hợp 16 ảnh logo PNG và logo trường, tự động upload lên Supabase Storage bucket `lesson-assets` và gán URL công khai vào JSON seed.

---

## 3. Thiết Kế Chi Tiết 4 Phần Trong Mỗi Bài Học

### Phần 1: Học Từ Vựng (Flashcard 3D + IPA + Phát Âm Giống Google Dịch)
- **Nguồn dữ liệu:** 72 từ vựng lấy nguyên bản từ bảng 3 cột (`Key Vocabulary`, `Phiên âm IPA (Anh – Anh)`, `Nghĩa tiếng Việt`) kèm bổ sung công thức ví dụ KaTeX và hình minh họa bài học.
- **Cơ chế phát âm (TTS Audio Engine):**
  - **Ưu tiên 1 (Mượt, không tốn phí, chạy offline):** `window.speechSynthesis` (Web Speech API) tự động chọn giọng chuẩn `en-GB` (khớp với phiên âm IPA Anh–Anh trong tài liệu gốc) kèm nút chuyển nhanh giọng **UK / US** (`en-GB` / `en-US`) và nút **Nghe chậm (0.75x)** giống Google Dịch để học sinh lớp 9 dễ nghe rõ âm cuối.
  - **Fallback cho trình duyệt di động/thiếu giọng đọc:** Tùy chọn sinh sẵn 72 file MP3 siêu nhẹ (~10KB/từ, tổng < 1MB) bằng Edge-TTS/Google TTS lưu trong `lesson-assets/audio/` để đảm bảo **100% thiết bị iOS/Android/Windows đều phát ra âm thanh giống hệt nhau, không bị lỗi giọng robot**.
- **Luồng học tương tác:**
  - Thẻ 3D lật mượt (`rotateY(180deg)`) bằng click hoặc phím `Space`.
  - 2 nút đánh giá dưới chân thẻ: **Chưa thuộc** (`--status-error`, đưa thẻ xuống cuối hàng đợi để ôn lại) và **Đã nhớ** (`--status-success`, lưu lên bảng `student_vocab_progress`).
  - Thanh tiến độ nhỏ phía trên: `Đã nhớ 3/4 từ` + thống kê đổ về Dashboard Giáo viên.

### Phần 2: Lí Thuyết (Song Ngữ Anh – Việt Chuẩn Editorial)
- Bố cục 1 cột tối đa `max-w-3xl` căn giữa dễ đọc.
- Khối đầu bài hiển thị **Mục tiêu Toán** & **Mục tiêu tiếng Anh** dạng thẻ nhẹ (`--bg-surface-subtle`).
- Khối **Lí thuyết / Key ideas**: hiển thị song song hoặc xếp tầng rõ ràng **Bản tiếng Anh** (có nút loa nghe đoạn lý thuyết ngắn) ngay trên **Bản tiếng Việt** và hộp **Lưu ý**.
- Hỗ trợ render **Bảng công thức** (như bảng giá trị `sin/cos/tan/cot` các góc `30°–45°–60°` ở Bài 11) và **Hình vẽ tam giác vuông** có chú thích song ngữ.
- Khối **Ví dụ mẫu / Worked example**: Trình bày đề song ngữ, `Cách làm` từng bước bằng KaTeX và hộp nổi bật **Mẫu câu tiếng Anh (`Sentence Frame`)** kèm nút nghe phát âm.

### Phần 3: Bài Tập (4 Dạng Chuẩn + Luật 2 Lần Làm Bài)
- **Thang điểm chuẩn 10.0 điểm / tiểu mục** (tự động quy đổi trọng số theo số câu của từng tiểu mục):
  - **Phần I — Multiple Choice (2.5đ – 3.0đ):** Chọn 1 đáp án A/B/C/D.
  - **Phần II — True or False (2.0đ):** Gồm 4 mệnh đề `a, b, c, d` (mỗi ý đúng được `0.5đ`, chấm độc lập từng ý; ở Lần 1 ý nào đúng thì khóa xanh, ý nào sai cho chọn lại ở Lần 2).
  - **Phần III — Short Answer (2.0đ):** Học sinh gõ đáp án ngắn. Server dùng `short-answer-normalizer.ts` để chấp nhận các biến thể tương đương:
    - Dấu trừ Unicode `−` và ASCII `-`.
    - Dấu phẩy thập phân kiểu VN `0,9` và dấu chấm `0.9`.
    - Khoảng trắng thừa `x >= 2` và `x>=2`, có/không ký hiệu độ `67°` và `67`.
    - So sánh giá trị số học (vd `1.5` tương đương `3/2`).
  - **Phần IV — Written Problems (3.0đ – 3.5đ):** Học sinh giải ra giấy (bằng **tiếng Anh hoặc tiếng Việt đều được**, khuyến khích kèm 1 câu tiếng Anh kết luận), chụp ảnh tải lên (tối đa 3 ảnh/câu). AI Vision chấm ngay sau khi nộp (chi tiết tại File 04).
- **Quản lý thời gian & 2 Lần làm:**
  - Đồng hồ chạy ở Sticky Bar (`tabular-nums`), đồng bộ thời điểm bắt đầu ở Server (`exercise_sessions.started_at`).
  - **Sau Lần 1:** Khóa câu đúng, tô đỏ câu sai, hiện banner cảnh báo (`--status-warning`): *"Bạn còn 1 lượt làm bài cuối cùng. Hãy kiểm tra và sửa các câu tô đỏ."* (Nếu đạt 10/10 ngay Lần 1 → chúc mừng và mở luôn lời giải).
  - **Sau Lần 2:** Khóa toàn bộ input (`--text-disabled`), chốt điểm cuối và mở **Khung Lời Giải Chi Tiết (`--status-info`)** kèm đáp án chuẩn & câu tiếng Anh gợi ý.

---

## 4. Kiến Trúc Engine Cho 12 Mini-Games (`Tab 4: Game`)

### 4.1. Khung Game Chung (`GameShell.tsx`)
Để tránh trùng lặp code và giữ trải nghiệm đồng nhất theo chuẩn **Calm Minimalist EdTech**, cả 12 trò chơi đều chạy trong `GameShell` gồm 4 màn hình bắt buộc đúng theo yêu cầu file `Câu lệnh thiết kế 12 trò chơi.docx`:
1. **Màn hình Giới thiệu (Intro):** Tên game, ảnh logo bài học, mục tiêu ngắn, danh sách từ vựng tiếng Anh xuất hiện kèm nghĩa tiếng Việt, nút **START**.
2. **Màn hình Hướng dẫn (Guide):** Luật chơi ngắn gọn bằng tiếng Việt (mỗi câu đúng +10 điểm, tổng 80 điểm, không trùng lặp câu hỏi).
3. **Màn hình Chơi (Gameplay):** Thanh tiến độ (`Câu 3/8`), Điểm số (`30 pts`), số câu đúng, khu vực tương tác đặc thù của từng game, nút **BACK / NEXT**, phản hồi tức thì **CORRECT!** (`--status-success`) hoặc **TRY AGAIN!** (`--status-error`) kèm giải thích ngắn bằng tiếng Việt sau khi xác nhận.
4. **Màn hình Tổng kết (Summary):** Tổng điểm, số câu đúng, nhận xét theo mức điểm, **Huy hiệu danh hiệu** (`EQUATION DETECTIVE`, `MISSION COMPLETED`, `RADICAL MASTER`...) bằng màu `--color-accent-teal` (`#0D9488`), nút **REPLAY** và lưu kết quả lên bảng `game_sessions`.

### 4.2. Đặc Tả Kỹ Thuật 12 Trò Chơi (8 Module Cơ Chế Tái Sử Dụng)

| Bài | Tên Trò Chơi | Cơ chế UI đặc thù (React + SVG) | Dữ liệu đặc biệt cần cấu hình |
| :-: | :--- | :--- | :--- |
| **1** | **Equation Detective** | 4 dạng thử thách (nhận diện, **ghép cặp từ vựng Câu 5**, MCQ, tìm nghiệm) + bảng manh mối | 8 câu gốc + cặp ghép `Equation–Phương trình`, `Variable–Biến`, `Solution–Nghiệm`, `System–Hệ PT` |
| **2** | **Mission: Solve the System** | **4 cánh cửa kho báu** (mỗi 2 câu đúng kích hoạt hiệu ứng mở khóa 1 cánh cửa) | 8 câu gốc + trạng thái mở khóa cửa 1→4 + thông điệp `MISSION COMPLETED!` |
| **3** | **Math in Real Life** | Thẻ tình huống đời sống (siêu thị, bút/vở, đơn vị `VND`) + bản dịch tiếng Việt từng câu | 8 câu gốc + icon SVG siêu thị, vở, bút |
| **4** | **Equation Puzzle Challenge** | Trắc nghiệm kết hợp **sắp xếp bước giải (Câu 2)** và **chỉ ra lỗi sai trong dòng biến đổi (Câu 4)** | 8 câu gốc + mảnh ghép bước giải tương tác |
| **5** | **True or False?** | 2 nút lớn **TRUE** (hiệu ứng đèn xanh `--status-success`) và **FALSE** (đèn đỏ `--status-error`) | 8 nhận định gốc + hộp giải thích quy tắc đổi dấu khi nhân số âm |
| **6** | **Number Line Race** | **Component SVG Trục Số động** vẽ rõ vòng tròn rỗng (`open circle`) / vòng tròn đặc (`closed circle`) & tia trái/phải sau mỗi câu | 8 câu gốc + thông số vẽ trục số `{ endpoint, inclusive, direction }` |
| **7** | **Square Root Memory** | **Giai đoạn 1:** Lật 8 thẻ tìm 4 cặp (`25–5`, `49–7`, `64–8`, `81–9`, +10đ/cặp) → **Giai đoạn 2:** Trắc nghiệm | 4 cặp thẻ lật + 8 câu trắc nghiệm gốc |
| **8** | **Radical Treasure Hunt** | **Bản đồ kho báu SVG 8 trạm**: trả lời đúng nhân vật tiến thêm 1 trạm đến rương kho báu | 8 câu gốc + danh hiệu `RADICAL MASTER` |
| **9** | **Simplify It!** | Hoạt động **kéo thả / bấm phân loại** biểu thức vào 2 nhóm (*Đã rút gọn* vs *Chưa rút gọn*) + 8 câu tìm lỗi/rút gọn | 8 câu gốc + bộ thẻ kéo thả (`\sqrt{50}`, `5\sqrt{2}`, `\sqrt{12}`, `2\sqrt{3}`...) |
| **10** | **Cube Root Challenge** | **Vòng quay SVG 8 ô** có hiệu ứng xoay mượt, **xóa ô đã quay khỏi danh sách** (cam kết không bao giờ lặp câu) + hình khối lập phương SVG | 8 câu gốc + thuật toán permutation không lặp |
| **11** | **Trigonometry Wheel** | **Vòng quay 4 chủ đề** (*Vocabulary, Identify sides, Choose formula, Calculate*) + **SVG tam giác vuông tương tác** có góc $\alpha$, cạnh đối/kề/huyền + ghép nhãn cạnh | 8 câu gốc + hình SVG tam giác vuông chú thích động |
| **12** | **The Geometry Explorer** | **SVG bối cảnh thực tế** (thang dựa tường 5m/3m, cây đổ bóng 6m góc 45°, tòa nhà 10m góc 45°) hiển thị đúng góc & kích thước + công thức tính | 8 thử thách gốc + 4 cảnh minh họa SVG tỉ lệ chính xác |

### 4.3. Hài Hòa Màu Sắc 12 Game Với Triết Lý "Calm Minimalist EdTech"
- File `.docx` trò chơi gốc đề xuất màu xanh dương, tím, vàng nhạt và trắng. Để tuân thủ tuyệt đối nguyên tắc giao diện **Calm Minimalist EdTech** (không gradient tím/neon lòe loẹt):
  - **Màu chủ đạo game:** Xanh dương học thuật `--color-primary` (`#2563EB`) và nền trắng `--bg-surface` (`#FFFFFF`).
  - **Màu nhấn điểm số / sao / kho báu:** Vàng ấm dịu từ `--status-warning` (`#FFFBEB` nền / `#FDE68A` viền / `#92400E` chữ).
  - **Màu huy hiệu hoàn thành / tiến độ game:** Xanh ngọc trầm `--color-accent-teal` (`#0D9488`).
  - Các hình minh họa SVG (trục số, khối lập phương, tam giác vuông, bản đồ kho báu) dùng nét mảnh tinh gọn (`strokeWidth: 1.75`) trên nền `--bg-surface-subtle` (`#F1F5F9`).
