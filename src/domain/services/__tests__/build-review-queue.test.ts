import type { MasteryState } from '../../entities/mastery-state';
import type { GoalId, QuestionId } from '../../values/ids';
import { buildReviewQueue } from '../build-review-queue';

const now = new Date('2026-06-11T12:00:00Z');

const state = (questionId: string, dueAt: Date): MasteryState => ({
  questionId: questionId as QuestionId,
  goalId: 'g1' as GoalId,
  repetitions: 1,
  easiness: 2.5,
  intervalDays: 1,
  lapses: 0,
  dueAt,
  lastReviewedAt: null,
});

describe('buildReviewQueue', () => {
  it('returns only due items, most overdue first', () => {
    const yesterday = new Date(now.getTime() - 86_400_000);
    const lastWeek = new Date(now.getTime() - 7 * 86_400_000);
    const tomorrow = new Date(now.getTime() + 86_400_000);

    const queue = buildReviewQueue(
      [state('a', yesterday), state('b', tomorrow), state('c', lastWeek)],
      now,
    );
    expect(queue.map((s) => s.questionId)).toEqual(['c', 'a']);
  });

  it('includes items due exactly now', () => {
    expect(buildReviewQueue([state('a', now)], now)).toHaveLength(1);
  });

  it('breaks ties deterministically by questionId', () => {
    const due = new Date(now.getTime() - 1000);
    const queue = buildReviewQueue([state('b', due), state('a', due)], now);
    expect(queue.map((s) => s.questionId)).toEqual(['a', 'b']);
  });
});
