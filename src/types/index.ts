export type BoxNumber = 1 | 2 | 3 | 4 | 5;

export interface Deck {
  id: string;
  name: string;
  createdAt: number;
}

export type CardType = 'standard' | 'cloze';

export interface Flashcard {
  id: string;
  deckId: string;
  type: CardType;
  question: string;
  answer: string;
  box: BoxNumber;
  nextReview: number;
  createdAt: number;
  /** Used for grouping Cloze cards created from the same template */
  clozeGroupId?: string;
  clozeTemplate?: string;
  clozeIndex?: number;
}

export interface SessionAnswerRecord {
  cardId: string;
  previousBox: BoxNumber;
  newBox: BoxNumber;
  previousNextReview: number;
  newNextReview: number;
  isCorrect: boolean;
  timedOut: boolean;
}

export interface StudySession {
  id: string;
  deckId: string;
  isTimed: boolean;
  cardIds: string[];
  currentIndex: number;
  correctCount: number;
  wrongCount: number;
  timedOutCount: number;
  boxChangedCount: number;
  startedAt: number;
  finishedAt?: number;
  isFinished: boolean;
}

export interface AppSettings {
  /** If true, review intervals are in minutes instead of days */
  testMode: boolean;
}

export interface AppState {
  decks: Deck[];
  cards: Flashcard[];
  activeSession: StudySession | null;
  settings: AppSettings;
}

export interface ExportPayload {
  version: 1;
  exportedAt: number;
  decks: Deck[];
  cards: Flashcard[];
}

export interface QuizMistake {
  cardId: string;
  question: string;
  userAnswer: string;
  correctAnswer: string;
}
