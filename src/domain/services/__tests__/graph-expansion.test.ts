/**
 * Tests for the BFS graph expansion domain service.
 *
 * Business context: Starting from a set of seed Wikipedia page titles
 * (resolved by the resolution service), the system must discover the
 * surrounding topic neighbourhood by crawling Wikipedia categories and
 * internal links. This neighbourhood is later scored and pruned into a
 * syllabus. We verify correctness of the BFS algorithm, depth limiting,
 * cycle prevention, and the visited-page cap — all as pure unit tests
 * using in-memory fakes of MediaWikiPort.
 *
 * TDD: These tests are written before the implementation.
 */

import { expandGraph } from '../graph-expansion';
import type { MediaWikiPort, MediaWikiPageDetails } from '../../ports/mediawiki';

// ---------------------------------------------------------------------------
// Fake MediaWiki port
// ---------------------------------------------------------------------------

function fakeMediaWiki(
  catAndLinks: Record<string, MediaWikiPageDetails>,
  categoryMembers: Record<string, string[]> = {},
): MediaWikiPort {
  return {
    search: async () => [],
    getCategoriesAndLinks: async (title) =>
      catAndLinks[title] ?? { categories: [], links: [] },
    getCategoryMembers: async (cat) => categoryMembers[cat] ?? [],
    getPageText: async () => '',
    getPageSections: async () => [],
    getPagePlainText: async () => '',
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('expandGraph', () => {
  it('returns seed pages in the graph even with no outgoing links', async () => {
    const mediawiki = fakeMediaWiki({});
    const graph = await expandGraph({
      seedTitles: ['Machine learning'],
      mediawiki,
      maxDepth: 1,
      maxVisited: 50,
    });

    expect(graph.has('Machine learning')).toBe(true);
  });

  it('expands one level of links from a seed page', async () => {
    const mediawiki = fakeMediaWiki({
      'Machine learning': {
        categories: ['Artificial intelligence'],
        links: ['Neural network', 'Training data'],
      },
    });

    const graph = await expandGraph({
      seedTitles: ['Machine learning'],
      mediawiki,
      maxDepth: 1,
      maxVisited: 50,
    });

    expect(graph.has('Neural network')).toBe(true);
    expect(graph.has('Training data')).toBe(true);
  });

  it('does not go beyond maxDepth', async () => {
    const mediawiki = fakeMediaWiki({
      'Seed': { categories: [], links: ['Depth1'] },
      'Depth1': { categories: [], links: ['Depth2'] },
      'Depth2': { categories: [], links: ['Depth3'] },
    });

    const graph = await expandGraph({
      seedTitles: ['Seed'],
      mediawiki,
      maxDepth: 2,
      maxVisited: 50,
    });

    expect(graph.has('Depth1')).toBe(true);
    expect(graph.has('Depth2')).toBe(true);
    expect(graph.has('Depth3')).toBe(false);
  });

  it('does not revisit already-visited pages (cycle prevention)', async () => {
    // A → B → A (cycle)
    const mediawiki = fakeMediaWiki({
      'A': { categories: [], links: ['B'] },
      'B': { categories: [], links: ['A'] },
    });

    // If cycles are not handled this would loop forever — the test itself
    // will timeout and fail, catching the bug without extra assertions needed.
    const graph = await expandGraph({
      seedTitles: ['A'],
      mediawiki,
      maxDepth: 5,
      maxVisited: 50,
    });

    expect(graph.size).toBe(2); // only A and B
  });

  it('stops when maxVisited is reached', async () => {
    // Seed has 100 links — only maxVisited should be in the graph
    const links = Array.from({ length: 100 }, (_, i) => `Page${i}`);
    const mediawiki = fakeMediaWiki({
      'Seed': { categories: [], links },
    });

    const graph = await expandGraph({
      seedTitles: ['Seed'],
      mediawiki,
      maxDepth: 2,
      maxVisited: 10,
    });

    expect(graph.size).toBeLessThanOrEqual(10);
  });

  it('records which seed each page was discovered via', async () => {
    const mediawiki = fakeMediaWiki({
      'SeedA': { categories: [], links: ['PageX'] },
      'SeedB': { categories: [], links: ['PageY'] },
    });

    const graph = await expandGraph({
      seedTitles: ['SeedA', 'SeedB'],
      mediawiki,
      maxDepth: 1,
      maxVisited: 50,
    });

    expect(graph.get('PageX')?.discoveredViaSeed).toBe('SeedA');
    expect(graph.get('PageY')?.discoveredViaSeed).toBe('SeedB');
  });

  it('records depth-0 for seed pages themselves', async () => {
    const mediawiki = fakeMediaWiki({});
    const graph = await expandGraph({
      seedTitles: ['Quantum computing'],
      mediawiki,
      maxDepth: 1,
      maxVisited: 50,
    });

    expect(graph.get('Quantum computing')?.depth).toBe(0);
  });
});
