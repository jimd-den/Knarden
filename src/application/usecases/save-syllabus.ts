/**
 * Use Case: saveSyllabus
 *
 * Business context:
 * Once the user approves a generated syllabus DAG, this use case persists
 * the topics into the database under the given Goal. Each SyllabusNode
 * in the Syllabus sections is mapped to a SyllabusTopic entity, and each
 * topic is linked to the mini-goal it most plausibly supports — first by
 * seed provenance (the mini-goal whose seed page discovered the topic),
 * then by token overlap with the mini-goal's title and success criterion.
 *
 * Architecture:
 * Application Use Case layer. Thin orchestrator that maps the domain model
 * to database entities and delegates persistence to the repository port.
 * Linking logic lives in the pure domain service `linkTopicToMiniGoal`.
 */

import type { MiniGoalRepo, SyllabusTopicRepo } from '../ports/repositories';
import type { IdGenerator } from '../ports/system';
import type { Syllabus } from '../../domain/entities/syllabus';
import type { GoalId, MiniGoalId, SyllabusTopicId } from '../../domain/values/ids';
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';
import {
  linkTopicToMiniGoal,
  type SeedOriginMap,
} from '../../domain/services/link-topics-to-mini-goals';
import { wikipediaUrlForTitle } from '../../domain/values/wikipedia-url';
import { findCoverageGaps } from '../../domain/services/find-coverage-gaps';

export interface SaveSyllabusInput {
  goalId: GoalId;
  syllabus: Syllabus;
  /**
   * When the syllabus was generated for a single mini-goal (from the
   * mini-goal screen), every topic is linked to it and only that mini-goal's
   * previous topics are replaced — the goal-level roadmap stays untouched.
   */
  miniGoalId?: MiniGoalId;
}

export function makeSaveSyllabus(deps: {
  syllabusTopicRepo: SyllabusTopicRepo;
  miniGoalRepo: MiniGoalRepo;
  ids: IdGenerator;
}) {
  return async function saveSyllabus(input: SaveSyllabusInput): Promise<void> {
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] [saveSyllabus] START goalId="${input.goalId}" topicsCount=${input.syllabus.sections.flatMap(s => s.pages).length}`,
    );

    const miniGoals = await deps.miniGoalRepo.listByGoal(input.goalId);

    const seedOrigins: SeedOriginMap = new Map(
      (input.syllabus.seedOrigins ?? []).map((o) => [
        o.seedTitle,
        (o.miniGoalId as MiniGoalId | null) ?? null,
      ]),
    );

    const topics: SyllabusTopic[] = [];

    for (const section of input.syllabus.sections) {
      for (const node of section.pages) {
        topics.push({
          id: deps.ids.newId() as SyllabusTopicId,
          goalId: input.goalId,
          title: node.title,
          description: node.whyBelongs,
          order: node.suggestedOrder,
          role: node.role,
          wikipediaTitle: node.title,
          // Coverage-aware enrichment — defaulted when the node predates it so
          // older preview payloads still persist cleanly.
          wikipediaUrl: node.wikipediaUrl ?? wikipediaUrlForTitle(node.title),
          relevantSections: node.relevantSections ?? [],
          whyHelpful: node.whyHelpful ?? node.whyBelongs,
          limitations: node.limitations ?? '',
          recommendedNextTitles: node.recommendedNextTitles ?? [],
          coverageStatus: node.coverageStatus ?? 'sufficient',
          // A freshly saved topic never has a report yet; the learner opts in.
          reportId: null,
          sourceId: null,
          miniGoalId:
            input.miniGoalId ??
            linkTopicToMiniGoal(
              { title: node.title, discoveredViaSeed: node.discoveredViaSeed },
              miniGoals,
              seedOrigins,
            ),
        });
      }
    }

    // Living-textbook completion: at goal scope, any mini-goal that no
    // source-backed topic covers becomes a "generate to complete" gap chapter,
    // so the syllabus is a full curriculum (recommended + generatable) tailored
    // to the goal rather than only the parts Wikipedia happened to cover.
    if (!input.miniGoalId) {
      const gaps = findCoverageGaps({
        miniGoals: miniGoals.map((mg) => ({
          id: mg.id,
          title: mg.title,
          successCriterion: mg.successCriterion,
        })),
        topics: topics.map((t) => ({ miniGoalId: t.miniGoalId })),
        goalTitle: input.syllabus.targetDomain || input.syllabus.prompt,
      });

      let gapOrder = topics.reduce((max, t) => Math.max(max, t.order), 0);
      for (const gap of gaps) {
        gapOrder += 1;
        topics.push({
          id: deps.ids.newId() as SyllabusTopicId,
          goalId: input.goalId,
          title: gap.title,
          description: gap.whyHelpful,
          order: gapOrder,
          role: 'core',
          // No Wikipedia anchor: an empty title marks this as a generated-only
          // chapter, read from its AI report rather than an ingested article.
          wikipediaTitle: '',
          wikipediaUrl: '',
          relevantSections: [],
          whyHelpful: gap.whyHelpful,
          limitations:
            'No Wikipedia article covers this directly — this chapter is generated to complete your syllabus.',
          recommendedNextTitles: [],
          coverageStatus: 'missing',
          reportId: null,
          sourceId: null,
          miniGoalId: gap.miniGoalId as MiniGoalId,
        });
      }
    }

    // Approving a syllabus replaces the previous roadmap at the same scope:
    // the whole goal, or just one mini-goal's topics for a scoped generation.
    if (input.miniGoalId) {
      await deps.syllabusTopicRepo.deleteByMiniGoal(input.miniGoalId);
    } else {
      await deps.syllabusTopicRepo.deleteByGoal(input.goalId);
    }
    await deps.syllabusTopicRepo.createMany(topics);

    console.log(
      `[${new Date().toISOString()}] [saveSyllabus] DONE goalId="${input.goalId}" savedCount=${topics.length} linked=${topics.filter((t) => t.miniGoalId).length}`,
    );
  };
}
