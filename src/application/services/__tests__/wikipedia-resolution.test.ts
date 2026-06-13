import { makeWikipediaResolutionService } from '../wikipedia-resolution';
import type { PromptUnderstandingPort } from '../../../application/ports/ai';
import type { MediaWikiPort } from '../../../domain/ports/mediawiki';

/**
 * Literate Documentation:
 * This test validates the Wikipedia Resolution Service which orchestrates prompt understanding
 * (using LLM capabilities via PromptUnderstandingPort) and resolving the decomposed topics
 * to canonical Wikipedia articles (using MediaWikiPort search). Topics carry mini-goal
 * provenance from the AI decomposition, and that provenance survives resolution.
 * In Clean Architecture, this acts as an application service coordinating multiple ports
 * to produce canonical seed pages.
 */

function makeMediaWiki(searchImpl: (query: string) => Promise<{ title: string; pageid: number }[]>): MediaWikiPort {
  return {
    search: jest.fn().mockImplementation(searchImpl),
    getCategoriesAndLinks: jest.fn(),
    getCategoryMembers: jest.fn(),
    getPageSections: jest.fn(),
    getPageText: jest.fn(),
    getPagePlainText: jest.fn(),
  };
}

describe('Wikipedia Resolution Service', () => {
  it('decomposes the goal into topics and resolves them to unique Wikipedia seed pages with provenance', async () => {
    // Arrange
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([
        { title: 'Quantum computing', miniGoalId: null },
        { title: 'Qubit', miniGoalId: 'mg-1' },
        { title: 'Quantum algorithm', miniGoalId: 'mg-2' },
      ]),
    };

    const mockMediaWiki = makeMediaWiki(async (query: string) => {
      if (query === 'Quantum computing') {
        return [
          { title: 'Quantum computing', pageid: 1 },
          { title: 'Quantum computer', pageid: 2 },
        ];
      }
      if (query === 'Qubit') {
        return [{ title: 'Qubit', pageid: 3 }];
      }
      if (query === 'Quantum algorithm') {
        return [{ title: 'Quantum algorithm', pageid: 4 }];
      }
      return [];
    });

    const service = makeWikipediaResolutionService({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    // Act
    const request = {
      prompt: 'learn quantum computing',
      outcomeStatement: 'Understand how quantum computers work',
      miniGoals: [
        { id: 'mg-1', title: 'Understand qubits' },
        { id: 'mg-2', title: 'Study quantum algorithms' },
      ],
    };
    const seedPages = await service.resolveSeedPages(request);

    // Assert: the AI sees the full goal context, not just the title.
    expect(mockPromptUnderstanding.understandPrompt).toHaveBeenCalledWith(request);
    expect(mockMediaWiki.search).toHaveBeenCalledTimes(3);

    // Verify unique resolved pages with mini-goal provenance preserved. The
    // anchor selector re-ranks candidates by goal usefulness: for "Quantum
    // computing" it keeps the exact-match page (pageid 1), not just index 0.
    expect(seedPages.map((s) => ({ page: s.page, miniGoalId: s.miniGoalId }))).toEqual([
      { page: { title: 'Quantum computing', pageid: 1 }, miniGoalId: null },
      { page: { title: 'Qubit', pageid: 3 }, miniGoalId: 'mg-1' },
      { page: { title: 'Quantum algorithm', pageid: 4 }, miniGoalId: 'mg-2' },
    ]);
  });

  it('does not blindly trust the top search result: an off-target lead is rejected for the goal-relevant page', async () => {
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([{ title: 'Photosynthesis', miniGoalId: null }]),
    };

    // The search API returns an off-target "History of…" page FIRST.
    const mockMediaWiki = makeMediaWiki(async (query: string) => {
      if (query === 'Photosynthesis') {
        return [
          { title: 'History of photosynthesis research', pageid: 50 },
          { title: 'Photosynthesis', pageid: 51 },
        ];
      }
      return [];
    });

    const service = makeWikipediaResolutionService({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    const seedPages = await service.resolveSeedPages({
      prompt: 'understand photosynthesis',
      outcomeStatement: 'Explain how plants convert light into energy',
    });

    expect(seedPages).toHaveLength(1);
    // The exact concept page wins over the historically-related top hit.
    expect(seedPages[0]!.page).toEqual({ title: 'Photosynthesis', pageid: 51 });
    // And the rejected near-miss carries a reason for the UI.
    expect(seedPages[0]!.rejectedCandidates?.[0]?.title).toBe(
      'History of photosynthesis research',
    );
  });

  it('filters out search failures and deduplicates pages, preferring mini-goal provenance', async () => {
    // Arrange: two topics resolve to the same page; one carries provenance.
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([
        { title: 'ML', miniGoalId: null },
        { title: 'Machine learning', miniGoalId: 'mg-1' },
        { title: 'Nonexistent', miniGoalId: null },
      ]),
    };

    const mockMediaWiki = makeMediaWiki(async (query: string) => {
      if (query === 'ML' || query === 'Machine learning') {
        return [{ title: 'Machine learning', pageid: 10 }];
      }
      return [];
    });

    const service = makeWikipediaResolutionService({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    // Act
    const seedPages = await service.resolveSeedPages({ prompt: 'learn ML' });

    // Assert
    expect(seedPages.map((s) => ({ page: s.page, miniGoalId: s.miniGoalId }))).toEqual([
      { page: { title: 'Machine learning', pageid: 10 }, miniGoalId: 'mg-1' },
    ]);
  });
});
