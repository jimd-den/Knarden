/**
 * Use Case: GenerateSyllabusPipeline
 *
 * Business context:
 * This use case implements the complete end-to-end Wikipedia Syllabus Generator
 * pipeline. It orchestrates prompt understanding (AI decomposition), Wikipedia
 * seed resolution, graph crawling, relevance scoring/pruning, and topological
 * assembly into sections.
 *
 * Clean Architecture:
 * Located in the Application Use Case layer. It orchestrates domain services
 * (expandGraph, scoreAndPrune, assembleSyllabus) and ports (PromptUnderstandingPort, MediaWikiPort)
 * to accomplish the application workflow.
 *
 * Design Pattern:
 * Pipeline / Orchestrator. The use case operates as a clean orchestrator,
 * sequentially piping the outputs of each stage into the input of the next.
 */

import type { PromptUnderstandingPort } from '../ports/ai';
import type { MediaWikiPort } from '../../domain/ports/mediawiki';
import type { Syllabus } from '../../domain/entities/syllabus';
import { makeWikipediaResolutionService } from '../services/wikipedia-resolution';
import { expandGraph } from '../../domain/services/graph-expansion';
import { scoreAndPrune } from '../../domain/services/scoring-pruning';
import { assembleSyllabus } from '../../domain/services/syllabus-assembly';

export interface GenerateSyllabusInput {
  prompt: string;
  maxDepth?: number;
  maxVisited?: number;
  /** Cap on topics in the final syllabus. Keeps the roadmap focused. */
  maxTopics?: number;
  /**
   * The goal's outcome statement. Part of the goal context the AI sees when
   * decomposing the goal into topics, so seed pages reflect what the learner
   * wants to achieve, not just the goal's (often terse) title.
   */
  outcomeStatement?: string;
  /**
   * The goal's mini-goals. The AI maps each decomposed topic to the mini-goal
   * it supports; that seed→mini-goal provenance is recorded on the syllabus
   * for save-time linking.
   */
  miniGoals?: { id: string; title: string }[];
  /**
   * Pre-vetted seed pages from the interactive research flow. When provided,
   * the pipeline skips AI resolution entirely and builds the course from
   * exactly these pages — the learner has already steered and approved them.
   * `whyRead` and `articleCritique` are carried from the research deliberation
   * so the assembled syllabus can display per-topic rationale.
   */
  seeds?: { title: string; miniGoalId: string | null; whyRead?: string; articleCritique?: string }[];
}

export function makeGenerateSyllabusPipeline(deps: {
  promptUnderstanding: PromptUnderstandingPort;
  mediawiki: MediaWikiPort;
}) {
  const resolutionService = makeWikipediaResolutionService({
    promptUnderstanding: deps.promptUnderstanding,
    mediawiki: deps.mediawiki,
  });

  return async function generateSyllabusPipeline(
    input: GenerateSyllabusInput,
  ): Promise<Syllabus> {
    const timestamp = new Date().toISOString();
    console.log(
      `[${timestamp}] [generateSyllabusPipeline] START prompt="${input.prompt}"`,
    );

    const maxDepth = input.maxDepth ?? 2;
    const maxVisited = input.maxVisited ?? 50;
    const maxTopics = input.maxTopics ?? 24;

    // 1. Resolve seed pages. Pre-vetted seeds from the research flow win;
    // otherwise the AI decomposes the goal (title, outcome statement,
    // mini-goals) into canonical encyclopedic topics, each mapped to the
    // mini-goal it supports, and the resolution service searches Wikipedia
    // for each topic. Seeds carry mini-goal provenance either way, which
    // saveSyllabus later uses to link topics back to mini-goals.
    let seedMiniGoalIds: Map<string, string | null>;
    // Per-seed rationale (whyRead, articleCritique) from the research flow,
    // keyed by page title. Populated only when pre-vetted seeds are used.
    const seedRationale = new Map<string, { whyRead?: string; articleCritique?: string }>();

    if (input.seeds && input.seeds.length > 0) {
      seedMiniGoalIds = new Map(input.seeds.map((s) => [s.title, s.miniGoalId]));
      for (const s of input.seeds) {
        if (s.whyRead || s.articleCritique) {
          seedRationale.set(s.title, { whyRead: s.whyRead, articleCritique: s.articleCritique });
        }
      }
    } else {
      const resolved = await resolutionService.resolveSeedPages({
        prompt: input.prompt,
        outcomeStatement: input.outcomeStatement,
        miniGoals: input.miniGoals,
      });
      seedMiniGoalIds = new Map(resolved.map((s) => [s.page.title, s.miniGoalId]));
    }

    if (seedMiniGoalIds.size === 0) {
      throw new Error(`Could not resolve any Wikipedia seed pages for prompt: ${input.prompt}`);
    }

    const seedTitles = Array.from(seedMiniGoalIds.keys());

    // 2. Query outline pages.
    // Wikipedia outlines usually follow the title format "Outline of <Topic>".
    // We try to fetch the outline links for each seed topic.
    const outlinePages: string[] = [];
    for (const title of seedTitles) {
      try {
        const outlineTitle = `Outline of ${title}`;
        const outlineDetails = await deps.mediawiki.getCategoriesAndLinks(outlineTitle);
        if (outlineDetails && outlineDetails.links) {
          outlinePages.push(...outlineDetails.links);
        }
      } catch {
        // Outline page might not exist on Wikipedia. This is expected and handled gracefully.
        console.log(
          `[${new Date().toISOString()}] [generateSyllabusPipeline] Outline not found for "${title}". Skipping outline bonus.`,
        );
      }
    }

    // 3. Perform BFS graph expansion starting from resolved seed pages.
    // We wrap MediaWikiPort to construct the linkMap during the traversal.
    // This allows us to capture relationships for prerequisite scoring and topological sorting
    // without repeating HTTP API requests or modifying graph-expansion's signature.
    const linkMap = new Map<string, string[]>();
    const wrappedMediaWiki: MediaWikiPort = {
      ...deps.mediawiki,
      async getCategoriesAndLinks(title: string) {
        const res = await deps.mediawiki.getCategoriesAndLinks(title);
        linkMap.set(title, res.links);
        return res;
      },
    };

    const graph = await expandGraph({
      seedTitles,
      mediawiki: wrappedMediaWiki,
      maxDepth,
      maxVisited,
    });

    // 4. Rank, score, and prune the local neighbourhood topic graph.
    // Context terms tie the ranking back to the learner's goal: seed titles
    // (the AI's topic decomposition of the goal), mini-goal titles, and the
    // raw prompt words. Without them, generic high-in-degree pages dominate.
    const contextTerms = [
      ...seedTitles,
      ...(input.miniGoals ?? []).map((m) => m.title),
      ...input.prompt.split(/[^a-zA-Z0-9]+/).filter((w) => w.length > 3),
    ].map((t) => t.toLowerCase());

    const scoredNodes = scoreAndPrune({
      graph,
      outlinePages,
      linkMap,
      contextTerms,
      maxResults: maxTopics,
    });

    // 5. Assemble scored nodes into structured DAG sections.
    const syllabus = assembleSyllabus({
      nodes: scoredNodes,
      linkMap,
      prompt: input.prompt,
      rationale: seedRationale,
    });

    // Seed provenance travels with the syllabus so saveSyllabus can link
    // each topic to the mini-goal whose seed discovered it.
    syllabus.seedOrigins = Array.from(seedMiniGoalIds.entries()).map(
      ([seedTitle, miniGoalId]) => ({ seedTitle, miniGoalId }),
    );

    // We canonicalize targetDomain to the top resolved seed title
    const firstSeedTitle = seedTitles[0];
    if (firstSeedTitle) {
      syllabus.targetDomain = firstSeedTitle;
    }

    console.log(
      `[${new Date().toISOString()}] [generateSyllabusPipeline] DONE prompt="${input.prompt}" targetDomain="${syllabus.targetDomain}" sections=${syllabus.sections.length}`,
    );

    return syllabus;
  };
}
