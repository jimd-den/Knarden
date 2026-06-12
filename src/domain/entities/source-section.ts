import type { SectionId, SourceId } from '../values/ids';

/**
 * One default section per pasted source; bundled samples may have several.
 * This is the seam where the future syllabus structure attaches.
 */
export interface SourceSection {
  id: SectionId;
  sourceId: SourceId;
  title: string;
  order: number;
}
