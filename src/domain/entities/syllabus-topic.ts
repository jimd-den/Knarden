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

import type {
  GoalId,
  MiniGoalId,
  SourceId,
  SyllabusTopicId,
  TopicReportId,
} from '../values/ids';
import type { CoverageStatus } from '../values/coverage-status';
import type { CoverageRole } from './syllabus';

export interface SyllabusTopic {
  id: SyllabusTopicId;
  goalId: GoalId;
  title: string;
  description: string;
  order: number;
  role: CoverageRole;
  /** Canonical Wikipedia article title used to resolve/read the topic. */
  wikipediaTitle: string;
  /** Canonical Wikipedia article URL — preserved for attribution. */
  wikipediaUrl: string;
  /** Most relevant section headings inside the anchor article, goal-ranked. */
  relevantSections: string[];
  /** Why reading this topic advances the learner's goal. */
  whyHelpful: string;
  /** Honest note on what this source is weak on or does not cover. */
  limitations: string;
  /** Recommended sublinks / next pages to read after this one. */
  recommendedNextTitles: string[];
  /** Deterministic judgement of how well the source covers the goal. */
  coverageStatus: CoverageStatus;
  /**
   * The supplemental AI-generated report filling this topic's gaps, when one
   * has been generated. Null until the learner taps "Generate report".
   */
  reportId: TopicReportId | null;
  sourceId: SourceId | null;
  /** The mini-goal this topic supports, when a confident match exists. */
  miniGoalId: MiniGoalId | null;
}
