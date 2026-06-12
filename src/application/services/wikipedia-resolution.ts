import type { PromptUnderstandingPort } from '../ports/ai';
import type { MediaWikiPage, MediaWikiPort } from '../../domain/ports/mediawiki';

/**
 * Literate Documentation:
 * This service takes a raw learning prompt from the user, leverages LLM capabilities
 * (via PromptUnderstandingPort) to decompose the prompt into discrete, high-level subtopics,
 * and then resolves those subtopics to unique, canonical Wikipedia page titles and IDs
 * using the MediaWiki search API.
 * In Clean Architecture, this acts as an Application Service that coordinates the AI domain
 * capability and the content registry capability without hardcoding their infrastructure implementations.
 */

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
    async resolveSeedPages(rawPrompt: string): Promise<MediaWikiPage[]> {
      const funcName = 'services.wikipediaResolution.resolveSeedPages';
      const args = { rawPrompt };

      try {
        const topics = await deps.promptUnderstanding.understandPrompt(rawPrompt);
        
        const seedPagesMap = new Map<number, MediaWikiPage>();

        for (const topic of topics) {
          const results = await deps.mediawiki.search(topic);
          if (results.length > 0) {
            const topMatch = results[0];
            seedPagesMap.set(topMatch.pageid, topMatch);
          }
        }

        const seedPages = Array.from(seedPagesMap.values());
        logTelemetry(funcName, args, { count: seedPages.length, pages: seedPages.map(p => p.title) });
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
