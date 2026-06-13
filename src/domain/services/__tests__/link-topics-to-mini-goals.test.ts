/**
 * Tests for the Topic ↔ Mini-Goal linking domain service.
 *
 * Business context: Saved syllabus topics must connect back to the learner's
 * mini-goals so the roadmap supports the goal structure. We verify both
 * linking signals — exact seed provenance and token-overlap fallback — plus
 * the no-signal and tie-breaking behaviours.
 */

import { linkTopicToMiniGoal, tokenize, type SeedOriginMap } from '../link-topics-to-mini-goals';
import type { MiniGoal } from '../../entities/mini-goal';
import type { GoalId, MiniGoalId } from '../../values/ids';

const goalId = 'g-1' as GoalId;

function mg(id: string, title: string, successCriterion: string, order: number): MiniGoal {
  return {
    id: id as MiniGoalId,
    goalId,
    title,
    successCriterion,
    order,
    status: 'approved',
  };
}

describe('tokenize', () => {
  it('lowercases, splits on non-alphanumerics, and drops stopwords and short tokens', () => {
    const tokens = tokenize('Understand the basics of Neural Networks!');
    expect(tokens.has('neural')).toBe(true);
    expect(tokens.has('networks')).toBe(true);
    expect(tokens.has('the')).toBe(false);
    expect(tokens.has('basics')).toBe(false);
    expect(tokens.has('of')).toBe(false);
  });
});

describe('linkTopicToMiniGoal', () => {
  const miniGoals = [
    mg('mg-1', 'Understand neural networks', 'Can explain backpropagation', 1),
    mg('mg-2', 'Apply regression models', 'Can fit a linear regression', 2),
  ];

  it('prefers exact seed provenance over token overlap', () => {
    const seedOrigins: SeedOriginMap = new Map([
      ['Linear regression', 'mg-1' as MiniGoalId],
    ]);
    // Token overlap alone would pick mg-2 ("regression"), but the seed that
    // discovered this topic came from mg-1.
    const result = linkTopicToMiniGoal(
      { title: 'Regression analysis', discoveredViaSeed: 'Linear regression' },
      miniGoals,
      seedOrigins,
    );
    expect(result).toBe('mg-1');
  });

  it('falls back to token overlap when the seed has no mini-goal origin', () => {
    const seedOrigins: SeedOriginMap = new Map([['Machine learning', null]]);
    const result = linkTopicToMiniGoal(
      { title: 'Backpropagation in neural networks', discoveredViaSeed: 'Machine learning' },
      miniGoals,
      seedOrigins,
    );
    expect(result).toBe('mg-1');
  });

  it('links by title and success-criterion overlap', () => {
    const result = linkTopicToMiniGoal({ title: 'Linear regression' }, miniGoals);
    expect(result).toBe('mg-2');
  });

  it('returns null when nothing overlaps', () => {
    const result = linkTopicToMiniGoal({ title: 'Quantum entanglement' }, miniGoals);
    expect(result).toBeNull();
  });

  it('breaks overlap ties by preferring the earlier mini-goal', () => {
    const tied = [
      mg('mg-a', 'Study convolution layers', 'Knows convolution', 2),
      mg('mg-b', 'Visualise convolution filters', 'Plots convolution', 1),
    ];
    const result = linkTopicToMiniGoal({ title: 'Convolution' }, tied);
    expect(result).toBe('mg-b');
  });

  it('returns null when there are no mini-goals', () => {
    expect(linkTopicToMiniGoal({ title: 'Neural network' }, [])).toBeNull();
  });
});
