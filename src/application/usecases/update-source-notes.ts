import type { SourceId } from '../../domain/values/ids';
import type { SourceRepo } from '../ports/repositories';

export function makeUpdateSourceNotes(deps: { sourceRepo: SourceRepo }) {
  return async function updateSourceNotes(sourceId: SourceId, notes: string | null): Promise<void> {
    await deps.sourceRepo.updateUserNotes(sourceId, notes);
  };
}
