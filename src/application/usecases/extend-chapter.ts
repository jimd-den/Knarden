import { segmentText } from '../../domain/services/segmentation';
import type { Passage } from '../../domain/entities/passage';
import type { SourceSection } from '../../domain/entities/source-section';
import type { GoalId, PassageId, SectionId, SourceId } from '../../domain/values/ids';
import type { ChapterWriterPort } from '../ports/ai';
import type { PassageRepo, SourceRepo } from '../ports/repositories';
import type { IdGenerator } from '../ports/system';

export interface ExtendChapterInput {
  sourceId: SourceId;
  goalId: GoalId;
  goalTitle: string;
  extensionRequest: string;
}

export function makeExtendChapter(deps: {
  chapterWriter: ChapterWriterPort;
  sourceRepo: SourceRepo;
  passageRepo: PassageRepo;
  ids: IdGenerator;
}) {
  return async function extendChapter(input: ExtendChapterInput): Promise<void> {
    const source = await deps.sourceRepo.getById(input.sourceId);
    if (!source) throw new Error('Source not found.');

    const existingPassages = await deps.passageRepo.listBySource(input.sourceId);
    const sentences = existingPassages.map((p) => p.text);

    const extensionText = await deps.chapterWriter.extendChapter({
      chapterTitle: source.title,
      goalTitle: input.goalTitle,
      sentences,
      extensionRequest: input.extensionRequest,
    });

    const newSentences: string[] = [];
    for (const paragraph of segmentText(extensionText)) {
      for (const sentence of paragraph.sentences) newSentences.push(sentence);
    }

    if (newSentences.length === 0) throw new Error('The AI returned no readable sentences.');

    const maxOrder = existingPassages.length > 0 ? Math.max(...existingPassages.map((p) => p.order)) : -1;
    const sectionOrder = existingPassages.length > 0 ? maxOrder + 1000 : 0;

    const sectionTitle = `Extension: ${input.extensionRequest.slice(0, 60)}`;
    const section: SourceSection = {
      id: deps.ids.newId() as SectionId,
      sourceId: input.sourceId,
      title: sectionTitle,
      order: sectionOrder,
    };

    let passageOrder = maxOrder + 1;
    const passages: Passage[] = newSentences.map((text) => ({
      id: deps.ids.newId() as PassageId,
      sectionId: section.id,
      sourceId: input.sourceId,
      order: passageOrder++,
      text,
    }));

    await deps.sourceRepo.appendSection(input.sourceId, section, passages);
  };
}
