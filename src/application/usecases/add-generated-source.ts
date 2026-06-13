/**
 * Use case: addGeneratedSource
 *
 * Business context:
 * Turns a generated TopicReport into a first-class reading so a generated
 * chapter sits inline in the living textbook next to the Wikipedia chapters
 * and flows through the same reader and recall pipeline. The source is stored
 * with kind 'generated' and an attribution that states plainly it is
 * AI-generated supplemental material — never dressed up as a sourced article.
 *
 * Architecture: Application Use Case. A thin orchestrator over the domain
 * render step and the existing addSource use case (segmentation + persistence).
 */

import type { SourceRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';
import type { Source } from '../../domain/entities/source';
import type { TopicReport } from '../../domain/entities/topic-report';
import type { GoalId } from '../../domain/values/ids';
import { renderReportToSections } from '../../domain/services/render-report-sections';
import { makeAddSource } from './add-source';

export interface AddGeneratedSourceInput {
  goalId: GoalId;
  /** Title of the chapter (the syllabus topic title). */
  title: string;
  report: TopicReport;
}

export function makeAddGeneratedSource(deps: {
  sourceRepo: SourceRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  const addSource = makeAddSource({
    sourceRepo: deps.sourceRepo,
    ids: deps.ids,
    clock: deps.clock,
  });

  return async function addGeneratedSource(
    input: AddGeneratedSourceInput,
  ): Promise<Source> {
    const sections = renderReportToSections(input.report);

    return addSource({
      goalId: input.goalId,
      title: input.title.trim(),
      kind: 'generated',
      attribution: 'AI-generated supplemental material — not a primary source.',
      sections,
    });
  };
}
