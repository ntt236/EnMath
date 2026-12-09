# Bộ Tài Liệu Kế Hoạch Dự Án — Web Học Toán 9 Bằng Tiếng Anh (THCS Nguyễn Phú Hường)

Bộ kế hoạch được xây dựng dựa trên kiểm kê thực tế toàn bộ học liệu tại `C:\Users\Admin\Downloads\gửi Triều\gửi Triều` (4 Chương, 12 Bài học, 16 tiểu mục, 72 từ vựng kèm IPA, 12 trò chơi tương tác và 19 tệp hình ảnh).

## Danh Mục Tài Liệu Kế Hoạch

1. **[01-PROJECT-ARCHITECTURE-PLAN.md](./01-PROJECT-ARCHITECTURE-PLAN.md)**  
   Kiến trúc tổng thể (Next.js App Router + Supabase + Vision AI), Tech Stack chuẩn hóa, phân quyền kép (Học sinh chọn Lớp + Tên có sẵn + PIN 4 số vs Giáo viên Supabase Auth), cơ chế chống gian lận 2 lượt làm bài và cấu trúc thư mục dự án.
2. **[02-SUPABASE-SCHEMA-PLAN.md](./02-SUPABASE-SCHEMA-PLAN.md)**  
   Sơ đồ ERD (Mermaid), mã SQL DDL đầy đủ cho **14 bảng PostgreSQL**, chính sách bảo mật **Row Level Security (RLS)**, cấu hình **Storage Buckets** (`lesson-assets` & `student-submissions` Private Signed URL), hàm RPC `verify_student_pin` chống dò PIN và View thống kê cho Giáo viên.
3. **[03-CURRICULUM-CONTENT-AND-GAMES-PLAN.md](./03-CURRICULUM-CONTENT-AND-GAMES-PLAN.md)**  
   Bản đồ chi tiết 4 Chương – 12 Bài – 16 Tiểu mục, pipeline bóc tách tự động 12 file `.docx` sang JSON/KaTeX/Supabase, thiết kế Flashcard 3D + IPA + phát âm TTS (UK/US, nghe chậm), cấu trúc 4 dạng bài tập I–IV và kiến trúc 8 module cho 12 Mini-Games.
4. **[04-AI-GRADING-AND-TEACHER-ANALYTICS-PLAN.md](./04-AI-GRADING-AND-TEACHER-ANALYTICS-PLAN.md)**  
   Quy trình **AI Vision chấm ảnh bài tự luận Phần IV** (hỗ trợ tiếng Anh & tiếng Việt, không lộ đáp án ở Lần 1, có Teacher Override), thiết kế **Dashboard Giáo viên** (`@tanstack/react-table`, Import CSV lớp + PIN, Drawer xem ảnh) và tính năng **AI Đánh giá học sinh**.
5. **[05-UI-UX-DESIGN-SYSTEM-AND-ROADMAP.md](./05-UI-UX-DESIGN-SYSTEM-AND-ROADMAP.md)**  
   Toàn bộ **Design Tokens & CSS Variables** chuẩn *Calm Minimalist EdTech* sẵn sàng dán vào `globals.css` & `tailwind.config.ts`, đặc tả từng màn hình theo phong cách *ForumFlash / Notion* và lộ trình triển khai 7 Phase kèm checklist kiểm thử trước khi deploy.
