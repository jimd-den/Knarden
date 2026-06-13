/**
 * Use Case: generateTopicReport
 *
 * Business context:
 * When a syllabus topic has thin or missing source-backed coverage, the
 * learner can tap "Generate report" to create supplemental study material for
 * that single topic, scoped to their goal. This use case:
 *
 *   1. Refuses to run for topics whose coverage is already sufficient — reports
 *      exist only to fill gaps, never to duplicate source material (a
 *      deterministic state-transition rule).
 *   2. Asks the SyllabusReportPort for a structured report scoped to the topic
 *      and goal.
 *   3. Stores the report as a SEPARATE artifact via TopicReportRepo — it is
 *      never written into the topic's Wikipedia source, preserving the
 *      sourced/generated boundary.
 *   4. Links the report to the topic by stamping reportId, so the UI can show
 *      a topic as source-backed, AI-supplemented, or both.
 *
 * The stored report is flagged isAiGenerated so it can never be mistaken for a
 * primary source.
 *
 * Clean Architecture: Application Use Case. Orchestrates the report port and
 * repositories; all provider work stays behind ports.
 */

import type { SyllabusReportPort } from '../ports/ai';
import type {
  GoalRepo,
  MiniGoalRepo,
  SyllabusTopicRepo,
  TopicReportRepo,
} from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';
import type { TopicReport } from '../../domain/entities/topic-report';
import type { TopicReportId } from '../../domain/values/ids';
import { coverageNeedsReport } from '../../domain/values/coverage-status';

export interface GenerateTopicReportInput {
  topic: SyllabusTopic;
  /** Model identifier to record on the report, when known. */
  model?: string | null;
}

export function makeGenerateTopicReport(deps: {
  syllabusReport: SyllabusReportPort;
  topicReportRepo: TopicReportRepo;
  syllabusTopicRepo: SyllabusTopicRepo;
  goalRepo: GoalRepo;
  miniGoalRepo: MiniGoalRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  return async function generateTopicReport(
    input: GenerateTopicReportInput,
  ): Promise<TopicReport> {
    const { topic } = input;
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] [generateTopicReport] START topicId="${topic.id}" coverage="${topic.coverageStatus}"`,
    );

    // Deterministic guard: reports supplement gaps only. Sufficiently covered
    // topics already have source-backed material; generating here would risk
    // dressing up redundant AI text as if it were needed.
    if (!coverageNeedsReport(topic.coverageStatus)) {
      throw new Error(
        `Topic "${topic.title}" has sufficient coverage; no supplemental report is needed.`,
      );
    }

    // Gather goal + mini-goal context so the report stays scoped to the goal.
    const goal = await deps.goalRepo.getById(topic.goalId);
    let miniGoalTitle: string | undefined;
    if (topic.miniGoalId) {
      const miniGoals = await deps.miniGoalRepo.listByGoal(topic.goalId);
      miniGoalTitle = miniGoals.find((mg) => mg.id === topic.miniGoalId)?.successCriterion;
    }

    const draft = await deps.syllabusReport.generateReport({
      topicTitle: topic.title,
      wikipediaTitle: topic.wikipediaTitle,
      goalTitle: goal?.title ?? topic.title,
      outcomeStatement: goal?.outcomeStatement,
      miniGoalTitle,
      // Narrowed by the coverageNeedsReport guard above.
      coverageStatus: topic.coverageStatus as 'thin' | 'missing',
      knownSections: topic.relevantSections,
    });

    const report: TopicReport = {
      id: deps.ids.newId() as TopicReportId,
      topicId: topic.id,
      goalId: topic.goalId,
      overview: draft.overview,
      keyConcepts: draft.keyConcepts,
      practicalRelevance: draft.practicalRelevance,
      limitations: draft.limitations,
      followUpReadings: draft.followUpReadings,
      openQuestions: draft.openQuestions,
      isAiGenerated: true,
      model: input.model ?? null,
      createdAt: deps.clock.now(),
    };

    // Persist as a separate artifact, then link it to the topic.
    await deps.topicReportRepo.create(report);
    await deps.syllabusTopicRepo.setReportId(topic.id, report.id);

    console.log(
      `[${new Date().toISOString()}] [generateTopicReport] DONE topicId="${topic.id}" reportId="${report.id}"`,
    );

    return report;
  };
}
