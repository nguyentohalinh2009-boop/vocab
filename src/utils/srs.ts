import { ReviewRating, VocabProgress, VocabWord } from '../types/vocab';

export function getTodayDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createInitialProgress(word: VocabWord): VocabProgress {
  const now = new Date().toISOString();
  return {
    wordId: word.id,
    word: word.word,
    topic: word.topic,
    cefr: word.cefr,
    status: 'new',
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    lapses: 0,
    nextReviewAt: now,
    lastReviewedAt: '',
    correctCount: 0,
    incorrectCount: 0,
    isFavorite: Boolean(word.isFavorite),
    note: word.note ?? '',
  };
}

/**
 * SM-2 Spaced Repetition Algorithm
 * - 'again': resets repetition streak, schedules immediate / +1 day re-learning
 * - 'hard': smaller interval expansion, slight ease penalty
 * - 'good': standard SM-2 expansion (1d -> 6d -> interval * EF)
 * - 'easy': accelerated expansion + ease boost; marks mastered faster
 */
export function calculateNextReview(
  existing: VocabProgress | undefined,
  word: VocabWord,
  rating: ReviewRating
): { next: VocabProgress; isCorrect: boolean; intervalLabel: string } {
  const base = existing ?? createInitialProgress(word);
  const now = new Date();
  let easeFactor = base.easeFactor || 2.5;
  let repetitions = base.repetitions || 0;
  let intervalDays = base.intervalDays || 0;
  let lapses = base.lapses || 0;
  let correctCount = base.correctCount || 0;
  let incorrectCount = base.incorrectCount || 0;

  let isCorrect = true;
  let nextReviewMs = now.getTime();
  let intervalLabel = '1 ngày';

  if (rating === 'again') {
    isCorrect = false;
    repetitions = 0;
    intervalDays = 0;
    lapses += 1;
    incorrectCount += 1;
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    // Schedule 10 minutes later so it stays prioritized in Today's Review
    nextReviewMs = now.getTime() + 10 * 60 * 1000;
    intervalLabel = '10 phút';
  } else if (rating === 'hard') {
    correctCount += 1;
    repetitions = Math.max(1, repetitions);
    intervalDays = intervalDays <= 1 ? 1 : Math.max(2, Math.round(intervalDays * 1.2));
    easeFactor = Math.max(1.3, Number((easeFactor - 0.12).toFixed(2)));
    nextReviewMs = now.getTime() + intervalDays * 24 * 60 * 60 * 1000;
    intervalLabel = `${intervalDays} ngày`;
  } else if (rating === 'good') {
    correctCount += 1;
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 6;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor);
    }
    repetitions += 1;
    nextReviewMs = now.getTime() + intervalDays * 24 * 60 * 60 * 1000;
    intervalLabel = `${intervalDays} ngày`;
  } else {
    // easy
    correctCount += 1;
    if (repetitions === 0) {
      intervalDays = 4;
    } else if (repetitions === 1) {
      intervalDays = 10;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor * 1.3);
    }
    repetitions += 1;
    easeFactor = Math.min(3.5, Number((easeFactor + 0.12).toFixed(2)));
    nextReviewMs = now.getTime() + intervalDays * 24 * 60 * 60 * 1000;
    intervalLabel = `${intervalDays} ngày`;
  }

  const status =
    rating === 'again'
      ? 'learning'
      : repetitions >= 3 || intervalDays >= 6
        ? 'mastered'
        : 'learning';

  return {
    next: {
      ...base,
      word: word.word,
      topic: word.topic,
      cefr: word.cefr,
      status,
      easeFactor,
      intervalDays,
      repetitions,
      lapses,
      correctCount,
      incorrectCount,
      lastReviewedAt: now.toISOString(),
      nextReviewAt: new Date(nextReviewMs).toISOString(),
    },
    isCorrect,
    intervalLabel,
  };
}

export function isDueForReview(progress: VocabProgress, now = Date.now()): boolean {
  if (!progress.lastReviewedAt) return false;
  if (progress.status === 'learning' && progress.intervalDays === 0) return true;
  const dueTime = new Date(progress.nextReviewAt).getTime();
  return Number.isNaN(dueTime) || dueTime <= now;
}
