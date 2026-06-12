import { makeWikipediaResolutionService } from '../wikipedia-resolution';
import type { PromptUnderstandingPort } from '../../../application/ports/ai';
import type { MediaWikiPort } from '../../../domain/ports/mediawiki';

/**
 * Literate Documentation:
 * This test validates the Wikipedia Resolution Service which orchestrates prompt understanding
 * (using LLM capabilities via PromptUnderstandingPort) and resolving the extracted topics
 * to canonical Wikipedia articles (using MediaWikiPort search).
 * In Clean Architecture, this acts as an application service coordinating multiple ports
 * to produce canonical seed pages.
 */

describe('Wikipedia Resolution Service', () => {
  it('takes a user prompt, extracts core subtopics, and resolves them to unique Wikipedia seed pages', async () => {
    // Arrange
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue(['quantum computing', 'qubits', 'quantum algorithm']),
    };

    const mockMediaWiki: MediaWikiPort = {
      search: jest.fn().mockImplementation(async (query: string) => {
        if (query === 'quantum computing') {
          return [
            { title: 'Quantum computing', pageid: 1 },
            { title: 'Quantum computer', pageid: 2 }
          ];
        }
        if (query === 'qubits') {
          return [
            { title: 'Qubit', pageid: 3 }
          ];
        }
        if (query === 'quantum algorithm') {
          return [
            { title: 'Quantum algorithm', pageid: 4 }
          ];
        }
        return [];
      }),
      getCategoriesAndLinks: jest.fn(),
      getCategoryMembers: jest.fn(),
      getPageText: jest.fn(),
      getPagePlainText: jest.fn(),
    };


    const service = makeWikipediaResolutionService({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    // Act
    const seedPages = await service.resolveSeedPages('learn quantum computing');

    // Assert
    expect(mockPromptUnderstanding.understandPrompt).toHaveBeenCalledWith('learn quantum computing');
    expect(mockMediaWiki.search).toHaveBeenCalledTimes(3);

    // Verify unique resolved pages (takes the top match from search results)
    expect(seedPages).toEqual([
      { title: 'Quantum computing', pageid: 1 },
      { title: 'Qubit', pageid: 3 },
      { title: 'Quantum algorithm', pageid: 4 }
    ]);
  });

  it('filters out search failures and duplicate resolved pages', async () => {
    // Arrange
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue(['ml', 'machine learning']),
    };

    const mockMediaWiki: MediaWikiPort = {
      search: jest.fn().mockImplementation(async (query: string) => {
        if (query === 'ml') {
          return [{ title: 'Machine learning', pageid: 10 }];
        }
        if (query === 'machine learning') {
          return [{ title: 'Machine learning', pageid: 10 }]; // duplicate
        }
        return [];
      }),
      getCategoriesAndLinks: jest.fn(),
      getCategoryMembers: jest.fn(),
      getPageText: jest.fn(),
      getPagePlainText: jest.fn(),
    };


    const service = makeWikipediaResolutionService({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    // Act
    const seedPages = await service.resolveSeedPages('learn ML');

    // Assert
    expect(seedPages).toEqual([
      { title: 'Machine learning', pageid: 10 }
    ]);
  });
});
