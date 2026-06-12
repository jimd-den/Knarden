import type { GoalId, PassageId, QuestionId } from '../values/ids';

export type QuestionKind = 'factual' | 'conceptual' | 'open';
export type AuthorKind = 'generated' | 'user';

export interface Question {
  id: QuestionId;
  goalId: GoalId;
  /** Null for questions about the goal/syllabus rather than a passage. */
  passageId: PassageId | null;
  prompt: string;
  /** Source-backed points a complete answer should cover. */
  targetPoints: string[];
  authorKind: AuthorKind;
  kind: QuestionKind;
  createdAt: Date;
}
