/**
 * Use Case: analyzeSyllabusCoverage
 *
 * Business context:
 * Coverage status is captured at generation time, but the goal's outcome and
 * its mini-goal success criteria are the real yardstick — and they live in the
 * repositories, not in the generation payload. This use case re-evaluates the
 * approved topics of a goal against the full goal outcome and mini-goal
 * success criteria, using the deterministic analyzeCoverage rule, and persists
 * any status that changed.
 *
 * It is deliberately read-mostly and idempotent: running it twice yields the
 * same statuses. It never touches source content or generated reports.
 *
 * Clean Architecture: Application Use Case. Loads goal/mini-goal/topic data
 * and applies the pure domain coverage rule.
 */

import type { GoalRepo, MiniGoalRepo, SyllabusTopicRepo } from '../ports/repositories';
import type { GoalId } from '../../domain/values/ids';
import type { CoverageStatus } from '../../domain/values/coverage-status';
import { analyzeCoverage } from '../../domain/services/analyze-coverage';

export interface CoverageReportRow {
  topicId: string;
  title: string;
  status: CoverageStatus;
  reasons: string[];
}

export function makeAnalyzeSyllabusCoverage(deps: {
  goalRepo: GoalRepo;
  miniGoalRepo: MiniGoalRepo;
  syllabusTopicRepo: SyllabusTopicRepo;
}) {
  return async function analyzeSyllabusCoverage(input: {
    goalId: GoalId;
    /** When true, persist any changed statuses. Defaults to true. */
    persist?: boolean;
  }): Promise<CoverageReportRow[]> {
    const persist = input.persist ?? true;

    const [goal, miniGoals, topics] = await Promise.all([
      deps.goalRepo.getById(input.goalId),
      deps.miniGoalRepo.listByGoal(input.goalId),
      deps.syllabusTopicRepo.listByGoal(input.goalId),
    ]);

    const miniGoalCriteria = new Map(
      miniGoals.map((mg) => [mg.id as string, mg.successCriterion]),
    );

    const rows: CoverageReportRow[] = [];

    for (const topic of topics) {
      // Compare against the goal outcome plus the specific mini-goal's success
      // criterion when this topic supports one.
      const criteriaSource = [
        goal?.outcomeStatement ?? '',
        topic.miniGoalId ? miniGoalCriteria.get(topic.miniGoalId) ?? '' : '',
      ].join(' ');
      const criteriaTerms = criteriaSource
        .split(/[^a-zA-Z0-9]+/)
        .map((w) => w.toLowerCase())
        .filter((w) => w.length > 3);

      const analysis = analyzeCoverage({
        title: topic.title,
        relevantSections: topic.relevantSections,
        criteriaTerms,
      });

      if (persist && analysis.status !== topic.coverageStatus) {
        await deps.syllabusTopicRepo.setCoverageStatus(topic.id, analysis.status);
      }

      rows.push({
        topicId: topic.id,
        title: topic.title,
        status: analysis.status,
        reasons: analysis.reasons,
      });
    }

    return rows;
  };
}
