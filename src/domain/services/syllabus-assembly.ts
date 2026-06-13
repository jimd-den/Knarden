/**
 * Syllabus Assembly Domain Service — DAG Construction, Topological Sorting,
 * and Section Grouping
 *
 * Business context:
 * This is the final algorithmic step in Phase 4 of the Wikipedia Syllabus
 * Generator pipeline. Given a ranked, pruned list of candidate topics
 * (`ScoredNode[]`), this service:
 *
 * 1. Constructs a Directed Acyclic Graph (DAG) where edges represent
 *    prerequisite relationships (if page B links to page A, A is a
 *    prerequisite of B).
 *
 * 2. Detects and removes back-edges to guarantee the graph is acyclic.
 *    We use Kahn's algorithm (BFS-based topological sort), which naturally
 *    handles cycle detection: any node still in the graph after Kahn's
 *    algorithm finishes is part of a cycle. We then force-break the cycle by
 *    appending those nodes in score-order.
 *
 * 3. Groups the topologically sorted nodes into the four study phases defined
 *    by the spec:
 *      - "Foundations"     (top 25% by score → the most foundational topics)
 *      - "Core Concepts"   (next 25%)
 *      - "Applications"    (next 25%)
 *      - "Advanced Topics" (bottom 25%)
 *
 * 4. Assigns sequential `suggestedOrder` numbers (1-indexed) across all
 *    sections so the UI can display a clear reading sequence.
 *
 * Why Kahn's algorithm?
 * Kahn's is iterative (not recursive) so it avoids stack overflows on large
 * graphs. It also naturally yields cycle detection as a by-product:
 * any node remaining in the in-degree map after the main loop is part of a
 * cycle. Compared to DFS-based topological sort, Kahn's is easier to
 * reason about in plain English — aligning with the "Universal Readability"
 * principle.
 *
 * Why score-quartile section grouping?
 * The spec requires exactly four sections. Using score quartiles produces
 * balanced, data-driven groups that adapt to any topic domain without
 * hard-coding domain-specific knowledge. The alternative (keyword-based
 * classification) would require a large curated vocabulary for every possible
 * learning goal — far too expensive for a first iteration.
 *
 * Design Pattern: **Pipeline** — each processing step (buildAdjacency →
 * topologicalSort → groupIntoSections → numberNodes) produces a value that
 * feeds the next. No shared mutable state between steps.
 *
 * Clean Architecture: Pure Domain Service. No I/O. The only dependency is the
 * `ScoredNode` and `Syllabus` types from the same domain layer.
 */

import type { ScoredNode } from './scoring-pruning';
import type { Syllabus, SyllabusNode, SyllabusSection } from '../entities/syllabus';
import { wikipediaUrlForTitle } from '../values/wikipedia-url';
import { analyzeCoverage } from './analyze-coverage';

// ---------------------------------------------------------------------------
// Public interface
// ---------------------------------------------------------------------------

/** Parameters for the syllabus assembly function. */
export interface AssembleSyllabusParams {
  /** Pruned, ranked nodes from the scoring phase. */
  nodes: ScoredNode[];
  /**
   * Adjacency map: keys are page titles, values are the list of pages that
   * key links to. Used to derive prerequisite relationships for the DAG and
   * to recommend next pages to read.
   */
  linkMap: Map<string, string[]>;
  /** The original user prompt (e.g., "Machine Learning"). */
  prompt: string;
  /**
   * Goal-ranked relevant section headings per anchor page title. Anchors are
   * the only pages whose sections we fetch, so neighbour nodes are absent here
   * and fall back to empty coverage.
   */
  sectionsByTitle?: Map<string, string[]>;
  /**
   * Lowercased terms from the goal outcome and mini-goal criteria. Drives the
   * deterministic coverage judgement attached to each topic.
   */
  criteriaTerms?: string[];
}

// ---------------------------------------------------------------------------
// Constants — section names in spec-required order
// ---------------------------------------------------------------------------

const SECTION_NAMES = ['Foundations', 'Core Concepts', 'Applications', 'Advanced Topics'] as const;
type SectionName = (typeof SECTION_NAMES)[number];

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Builds a local adjacency list restricted to nodes present in `nodeSet`.
 * Only edges between known nodes count as prerequisite constraints.
 *
 * Returns two structures:
 * - `adj`: target → list of dependants (the forward direction for Kahn's)
 * - `inDegree`: node title → number of prerequisites still pending
 */
function buildLocalAdjacency(
  nodeSet: Set<string>,
  linkMap: Map<string, string[]>,
): { adj: Map<string, string[]>; inDegree: Map<string, number> } {
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  // Initialise in-degree to 0 for every known node.
  for (const title of nodeSet) {
    inDegree.set(title, 0);
    adj.set(title, []);
  }

  // Build edges: if 'dependent' links to 'prereq', prereq → dependent.
  for (const [dependent, targets] of linkMap) {
    if (!nodeSet.has(dependent)) continue;
    for (const prereq of targets) {
      if (!nodeSet.has(prereq)) continue;
      // prereq must come before dependent: add dependent as a successor of prereq.
      adj.get(prereq)!.push(dependent);
      inDegree.set(dependent, (inDegree.get(dependent) ?? 0) + 1);
    }
  }

  return { adj, inDegree };
}

/**
 * Kahn's algorithm — BFS-based topological sort.
 *
 * Starts by enqueuing all nodes with in-degree 0 (no prerequisites). Processes
 * each, decrementing the in-degree of its successors and enqueuing any that
 * reach 0. Nodes remaining with in-degree > 0 after the loop are part of a
 * cycle and are returned separately for force-appending.
 *
 * @returns `sorted`: topologically ordered titles (cycle-free).
 *          `cycleNodes`: titles that are part of cycles (appended at the end).
 */
function kahnTopologicalSort(
  nodeSet: Set<string>,
  linkMap: Map<string, string[]>,
  scoreLookup: Map<string, number>,
): { sorted: string[]; cycleNodes: string[] } {
  const { adj, inDegree } = buildLocalAdjacency(nodeSet, linkMap);

  // Seed queue with all zero-in-degree nodes, sorted by score descending
  // so that higher-scored prerequisites emerge first when multiple nodes are
  // eligible simultaneously.
  const queue: string[] = [...inDegree.entries()]
    .filter(([, deg]) => deg === 0)
    .map(([title]) => title)
    .sort((a, b) => (scoreLookup.get(b) ?? 0) - (scoreLookup.get(a) ?? 0));

  const sorted: string[] = [];

  while (queue.length > 0) {
    // Dequeue the highest-priority node (already sorted on insertion).
    const current = queue.shift()!;
    sorted.push(current);

    // Decrement in-degree of all successors; enqueue newly freed ones.
    const newly: string[] = [];
    for (const successor of adj.get(current) ?? []) {
      const newDeg = (inDegree.get(successor) ?? 1) - 1;
      inDegree.set(successor, newDeg);
      if (newDeg === 0) newly.push(successor);
    }
    // Sort newly freed nodes before inserting so the queue stays ordered.
    newly.sort((a, b) => (scoreLookup.get(b) ?? 0) - (scoreLookup.get(a) ?? 0));
    queue.push(...newly);
  }

  // Any node still with in-degree > 0 is part of a cycle.
  const cycleNodes = [...inDegree.entries()]
    .filter(([, deg]) => deg > 0)
    .map(([title]) => title)
    .sort((a, b) => (scoreLookup.get(b) ?? 0) - (scoreLookup.get(a) ?? 0));

  return { sorted, cycleNodes };
}

/**
 * Divides a flat ordered list of titles into four roughly equal sections using
 * **positional quartiles** (based on the node's index in `orderedTitles`).
 *
 * Why positional rather than score-based quartiles?
 * The `orderedTitles` list is already topologically sorted — prerequisites
 * appear before their dependants. If we group by score instead, a high-scoring
 * node that is a *dependant* could land in "Foundations" while its
 * lower-scoring prerequisite ends up in "Applications", breaking the study
 * order guarantee. Positional quartiles preserve the topological invariant:
 * anything in "Foundations" always comes before "Core Concepts" in the study
 * sequence.
 *
 * Topological order is the primary criterion for section membership.
 * Score determines priority *within* a section (used when building the
 * SyllabusNode's `role`).
 */
function groupIntoSections(
  orderedTitles: string[],
  _nodeMap: Map<string, ScoredNode>,
): Map<SectionName, string[]> {
  const sections = new Map<SectionName, string[]>([
    ['Foundations', []],
    ['Core Concepts', []],
    ['Applications', []],
    ['Advanced Topics', []],
  ]);

  const total = orderedTitles.length;
  if (total === 0) return sections;

  // Positional quartile cut-points (exclusive upper bound).
  const q1End = Math.ceil(total * 0.25);   // indices 0 .. q1End-1
  const q2End = Math.ceil(total * 0.50);   // indices q1End .. q2End-1
  const q3End = Math.ceil(total * 0.75);   // indices q2End .. q3End-1
  // remainder → Advanced Topics

  orderedTitles.forEach((title, index) => {
    if (index < q1End) {
      sections.get('Foundations')!.push(title);
    } else if (index < q2End) {
      sections.get('Core Concepts')!.push(title);
    } else if (index < q3End) {
      sections.get('Applications')!.push(title);
    } else {
      sections.get('Advanced Topics')!.push(title);
    }
  });

  return sections;
}

/**
 * Converts a title, its ScoredNode, and its 1-based study order index into
 * the domain entity `SyllabusNode`.
 *
 * `role` is derived from the node's score relative to the maximum in the set:
 *   - top 25%  → 'core'
 *   - next 25% → 'prerequisite'
 *   - next 25% → 'optional'
 *   - bottom   → 'reference'
 *
 * `difficulty` mirrors the section assignment:
 *   Foundations → 'beginner', Core Concepts → 'beginner',
 *   Applications → 'intermediate', Advanced Topics → 'advanced'
 */
/** Goal-ranked relevant sections + criteria context for one node. */
interface NodeEnrichment {
  relevantSections: string[];
  recommendedNextTitles: string[];
  criteriaTerms: string[];
}

function toSyllabusNode(
  title: string,
  node: ScoredNode,
  suggestedOrder: number,
  sectionName: SectionName,
  maxScore: number,
  enrichment: NodeEnrichment,
): SyllabusNode {
  const fraction = maxScore > 0 ? node.score / maxScore : 0;

  const role =
    fraction >= 0.75 ? 'core' :
    fraction >= 0.50 ? 'prerequisite' :
    fraction >= 0.25 ? 'optional' :
    'reference';

  const difficulty =
    sectionName === 'Foundations' || sectionName === 'Core Concepts'
      ? 'beginner'
      : sectionName === 'Applications'
      ? 'intermediate'
      : 'advanced';

  const { relevantSections, recommendedNextTitles, criteriaTerms } = enrichment;

  // Coverage is a deterministic rule, not an AI guess — it gates the
  // "Generate report" action, so it must be predictable and explainable.
  const coverage = analyzeCoverage({ title, relevantSections, criteriaTerms });

  // Section-aware rationale: name the sections worth reading when we have them.
  const whyHelpful =
    relevantSections.length > 0
      ? `Read its ${relevantSections.slice(0, 3).join(', ')} section${
          relevantSections.length === 1 ? '' : 's'
        } — they advance "${node.discoveredViaSeed}" toward your goal.`
      : `Supports "${node.discoveredViaSeed}" within your goal, though no specific source sections stood out.`;

  // Honest limitations note, sharpened when coverage is weak.
  const limitations =
    coverage.status === 'missing'
      ? 'No source-backed sections cover this topic; generate a supplemental report to fill the gap.'
      : coverage.status === 'thin'
      ? 'Source coverage is light here; a supplemental report can round it out.'
      : 'Encyclopedic overview — strong on definitions, lighter on hands-on practice.';

  return {
    title,
    whyBelongs: `Discovered via "${node.discoveredViaSeed}" with relevance score ${node.score}.`,
    role,
    difficulty,
    suggestedOrder,
    prerequisites: [],  // Prerequisite links are encoded by study order position.
    discoveredViaSeed: node.discoveredViaSeed,
    wikipediaUrl: wikipediaUrlForTitle(title),
    relevantSections,
    whyHelpful,
    limitations,
    recommendedNextTitles,
    coverageStatus: coverage.status,
  };
}

// ---------------------------------------------------------------------------
// Core exported function
// ---------------------------------------------------------------------------

/**
 * Assembles the final Syllabus from a pruned, ranked node list.
 *
 * Steps:
 * 1. Build a local adjacency structure from the linkMap (restricted to known nodes).
 * 2. Topologically sort using Kahn's algorithm; force-append any cycle members.
 * 3. Group sorted nodes into the four syllabus sections by score quartile.
 * 4. Assign sequential suggestedOrder numbers.
 * 5. Return the complete Syllabus entity.
 *
 * @param params - Nodes, link map, and user prompt.
 * @returns A fully assembled Syllabus ready for user review and persistence.
 */
export function assembleSyllabus(params: AssembleSyllabusParams): Syllabus {
  const { nodes, linkMap, prompt, sectionsByTitle, criteriaTerms = [] } = params;

  const timestamp = new Date().toISOString();
  console.log(
    `[${timestamp}] [assembleSyllabus] START nodeCount=${nodes.length} prompt="${prompt}"`,
  );

  // Build fast lookup maps.
  const nodeMap = new Map<string, ScoredNode>(nodes.map((n) => [n.title, n]));
  const nodeSet = new Set(nodeMap.keys());
  const scoreLookup = new Map<string, number>(nodes.map((n) => [n.title, n.score]));
  const maxScore = Math.max(0, ...nodes.map((n) => n.score));

  // Step 1 + 2: Topological sort.
  const { sorted, cycleNodes } = kahnTopologicalSort(nodeSet, linkMap, scoreLookup);
  const fullOrder = [...sorted, ...cycleNodes];

  // Step 3: Section grouping.
  const sectionMap = groupIntoSections(fullOrder, nodeMap);

  // Step 4 + 5: Build SyllabusSection entities with sequential ordering.
  let orderCounter = 1;
  const sections: SyllabusSection[] = SECTION_NAMES.map((sectionName) => {
    const titles = sectionMap.get(sectionName) ?? [];
    const pages: SyllabusNode[] = titles.map((title) => {
      const node = nodeMap.get(title)!;
      // Recommended next pages: this article's outgoing links that are also
      // syllabus nodes (so the learner stays on the curated path), capped.
      const recommendedNextTitles = (linkMap.get(title) ?? [])
        .filter((t) => nodeSet.has(t) && t !== title)
        .slice(0, 4);
      const enrichment: NodeEnrichment = {
        relevantSections: sectionsByTitle?.get(title) ?? [],
        recommendedNextTitles,
        criteriaTerms,
      };
      const syllabusNode = toSyllabusNode(
        title,
        node,
        orderCounter,
        sectionName,
        maxScore,
        enrichment,
      );
      orderCounter++;
      return syllabusNode;
    });
    return { title: sectionName, pages };
  });

  const doneTimestamp = new Date().toISOString();
  console.log(
    `[${doneTimestamp}] [assembleSyllabus] DONE sections=${sections.map((s) => `${s.title}:${s.pages.length}`).join(', ')}`,
  );

  return {
    prompt,
    targetDomain: prompt,
    sections,
  };
}
