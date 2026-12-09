export interface ExerciseQuestionClient {
  id: string;
  part_number: 1 | 2 | 3 | 4;
  question_number: number;
  question_type: "mcq" | "true_false" | "short_answer" | "written";
  prompt_en: string;
  prompt_vi: string;
  image_url: string | null;
  points: number;
  question_payload: {
    options?: Array<{ key: string; text: string }>;
    sub_items?: Array<{ key: string; text_en: string; text_vi: string }>;
    input_placeholder?: string;
    require_english_sentence?: boolean;
    allow_max_images?: number;
  };
  // Only present when session.is_locked === true (after 2 attempts or 100% score)
  answer_key?: {
    correct_key?: string;
    sub_answers?: Record<string, boolean>;
    accepted_answers?: string[];
    reference_solution_vi?: string;
    sample_english_sentence?: string;
  };
  explanation_vi?: string;
}

export interface UploadedImageItem {
  path: string;
  previewUrl: string;
}

export interface DraftAnswerState {
  selected_key?: string;
  sub_answers?: Record<string, boolean>;
  raw_text?: string;
  images?: UploadedImageItem[];
}

export interface GradedAnswerRecord {
  submitted_payload: {
    selected_key?: string;
    sub_answers?: Record<string, boolean>;
    raw_text?: string;
    image_paths?: string[];
  };
  image_previews: UploadedImageItem[];
  is_correct: boolean | null;
  sub_results: Record<string, boolean> | null;
  score_awarded: number;
  max_points: number;
  locked_from_attempt_1: boolean;
  grading_status: string;
  feedback_vi: string | null;
  ai_meta: {
    detected_language?: string;
    image_quality?: string;
    extracted_final_answer?: string;
    english_bonus_awarded?: boolean;
    english_bonus_points?: number;
    step_checks?: Array<{ step_name: string; passed: boolean; note_vi: string }>;
    english_sentence_check?: { present: boolean; comment_vi: string };
  } | null;
  teacher_comment: string | null;
}
