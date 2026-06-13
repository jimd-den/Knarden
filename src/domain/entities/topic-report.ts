/**
 * TopicReport Domain Entity
 *
 * Business context:
 * When a syllabus topic has thin or missing source-backed coverage, the
 * learner can ask the app to generate a supplemental report scoped to that
 * topic and the learning goal. A TopicReport is a SEPARATE artifact linked to
 * the syllabus topic — never a replacement for the topic's Wikipedia source.
 * It is explicitly marked as AI-generated and supplemental so the learner is
 * never misled into treating it as a primary, sourced reference.
 *
 * The report is structured (overview, key concepts, practical relevance,
 * limitations, follow-up readings, open questions) so it reads like honest
 * study support: it states what it covers, what it is unsure about, and where
 * to read next from real sources.
 *
 * Clean Architecture: Domain Entity. Pure data; no behaviour, no I/O.
 */

import type { GoalId, SyllabusTopicId, TopicReportId } from '../values/ids';

export interface TopicReport {
  id: TopicReportId;
  /** The syllabus topic this report supplements. */
  topicId: SyllabusTopicId;
  goalId: GoalId;
  /** Concise overview of the topic scoped to the learner's goal. */
  overview: string;
  /** Key concepts the learner should understand. */
  keyConcepts: string[];
  /** How the topic is practically relevant to the learner's goal. */
  practicalRelevance: string;
  /** Honest statement of the report's limitations and uncertainty. */
  limitations: string;
  /** Suggested follow-up readings (real sources to consult next). */
  followUpReadings: string[];
  /** Open questions for the learner to investigate. */
  openQuestions: string[];
  /**
   * Always true: a TopicReport is, by definition, AI-generated supplemental
   * material. Persisted explicitly so the provenance is never ambiguous.
   */
  isAiGenerated: true;
  /** The model identifier that produced the report, when known. */
  model: string | null;
  createdAt: Date;
}
