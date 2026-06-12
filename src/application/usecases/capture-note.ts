import type { Note, NoteKind } from '../../domain/entities/note';
import type { NoteId, PassageId } from '../../domain/values/ids';
import type { ReframeMode } from '../../domain/values/reframe-mode';
import type { NoteRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';

export function makeCaptureNote(deps: {
  noteRepo: NoteRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  return async function captureNote(input: {
    passageId: PassageId;
    kind: NoteKind;
    body: string;
    reframeMode?: ReframeMode;
  }): Promise<Note> {
    const note: Note = {
      id: deps.ids.newId() as NoteId,
      passageId: input.passageId,
      kind: input.kind,
      reframeMode: input.reframeMode ?? null,
      body: input.body.trim(),
      createdAt: deps.clock.now(),
    };
    await deps.noteRepo.create(note);
    return note;
  };
}
