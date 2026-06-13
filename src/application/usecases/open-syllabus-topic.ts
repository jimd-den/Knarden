/**
 * Use Case: openSyllabusTopic
 *
 * Business context:
 * Tapping a topic on the syllabus roadmap must take the learner straight into
 * reading it. The first tap ingests the topic's Wikipedia article as a source
 * (reusing the addWikipediaSource flow) and stamps the resulting sourceId on
 * the topic so subsequent taps reopen the same source instantly — no duplicate
 * ingestion, no re-fetching.
 *
 * Architecture:
 * Application Use Case layer. Thin orchestrator across the source repository,
 * the addWikipediaSource use case, and the syllabus topic repository. The
 * addWikipediaSource function is injected (not rebuilt here) so composition
 * stays in the container and tests can substitute a fake.
 */

import type {
  SourceRepo,
  SyllabusTopicRepo,
  TopicReportRepo,
} from '../ports/repositories';
import type { Source } from '../../domain/entities/source';
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';
import type { AddWikipediaSourceInput } from './add-wikipedia-source';
import type { AddGeneratedSourceInput } from './add-generated-source';

export interface OpenSyllabusTopicInput {
  topic: SyllabusTopic;
}

export function makeOpenSyllabusTopic(deps: {
  sourceRepo: SourceRepo;
  syllabusTopicRepo: SyllabusTopicRepo;
  topicReportRepo: TopicReportRepo;
  addWikipediaSource: (input: AddWikipediaSourceInput) => Promise<Source>;
  addGeneratedSource: (input: AddGeneratedSourceInput) => Promise<Source>;
}) {
  return async function openSyllabusTopic(
    input: OpenSyllabusTopicInput,
  ): Promise<Source> {
    const { topic } = input;
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] [openSyllabusTopic] START topicId="${topic.id}" sourceId=${topic.sourceId ?? 'null'}`,
    );

    // Already ingested: reopen the existing source. If the source row was
    // deleted out from under us, fall through and re-ingest.
    if (topic.sourceId) {
      const existing = await deps.sourceRepo.getById(topic.sourceId);
      if (existing) return existing;
    }

    // A generated-only chapter (no Wikipedia anchor) reads from its AI report,
    // ingested as a 'generated' source so it sits inline in the textbook. The
    // report must already exist — the caller generates it first.
    const isGeneratedOnly = topic.wikipediaTitle.trim() === '';
    let source: Source;
    if (isGeneratedOnly) {
      if (!topic.reportId) {
        throw new Error(
          `Topic "${topic.title}" has no Wikipedia source yet — generate its report first.`,
        );
      }
      const report = await deps.topicReportRepo.getById(topic.reportId);
      if (!report) {
        throw new Error(`Report for topic "${topic.title}" could not be found.`);
      }
      source = await deps.addGeneratedSource({
        goalId: topic.goalId,
        title: topic.title,
        report,
      });
    } else {
      source = await deps.addWikipediaSource({
        goalId: topic.goalId,
        title: topic.wikipediaTitle,
      });
    }

    await deps.syllabusTopicRepo.setSourceId(topic.id, source.id);

    console.log(
      `[${new Date().toISOString()}] [openSyllabusTopic] DONE topicId="${topic.id}" ingested sourceId="${source.id}"`,
    );

    return source;
  };
}
