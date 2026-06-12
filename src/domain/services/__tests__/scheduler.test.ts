import type { GoalId, QuestionId } from '../../values/ids';
import { initialMastery, schedule } from '../scheduler';

const qid = 'q1' as QuestionId;
const gid = 'g1' as GoalId;
const now = new Date('2026-06-11T12:00:00Z');

const fresh = () => initialMastery(qid, gid, now);

describe('initialMastery', () => {
  it('is due immediately with default easiness', () => {
    const m = fresh();
    expect(m.dueAt).toEqual(now);
    expect(m.easiness).toBe(2.5);
    expect(m.repetitions).toBe(0);
    expect(m.lapses).toBe(0);
    expect(m.lastReviewedAt).toBeNull();
  });
});

describe('schedule', () => {
  it('good: first review → 1 day, second → 3 days, then interval × easiness', () => {
    let m = schedule(fresh(), 'good', now);
    expect(m.repetitions).toBe(1);
    expect(m.intervalDays).toBe(1);
    expect(m.dueAt).toEqual(new Date('2026-06-12T12:00:00Z'));

    m = schedule(m, 'good', m.dueAt);
    expect(m.repetitions).toBe(2);
    expect(m.intervalDays).toBe(3);

    const third = schedule(m, 'good', m.dueAt);
    expect(third.repetitions).toBe(3);
    expect(third.intervalDays).toBe(Math.round(3 * 2.5));
  });

  it('easy: boosts interval and easiness, clamped at 2.8', () => {
    let m = schedule(fresh(), 'easy', now);
    expect(m.intervalDays).toBe(2); // max(2, round(1 * 1.3))
    expect(m.easiness).toBe(2.6);

    m = { ...m, easiness: 2.79 };
    m = schedule(m, 'easy', now);
    expect(m.easiness).toBe(2.8);
  });

  it('forgot: resets repetitions, counts a lapse, retries in 10 minutes', () => {
    const reviewed = schedule(schedule(fresh(), 'good', now), 'good', now);
    const lapsed = schedule(reviewed, 'forgot', now);
    expect(lapsed.repetitions).toBe(0);
    expect(lapsed.lapses).toBe(1);
    expect(lapsed.intervalDays).toBe(0);
    expect(lapsed.dueAt).toEqual(new Date(now.getTime() + 10 * 60 * 1000));
    expect(lapsed.easiness).toBe(2.3);
  });

  it('forgot: easiness never drops below 1.3', () => {
    let m = { ...fresh(), easiness: 1.35 };
    m = schedule(m, 'forgot', now);
    expect(m.easiness).toBe(1.3);
  });

  it('partial: grows interval slowly without advancing repetitions', () => {
    const reviewed = schedule(schedule(fresh(), 'good', now), 'good', now); // interval 3
    const partial = schedule(reviewed, 'partial', now);
    expect(partial.repetitions).toBe(2);
    expect(partial.intervalDays).toBe(4); // round(3 * 1.2)
    expect(partial.easiness).toBeCloseTo(2.45);
  });

  it('partial on a fresh item still schedules at least 1 day out', () => {
    const m = schedule(fresh(), 'partial', now);
    expect(m.intervalDays).toBe(1);
  });

  it('is deterministic: same inputs, same output', () => {
    const a = schedule(fresh(), 'good', now);
    const b = schedule(fresh(), 'good', now);
    expect(a).toEqual(b);
  });

  it('records lastReviewedAt on every grade', () => {
    for (const grade of ['forgot', 'partial', 'good', 'easy'] as const) {
      expect(schedule(fresh(), grade, now).lastReviewedAt).toEqual(now);
    }
  });
});
