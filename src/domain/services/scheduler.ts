import type { MasteryState } from '../entities/mastery-state';
import type { GoalId, QuestionId } from '../values/ids';
import type { ReviewGrade } from '../values/review-grade';

/**
 * SM-2-ish spaced-repetition scheduler. Pure and deterministic:
 * no Date.now(), no randomness — `now` is always injected.
 */
const MIN_EASINESS = 1.3;
const MAX_EASINESS = 2.8;
const DEFAULT_EASINESS = 2.5;
const FORGOT_RETRY_MINUTES = 10;

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

function clampEasiness(e: number): number {
  return Math.min(MAX_EASINESS, Math.max(MIN_EASINESS, e));
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * MS_PER_DAY);
}

/** State for a question that has never been reviewed: due immediately. */
export function initialMastery(questionId: QuestionId, goalId: GoalId, now: Date): MasteryState {
  return {
    questionId,
    goalId,
    repetitions: 0,
    easiness: DEFAULT_EASINESS,
    intervalDays: 0,
    lapses: 0,
    dueAt: now,
    lastReviewedAt: null,
  };
}

export function schedule(prev: MasteryState, grade: ReviewGrade, now: Date): MasteryState {
  const base = { ...prev, lastReviewedAt: now };

  switch (grade) {
    case 'forgot':
      return {
        ...base,
        repetitions: 0,
        lapses: prev.lapses + 1,
        easiness: clampEasiness(prev.easiness - 0.2),
        intervalDays: 0,
        dueAt: new Date(now.getTime() + FORGOT_RETRY_MINUTES * MS_PER_MINUTE),
      };
    case 'partial': {
      const intervalDays = Math.max(1, Math.round(prev.intervalDays * 1.2));
      return {
        ...base,
        easiness: clampEasiness(prev.easiness - 0.05),
        intervalDays,
        dueAt: addDays(now, intervalDays),
      };
    }
    case 'good':
    case 'easy': {
      const repetitions = prev.repetitions + 1;
      let intervalDays: number;
      if (repetitions === 1) intervalDays = 1;
      else if (repetitions === 2) intervalDays = 3;
      else intervalDays = Math.round(prev.intervalDays * prev.easiness);
      if (grade === 'easy') intervalDays = Math.max(2, Math.round(intervalDays * 1.3));
      const easiness = clampEasiness(prev.easiness + (grade === 'easy' ? 0.1 : 0));
      return { ...base, repetitions, easiness, intervalDays, dueAt: addDays(now, intervalDays) };
    }
  }
}
