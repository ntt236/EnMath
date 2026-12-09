import type { GameMechanicType } from "@/types/curriculum";

export interface GameQuestionClient {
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

export interface CompletedGameSession {
  score: number;
  maxScore: number;
  correctCount: number;
  totalQuestions: number;
  durationSeconds: number;
  badgeEarned: boolean;
  playedAt: string;
}

export interface LessonGameClient {
  id: number;
  lesson_id: number;
  title_en: string;
  title_vi: string;
  mechanic: GameMechanicType;
  badge_name: string;
  instructions_vi: string;
  points_per_question: number;
  game_config: {
    special_note_vi?: string;
    keywords?: Array<{ en: string; vi: string }>;
    questions: GameQuestionClient[];
  };
  bestScore?: number | null;
  everEarnedBadge?: boolean;
  playsCount?: number;
  completedSession?: CompletedGameSession | null;
}
