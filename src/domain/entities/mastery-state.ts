import type { GoalId, QuestionId } from '../values/ids';

/**
 * Per-question spaced-repetition state. The question stands in for the
 * concept in this slice; a conceptId indirection is a later migration.
 */
export interface MasteryState {
  questionId: QuestionId;
  goalId: GoalId;
  repetitions: number;
  easiness: number;
  intervalDays: number;
  lapses: number;
  dueAt: Date;
  lastReviewedAt: Date | null;
}
