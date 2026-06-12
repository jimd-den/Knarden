import type { GoalId, SourceId } from '../values/ids';

export type SourceKind = 'pasted' | 'bundled';

export interface Source {
  id: SourceId;
  goalId: GoalId;
  title: string;
  kind: SourceKind;
  /** Plain attribution string; full licensing metadata is a later phase. */
  attribution: string;
  createdAt: Date;
}
