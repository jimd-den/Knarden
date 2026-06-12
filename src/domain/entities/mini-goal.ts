import type { GoalId, MiniGoalId } from '../values/ids';

export type MiniGoalStatus = 'proposed' | 'approved' | 'done';

export interface MiniGoal {
  id: MiniGoalId;
  goalId: GoalId;
  title: string;
  /** What evidence shows this mini-goal is reached. */
  successCriterion: string;
  order: number;
  status: MiniGoalStatus;
}
