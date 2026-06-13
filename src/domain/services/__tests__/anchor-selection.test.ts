/**
 * Tests for the Anchor Article Selection domain service.
 *
 * Business context:
 * The anchor selector must keep the syllabus close to the learner's goal by
 * picking ONE best article per topic — re-ranking by goal usefulness rather
 * than trusting search position or encyclopedic centrality. These tests prove
 * that historically/topically adjacent pages are penalised and never win the
 * anchor slot over a genuinely goal-relevant page.
 */

import { selectAnchorArticle } from '../anchor-selection';

describe('selectAnchorArticle', () => {
  it('penalises off-target pages that are historically related but not goal-relevant', () => {
    const result = selectAnchorArticle({
      topicTitle: 'Photosynthesis',
      // The off-target "History of…" page is listed FIRST (as search often does).
      candidates: [
        { title: 'History of photosynthesis research', pageid: 1 },
        { title: 'Photosynthesis', pageid: 2 },
      ],
      contextTerms: ['photosynthesis', 'plants', 'light', 'energy'],
    });

    // The concept page wins despite ranking second in search order.
    expect(result.anchor?.title).toBe('Photosynthesis');

    // The off-target page is flagged and scored below the concept page.
    const offTarget = result.ranked.find(
      (c) => c.title === 'History of photosynthesis research',
    )!;
    expect(offTarget.offTarget).toBe(true);
    expect(offTarget.score).toBeLessThan(result.anchor!.score);
    expect(offTarget.reason).toMatch(/adjacent/i);
  });

  it('does not blindly take the top search result when a lower hit is the exact concept', () => {
    const result = selectAnchorArticle({
      topicTitle: 'Qubit',
      candidates: [
        { title: 'List of quantum processors', pageid: 1 },
        { title: 'Qubit', pageid: 2 },
      ],
      contextTerms: ['qubit', 'quantum'],
    });

    expect(result.anchor?.title).toBe('Qubit');
    expect(result.anchor?.pageid).toBe(2);
    // Near-misses are explained for the UI.
    expect(result.rejected[0]?.title).toBe('List of quantum processors');
    expect(result.rejected[0]?.reason).toBeTruthy();
  });

  it('breaks ties by original search order so it never reorders gratuitously', () => {
    const result = selectAnchorArticle({
      topicTitle: 'Memory',
      candidates: [
        { title: 'Memory', pageid: 1 },
        { title: 'Memory (disambiguation)', pageid: 2 },
      ],
      contextTerms: [],
    });

    expect(result.anchor?.title).toBe('Memory');
    // The disambiguation page is off-target and ranks last.
    expect(result.ranked[result.ranked.length - 1]?.title).toBe('Memory (disambiguation)');
  });

  it('returns no anchor when there are no candidates', () => {
    const result = selectAnchorArticle({ topicTitle: 'Anything', candidates: [] });
    expect(result.anchor).toBeNull();
    expect(result.ranked).toHaveLength(0);
  });
});
