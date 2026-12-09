# 02. Kế Hoạch Thiết Kế Cơ Sở Dữ Liệu Supabase (Supabase Schema Plan)

> **Hệ quản trị:** PostgreSQL 15+ trên Supabase  
> **Mục tiêu:** Lưu trữ trọn vẹn 4 Chương – 12 Bài học (16 tiểu mục), 72 từ vựng kèm IPA, 4 dạng bài tập (kèm cấu trúc 4 ý `a, b, c, d` cho Đúng/Sai và ảnh nộp tự luận), quản lý lớp học + mã PIN 4 số không cần email, lưu vết 2 lần làm bài chống gian lận, chấm điểm AI và báo cáo đánh giá học sinh cho giáo viên.

---

## 1. Sơ Đồ Quan Hệ Thực Thể (ERD)

```mermaid
erDiagram
    teachers ||--o{ classes : manages
    classes ||--o{ students : contains

    chapters ||--o{ lessons : contains
    lessons ||--o{ lesson_units : splits_into
    lesson_units ||--o{ vocabulary_items : has
    lesson_units ||--o{ exercise_questions : has
    lessons ||--|| lesson_games : has_game

    students ||--o{ student_vocab_progress : tracks
    vocabulary_items ||--o{ student_vocab_progress : learned_by

    students ||--o{ exercise_sessions : starts
    lesson_units ||--o{ exercise_sessions : tested_in
    exercise_sessions ||--o{ exercise_attempts : has_max_2
    exercise_attempts ||--o{ attempt_answers : records
    exercise_questions ||--o{ attempt_answers : answered_in

    students ||--o{ game_sessions : plays
    lesson_games ||--o{ game_sessions : played_in

    students ||--o{ ai_student_evaluations : evaluated_by
    teachers ||--o{ ai_student_evaluations : requests
```

---

## 2. Tổng Quan 14 Bảng Trong Hệ Thống

| Nhóm | Tên bảng | Chức năng chính |
| :--- | :--- | :--- |
| **Người dùng & Lớp học** | `teachers` | Hồ sơ giáo viên liên kết 1-1 với `auth.users` của Supabase Auth. |
| | `classes` | Danh sách lớp học (vd: `9A1`, `9A2`, niên khóa `2025-2026`). |
| | `students` | Danh sách học sinh do giáo viên nhập sẵn + `pin_hash` (bcrypt 4 số) + bộ đếm chống dò PIN. |
| **Nội dung Chương trình** | `chapters` | 4 Chương Toán 9 song ngữ + ảnh logo chương. |
| | `lessons` | 12 Bài học song ngữ + ảnh logo bài học. |
| | `lesson_units` | 16 Tiểu mục học tập (Bài 4, 6, 11, 12 có 2 tiểu mục; các bài khác có 1) chứa Mục tiêu, Lý thuyết, Ví dụ mẫu. |
| | `vocabulary_items` | Thuật ngữ tiếng Anh, phiên âm IPA (Anh–Anh), nghĩa tiếng Việt, ví dụ KaTeX, ảnh minh họa. |
| | `exercise_questions` | Câu hỏi thuộc 4 dạng (`mcq`, `true_false`, `short_answer`, `written`) kèm đáp án chuẩn & rubric chấm tự luận. |
| | `lesson_games` | Cấu hình & dữ liệu 8 câu hỏi cho 12 trò chơi tương tác. |
| **Học tập & Làm bài** | `student_vocab_progress` | Lưu trạng thái thẻ Flashcard của từng học sinh (`mastered` / `needs_review`). |
| | `exercise_sessions` | Phiên làm bài tổng của 1 học sinh trên 1 tiểu mục (theo dõi `attempts_used` 0→1→2, `is_locked`, điểm cuối, tổng thời gian). |
| | `exercise_attempts` | Chi tiết từng lượt nộp (`attempt_number` chỉ nhận `1` hoặc `2`, thời gian bắt đầu/kết thúc, điểm từng phần I–IV). |
| | `attempt_answers` | Câu trả lời chi tiết của từng câu hỏi trong lượt nộp (bao gồm đường dẫn ảnh bài tự luận, điểm AI, nhận xét AI, và điểm giáo viên chấm lại). |
| | `game_sessions` | Lịch sử chơi mini-game, điểm số, số câu đúng, huy hiệu đạt được. |
| **Đánh giá AI** | `ai_student_evaluations` | Báo cáo phân tích sư phạm do AI tạo cho từng học sinh (hoặc cả lớp) kèm điểm mạnh/yếu & gợi ý ôn tập. |

---

## 3. Mã SQL DDL Hoàn Chỉnh (`supabase/migrations/0001_initial_schema.sql`)

```sql
-- Bật extension cần thiết
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. ENUMS
-- ============================================================================
CREATE TYPE user_role AS ENUM ('teacher', 'admin');
CREATE TYPE question_type AS ENUM ('mcq', 'true_false', 'short_answer', 'written');
CREATE TYPE vocab_status AS ENUM ('unseen', 'needs_review', 'mastered');
CREATE TYPE grading_status AS ENUM ('auto_graded', 'ai_pending', 'ai_graded', 'ai_failed', 'teacher_overridden');
CREATE TYPE game_mechanic_type AS ENUM (
  'equation_detective',
  'door_mission',
  'real_life_quiz',
  'step_puzzle',
  'true_false_light',
  'number_line_race',
  'memory_flip',
  'treasure_hunt',
  'drag_classify',
  'spin_wheel_cube',
  'spin_wheel_trig',
  'geometry_explorer'
);

-- ============================================================================
-- 2. NHÓM GIÁO VIÊN, LỚP HỌC & HỌC SINH (KHÔNG CẦN EMAIL HỌC SINH)
-- ============================================================================
CREATE TABLE public.teachers (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  school_name TEXT NOT NULL DEFAULT 'THCS Nguyễn Phú Hường',
  role user_role NOT NULL DEFAULT 'teacher',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,                      -- VD: "9A1", "9A2"
  academic_year TEXT NOT NULL DEFAULT '2025-2026',
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (teacher_id, name, academic_year)
);

CREATE TABLE public.students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  student_code TEXT,                       -- Mã HS trong sổ điểm (tùy chọn)
  full_name TEXT NOT NULL,                 -- Hiển thị trong Dropdown (khóa gõ tay)
  pin_hash TEXT NOT NULL,                  -- crypt('1508', gen_salt('bf', 10))
  pin_hint TEXT,                           -- Gợi ý nhỏ cho GV nhớ quy ước (không lộ PIN)
  is_active BOOLEAN NOT NULL DEFAULT true,
  failed_pin_attempts INT NOT NULL DEFAULT 0,
  pin_locked_until TIMESTAMPTZ,
  session_version INT NOT NULL DEFAULT 1,  -- Tăng lên khi GV đổi PIN để đá phiên cũ
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (class_id, full_name)
);

CREATE INDEX idx_students_class_active ON public.students(class_id, is_active);

-- ============================================================================
-- 3. NHÓM NỘI DUNG CHƯƠNG TRÌNH (4 CHƯƠNG - 12 BÀI - 16 TIỂU MỤC)
-- ============================================================================
CREATE TABLE public.chapters (
  id SERIAL PRIMARY KEY,
  chapter_number INT NOT NULL UNIQUE CHECK (chapter_number BETWEEN 1 AND 4),
  slug TEXT NOT NULL UNIQUE,
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  description_vi TEXT,
  cover_image_url TEXT,                    -- Storage URL: Logo_Mau_Moi_Chuong_X_Toan_9.png
  order_index INT NOT NULL
);

CREATE TABLE public.lessons (
  id SERIAL PRIMARY KEY,
  chapter_id INT NOT NULL REFERENCES public.chapters(id) ON DELETE CASCADE,
  lesson_number INT NOT NULL UNIQUE CHECK (lesson_number BETWEEN 1 AND 12),
  slug TEXT NOT NULL UNIQUE,               -- VD: "lesson-1-linear-equations-two-variables"
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  cover_image_url TEXT,                    -- Storage URL: Logo_Mau_Moi_Bai_XX_Toan_9.png
  order_index INT NOT NULL
);

CREATE INDEX idx_lessons_chapter ON public.lessons(chapter_id, order_index);

-- Tiểu mục bên trong bài học (Bài 4, 6, 11, 12 có 2 unit; các bài còn lại có 1 unit)
CREATE TABLE public.lesson_units (
  id SERIAL PRIMARY KEY,
  lesson_id INT NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  unit_order INT NOT NULL DEFAULT 1,       -- 1 hoặc 2
  title_en TEXT NOT NULL,
  title_vi TEXT NOT NULL,
  math_objective_vi TEXT NOT NULL,         -- Mục tiêu Toán
  english_objective_vi TEXT NOT NULL,      -- Mục tiêu tiếng Anh
  -- Cấu trúc JSONB lưu Lý thuyết song ngữ + Lưu ý + Bảng (vd bảng lượng giác) + Ảnh hình vẽ
  theory_content JSONB NOT NULL DEFAULT '{}'::jsonb,
  /* Mẫu theory_content:
    {
      "key_ideas_en": "...",
      "key_ideas_vi": "...",
      "note_vi": "...",
      "tables": [{ "headers": [...], "rows": [[...]] }],
      "images": [{ "url": "...", "caption_vi": "...", "caption_en": "..." }],
      "worked_example": {
        "prompt_en": "...",
        "prompt_vi": "...",
        "solution_vi": "...",
        "sentence_frame_en": "..."
      }
    }
  */
  max_score NUMERIC(5,2) NOT NULL DEFAULT 10.00,
  UNIQUE (lesson_id, unit_order)
);

CREATE TABLE public.vocabulary_items (
  id SERIAL PRIMARY KEY,
  unit_id INT NOT NULL REFERENCES public.lesson_units(id) ON DELETE CASCADE,
  term_en TEXT NOT NULL,                   -- VD: "ordered pair"
  ipa_uk TEXT NOT NULL,                    -- VD: "/ˈɔːdəd peə/" (từ file docx)
  ipa_us TEXT,                             -- Tùy chọn bổ sung
  meaning_vi TEXT NOT NULL,                -- VD: "cặp số có thứ tự"
  example_math_latex TEXT,                 -- VD: "$(2, 1)$ satisfies $x + y = 3$"
  example_vi TEXT,
  illustration_url TEXT,                   -- Ảnh minh họa từ Storage
  audio_url TEXT,                          -- Cache MP3 tùy chọn nếu không dùng Web Speech API
  order_index INT NOT NULL DEFAULT 1
);

CREATE INDEX idx_vocab_unit ON public.vocabulary_items(unit_id, order_index);

-- Câu hỏi bài tập thuộc 4 phần (I. MCQ, II. True/False 4 ý, III. Short Answer, IV. Written)
CREATE TABLE public.exercise_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  unit_id INT NOT NULL REFERENCES public.lesson_units(id) ON DELETE CASCADE,
  part_number INT NOT NULL CHECK (part_number BETWEEN 1 AND 4),
  question_number INT NOT NULL,            -- Số thứ tự câu theo đề (1, 2, 3...)
  question_type question_type NOT NULL,
  prompt_en TEXT NOT NULL,                 -- Đề tiếng Anh (hỗ trợ LaTeX $...$)
  prompt_vi TEXT NOT NULL,                 -- Đề tiếng Việt
  image_url TEXT,                          -- Hình vẽ đính kèm (nếu có, vd Bài 11, 12)
  points NUMERIC(4,2) NOT NULL DEFAULT 1.00,

  -- Dữ liệu câu hỏi hiển thị cho học sinh (KHÔNG chứa đáp án!)
  -- • mcq:          { "options": [{"key":"A","text":"..."}, ...] }
  -- • true_false:   { "sub_items": [{"key":"a","text_en":"...","text_vi":"..."}, ...] }
  -- • short_answer: { "input_placeholder": "...", "unit_suffix": "°" }
  -- • written:      { "require_english_sentence": true, "allow_max_images": 3 }
  question_payload JSONB NOT NULL DEFAULT '{}'::jsonb,

  -- Đáp án chuẩn & lời giải (CHỈ ĐỌC BỞI SERVER, tuyệt đối ẩn khi attempts_used < 2)
  -- • mcq:          { "correct_key": "C" }
  -- • true_false:   { "sub_answers": {"a": true, "b": false, "c": true, "d": false} }
  -- • short_answer: { "accepted_answers": ["4", "y=4"], "numeric_value": 4, "tolerance": 0.01 }
  -- • written:      { "reference_solution_vi": "...", "sample_english_sentence": "...", "rubric_steps": [...] }
  answer_key JSONB NOT NULL,
  explanation_vi TEXT NOT NULL,            -- Lời giải chi tiết hiện sau 2 lần làm

  UNIQUE (unit_id, part_number, question_number)
);

CREATE INDEX idx_questions_unit_part ON public.exercise_questions(unit_id, part_number, question_number);

-- 12 Mini-games tương ứng 12 bài học
CREATE TABLE public.lesson_games (
  id SERIAL PRIMARY KEY,
  lesson_id INT NOT NULL UNIQUE REFERENCES public.lessons(id) ON DELETE CASCADE,
  title_en TEXT NOT NULL,                  -- VD: "EQUATION DETECTIVE"
  title_vi TEXT NOT NULL,                  -- VD: "Thám Tử Phương Trình"
  mechanic game_mechanic_type NOT NULL,
  badge_name TEXT NOT NULL,                -- VD: "EQUATION DETECTIVE", "RADICAL MASTER"
  instructions_vi TEXT NOT NULL,
  points_per_question INT NOT NULL DEFAULT 10,
  -- Toàn bộ 8 câu hỏi, từ vựng kèm nghĩa, cấu hình cặp thẻ/vòng quay/hình vẽ SVG
  game_config JSONB NOT NULL
);

-- ============================================================================
-- 4. NHÓM TIẾN ĐỘ HỌC TẬP, LÀM BÀI 2 LẦN & CHẤM ĐIỂM
-- ============================================================================
CREATE TABLE public.student_vocab_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  vocab_id INT NOT NULL REFERENCES public.vocabulary_items(id) ON DELETE CASCADE,
  status vocab_status NOT NULL DEFAULT 'unseen',
  review_count INT NOT NULL DEFAULT 0,
  last_reviewed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, vocab_id)
);

CREATE INDEX idx_vocab_progress_student ON public.student_vocab_progress(student_id);

-- Phiên làm bài tổng của 1 học sinh cho 1 tiểu mục (ràng buộc tối đa 2 lần)
CREATE TABLE public.exercise_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  unit_id INT NOT NULL REFERENCES public.lesson_units(id) ON DELETE CASCADE,
  attempts_used INT NOT NULL DEFAULT 0 CHECK (attempts_used BETWEEN 0 AND 2),
  is_locked BOOLEAN NOT NULL DEFAULT false, -- true ngay khi hoàn tất lần 2 (hoặc đạt tuyệt đối 100% lần 1)
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  total_duration_seconds INT NOT NULL DEFAULT 0, -- Tổng thời gian thực tế làm bài (giây)
  attempt_1_score NUMERIC(5,2),
  attempt_2_score NUMERIC(5,2),
  final_score NUMERIC(5,2),
  max_score NUMERIC(5,2) NOT NULL DEFAULT 10.00,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (student_id, unit_id)
);

CREATE INDEX idx_sessions_student ON public.exercise_sessions(student_id);
CREATE INDEX idx_sessions_unit ON public.exercise_sessions(unit_id);

-- Chi tiết từng lượt làm bài (Lần 1 hoặc Lần 2)
CREATE TABLE public.exercise_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id UUID NOT NULL REFERENCES public.exercise_sessions(id) ON DELETE CASCADE,
  attempt_number INT NOT NULL CHECK (attempt_number IN (1, 2)),
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  submitted_at TIMESTAMPTZ,
  duration_seconds INT NOT NULL DEFAULT 0,
  score_mcq NUMERIC(5,2) NOT NULL DEFAULT 0,
  score_true_false NUMERIC(5,2) NOT NULL DEFAULT 0,
  score_short_answer NUMERIC(5,2) NOT NULL DEFAULT 0,
  score_written NUMERIC(5,2) NOT NULL DEFAULT 0,
  total_score NUMERIC(5,2) NOT NULL DEFAULT 0,
  UNIQUE (session_id, attempt_number)
);

-- Câu trả lời chi tiết cho từng câu trong mỗi lượt nộp
CREATE TABLE public.attempt_answers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  attempt_id UUID NOT NULL REFERENCES public.exercise_attempts(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.exercise_questions(id) ON DELETE CASCADE,

  -- Dữ liệu học sinh nộp:
  -- • mcq:          { "selected_key": "C" }
  -- • true_false:   { "sub_answers": {"a": true, "b": false, "c": true, "d": false} }
  -- • short_answer: { "raw_text": "67°", "normalized": "67" }
  -- • written:      { "image_paths": ["classId/studentId/unitId/att1_q7.webp"], "student_note": "..." }
  submitted_payload JSONB NOT NULL,

  -- Kết quả chấm:
  is_correct BOOLEAN,                      -- true nếu đạt tối đa điểm câu đó
  sub_results JSONB,                       -- VD True/False: {"a": true, "b": false, "c": true, "d": true}
  score_awarded NUMERIC(4,2) NOT NULL DEFAULT 0,
  max_points NUMERIC(4,2) NOT NULL DEFAULT 1.00,
  locked_from_attempt_1 BOOLEAN NOT NULL DEFAULT false, -- true nếu kế thừa câu đã làm đúng từ Lần 1

  -- Dành riêng cho Phần IV Tự luận (AI Vision + Teacher Override)
  grading_status grading_status NOT NULL DEFAULT 'auto_graded',
  ai_feedback_vi TEXT,                     -- Nhận xét từng bước từ AI Vision
  ai_grading_details JSONB,                -- { "detected_language": "vi|en|mixed", "transcribed_work": "...", "step_scores": [...], "confidence": 0.92 }
  teacher_override_score NUMERIC(4,2),
  teacher_comment TEXT,
  teacher_reviewed_at TIMESTAMPTZ,

  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (attempt_id, question_id)
);

CREATE INDEX idx_answers_attempt ON public.attempt_answers(attempt_id);
CREATE INDEX idx_answers_written_review ON public.attempt_answers(grading_status) WHERE grading_status IN ('ai_graded', 'ai_failed', 'ai_pending');

-- Lịch sử chơi Mini-Game
CREATE TABLE public.game_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.students(id) ON DELETE CASCADE,
  game_id INT NOT NULL REFERENCES public.lesson_games(id) ON DELETE CASCADE,
  score INT NOT NULL DEFAULT 0,
  max_score INT NOT NULL DEFAULT 80,
  correct_count INT NOT NULL DEFAULT 0,
  total_questions INT NOT NULL DEFAULT 8,
  duration_seconds INT NOT NULL DEFAULT 0,
  badge_earned BOOLEAN NOT NULL DEFAULT false,
  played_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_game_sessions_student_game ON public.game_sessions(student_id, game_id);

-- ============================================================================
-- 5. BÁO CÁO AI ĐÁNH GIÁ HỌC SINH (PHÍA GIÁO VIÊN)
-- ============================================================================
CREATE TABLE public.ai_student_evaluations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID NOT NULL REFERENCES public.teachers(id) ON DELETE CASCADE,
  student_id UUID REFERENCES public.students(id) ON DELETE CASCADE, -- NULL nếu là báo cáo tổng quan cả lớp
  class_id UUID NOT NULL REFERENCES public.classes(id) ON DELETE CASCADE,
  scope TEXT NOT NULL DEFAULT 'overall',   -- 'overall' | 'chapter_1' | ... | 'lesson_12'
  summary_vi TEXT NOT NULL,                -- Nhận xét tổng quan sư phạm
  strengths JSONB NOT NULL DEFAULT '[]'::jsonb,
  weaknesses JSONB NOT NULL DEFAULT '[]'::jsonb,
  english_math_vocab_gap JSONB NOT NULL DEFAULT '[]'::jsonb,
  action_plan JSONB NOT NULL DEFAULT '[]'::jsonb,
  metrics_snapshot JSONB NOT NULL,         -- Ảnh chụp số liệu (điểm TB, thời gian TB, tỷ lệ cải thiện Lần 1->2)
  model_used TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ai_eval_student ON public.ai_student_evaluations(student_id, created_at DESC);
CREATE INDEX idx_ai_eval_class ON public.ai_student_evaluations(class_id, created_at DESC);
```

---

## 4. Chính Sách Bảo Mật Row Level Security (`0002_rls_policies.sql`)

**Nguyên tắc cốt lõi:**
- **Học sinh không đăng nhập Supabase Auth** mà đi qua **Next.js API Route Handlers** đã xác thực bằng `HttpOnly Signed JWT` và truy vấn database bằng `SUPABASE_SERVICE_ROLE_KEY` ở phía server. Do đó, vai trò `anon` **KHÔNG có quyền đọc trực tiếp** `students.pin_hash`, `exercise_questions.answer_key`, `attempt_answers`, hay `ai_student_evaluations`.
- **Giáo viên đăng nhập Supabase Auth** (`authenticated`) chỉ được phép đọc/ghi dữ liệu thuộc **các lớp do chính mình phụ trách** (`classes.teacher_id = auth.uid()`).

```sql
-- Bật RLS cho toàn bộ 14 bảng
ALTER TABLE public.teachers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocabulary_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lesson_games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_vocab_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.exercise_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attempt_answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_student_evaluations ENABLE ROW LEVEL SECURITY;

-- 1. Nội dung chương trình công khai (chỉ đọc metadata & từ vựng; RIÊNG exercise_questions KHÔNG mở cho anon để chống lộ answer_key!)
CREATE POLICY "Public read chapters" ON public.chapters FOR SELECT USING (true);
CREATE POLICY "Public read lessons" ON public.lessons FOR SELECT USING (true);
CREATE POLICY "Public read lesson_units" ON public.lesson_units FOR SELECT USING (true);
CREATE POLICY "Public read vocabulary" ON public.vocabulary_items FOR SELECT USING (true);

-- 2. Giáo viên quản lý hồ sơ, lớp và học sinh của chính mình
CREATE POLICY "Teacher read own profile" ON public.teachers
  FOR SELECT TO authenticated USING (id = auth.uid());

CREATE POLICY "Teacher manage own classes" ON public.classes
  FOR ALL TO authenticated USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());

CREATE POLICY "Teacher manage own students" ON public.students
  FOR ALL TO authenticated
  USING (class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid()))
  WITH CHECK (class_id IN (SELECT id FROM public.classes WHERE teacher_id = auth.uid()));

-- 3. Giáo viên xem toàn bộ câu hỏi, bài làm, tiến độ & đánh giá AI của học sinh lớp mình
CREATE POLICY "Teacher read questions" ON public.exercise_questions
  FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.teachers WHERE id = auth.uid()));

CREATE POLICY "Teacher read class sessions" ON public.exercise_sessions
  FOR SELECT TO authenticated
  USING (student_id IN (
    SELECT s.id FROM public.students s
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

CREATE POLICY "Teacher read class attempts" ON public.exercise_attempts
  FOR SELECT TO authenticated
  USING (session_id IN (
    SELECT es.id FROM public.exercise_sessions es
    JOIN public.students s ON s.id = es.student_id
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

CREATE POLICY "Teacher read and override class answers" ON public.attempt_answers
  FOR ALL TO authenticated
  USING (attempt_id IN (
    SELECT ea.id FROM public.exercise_attempts ea
    JOIN public.exercise_sessions es ON es.id = ea.session_id
    JOIN public.students s ON s.id = es.student_id
    JOIN public.classes c ON c.id = s.class_id
    WHERE c.teacher_id = auth.uid()
  ));

CREATE POLICY "Teacher manage own AI evaluations" ON public.ai_student_evaluations
  FOR ALL TO authenticated
  USING (teacher_id = auth.uid()) WITH CHECK (teacher_id = auth.uid());
```

---

## 5. Supabase Storage Buckets & Quy Ước Đường Dẫn

| Bucket Name | Quyền truy cập | Dung lượng tối đa / MIME | Quy ước lưu trữ |
| :--- | :--- | :--- | :--- |
| **`lesson-assets`** | **Public Read** (Admin/Service upload) | 5MB · `image/png`, `image/jpeg`, `image/webp`, `audio/mpeg` | • `logos/school-logo.jpg`<br>• `chapters/chapter-{1..4}.png`<br>• `lessons/lesson-{01..12}.png`<br>• `diagrams/lesson-11-trig.png`, `diagrams/lesson-12-trig.png` |
| **`student-submissions`** | **Private** (Chỉ truy cập qua Signed URL hết hạn sau 15 phút) | 3MB · `image/jpeg`, `image/png`, `image/webp` | • `{class_id}/{student_id}/unit-{unit_id}/attempt-{1\|2}_q-{question_number}_{timestamp}.webp` |

**Cơ chế upload ảnh an toàn cho học sinh (không cần Supabase Auth):**
1. Client nén ảnh chụp bài tự luận xuống định dạng `.webp` (< 600KB) bằng `browser-image-compression`.
2. Client gọi `POST /api/student/exercises/upload-written` kèm `unitId`, `questionId`, `attemptNumber`.
3. Server kiểm tra JWT học sinh và kiểm tra `attempts_used < 2`, sau đó gọi `supabaseAdmin.storage.from('student-submissions').createSignedUploadUrl(path)`.
4. Client tải ảnh trực tiếp lên Supabase Storage bằng Signed Upload URL (không tốn băng thông serverless function của Vercel).
5. Khi Giáo viên mở **Drawer xem ảnh bài tự luận**, server tạo `createSignedUrl(path, 900)` để hiển thị an toàn.

---

## 6. Các Hàm RPC & View Phục Vụ Xác Thực & Thống Kê (`0003_rpc_functions.sql`)

### 6.1. RPC Xác Thực Mã PIN 4 Số Chống Brute-Force
```sql
CREATE OR REPLACE FUNCTION public.verify_student_pin(
  p_student_id UUID,
  p_pin TEXT
)
RETURNS TABLE (
  ok BOOLEAN,
  error_code TEXT,
  student_id UUID,
  class_id UUID,
  full_name TEXT,
  class_name TEXT,
  session_version INT
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_student RECORD;
  v_class_name TEXT;
BEGIN
  SELECT s.*, c.name AS cname
  INTO v_student
  FROM public.students s
  JOIN public.classes c ON c.id = s.class_id
  WHERE s.id = p_student_id AND s.is_active = true AND c.is_active = true;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 'STUDENT_NOT_FOUND', NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::INT;
    RETURN;
  END IF;

  IF v_student.pin_locked_until IS NOT NULL AND v_student.pin_locked_until > now() THEN
    RETURN QUERY SELECT false, 'PIN_LOCKED', NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::INT;
    RETURN;
  END IF;

  IF v_student.pin_hash = crypt(p_pin, v_student.pin_hash) THEN
    UPDATE public.students
    SET failed_pin_attempts = 0,
        pin_locked_until = NULL,
        last_login_at = now()
    WHERE id = p_student_id;

    RETURN QUERY SELECT true, NULL::TEXT, v_student.id, v_student.class_id, v_student.full_name, v_student.cname, v_student.session_version;
  ELSE
    UPDATE public.students
    SET failed_pin_attempts = failed_pin_attempts + 1,
        pin_locked_until = CASE
          WHEN failed_pin_attempts + 1 >= 5 THEN now() + interval '10 minutes'
          ELSE NULL
        END
    WHERE id = p_student_id;

    RETURN QUERY SELECT false, 'INVALID_PIN', NULL::UUID, NULL::UUID, NULL::TEXT, NULL::TEXT, NULL::INT;
  END IF;
END;
$$;
```

### 6.2. View Tổng Hợp Thống Kê Cho Teacher Dashboard (`v_teacher_student_overview`)
```sql
CREATE OR REPLACE VIEW public.v_teacher_student_overview AS
SELECT
  s.id AS student_id,
  s.full_name,
  s.class_id,
  c.name AS class_name,
  c.teacher_id,
  COUNT(es.id) FILTER (WHERE es.attempts_used > 0) AS units_attempted,
  COUNT(es.id) FILTER (WHERE es.is_locked = true) AS units_completed,
  COALESCE(ROUND(AVG(es.final_score), 2), 0) AS avg_final_score,
  COALESCE(ROUND(AVG(es.attempt_1_score), 2), 0) AS avg_attempt_1_score,
  COALESCE(ROUND(AVG(es.attempt_2_score - es.attempt_1_score) FILTER (WHERE es.attempt_2_score IS NOT NULL), 2), 0) AS avg_score_improvement,
  COALESCE(SUM(es.total_duration_seconds), 0) AS total_study_seconds,
  COALESCE(ROUND(SUM(es.total_duration_seconds) / 60.0, 1), 0) AS total_study_minutes,
  (SELECT COUNT(*) FROM public.student_vocab_progress vp WHERE vp.student_id = s.id AND vp.status = 'mastered') AS vocab_mastered_count,
  (SELECT COUNT(*) FROM public.game_sessions gs WHERE gs.student_id = s.id AND gs.badge_earned = true) AS badges_earned_count,
  s.last_login_at
FROM public.students s
JOIN public.classes c ON c.id = s.class_id
LEFT JOIN public.exercise_sessions es ON es.student_id = s.id
WHERE s.is_active = true
GROUP BY s.id, s.full_name, s.class_id, c.name, c.teacher_id, s.last_login_at;
```

---

## 7. Chỉ Mục Tối Ưu & Chi Phí Vận Hành Supabase Free Tier

- Quy mô lớp THCS (ví dụ 5–10 lớp × 45 học sinh ≈ 450 học sinh × 16 tiểu mục × 2 lượt = ~14.400 dòng `exercise_attempts`): dung lượng DB dưới **50MB** (Free Tier Supabase cho 500MB).
- Ảnh bài tự luận sau khi nén WebP (~400KB/ảnh): 1GB Storage Free Tier chứa được ~2.500 ảnh. Có thể bổ sung chính sách tự động dọn ảnh cũ của niên khóa trước hoặc nâng cấp gói Pro (100GB) khi mở rộng toàn trường.
- Toàn bộ chỉ mục (`idx_students_class_active`, `idx_sessions_student`, `idx_answers_attempt`, `idx_answers_written_review`) đảm bảo bảng thống kê giáo viên tải dưới **120ms**.
