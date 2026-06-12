/**
 * Motion presets for the four motion moments in scope: sentence entry,
 * sentence exit, feedback layer reveal, garden growth tick.
 *
 * `off` keeps durations at 0 — state still changes instantly, so fast
 * readers never wait. OS reduced-motion forces `off` (see useMotion).
 */
export type MotionLevel = 'off' | 'minimal' | 'soft';

export interface MotionSpec {
  /** New sentence arriving on stage. */
  sentenceEnter: number;
  /** Old sentence leaving. */
  sentenceExit: number;
  /** Delay between feedback layers (right → missing → revisit). */
  feedbackStagger: number;
  /** Generic fade/settle for cards and garden state changes. */
  settle: number;
  /** Vertical drift distance for entering text, in px. */
  enterDrift: number;
}

export const motionPresets: Record<MotionLevel, MotionSpec> = {
  off: {
    sentenceEnter: 0,
    sentenceExit: 0,
    feedbackStagger: 0,
    settle: 0,
    enterDrift: 0,
  },
  minimal: {
    sentenceEnter: 160,
    sentenceExit: 110,
    feedbackStagger: 70,
    settle: 140,
    enterDrift: 4,
  },
  soft: {
    sentenceEnter: 300,
    sentenceExit: 190,
    feedbackStagger: 140,
    settle: 240,
    enterDrift: 10,
  },
};
