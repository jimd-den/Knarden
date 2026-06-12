import { deriveGardenState, type GoalAggregates } from '../derive-garden-state';

const now = new Date('2026-06-11T12:00:00Z');
const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);

const base: GoalAggregates = {
  approvedMiniGoals: 0,
  totalQuestions: 0,
  dueCount: 0,
  minIntervalDays: null,
  recentForgotCount: 0,
  lastActivityAt: null,
  hasAnyProgress: false,
};

describe('deriveGardenState', () => {
  it('planted: nothing has happened yet', () => {
    expect(deriveGardenState(base, now)).toBe('planted');
  });

  it('growing: any progress with recent activity', () => {
    expect(
      deriveGardenState({ ...base, hasAnyProgress: true, lastActivityAt: daysAgo(1) }, now),
    ).toBe('growing');
  });

  it('stalled: progress but 7+ days of silence', () => {
    expect(
      deriveGardenState({ ...base, hasAnyProgress: true, lastActivityAt: daysAgo(7) }, now),
    ).toBe('stalled');
  });

  it('growing right up to the stall boundary', () => {
    const justUnder = new Date(now.getTime() - (7 * 24 * 60 * 60 * 1000 - 1));
    expect(
      deriveGardenState({ ...base, hasAnyProgress: true, lastActivityAt: justUnder }, now),
    ).toBe('growing');
  });

  it('reviewing: due items outrank stalled', () => {
    expect(
      deriveGardenState(
        { ...base, hasAnyProgress: true, lastActivityAt: daysAgo(10), dueCount: 2 },
        now,
      ),
    ).toBe('reviewing');
  });

  const harvestable: GoalAggregates = {
    approvedMiniGoals: 3,
    totalQuestions: 12,
    dueCount: 0,
    minIntervalDays: 21,
    recentForgotCount: 0,
    lastActivityAt: daysAgo(2),
    hasAnyProgress: true,
  };

  it('readyToHarvest: everything strong and stable', () => {
    expect(deriveGardenState(harvestable, now)).toBe('readyToHarvest');
  });

  it('not harvestable when intervals are short', () => {
    expect(deriveGardenState({ ...harvestable, minIntervalDays: 20 }, now)).toBe('growing');
  });

  it('not harvestable with recent lapses', () => {
    expect(deriveGardenState({ ...harvestable, recentForgotCount: 1 }, now)).toBe('growing');
  });

  it('not harvestable with items due — reviewing wins', () => {
    expect(deriveGardenState({ ...harvestable, dueCount: 1 }, now)).toBe('reviewing');
  });

  it('not harvestable without approved mini-goals', () => {
    expect(deriveGardenState({ ...harvestable, approvedMiniGoals: 0 }, now)).toBe('growing');
  });
});
