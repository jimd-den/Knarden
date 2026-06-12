import type { Clock } from '../../application/ports/system';

/**
 * Real clock with a dev-only offset so garden states and review
 * schedules can be "time traveled" during manual verification.
 */
let devOffsetMs = 0;

export function setDevClockOffsetDays(days: number): void {
  if (__DEV__) devOffsetMs = days * 24 * 60 * 60 * 1000;
}

export function getDevClockOffsetDays(): number {
  return devOffsetMs / (24 * 60 * 60 * 1000);
}

export const expoClock: Clock = {
  now: () => new Date(Date.now() + devOffsetMs),
};
