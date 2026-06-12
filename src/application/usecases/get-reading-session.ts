import type { Passage } from '../../domain/entities/passage';
import type { Source } from '../../domain/entities/source';
import type { SourceId } from '../../domain/values/ids';
import type { PassageRepo, ReadingProgressRepo, SourceRepo } from '../ports/repositories';

export interface ReadingSession {
  source: Source;
  passages: Passage[];
  /** Index of the sentence to show first (the saved cursor, else 0). */
  currentIndex: number;
}

export function makeGetReadingSession(deps: {
  sourceRepo: SourceRepo;
  passageRepo: PassageRepo;
  readingProgressRepo: ReadingProgressRepo;
}) {
  return async function getReadingSession(sourceId: SourceId): Promise<ReadingSession> {
    const source = await deps.sourceRepo.getById(sourceId);
    if (!source) throw new Error('Source not found.');

    const passages = await deps.passageRepo.listBySource(sourceId);
    const progress = await deps.readingProgressRepo.getBySource(sourceId);

    let currentIndex = 0;
    if (progress) {
      const i = passages.findIndex((p) => p.id === progress.passageId);
      if (i >= 0) currentIndex = i;
    }
    return { source, passages, currentIndex };
  };
}
