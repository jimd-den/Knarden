import type { GoalId } from '../values/ids';

export interface Goal {
  id: GoalId;
  /** The user's own words. */
  title: string;
  /** The clarified outcome statement (user-approved, AI-proposed). */
  outcomeStatement: string;
  createdAt: Date;
}
