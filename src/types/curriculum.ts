export type QuestionType = "mcq" | "true_false" | "short_answer" | "written";

export type GameMechanicType =
  | "equation_detective"
  | "door_mission"
  | "real_life_quiz"
  | "step_puzzle"
  | "true_false_light"
  | "number_line_race"
  | "memory_flip"
  | "treasure_hunt"
  | "drag_classify"
  | "spin_wheel_cube"
  | "spin_wheel_trig"
  | "geometry_explorer";

export interface TheoryTable {
  headers: string[];
  rows: string[][];
}

export interface TheoryImage {
  url: string;
  caption_vi?: string;
  caption_en?: string;
}

export interface WorkedExample {
  prompt_en: string;
  prompt_vi: string;
  solution_vi: string;
  sentence_frame_en: string;
}

export interface TheoryContent {
  key_ideas_en: string;
  key_ideas_vi: string;
  note_vi: string;
  tables: TheoryTable[];
  images: TheoryImage[];
  worked_example: WorkedExample;
}

export interface VocabularySeedItem {
  term_en: string;
  ipa_uk: string;
  meaning_vi: string;
  example_math_latex?: string;
  order_index: number;
}

export interface ExerciseQuestionSeed {
  part_number: 1 | 2 | 3 | 4;
  question_number: number;
  question_type: QuestionType;
  prompt_en: string;
  prompt_vi: string;
  image_url?: string | null;
  points: number;
  question_payload: Record<string, unknown>;
  answer_key: Record<string, unknown>;
  explanation_vi: string;
}

export interface LessonUnitSeed {
  unit_order: number;
  title_en: string;
  title_vi: string;
  math_objective_vi: string;
  english_objective_vi: string;
  theory_content: TheoryContent;
  vocabulary: VocabularySeedItem[];
  questions: ExerciseQuestionSeed[];
}

export interface LessonSeed {
  chapter_number: number;
  lesson_number: number;
  slug: string;
  title_en: string;
  title_vi: string;
  cover_image_local: string;
  cover_image_storage_path: string;
  units: LessonUnitSeed[];
}

export interface ChapterSeed {
  chapter_number: number;
  slug: string;
  title_en: string;
  title_vi: string;
  cover_image_local: string;
  cover_image_storage_path: string;
}

export interface GameQuestionSeed {
  question_number: number;
  prompt: string;
  prompt_vi?: string;
  tag_vi?: string;
  question_type: "mcq" | "true_false" | "match";
  options?: Array<{ key: string; text: string }>;
  pairs?: Array<{ left: string; right: string }>;
  correct_answer: string;
  explanation_vi: string;
}

export interface LessonGameSeed {
  lesson_number: number;
  title_en: string;
  title_vi: string;
  mechanic: GameMechanicType;
  badge_name: string;
  instructions_vi: string;
  points_per_question: number;
  special_note_vi: string;
  keywords?: Array<{ en: string; vi: string }>;
  questions: GameQuestionSeed[];
}
