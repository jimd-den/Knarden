/**
 * SyllabusTopic Domain Entity
 *
 * Business context:
 * Once a syllabus DAG is generated and approved, each syllabus topic is saved
 * under the user's study Goal. The syllabus topic stores description, suggested
 * order, coverage role, canonical Wikipedia page title (used to resolve/read it),
 * and can be associated with an ingested Source once the user begins reading.
 *
 * Clean Architecture:
 * Innermost layer (Domain Entities). Contains the core business model representing
 * a single topic element of a syllabus.
 */

import type { GoalId, MiniGoalId, SourceId, SyllabusTopicId } from '../values/ids';
import type { CoverageRole } from './syllabus';

export interface SyllabusTopic {
  id: SyllabusTopicId;
  goalId: GoalId;
  title: string;
  description: string;
  order: number;
  role: CoverageRole;
  wikipediaTitle: string;
  sourceId: SourceId | null;
  /** The mini-goal this topic supports, when a confident match exists. */
  miniGoalId: MiniGoalId | null;
}
