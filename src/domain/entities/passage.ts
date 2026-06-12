import type { PassageId, SectionId, SourceId } from '../values/ids';

/** One sentence. The atomic unit of the whole product. */
export interface Passage {
  id: PassageId;
  sectionId: SectionId;
  sourceId: SourceId;
  /** Global reading order within the source. */
  order: number;
  text: string;
}
