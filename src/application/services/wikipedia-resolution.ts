import type { GoalDecompositionRequest, PromptUnderstandingPort } from '../ports/ai';
import type { MediaWikiPage, MediaWikiPort } from '../../domain/ports/mediawiki';

/**
 * Literate Documentation:
 * This service takes the learner's goal (title, outcome statement, mini-goals),
 * leverages LLM capabilities (via PromptUnderstandingPort) to decompose it into
 * encyclopedic topics mapped back to mini-goals, and then resolves those topics
 * to unique, canonical Wikipedia pages using the MediaWiki search API. Each
 * resolved seed keeps the mini-goal provenance from the decomposition.
 * In Clean Architecture, this acts as an Application Service that coordinates the AI domain
 * capability and the content registry capability without hardcoding their infrastructure implementations.
 */

/** A canonical Wikipedia seed page plus the mini-goal that motivated it. */
export interface ResolvedSeedPage {
  page: MediaWikiPage;
  miniGoalId: string | null;
}

function logTelemetry(funcName: string, args: Record<string, any>, result?: any, error?: any) {
  const timestamp = new Date().toISOString();
  if (error) {
    console.error(
      `[${timestamp}] [Telemetry] ${funcName} failed. Args: ${JSON.stringify(args)}. Error: ${error instanceof Error ? error.message : error}`
    );
  } else {
    console.log(
      `[${timestamp}] [Telemetry] ${funcName} succeeded. Args: ${JSON.stringify(args)}. Result: ${JSON.stringify(result)}`
    );
  }
}

export function makeWikipediaResolutionService(deps: {
  promptUnderstanding: PromptUnderstandingPort;
  mediawiki: MediaWikiPort;
}) {
  return {
    async resolveSeedPages(request: GoalDecompositionRequest): Promise<ResolvedSeedPage[]> {
      const funcName = 'services.wikipediaResolution.resolveSeedPages';
      const args = { prompt: request.prompt, miniGoals: request.miniGoals?.length ?? 0 };

      try {
        const topics = await deps.promptUnderstanding.understandPrompt(request);

        const seedPagesMap = new Map<number, ResolvedSeedPage>();

        for (const topic of topics) {
          const results = await deps.mediawiki.search(topic.title);
          const topMatch = results[0];
          if (!topMatch) continue;
          const existing = seedPagesMap.get(topMatch.pageid);
          // When two topics resolve to the same page, keep the mini-goal
          // provenance — it is the more specific signal.
          if (!existing || (!existing.miniGoalId && topic.miniGoalId)) {
            seedPagesMap.set(topMatch.pageid, {
              page: topMatch,
              miniGoalId: topic.miniGoalId ?? null,
            });
          }
        }

        const seedPages = Array.from(seedPagesMap.values());
        logTelemetry(funcName, args, {
          count: seedPages.length,
          pages: seedPages.map((s) => s.page.title),
        });
        return seedPages;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },

    /**
     * Direct Wikipedia search: passes the user's query straight to the
     * MediaWiki search API without AI decomposition. Used when the user
     * explicitly types a topic in the discovery flow and already knows
     * roughly what they are looking for. Faster and more literal than
     * resolveSeedPages.
     */
    async searchPages(query: string): Promise<MediaWikiPage[]> {
      const funcName = 'services.wikipediaResolution.searchPages';
      const args = { query };
      try {
        const results = await deps.mediawiki.search(query);
        logTelemetry(funcName, args, { count: results.length });
        return results;
      } catch (err) {
        logTelemetry(funcName, args, undefined, err);
        throw err;
      }
    },
  };
}
