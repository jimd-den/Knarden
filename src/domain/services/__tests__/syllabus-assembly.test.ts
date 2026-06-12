/**
 * Tests for the DAG assembly, topological sorting, and section grouping
 * domain service.
 *
 * Business context:
 * The final algorithmic step of Phase 4 in the Wikipedia Syllabus Generator
 * pipeline. After scoring and pruning, we have an ordered list of candidate
 * topic nodes. Now we must:
 *
 * 1. **Detect and break cycles** — Prerequisite relationships between topics
 *    form a Directed Acyclic Graph (DAG). Wikipedia link directions imply
 *    prerequisites (A links to B ≈ A depends on B). If the graph contains
 *    cycles (A → B → A), we must detect them and remove the back-edge so the
 *    result remains a valid DAG.
 *
 * 2. **Topological sort** — Determine the correct study order by sorting nodes
 *    so that all prerequisites appear before the topics that depend on them.
 *
 * 3. **Section grouping** — Group the sorted topics into the four logical study
 *    phases defined in the spec: "Foundations", "Core Concepts",
 *    "Applications", and "Advanced Topics".
 *
 * All tests are pure unit tests — no I/O.
 *
 * TDD: Written before the implementation file exists.
 */

import { assembleSyllabus } from '../syllabus-assembly';
import type { ScoredNode } from '../scoring-pruning';

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------

function makeNode(
  title: string,
  score: number,
  options: Partial<Omit<ScoredNode, 'title' | 'score'>> = {},
): ScoredNode {
  return {
    title,
    score,
    depth: options.depth ?? 1,
    categories: options.categories ?? [],
    discoveredViaSeed: options.discoveredViaSeed ?? 'Seed',
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('assembleSyllabus', () => {
  // -------------------------------------------------------------------------
  // Basic structure
  // -------------------------------------------------------------------------

  it('produces a Syllabus with the four required sections', () => {
    const nodes: ScoredNode[] = [
      makeNode('Topic A', 10),
      makeNode('Topic B', 8),
      makeNode('Topic C', 6),
      makeNode('Topic D', 4),
    ];

    const syllabus = assembleSyllabus({ nodes, linkMap: new Map(), prompt: 'Test' });

    const sectionTitles = syllabus.sections.map((s) => s.title);
    expect(sectionTitles).toContain('Foundations');
    expect(sectionTitles).toContain('Core Concepts');
    expect(sectionTitles).toContain('Applications');
    expect(sectionTitles).toContain('Advanced Topics');
  });

  it('returns the correct prompt and targetDomain on the Syllabus', () => {
    const syllabus = assembleSyllabus({
      nodes: [makeNode('Topic A', 5)],
      linkMap: new Map(),
      prompt: 'Machine Learning',
    });

    expect(syllabus.prompt).toBe('Machine Learning');
    expect(syllabus.targetDomain).toBe('Machine Learning');
  });

  // -------------------------------------------------------------------------
  // Topological ordering
  // -------------------------------------------------------------------------

  it('places prerequisite pages before the pages that depend on them', () => {
    // A → B means A is a prerequisite of B (A links to B).
    // Expected study order: A first, then B.
    const nodes: ScoredNode[] = [
      makeNode('B', 8),
      makeNode('A', 6),
    ];

    // linkMap: 'B' links to 'A', meaning B depends on A (A is a prerequisite of B).
    const linkMap = new Map<string, string[]>([['B', ['A']]]);

    const syllabus = assembleSyllabus({ nodes, linkMap, prompt: 'Test' });

    // Flatten all pages across sections in study order.
    const allPages = syllabus.sections.flatMap((s) => s.pages);
    const aIdx = allPages.findIndex((p) => p.title === 'A');
    const bIdx = allPages.findIndex((p) => p.title === 'B');

    // A must come before B because B depends on A.
    expect(aIdx).toBeLessThan(bIdx);
  });

  // -------------------------------------------------------------------------
  // Cycle detection
  // -------------------------------------------------------------------------

  it('does not throw and produces a valid result when there is a cycle', () => {
    // A → B → A (cycle). The service must break the cycle and still produce output.
    const nodes: ScoredNode[] = [makeNode('A', 8), makeNode('B', 6)];
    const linkMap = new Map<string, string[]>([
      ['A', ['B']],
      ['B', ['A']],
    ]);

    expect(() => assembleSyllabus({ nodes, linkMap, prompt: 'Test' })).not.toThrow();

    const syllabus = assembleSyllabus({ nodes, linkMap, prompt: 'Test' });
    const allPages = syllabus.sections.flatMap((s) => s.pages);
    expect(allPages).toHaveLength(2);
  });

  // -------------------------------------------------------------------------
  // Section grouping by score quartile
  // -------------------------------------------------------------------------

  it('assigns the highest-scoring nodes to Foundations', () => {
    // 12 nodes with scores 12, 11, 10 ... 1.
    // The top quartile (3 nodes) should end up in Foundations.
    const nodes: ScoredNode[] = Array.from({ length: 12 }, (_, i) =>
      makeNode(`Topic${12 - i}`, 12 - i),
    );

    const syllabus = assembleSyllabus({ nodes, linkMap: new Map(), prompt: 'Test' });

    const foundations = syllabus.sections.find((s) => s.title === 'Foundations');
    expect(foundations).toBeDefined();
    // The top 3 scored topics should be in Foundations.
    expect(foundations!.pages.some((p) => p.title === 'Topic12')).toBe(true);
  });

  it('assigns the lowest-scoring nodes to Advanced Topics', () => {
    const nodes: ScoredNode[] = Array.from({ length: 12 }, (_, i) =>
      makeNode(`Topic${12 - i}`, 12 - i),
    );

    const syllabus = assembleSyllabus({ nodes, linkMap: new Map(), prompt: 'Test' });

    const advanced = syllabus.sections.find((s) => s.title === 'Advanced Topics');
    expect(advanced).toBeDefined();
    // The lowest-scored topic should be in Advanced Topics.
    expect(advanced!.pages.some((p) => p.title === 'Topic1')).toBe(true);
  });

  // -------------------------------------------------------------------------
  // Edge cases
  // -------------------------------------------------------------------------

  it('handles a single node gracefully', () => {
    const nodes: ScoredNode[] = [makeNode('Only Topic', 5)];
    const syllabus = assembleSyllabus({ nodes, linkMap: new Map(), prompt: 'Test' });

    const allPages = syllabus.sections.flatMap((s) => s.pages);
    expect(allPages).toHaveLength(1);
    expect(allPages[0]?.title).toBe('Only Topic');
  });

  it('assigns sequential suggestedOrder numbers starting at 1', () => {
    const nodes: ScoredNode[] = [makeNode('A', 10), makeNode('B', 8), makeNode('C', 6)];
    const syllabus = assembleSyllabus({ nodes, linkMap: new Map(), prompt: 'Test' });

    const allPages = syllabus.sections.flatMap((s) => s.pages);
    const orders = allPages.map((p) => p.suggestedOrder).sort((a, b) => a - b);
    expect(orders).toEqual([1, 2, 3]);
  });
});
