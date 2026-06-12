import type { MasteryState } from '../entities/mastery-state';

/**
 * Due items, most overdue first. Pure: filter + sort, nothing else.
 * Ties break on questionId so ordering is fully deterministic.
 */
export function buildReviewQueue(states: MasteryState[], now: Date): MasteryState[] {
  return states
    .filter((s) => s.dueAt.getTime() <= now.getTime())
    .sort((a, b) => a.dueAt.getTime() - b.dueAt.getTime() || a.questionId.localeCompare(b.questionId));
}
