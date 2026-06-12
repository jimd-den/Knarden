import type { GoalId, PassageId, SourceId } from '../../domain/values/ids';
import type { ReadingProgressRepo } from '../ports/repositories';
import type { Clock } from '../ports/system';

/** Persists the reading cursor so resume is always exact. */
export function makeAdvanceSentence(deps: {
  readingProgressRepo: ReadingProgressRepo;
  clock: Clock;
}) {
  return async function advanceSentence(input: {
    sourceId: SourceId;
    goalId: GoalId;
    passageId: PassageId;
  }): Promise<void> {
    await deps.readingProgressRepo.upsert({
      sourceId: input.sourceId,
      goalId: input.goalId,
      passageId: input.passageId,
      updatedAt: deps.clock.now(),
    });
  };
}
