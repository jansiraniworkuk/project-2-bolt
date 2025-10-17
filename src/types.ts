export interface Chapter {
  id: number;
  title: string;
  order: number;
  topic: string;
}

export interface Question {
  id: string;
  chapterId: number;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
  difficulty?: 'basic' | 'intermediate' | 'advanced';
}

export type ChapterStatus = 'not_started' | 'practice_inprogress' | 'in_revision';

export type TimeStatus = 'ok' | 'good' | 'strong' | 'outstanding';

export interface ChapterProgress {
  chapterId: number;
  completed: number;
  total: number;
  score: number;
  status: ChapterStatus;
  consecutiveHighScores: number;
  timeStats?: {
    totalTime: number;
    questionCount: number;
    averageTime: number;
    timeStatus: TimeStatus;
  };
}

export interface RevisionTestConfig {
  questionsPerChapter: number;
  difficultyDistribution: {
    basic: number;
    intermediate: number;
    advanced: number;
  };
  timePerQuestion: number;
}

export interface RevisionTest {
  id: string;
  chapters: number[];
  questions: Question[];
  createdAt: Date;
  config: RevisionTestConfig;
  completed: boolean;
  lastCompletedChapter?: number;
}

export interface QuestionAttempt {
  questionId: string;
  startTime: number;
  endTime: number;
  timeSpent: number;
}

export interface QuestionState {
  chapterId: number;
  currentQuestionIndex: number;
  questions: Question[];
  selectedAnswer: string | null;
  hasSubmitted: boolean;
  showExplanation: boolean;
  correctAnswers: number;
  startTime: number | null;
  testComplete: boolean;
}

export interface RevisionTestState {
  test: RevisionTest;
  currentQuestionIndex: number;
  answers: Record<string, string>;
  timeRemaining: number;
  showResults: boolean;
  showFeedback: boolean;
}