import type { NoteId, PassageId } from '../values/ids';
import type { ReframeMode } from '../values/reframe-mode';

export type NoteKind = 'note' | 'reframe';

export interface Note {
  id: NoteId;
  passageId: PassageId;
  kind: NoteKind;
  /** Set when kind === 'reframe'. */
  reframeMode: ReframeMode | null;
  body: string;
  createdAt: Date;
}
