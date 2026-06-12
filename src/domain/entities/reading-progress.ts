import type { GoalId, PassageId, SourceId } from '../values/ids';

/** The reading cursor — powers one-tap resume. */
export interface ReadingProgress {
  sourceId: SourceId;
  goalId: GoalId;
  passageId: PassageId;
  updatedAt: Date;
}
