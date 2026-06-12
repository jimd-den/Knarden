/**
 * The layered reveal: what was right, what was missing, what to revisit.
 * Drives both the scheduler grade and the staggered feedback animation.
 */
export interface RecallFeedback {
  right: string[];
  missing: string[];
  revisit: string[];
}
