/**
 * Scoring, Pruning, and Clustering Domain Service
 *
 * Business context:
 * Phase 4 of the Wikipedia Syllabus Generator pipeline. After BFS graph
 * expansion, we have a raw neighbourhood of potentially hundreds of Wikipedia
 * pages. This service is the quality gate: it filters noise, scores relevance,
 * and deduplicates near-identical entries so that only meaningful, ordered
 * candidates reach the Syllabus Assembly Layer.
 *
 * Four scoring signals are combined additively to produce a final score:
 *
 *   1. **Outline bonus** (+10) — A page that appears in an official Wikipedia
 *      "Outline of X" article was hand-curated by Wikipedia editors as a key
 *      concept. We award it a large bonus to ensure it survives pruning and
 *      ranks near the top.
 *
 *   2. **Link centrality** (+1 per incoming link) — A page that many other
 *      graph nodes link to is implicitly recognised as important by the broader
 *      topic community. We approximate this with the in-degree within our local
 *      subgraph (not the full Wikipedia graph, which we don't have).
 *
 *   3. **Depth score** (+1 for depth 0, 0 for deeper pages) — Seed pages are
 *      the most directly relevant to the user's goal, so they receive a minor
 *      tie-breaker bonus.
 *
 *   4. **Goal-context bonus** (+4 per matching context term) — Pages whose
 *      titles echo the user's goal, outcome statement, or mini-goals are what
 *      the learner actually asked for. This counteracts the in-degree bias
 *      toward generic, densely linked pages.
 *
 * Why simple additive scoring?
 * The KISS principle governs here. A weighted linear combination of signals is
 * transparent, testable, and debuggable. A machine-learned or BM25-style ranker
 * would be vastly over-engineered for a local, bounded graph of at most a few
 * hundred nodes. If domain feedback reveals that weights need tuning, they can
 * be adjusted in one place without touching the architecture.
 *
 * Design Pattern: **Strategy** (implicit, via the injected `linkMap` and
 * `outlinePages` parameters). The caller controls which external signals feed
 * the scorer without changing this function — making it open for extension but
 * closed for modification (Open/Closed principle).
 *
 * Clean Architecture layer: Domain Service. Pure function — no I/O, no side
 * effects. All external data arrives via the function's parameters.
 */

import type { GraphNode, TopicGraph } from './graph-expansion';

// ---------------------------------------------------------------------------
// Noise-detection constants
// ---------------------------------------------------------------------------

/**
 * Category substrings that indicate a page is noise (disambiguation pages,
 * stub articles, administrative categories). Case-insensitive matching is
 * applied at runtime.
 *
 * Why a Set? O(1) lookup — appropriate for iterating over every page's
 * category list, which could be tens of entries per page × hundreds of pages.
 */
const NOISE_CATEGORY_FRAGMENTS = new Set([
  'disambiguation pages',
  'disambiguation',
  'stub articles',
  'all stub articles',
  'wikipedia stubs',
]);

// ---------------------------------------------------------------------------
// Scoring constants
// ---------------------------------------------------------------------------

/** Reward given to pages curated in an official Wikipedia "Outline of X". */
const OUTLINE_BONUS = 10;

/** Reward per incoming link from another page in the same local graph. */
const CENTRALITY_SCORE_PER_LINK = 1;

/** Bonus awarded to seed pages (depth 0) as a tie-breaker. */
const SEED_DEPTH_BONUS = 1;

/**
 * Reward per goal-context term found in a page's title. This is the signal
 * that ties ranking back to what the user actually wants to learn: without
 * it, densely linked but off-topic pages (countries, dates, publishers)
 * out-rank topical ones purely on in-degree. Weighted above centrality but
 * below the outline bonus so hand-curated outline entries still win.
 */
const CONTEXT_TERM_BONUS = 4;

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

/** A scored and ranked graph node ready for the Syllabus Assembly Layer. */
export interface ScoredNode {
  title: string;
  depth: number;
  categories: string[];
  discoveredViaSeed: string;
  /** Final computed relevance score. Higher = more important. */
  score: number;
}

/** Parameters for the scoring and pruning function. */
export interface ScoreAndPruneParams {
  /** The local topic graph produced by the BFS expansion phase. */
  graph: TopicGraph;
  /**
   * Canonical page titles extracted from Wikipedia's "Outline of X" articles
   * for the user's topic. Pages in this list get an extra relevance bonus.
   */
  outlinePages: string[];
  /**
   * Optional adjacency list: maps each page title to the list of pages it
   * links to. Used to calculate in-degree (link centrality) scores.
   * If omitted, centrality scoring is skipped and all pages start at 0.
   */
  linkMap?: Map<string, string[]>;
  /**
   * Lowercased terms describing the user's goal context (goal title, outcome
   * statement, mini-goal titles). Pages whose titles contain these terms get
   * a relevance bonus. If omitted, context scoring is skipped.
   */
  contextTerms?: string[];
  /**
   * Hard cap on how many top-scored pages survive pruning. Without a cap the
   * whole crawled neighbourhood (minus noise) flows into the syllabus, which
   * buries the relevant pages. If omitted, all surviving pages are returned.
   */
  maxResults?: number;
}

// ---------------------------------------------------------------------------
// Internal helpers — small, pure, composable functions
// ---------------------------------------------------------------------------

/**
 * Returns true if the page is noise and should be excluded from the syllabus.
 *
 * A page is noise if any of its category names (lowercased) contain a
 * fragment from NOISE_CATEGORY_FRAGMENTS. Using fragment matching rather than
 * exact matching handles the variety of Wikipedia category naming conventions
 * (e.g., "All stub articles" vs. "Wikipedia stubs").
 */
function isNoisePage(node: GraphNode): boolean {
  return node.categories.some((cat) => {
    const lower = cat.toLowerCase();
    for (const fragment of NOISE_CATEGORY_FRAGMENTS) {
      if (lower.includes(fragment)) return true;
    }
    return false;
  });
}

/**
 * Computes in-degree for every node in the graph from the provided link map.
 * In-degree = number of other nodes in the graph that link TO this node.
 *
 * Complexity: O(E) where E is the total number of edges in linkMap.
 */
function computeInDegrees(
  graphTitles: Set<string>,
  linkMap: Map<string, string[]>,
): Map<string, number> {
  const inDegrees = new Map<string, number>();
  for (const [, targets] of linkMap) {
    for (const target of targets) {
      if (graphTitles.has(target)) {
        inDegrees.set(target, (inDegrees.get(target) ?? 0) + 1);
      }
    }
  }
  return inDegrees;
}

/**
 * Deduplicates a list of nodes by normalised title (lowercased, trimmed).
 * When duplicates exist, the node with the higher score is retained.
 *
 * Why deduplication after scoring?
 * Scoring must happen first so we can pick the best representative of a
 * cluster — keeping the higher-scored variant is more useful to the learner.
 *
 * Complexity: O(n) using a Map keyed by normalised title.
 */
function deduplicateByTitle(nodes: ScoredNode[]): ScoredNode[] {
  const seen = new Map<string, ScoredNode>();
  for (const node of nodes) {
    const key = node.title.toLowerCase().trim();
    const existing = seen.get(key);
    if (!existing || node.score > existing.score) {
      seen.set(key, node);
    }
  }
  return Array.from(seen.values());
}

// ---------------------------------------------------------------------------
// Core exported function
// ---------------------------------------------------------------------------

/**
 * Scores, prunes, deduplicates, and sorts the raw topic graph into an ordered
 * list of ScoredNodes ready for the Syllabus Assembly Layer.
 *
 * Steps (in order):
 * 1. Filter out noise pages (disambiguation, stubs).
 * 2. Compute in-degree scores from the optional link map.
 * 3. Compute final score for each surviving node.
 * 4. Deduplicate near-identical titles (case-insensitive).
 * 5. Sort descending by score.
 *
 * @param params - Graph, outline pages, and optional link map.
 * @returns Ordered array of ScoredNode, highest relevance first.
 */
/**
 * Counts how many context terms appear as substrings of the page title.
 * Substring (not token-exact) matching deliberately lets "network" match
 * "Neural network architecture" — recall matters more than precision here
 * because the bonus only re-ranks, it never excludes.
 */
function countContextMatches(title: string, contextTerms: string[]): number {
  const lower = title.toLowerCase();
  let matches = 0;
  for (const term of contextTerms) {
    if (term && lower.includes(term)) matches++;
  }
  return matches;
}

export function scoreAndPrune(params: ScoreAndPruneParams): ScoredNode[] {
  const { graph, outlinePages, linkMap, contextTerms, maxResults } = params;

  const timestamp = new Date().toISOString();
  console.log(
    `[${timestamp}] [scoreAndPrune] START graphSize=${graph.size} outlinePages=${outlinePages.length} hasLinkMap=${!!linkMap}`,
  );

  if (graph.size === 0) {
    return [];
  }

  // Build a fast lookup set for outline pages (O(1) membership test).
  const outlineSet = new Set(outlinePages.map((t) => t.toLowerCase().trim()));

  // Compute in-degrees once if the caller provided a link map.
  const graphTitles = new Set(graph.keys());
  const inDegrees = linkMap
    ? computeInDegrees(graphTitles, linkMap)
    : new Map<string, number>();

  const scored: ScoredNode[] = [];

  for (const node of graph.values()) {
    // Step 1: Skip noise pages.
    if (isNoisePage(node)) continue;

    // Step 2 + 3: Compute final score.
    const outlineScore =
      outlineSet.has(node.title.toLowerCase().trim()) ? OUTLINE_BONUS : 0;
    const centralityScore = (inDegrees.get(node.title) ?? 0) * CENTRALITY_SCORE_PER_LINK;
    const depthScore = node.depth === 0 ? SEED_DEPTH_BONUS : 0;
    const contextScore = contextTerms
      ? countContextMatches(node.title, contextTerms) * CONTEXT_TERM_BONUS
      : 0;
    const score = outlineScore + centralityScore + depthScore + contextScore;

    scored.push({
      title: node.title,
      depth: node.depth,
      categories: node.categories,
      discoveredViaSeed: node.discoveredViaSeed,
      score,
    });
  }

  // Step 4: Deduplicate by normalised title.
  const deduplicated = deduplicateByTitle(scored);

  // Step 5: Sort descending by score. Ties broken alphabetically for
  // deterministic output (important for reproducibility and testing).
  deduplicated.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.title.localeCompare(b.title);
  });

  // Step 6: Keep only the strongest candidates when a cap is configured.
  const limited =
    maxResults !== undefined ? deduplicated.slice(0, maxResults) : deduplicated;

  const doneTimestamp = new Date().toISOString();
  console.log(
    `[${doneTimestamp}] [scoreAndPrune] DONE resultSize=${limited.length}`,
  );

  return limited;
}
