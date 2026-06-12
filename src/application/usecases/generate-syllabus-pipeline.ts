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

    // 1. Resolve seed pages using Prompt Understanding and Wikipedia Search.
    const seeds = await resolutionService.resolveSeedPages(input.prompt);
    if (seeds.length === 0) {
      throw new Error(`Could not resolve any Wikipedia seed pages for prompt: ${input.prompt}`);
    }

    const seedTitles = seeds.map((s) => s.title);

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
      } catch (err) {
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
    const scoredNodes = scoreAndPrune({
      graph,
      outlinePages,
      linkMap,
    });

    // 5. Assemble scored nodes into structured DAG sections.
    const syllabus = assembleSyllabus({
      nodes: scoredNodes,
      linkMap,
      prompt: input.prompt,
    });

    // We canonicalize targetDomain to the top resolved seed title
    if (seeds.length > 0) {
      syllabus.targetDomain = seeds[0].title;
    }

    console.log(
      `[${new Date().toISOString()}] [generateSyllabusPipeline] DONE prompt="${input.prompt}" targetDomain="${syllabus.targetDomain}" sections=${syllabus.sections.length}`,
    );

    return syllabus;
  };
}
