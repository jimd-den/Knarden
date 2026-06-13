/**
 * Tests for the Syllabus Research Service — the iterative research loop
 * behind the living status report.
 *
 * Business context: The AI proposes searches, observes what Wikipedia
 * actually returned, and deliberates round by round; the learner's guidance
 * steers every round. We verify the loop mechanics, the anti-hallucination
 * seed validation, event emission, and guidance pass-through.
 */

import { makeSyllabusResearchService } from '../syllabus-research';
import type { ResearchEvent } from '../syllabus-research';
import type { SyllabusResearchPort } from '../../ports/ai';
import type { MediaWikiPort } from '../../../domain/ports/mediawiki';

function makeMediaWiki(
  searchResults: Record<string, { title: string; pageid: number }[]>,
  categories: Record<string, string[]> = {},
): MediaWikiPort {
  return {
    search: jest.fn().mockImplementation(async (q: string) => searchResults[q] ?? []),
    getCategoriesAndLinks: jest.fn().mockImplementation(async (title: string) => ({
      categories: categories[title] ?? [],
      links: [],
    })),
    getCategoryMembers: jest.fn(),
    getPageSections: jest.fn(),
    getPageText: jest.fn(),
    getPagePlainText: jest.fn(),
  };
}

describe('Syllabus Research Service', () => {
  it('runs the deliberation loop: propose → observe → accept, recording rounds', async () => {
    const research: SyllabusResearchPort = {
      deliberate: jest
        .fn()
        // Round 1: no observations yet — propose searches.
        .mockResolvedValueOnce({
          topicClusters: ['Supervised learning', 'Neural networks'],
          assumptions: ['Learner wants ML fundamentals'],
          reasoning: 'Starting broad.',
          acceptedSeeds: [],
          nextQueries: [
            { query: 'machine learning', miniGoalId: null },
            { query: 'neural networks', miniGoalId: 'mg-1' },
          ],
        })
        // Round 2: observations in — accept and finish.
        .mockResolvedValueOnce({
          topicClusters: [],
          assumptions: ['Learner wants ML fundamentals'],
          reasoning: 'Both searches landed on solid articles.',
          acceptedSeeds: [
            { title: 'Machine learning', miniGoalId: null },
            { title: 'Artificial neural network', miniGoalId: 'mg-1' },
          ],
          nextQueries: [],
        }),
    };

    const mediawiki = makeMediaWiki({
      'machine learning': [{ title: 'Machine learning', pageid: 1 }],
      'neural networks': [{ title: 'Artificial neural network', pageid: 2 }],
    });

    const service = makeSyllabusResearchService({ research, mediawiki });
    const session = await service.research({
      goal: { prompt: 'machine learning' },
    });

    expect(session.rounds).toHaveLength(2);
    expect(session.rounds[0]!.topicClusters).toEqual(['Supervised learning', 'Neural networks']);
    expect(session.rounds[1]!.topicClusters).toEqual([]);
    expect(session.seeds).toEqual([
      { title: 'Machine learning', miniGoalId: null },
      { title: 'Artificial neural network', miniGoalId: 'mg-1' },
    ]);

    // Round 2 deliberation received the observations from round 1's queries.
    const secondCall = (research.deliberate as jest.Mock).mock.calls[1][0];
    expect(secondCall.observations).toHaveLength(2);
    expect(secondCall.observations[0].topMatch).toBe('Machine learning');
  });

  it('rejects accepted seeds that never appeared in any observation (anti-hallucination)', async () => {
    const research: SyllabusResearchPort = {
      deliberate: jest
        .fn()
        .mockResolvedValueOnce({
          topicClusters: ['Quantum computing'],
          assumptions: [],
          reasoning: 'r1',
          acceptedSeeds: [],
          nextQueries: [{ query: 'quantum computing', miniGoalId: null }],
        })
        .mockResolvedValueOnce({
          topicClusters: [],
          assumptions: [],
          reasoning: 'r2',
          acceptedSeeds: [
            { title: 'Quantum computing', miniGoalId: null },
            { title: 'Totally invented page', miniGoalId: null },
          ],
          nextQueries: [],
        }),
    };

    const mediawiki = makeMediaWiki({
      'quantum computing': [{ title: 'Quantum computing', pageid: 1 }],
    });

    const service = makeSyllabusResearchService({ research, mediawiki });
    const session = await service.research({ goal: { prompt: 'quantum' } });

    expect(session.seeds).toEqual([{ title: 'Quantum computing', miniGoalId: null }]);
  });

  it('passes learner guidance into every deliberation and emits live events', async () => {
    const research: SyllabusResearchPort = {
      deliberate: jest
        .fn()
        .mockResolvedValueOnce({
          topicClusters: ['Transformer architecture'],
          assumptions: ['a'],
          reasoning: 'r1',
          acceptedSeeds: [],
          nextQueries: [{ query: 'transformers', miniGoalId: null }],
        })
        .mockResolvedValueOnce({
          topicClusters: [],
          assumptions: ['a'],
          reasoning: 'r2',
          acceptedSeeds: [{ title: 'Transformer (deep learning)', miniGoalId: null }],
          nextQueries: [],
        }),
    };

    const mediawiki = makeMediaWiki({
      transformers: [{ title: 'Transformer (deep learning)', pageid: 1 }],
    });

    const events: ResearchEvent[] = [];
    const service = makeSyllabusResearchService({ research, mediawiki });
    await service.research({
      goal: { prompt: 'deep learning' },
      userGuidance: 'focus on modern architectures, skip history',
      onEvent: (e) => events.push(e),
    });

    for (const call of (research.deliberate as jest.Mock).mock.calls) {
      expect(call[0].userGuidance).toBe('focus on modern architectures, skip history');
    }

    const kinds = events.map((e) => e.kind);
    expect(kinds).toContain('deliberating');
    expect(kinds).toContain('searching');
    expect(kinds).toContain('observed');
    expect(kinds).toContain('round-complete');
  });

  it('stops at maxRounds even when the AI keeps proposing queries', async () => {
    const research: SyllabusResearchPort = {
      deliberate: jest.fn().mockResolvedValue({
        topicClusters: [],
        assumptions: [],
        reasoning: 'never satisfied',
        acceptedSeeds: [],
        nextQueries: [{ query: 'more', miniGoalId: null }],
      }),
    };
    const mediawiki = makeMediaWiki({ more: [{ title: 'More', pageid: 1 }] });

    const service = makeSyllabusResearchService({ research, mediawiki });
    const session = await service.research({
      goal: { prompt: 'anything' },
      maxRounds: 2,
    });

    expect(session.rounds).toHaveLength(2);
    expect(research.deliberate).toHaveBeenCalledTimes(2);
  });
});
