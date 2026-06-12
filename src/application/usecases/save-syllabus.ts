/**
 * Use Case: saveSyllabus
 *
 * Business context:
 * Once the user approves a generated syllabus DAG, this use case persists
 * the topics into the database under the given Goal. Each SyllabusNode
 * in the Syllabus sections is mapped to a SyllabusTopic entity.
 *
 * Architecture:
 * Application Use Case layer. Thin orchestrator that maps the domain model
 * to database entities and delegates persistence to the repository port.
 */

import type { SyllabusTopicRepo } from '../ports/repositories';
import type { IdGenerator } from '../ports/system';
import type { Syllabus } from '../../domain/entities/syllabus';
import type { GoalId, SyllabusTopicId } from '../../domain/values/ids';
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';

export interface SaveSyllabusInput {
  goalId: GoalId;
  syllabus: Syllabus;
}

export function makeSaveSyllabus(deps: {
  syllabusTopicRepo: SyllabusTopicRepo;
  ids: IdGenerator;
}) {
  return async function saveSyllabus(input: SaveSyllabusInput): Promise<void> {
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] [saveSyllabus] START goalId="${input.goalId}" topicsCount=${input.syllabus.sections.flatMap(s => s.pages).length}`,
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
          sourceId: null,
        });
      }
    }

    await deps.syllabusTopicRepo.createMany(topics);

    console.log(
      `[${new Date().toISOString()}] [saveSyllabus] DONE goalId="${input.goalId}" savedCount=${topics.length}`,
    );
  };
}
