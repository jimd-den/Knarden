import type { Passage } from '../../domain/entities/passage';
import type { Source, SourceKind } from '../../domain/entities/source';
import type { SourceSection } from '../../domain/entities/source-section';
import { segmentText } from '../../domain/services/segmentation';
import type { GoalId, PassageId, SectionId, SourceId } from '../../domain/values/ids';
import type { SourceRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';

export interface AddSourceInput {
  goalId: GoalId;
  title: string;
  kind: SourceKind;
  attribution: string;
  /** For Wikipedia sources: the canonical page URL for CC BY-SA compliance. */
  wikipediaUrl?: string;
  /** Sections in reading order. Pasted text arrives as one untitled section. */
  sections: { title: string; text: string }[];
}

export function makeAddSource(deps: {
  sourceRepo: SourceRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  return async function addSource(input: AddSourceInput): Promise<Source> {
    const source: Source = {
      id: deps.ids.newId() as SourceId,
      goalId: input.goalId,
      title: input.title.trim(),
      kind: input.kind,
      attribution: input.attribution.trim(),
      wikipediaUrl: input.wikipediaUrl ?? null,
      createdAt: deps.clock.now(),
      userNotes: null,
    };

    const sections: SourceSection[] = [];
    const passages: Passage[] = [];
    let order = 0;

    for (const [sectionOrder, sectionInput] of input.sections.entries()) {
      const section: SourceSection = {
        id: deps.ids.newId() as SectionId,
        sourceId: source.id,
        title: sectionInput.title.trim(),
        order: sectionOrder,
      };
      sections.push(section);
      for (const paragraph of segmentText(sectionInput.text)) {
        for (const sentence of paragraph.sentences) {
          passages.push({
            id: deps.ids.newId() as PassageId,
            sectionId: section.id,
            sourceId: source.id,
            order: order++,
            text: sentence,
          });
        }
      }
    }

    if (passages.length === 0) {
      throw new Error('This source has no readable sentences.');
    }

    await deps.sourceRepo.createWithContent(source, sections, passages);
    return source;
  };
}
