import type { GardenState } from '../values/garden-state';

/** Per-goal aggregates assembled by the overview read model. */
export interface GoalAggregates {
  approvedMiniGoals: number;
  totalQuestions: number;
  /** Mastery rows currently due (dueAt <= now). */
  dueCount: number;
  /** Smallest interval across the goal's mastery rows; null if none. */
  minIntervalDays: number | null;
  /** Attempts graded 'forgot' in the last 14 days. */
  recentForgotCount: number;
  /** Most recent reading, note, or answer activity. */
  lastActivityAt: Date | null;
  /** Any reading progress, note, or attempt exists. */
  hasAnyProgress: boolean;
}

const STALL_DAYS = 7;
const HARVEST_INTERVAL_DAYS = 21;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Garden state is derived truth, never a stored flag.
 * Precedence: readyToHarvest > reviewing > stalled > growing > planted.
 */
export function deriveGardenState(a: GoalAggregates, now: Date): GardenState {
  const readyToHarvest =
    a.approvedMiniGoals > 0 &&
    a.totalQuestions > 0 &&
    a.dueCount === 0 &&
    a.recentForgotCount === 0 &&
    a.minIntervalDays !== null &&
    a.minIntervalDays >= HARVEST_INTERVAL_DAYS;
  if (readyToHarvest) return 'readyToHarvest';

  if (a.dueCount > 0) return 'reviewing';

  if (
    a.hasAnyProgress &&
    a.lastActivityAt !== null &&
    now.getTime() - a.lastActivityAt.getTime() >= STALL_DAYS * MS_PER_DAY
  ) {
    return 'stalled';
  }

  if (a.hasAnyProgress) return 'growing';

  return 'planted';
}
