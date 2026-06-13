/**
 * Tests for the Scoring, Pruning, and Clustering domain service.
 *
 * Business context:
 * After the BFS graph expansion phase produces a large neighbourhood of
 * Wikipedia pages, we need to reduce it to a high-quality, manageable set of
 * topics for the final syllabus. This service implements Phase 4 "Ranking and
 * Pruning" from the spec:
 *
 * 1. **Outline page matching** — Pages that appear in an official Wikipedia
 *    "Outline of X" article receive a centrality bonus, as Wikipedia editors
 *    have explicitly curated them as important.
 *
 * 2. **Link centrality scoring** — A page's importance score is proportional to
 *    how many other pages in the graph link to it (in-degree). Pages referenced
 *    by many of their peers are core topics; isolated pages are peripheral.
 *
 * 3. **Disambiguation and stub pruning** — Pages whose categories include
 *    "disambiguation pages" or "stub articles" are noise and must be filtered out
 *    before the final ranking is produced.
 *
 * 4. **Topic clustering / deduplication** — Near-duplicate topics (e.g., "ML"
 *    and "Machine learning") are collapsed into a single representative node
 *    so the syllabus does not contain redundant entries.
 *
 * All tests are pure unit tests; no network calls are made.
 *
 * TDD: These tests are written before the implementation file exists.
 */

import { scoreAndPrune } from '../scoring-pruning';
import type { GraphNode, TopicGraph } from '../graph-expansion';

// ---------------------------------------------------------------------------
// Helpers to build GraphNodes
// ---------------------------------------------------------------------------

function makeNode(
  title: string,
  options: Partial<Omit<GraphNode, 'title'>> = {},
): GraphNode {
  return {
    title,
    depth: options.depth ?? 1,
    categories: options.categories ?? [],
    discoveredViaSeed: options.discoveredViaSeed ?? 'Seed',
  };
}

function makeGraph(nodes: GraphNode[]): TopicGraph {
  const graph: TopicGraph = new Map();
  for (const node of nodes) {
    graph.set(node.title, node);
  }
  return graph;
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('scoreAndPrune', () => {
  // -------------------------------------------------------------------------
  // Disambiguation and stub pruning
  // -------------------------------------------------------------------------

  it('removes disambiguation pages from the result', () => {
    const graph = makeGraph([
      makeNode('Python', { categories: ['Programming languages'] }),
      makeNode('Python (disambiguation)', {
        categories: ['Disambiguation pages'],
      }),
    ]);

    const result = scoreAndPrune({ graph, outlinePages: [] });

    expect(result.some((n) => n.title === 'Python (disambiguation)')).toBe(false);
    expect(result.some((n) => n.title === 'Python')).toBe(true);
  });

  it('removes stub articles from the result', () => {
    const graph = makeGraph([
      makeNode('Backpropagation', { categories: ['Machine learning'] }),
      makeNode('Tiny Stub', { categories: ['Stub articles', 'Statistics'] }),
    ]);

    const result = scoreAndPrune({ graph, outlinePages: [] });

    expect(result.some((n) => n.title === 'Tiny Stub')).toBe(false);
    expect(result.some((n) => n.title === 'Backpropagation')).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Link centrality scoring
  // -------------------------------------------------------------------------

  it('ranks pages with higher in-degree (more links pointing to them) higher', () => {
    // 'Neural network' is linked by 3 nodes; 'Decision tree' by 1.
    const graph = makeGraph([
      makeNode('Machine learning', {
        categories: ['Artificial intelligence'],
      }),
      makeNode('Deep learning', { categories: ['Neural networks'] }),
      makeNode('Supervised learning', { categories: ['Machine learning'] }),
      makeNode('Neural network', { categories: ['Neural networks'] }),
      makeNode('Decision tree', { categories: ['Machine learning'] }),
    ]);

    // We inject an adjacency list to specify which pages link to which.
    // 'Neural network' is referenced by 3 other nodes.
    const linkMap = new Map<string, string[]>([
      ['Machine learning', ['Neural network', 'Decision tree']],
      ['Deep learning', ['Neural network']],
      ['Supervised learning', ['Neural network']],
    ]);

    const result = scoreAndPrune({ graph, outlinePages: [], linkMap });

    const neuralIdx = result.findIndex((n) => n.title === 'Neural network');
    const decisionIdx = result.findIndex((n) => n.title === 'Decision tree');

    // Neural network (higher in-degree) must rank before Decision tree.
    expect(neuralIdx).toBeLessThan(decisionIdx);
  });

  // -------------------------------------------------------------------------
  // Outline page bonus
  // -------------------------------------------------------------------------

  it('boosts pages that appear in official outline pages', () => {
    const graph = makeGraph([
      makeNode('Gradient descent', { categories: ['Optimization'] }),
      makeNode('Support vector machine', { categories: ['Classification'] }),
    ]);

    // 'Gradient descent' is listed in the official outline of Machine Learning.
    const outlinePages = ['Gradient descent'];

    const result = scoreAndPrune({ graph, outlinePages });

    const gdIdx = result.findIndex((n) => n.title === 'Gradient descent');
    const svmIdx = result.findIndex((n) => n.title === 'Support vector machine');

    // The outlined page must rank above the non-outlined one.
    expect(gdIdx).toBeLessThan(svmIdx);
  });

  // -------------------------------------------------------------------------
  // Topic clustering / deduplication
  // -------------------------------------------------------------------------

  it('collapses near-duplicate titles into a single representative node', () => {
    const graph = makeGraph([
      makeNode('Machine learning'),
      makeNode('Machine Learning'), // casing variant
    ]);

    const result = scoreAndPrune({ graph, outlinePages: [] });

    // Only one node should survive deduplication.
    const machineLearningNodes = result.filter(
      (n) => n.title.toLowerCase() === 'machine learning',
    );
    expect(machineLearningNodes).toHaveLength(1);
  });

  it('returns an empty array when the graph is empty', () => {
    const result = scoreAndPrune({ graph: new Map(), outlinePages: [] });
    expect(result).toHaveLength(0);
  });

  it('returns all non-noise nodes when nothing needs pruning', () => {
    const graph = makeGraph([
      makeNode('Topic A', { categories: ['Science'] }),
      makeNode('Topic B', { categories: ['Education'] }),
    ]);

    const result = scoreAndPrune({ graph, outlinePages: [] });
    expect(result).toHaveLength(2);
  });

  // -------------------------------------------------------------------------
  // Goal-context relevance
  // -------------------------------------------------------------------------

  it('ranks pages matching goal-context terms above generically popular pages', () => {
    // 'United States' has high in-degree (the classic off-topic hub page),
    // but 'Neural network basics' matches the learner's goal context.
    const graph = makeGraph([
      makeNode('United States'),
      makeNode('Neural network basics'),
      makeNode('Page A'),
      makeNode('Page B'),
    ]);
    const linkMap = new Map<string, string[]>([
      ['Page A', ['United States']],
      ['Page B', ['United States']],
      ['Neural network basics', ['United States']],
    ]);

    const result = scoreAndPrune({
      graph,
      outlinePages: [],
      linkMap,
      contextTerms: ['neural network'],
    });

    const contextRank = result.findIndex((n) => n.title === 'Neural network basics');
    const popularRank = result.findIndex((n) => n.title === 'United States');
    expect(contextRank).toBeGreaterThanOrEqual(0);
    expect(contextRank).toBeLessThan(popularRank);
  });

  it('caps the result at maxResults, keeping the highest-scored pages', () => {
    const graph = makeGraph([
      makeNode('Top', { depth: 0 }), // seed bonus → highest score
      makeNode('Mid A'),
      makeNode('Mid B'),
      makeNode('Mid C'),
    ]);

    const result = scoreAndPrune({ graph, outlinePages: [], maxResults: 2 });

    expect(result).toHaveLength(2);
    expect(result[0]!.title).toBe('Top');
  });
});
