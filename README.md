# Math9 English — Nền Tảng Học Toán 9 Song Ngữ

Ứng dụng web học Toán lớp 9 bằng tiếng Anh (song ngữ Anh – Việt) dành cho **Trường THCS Nguyễn Phú Hường**, bám sát chương trình *Kết nối tri thức với cuộc sống*.

## Tính năng chính

### Cổng Học sinh
- **Đăng nhập nhanh theo lớp:** Chọn lớp và họ tên trực tiếp từ danh sách lớp của giáo viên (không cần tạo tài khoản riêng).
- **Không gian học 4 phần theo từng bài:**
  - **Từ vựng IPA:** Flashcard song ngữ, phiên âm chuẩn Unicode (`Noto Sans`), phát âm giọng UK / US ở tốc độ `1.0x` và chậm `0.5x`.
  - **Lý thuyết song ngữ:** Trình bày công thức Toán bằng `KaTeX`, ví dụ minh họa và mẫu câu tiếng Anh toán học.
  - **Bài tập 2 lượt làm:** 4 dạng bài (Trắc nghiệm, Đúng/Sai, Trả lời ngắn chuẩn hóa tự động, Tự luận chụp ảnh trực tiếp từ camera điện thoại chấm bằng AI Vision). Lượt 1 chỉ báo Đúng/Sai để học sinh tự sửa ở Lượt 2; mở đáp án và lời giải chính thức sau khi hoàn thành 2 lượt.
  - **12 Trò chơi tương tác:** Mỗi bài học có 1 mini-game củng cố kiến thức và huy hiệu riêng.

### Cổng Giáo viên
- **Thống kê học tập & Đánh giá AI (`/teacher`):** Tab chuyển lớp trực tiếp, bộ lọc trạng thái, tách bạch chế độ xem theo từng bài và tổng hợp cả khóa, phân trang tối ưu cho nhiều lớp, xuất bảng điểm `.csv` và tạo báo cáo đánh giá sư phạm bằng AI.
- **Quản lý bài nộp ảnh & Chấm lại (`/teacher/submissions`):** Xem tập trung ảnh bài tự luận (phóng to, xoay ảnh, toàn màn hình), đối chiếu kết quả AI Vision và chấm lại điểm kèm lời phê hiển thị trực tiếp cho học sinh.
- **Quản lý lớp học & Import CSV (`/teacher/classes`):** Tạo/xóa lớp học, nhập hàng loạt danh sách học sinh từ file `.csv` hoặc dán trực tiếp từ Excel.
- **Quản lý tài liệu & Bài học (`/teacher/curriculum`):** Thêm chương, bài học, từ vựng, câu hỏi hoặc nhập tự động từ tệp Word (`.docx`).

## Công nghệ sử dụng

- **Frontend / Fullstack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, KaTeX, TanStack Table
- **Database & Storage:** Supabase (PostgreSQL, Auth, Private Storage + Signed URLs, Row Level Security)
- **AI Gateway:** Google Gemini (hỗ trợ xoay vòng nhiều API key, hàng đợi giới hạn đồng thời và fallback model tự động)
- **Triển khai:** Vercel (`sin1` — Singapore)

## Cài đặt & chạy cục bộ

```bash
npm install
cp .env.local.example .env.local
# Điền các biến môi trường Supabase và Gemini API vào .env.local
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

## Lệnh hữu ích

```bash
npm run dev          # Chạy môi trường phát triển
npm run typecheck    # Kiểm tra kiểu TypeScript
npm run build        # Build bản production
npm run start        # Chạy bản production
```

## Triển khai lên Vercel

1. Import repository vào [Vercel](https://vercel.com/new) (tự động nhận cấu hình khu vực `sin1` và `maxDuration` trong `vercel.json`).
2. Thêm các biến môi trường theo mẫu trong `.env.local.example` tại mục **Settings → Environment Variables**.
3. Chọn **Deploy**.
