export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type VocabTopic =
  | 'Education'
  | 'Technology'
  | 'Environment'
  | 'Society'
  | 'Business'
  | 'Health'
  | 'Travel'
  | 'Daily Life';

export type AppTab =
  | 'dashboard'
  | 'vocabulary'
  | 'flashcards'
  | 'practice'
  | 'review'
  | 'my-vocab'
  | 'statistics'
  | 'ai-assistant'
  | 'settings';

export type WordStatus = 'new' | 'learning' | 'mastered';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export interface VocabWord {
  id: string;
  word: string;
  ipa: string;
  partOfSpeech: string;
  meaningVi: string;
  definitionEn: string;
  topic: VocabTopic | string;
  cefr: CefrLevel;
  exampleEn: string;
  exampleVi: string;
  synonyms: string[];
  antonyms: string[];
  collocations: string[];
  wordFamily: string[];
  note?: string;
  isCustom?: boolean;
  deckId?: string;
  isFavorite?: boolean;
}

export interface VocabProgress {
  wordId: string;
  word: string;
  topic: string;
  cefr: CefrLevel;
  status: WordStatus;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
  nextReviewAt: string; // ISO string
  lastReviewedAt: string; // ISO string
  correctCount: number;
  incorrectCount: number;
  isFavorite: boolean;
  note: string;
}

export interface CustomDeck {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt?: string;
}

export interface StudyLog {
  date: string; // YYYY-MM-DD
  wordsLearned: number;
  wordsReviewed: number;
  correctAnswers: number;
  totalAnswers: number;
  minutesStudied: number;
}

export interface QuizHistoryEntry {
  id: string;
  mode: string;
  topic: string;
  score: number;
  total: number;
  accuracy: number;
  createdAt: string;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  photoURL: string;
  dailyGoal: number;
  theme: 'light' | 'dark';
  preferredAccent: 'en-US' | 'en-GB';
  streakCount: number;
  bestStreak: number;
  lastStudyDate: string;
  totalXP: number;
}
