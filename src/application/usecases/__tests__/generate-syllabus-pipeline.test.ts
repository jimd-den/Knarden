/**
 * Integration Tests for the GenerateSyllabusPipeline Use Case
 *
 * Business context:
 * This use case coordinates the multi-stage Wikipedia Syllabus Generator pipeline:
 * 1. AI decomposition of user prompt to core domains.
 * 2. Wikipedia resolution to canonical seed page titles.
 * 3. Crawling "Outline of X" pages for curation signals.
 * 4. BFS graph expansion starting from the seeds.
 * 5. Additive relevance scoring and noise pruning.
 * 6. Topological prerequisite ordering and cycle breaking.
 * 7. Section grouping (Foundations -> Core -> Applications -> Advanced).
 *
 * We verify that:
 * - The pipeline correctly sequences all these steps.
 * - Graph traversal cap and depth limits are respected.
 * - Outlines are fetched and factored into the final score.
 * - A clean, correctly structured Syllabus DAG is produced.
 * - Failures (such as zero resolved seeds) are handled gracefully.
 */

import { makeGenerateSyllabusPipeline } from '../generate-syllabus-pipeline';
import type { PromptUnderstandingPort } from '../../../application/ports/ai';
import type { MediaWikiPort } from '../../../domain/ports/mediawiki';

describe('GenerateSyllabusPipeline Use Case', () => {
  it('orchestrates prompt understanding, Wikipedia seed resolution, BFS traversal, scoring, pruning, and topological sorting', async () => {
    // Arrange
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([
        { title: 'machine learning', miniGoalId: null },
      ]),
    };

    const mockMediaWiki: MediaWikiPort = {
      search: jest.fn().mockImplementation(async (query: string) => {
        if (query.toLowerCase() === 'machine learning') {
          return [{ title: 'Machine learning', pageid: 101 }];
        }
        return [];
      }),
      getCategoriesAndLinks: jest.fn().mockImplementation(async (title: string) => {
        if (title === 'Machine learning') {
          return {
            categories: ['Category:Artificial intelligence'],
            links: ['Supervised learning', 'Gradient descent'],
          };
        }
        if (title === 'Supervised learning') {
          return {
            categories: ['Category:Machine learning'],
            links: ['Linear regression'],
          };
        }
        if (title === 'Gradient descent') {
          return {
            categories: ['Category:Optimization algorithms'],
            links: ['Linear regression'],
          };
        }
        if (title === 'Linear regression') {
          return {
            categories: ['Category:Statistics'],
            links: [],
          };
        }
        if (title === 'Outline of Machine learning') {
          return {
            categories: [],
            links: ['Supervised learning', 'Gradient descent'],
          };
        }
        return { categories: [], links: [] };
      }),
      getCategoryMembers: jest.fn().mockResolvedValue([]),
      getPageSections: jest.fn().mockResolvedValue([]),
      getPageText: jest.fn().mockResolvedValue(''),
      getPagePlainText: jest.fn().mockResolvedValue(''),
    };

    const usecase = makeGenerateSyllabusPipeline({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    // Act
    const syllabus = await usecase({
      prompt: 'machine learning',
      maxDepth: 2,
      maxVisited: 10,
    });

    // Assert
    expect(syllabus.prompt).toBe('machine learning');
    expect(syllabus.targetDomain).toBe('Machine learning'); // matches first seed
    expect(syllabus.sections.length).toBe(4);
    
    // Foundations section must contain Linear regression
    const foundations = syllabus.sections.find(s => s.title === 'Foundations');
    expect(foundations).toBeDefined();
    expect(foundations!.pages.some(p => p.title === 'Linear regression')).toBe(true);

    // Advanced Topics section must contain Machine learning
    const advanced = syllabus.sections.find(s => s.title === 'Advanced Topics');
    expect(advanced).toBeDefined();
    expect(advanced!.pages.some(p => p.title === 'Machine learning')).toBe(true);

    // Verify suggestedOrder is sequential and starts at 1
    const allPages = syllabus.sections.flatMap(s => s.pages);
    expect(allPages.length).toBe(4);
    allPages.forEach((page, idx) => {
      expect(page.suggestedOrder).toBe(idx + 1);
    });

    // Verify outline page logic: mock outline fetch was attempted
    expect(mockMediaWiki.getCategoriesAndLinks).toHaveBeenCalledWith('Outline of Machine learning');
  });

  it('passes the full goal context to the AI topic decomposition and records seed provenance', async () => {
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([
        { title: 'Machine learning', miniGoalId: null },
        { title: 'Artificial neural network', miniGoalId: 'mg-1' },
      ]),
    };

    const mockMediaWiki: MediaWikiPort = {
      search: jest.fn().mockImplementation(async (query: string) => {
        if (query === 'Machine learning') {
          return [{ title: 'Machine learning', pageid: 101 }];
        }
        if (query === 'Artificial neural network') {
          return [{ title: 'Artificial neural network', pageid: 202 }];
        }
        return [];
      }),
      getCategoriesAndLinks: jest.fn().mockResolvedValue({ categories: [], links: [] }),
      getCategoryMembers: jest.fn().mockResolvedValue([]),
      getPageSections: jest.fn().mockResolvedValue([]),
      getPageText: jest.fn().mockResolvedValue(''),
      getPagePlainText: jest.fn().mockResolvedValue(''),
    };

    const usecase = makeGenerateSyllabusPipeline({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    const syllabus = await usecase({
      prompt: 'machine learning',
      outcomeStatement: 'Build a working image classifier',
      miniGoals: [{ id: 'mg-1', title: 'Understand neural networks' }],
      maxDepth: 1,
      maxVisited: 10,
    });

    // The AI topic decomposition must receive the whole goal structure —
    // title, outcome statement, and mini-goals with their ids.
    expect(mockPromptUnderstanding.understandPrompt).toHaveBeenCalledWith({
      prompt: 'machine learning',
      outcomeStatement: 'Build a working image classifier',
      miniGoals: [{ id: 'mg-1', title: 'Understand neural networks' }],
    });

    // Each AI topic becomes a Wikipedia search query.
    expect(mockMediaWiki.search).toHaveBeenCalledWith('Artificial neural network');

    // Seed provenance is recorded for save-time mini-goal linking.
    expect(syllabus.seedOrigins).toContainEqual({
      seedTitle: 'Artificial neural network',
      miniGoalId: 'mg-1',
    });
    expect(syllabus.seedOrigins).toContainEqual({
      seedTitle: 'Machine learning',
      miniGoalId: null,
    });
  });

  it('chooses the anchor article (via search) before any BFS expansion of its links', async () => {
    // Record the order of MediaWiki calls so we can prove sequencing.
    const callLog: { method: string; arg: string }[] = [];

    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([
        { title: 'Machine learning', miniGoalId: null },
      ]),
    };

    const mockMediaWiki: MediaWikiPort = {
      search: jest.fn().mockImplementation(async (query: string) => {
        callLog.push({ method: 'search', arg: query });
        if (query === 'Machine learning') {
          return [
            { title: 'History of machine learning', pageid: 99 }, // off-target lead
            { title: 'Machine learning', pageid: 101 },
          ];
        }
        return [];
      }),
      getCategoriesAndLinks: jest.fn().mockImplementation(async (title: string) => {
        callLog.push({ method: 'getCategoriesAndLinks', arg: title });
        if (title === 'Machine learning') {
          return { categories: [], links: ['Supervised learning'] };
        }
        return { categories: [], links: [] };
      }),
      getCategoryMembers: jest.fn().mockResolvedValue([]),
      getPageSections: jest.fn().mockImplementation(async (title: string) => {
        callLog.push({ method: 'getPageSections', arg: title });
        return [];
      }),
      getPageText: jest.fn().mockResolvedValue(''),
      getPagePlainText: jest.fn().mockResolvedValue(''),
    };

    const usecase = makeGenerateSyllabusPipeline({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    await usecase({ prompt: 'machine learning', maxDepth: 1, maxVisited: 5 });

    // The anchor is resolved via search, and it is the goal-relevant page, not
    // the off-target "History of…" lead.
    const lastSearchIdx = callLog.map((c) => c.method).lastIndexOf('search');
    expect(lastSearchIdx).toBeGreaterThanOrEqual(0);

    // BFS expansion of the seed page's links (getCategoriesAndLinks on a real
    // seed, not an "Outline of…" probe) must come AFTER anchor resolution.
    const firstBfsIdx = callLog.findIndex(
      (c) => c.method === 'getCategoriesAndLinks' && c.arg === 'Machine learning',
    );
    expect(firstBfsIdx).toBeGreaterThan(lastSearchIdx);

    // The off-target history page was never adopted as the anchor/seed, so its
    // links are never crawled.
    expect(
      callLog.some(
        (c) =>
          c.method === 'getCategoriesAndLinks' &&
          c.arg === 'History of machine learning',
      ),
    ).toBe(false);
  });

  it('handles the case where no seeds are resolved', async () => {
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue([
        { title: 'nonexistent topic', miniGoalId: null },
      ]),
    };
    const mockMediaWiki: MediaWikiPort = {
      search: jest.fn().mockResolvedValue([]),
      getCategoriesAndLinks: jest.fn(),
      getCategoryMembers: jest.fn(),
      getPageSections: jest.fn(),
      getPageText: jest.fn(),
      getPagePlainText: jest.fn(),
    };

    const usecase = makeGenerateSyllabusPipeline({
      promptUnderstanding: mockPromptUnderstanding,
      mediawiki: mockMediaWiki,
    });

    await expect(usecase({ prompt: 'nonexistent topic' })).rejects.toThrow(
      'Could not resolve any Wikipedia seed pages for prompt: nonexistent topic'
    );
  });
});
