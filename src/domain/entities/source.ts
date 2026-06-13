import type { GoalId, SourceId } from '../values/ids';

export type SourceKind = 'pasted' | 'bundled' | 'wikipedia';

export interface Source {
  id: SourceId;
  goalId: GoalId;
  title: string;
  kind: SourceKind;
  /** Plain attribution string; full licensing metadata is a later phase. */
  attribution: string;
  /**
   * For Wikipedia sources only: canonical page URL used to satisfy CC BY-SA
   * attribution requirements. Null for non-Wikipedia sources.
   */
  wikipediaUrl: string | null;
  /** Learner's own chapter-level notes — free text, persisted on edit. */
  userNotes: string | null;
  createdAt: Date;
}
