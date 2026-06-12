/**
 * BFS Graph Expansion Domain Service
 *
 * Business context:
 * After the resolution layer identifies seed Wikipedia page titles for a user's
 * study goal (e.g., "Machine Learning"), this service is responsible for Phase 3
 * of the Syllabus Generator pipeline: "Topic Graph Expansion". It performs a
 * Breadth-First Search (BFS) crawl of Wikipedia's internal links, starting from
 * each seed page, and builds a local neighbourhood graph of related topics.
 *
 * Why BFS over DFS?
 * BFS naturally discovers the closest, most directly related concepts first
 * (depth-1 neighbours before depth-2), which means if we hit our `maxVisited`
 * cap, we have the most relevant candidates — not a deep chain on a single topic.
 *
 * This is a pure domain service. It knows nothing about HTTP, storage, or UI.
 * Its only external dependency is the `MediaWikiPort` interface (a port defined
 * in the application layer), injected at call time. This keeps the domain layer
 * free from infrastructure concerns — a Clean Architecture requirement.
 *
 * Design Pattern: This function follows the "Pipeline / Chain of Responsibility"
 * pattern in a simplified form: the BFS loop processes each page node through
 * a sequence of guards (visited check → depth check → capacity check → fetch)
 * before enqueuing its neighbours. Each guard has a single responsibility.
 */

import type { MediaWikiPort } from '../../application/ports/mediawiki';

// ---------------------------------------------------------------------------
// Exported types
// ---------------------------------------------------------------------------

/**
 * A single node in the discovered topic graph.
 *
 * `depth`            — How many hops away from the nearest seed page this node
 *                      is (0 = the seed itself).
 * `categories`       — Wikipedia categories for this page, used later by the
 *                      Ranking and Pruning layer for proximity scoring.
 * `discoveredViaSeed`— The original seed title that led the BFS crawl to reach
 *                      this node. Useful for grouping topics by the learning
 *                      goal that introduced them.
 */
export interface GraphNode {
  title: string;
  depth: number;
  categories: string[];
  discoveredViaSeed: string;
}

/** The full result: a Map from canonical page title → its GraphNode record. */
export type TopicGraph = Map<string, GraphNode>;

/** Parameters controlling the BFS traversal. */
export interface ExpandGraphParams {
  /** Seed page titles returned by the Wikipedia Resolution layer. */
  seedTitles: string[];
  /** Port to the Wikipedia API (injected — never instantiated here). */
  mediawiki: MediaWikiPort;
  /**
   * Maximum BFS depth to traverse from any seed page.
   * Spec calls for depth 2. The caller may pass a lower value for tests.
   */
  maxDepth: number;
  /**
   * Hard cap on total unique pages added to the graph.
   * Prevents runaway crawls on densely connected topics.
   */
  maxVisited: number;
}

// ---------------------------------------------------------------------------
// Internal BFS queue entry
// ---------------------------------------------------------------------------

interface QueueEntry {
  title: string;
  depth: number;
  discoveredViaSeed: string;
}

// ---------------------------------------------------------------------------
// Core function
// ---------------------------------------------------------------------------

/**
 * Expands a seed set of Wikipedia titles into a local topic graph using BFS.
 *
 * Algorithm summary:
 * 1. Enqueue all seed titles at depth 0.
 * 2. Pop from the front of the queue (BFS order).
 * 3. Skip if already visited, beyond maxDepth, or maxVisited reached.
 * 4. Fetch categories and outgoing links for the page via the MediaWiki port.
 * 5. Add the page to the result graph with its metadata.
 * 6. Enqueue all unvisited outgoing links at depth + 1.
 * 7. Repeat until the queue is empty or the capacity is exhausted.
 *
 * Complexity: O(V + E) where V = visited nodes (≤ maxVisited) and E = edges
 * (outgoing links) examined. In practice bounded well below the Wikipedia graph
 * scale by maxDepth and maxVisited guards.
 *
 * @param params - BFS configuration (see ExpandGraphParams).
 * @returns A Map from page title to GraphNode for all discovered pages.
 */
export async function expandGraph(params: ExpandGraphParams): Promise<TopicGraph> {
  const { seedTitles, mediawiki, maxDepth, maxVisited } = params;

  const timestamp = new Date().toISOString();
  console.log(
    `[${timestamp}] [expandGraph] START args=${JSON.stringify({ seedTitles, maxDepth, maxVisited })}`,
  );

  const graph: TopicGraph = new Map();
  // visited tracks titles we have already dequeued and processed (or are
  // queued), preventing re-enqueueing and infinite loops on cyclic graphs.
  const visited = new Set<string>();

  // Initialise the BFS queue with all seeds at depth 0.
  const queue: QueueEntry[] = seedTitles.map((title) => ({
    title,
    depth: 0,
    discoveredViaSeed: title,
  }));

  // Pre-mark all seeds as visited so duplicate seeds don't double-enqueue.
  for (const title of seedTitles) {
    visited.add(title);
  }

  // BFS loop — terminates when the queue is empty or we hit the capacity cap.
  while (queue.length > 0) {
    // Guard: stop if we have already collected as many pages as allowed.
    if (graph.size >= maxVisited) {
      break;
    }

    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const { title, depth, discoveredViaSeed } = queue.shift()!;

    // Guard: do not traverse beyond the configured depth limit.
    if (depth > maxDepth) {
      continue;
    }

    // Fetch the Wikipedia page's categories and outgoing links.
    // We use a try/catch per page so a single bad page doesn't abort the crawl.
    let categories: string[] = [];
    let links: string[] = [];
    try {
      const details = await mediawiki.getCategoriesAndLinks(title);
      categories = details.categories;
      links = details.links;
    } catch (err) {
      const errTimestamp = new Date().toISOString();
      console.warn(
        `[${errTimestamp}] [expandGraph] Failed to fetch details for "${title}": ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      // Still record the node so seed pages always appear in the graph
      // even when the API is unreachable.
    }

    // Record this page in the result graph.
    graph.set(title, { title, depth, categories, discoveredViaSeed });

    // Enqueue outgoing links at the next depth level, if we have not yet
    // reached maxDepth. We guard here so we don't pointlessly enqueue nodes
    // that will be immediately discarded by the depth guard above.
    if (depth < maxDepth) {
      for (const linkedTitle of links) {
        if (!visited.has(linkedTitle)) {
          visited.add(linkedTitle);
          queue.push({ title: linkedTitle, depth: depth + 1, discoveredViaSeed });
        }
      }
    }
  }

  const doneTimestamp = new Date().toISOString();
  console.log(
    `[${doneTimestamp}] [expandGraph] DONE result.size=${graph.size}`,
  );

  return graph;
}
