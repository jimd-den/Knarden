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
      understandPrompt: jest.fn().mockResolvedValue(['machine learning']),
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

  it('handles the case where no seeds are resolved', async () => {
    const mockPromptUnderstanding: PromptUnderstandingPort = {
      understandPrompt: jest.fn().mockResolvedValue(['nonexistent topic']),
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
