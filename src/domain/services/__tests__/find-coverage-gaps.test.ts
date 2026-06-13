/**
 * Tests for the Coverage Gap Detection domain service.
 *
 * Business context:
 * The living textbook must account for the whole goal. These tests prove that
 * mini-goals with no source-backed topic surface as gap chapters, while
 * covered mini-goals do not.
 */

import { findCoverageGaps } from '../find-coverage-gaps';

describe('findCoverageGaps', () => {
  const miniGoals = [
    { id: 'mg-1', title: 'Understand neural networks', successCriterion: 'Explain backpropagation' },
    { id: 'mg-2', title: 'Apply regression', successCriterion: 'Fit a linear regression' },
  ];

  it('reports a gap for each mini-goal that no topic covers', () => {
    const gaps = findCoverageGaps({
      miniGoals,
      // Only mg-1 is covered by a source-backed topic.
      topics: [{ miniGoalId: 'mg-1' }, { miniGoalId: null }],
      goalTitle: 'Machine learning',
    });

    expect(gaps).toHaveLength(1);
    expect(gaps[0]!.miniGoalId).toBe('mg-2');
    expect(gaps[0]!.title).toBe('Apply regression');
    // The note explains why the chapter helps reach the goal.
    expect(gaps[0]!.whyHelpful).toContain('Machine learning');
    expect(gaps[0]!.whyHelpful.toLowerCase()).toContain('linear regression');
  });

  it('returns no gaps when every mini-goal is covered', () => {
    const gaps = findCoverageGaps({
      miniGoals,
      topics: [{ miniGoalId: 'mg-1' }, { miniGoalId: 'mg-2' }],
      goalTitle: 'Machine learning',
    });
    expect(gaps).toEqual([]);
  });

  it('reports all mini-goals as gaps when nothing is covered', () => {
    const gaps = findCoverageGaps({ miniGoals, topics: [], goalTitle: 'Machine learning' });
    expect(gaps.map((g) => g.miniGoalId)).toEqual(['mg-1', 'mg-2']);
  });
});
