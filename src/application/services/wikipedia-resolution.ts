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

/**
 * Scores a Wikipedia search result candidate for how well it matches the
 * intended topic query and the user's broader domain keywords.
 *
 * Uses title-based scoring only (no extra API calls):
 * - Exact title match → very high score (takes priority over everything else)
 * - Query word overlap → each matching word adds +10
 * - Domain keyword overlap → each matching domain word adds +3
 *
 * This prevents blindly accepting results[0] when the first hit happens to be
 * from an unrelated domain (e.g., returning "Akkadian" for a query about
 * "Maya script" because an overly generic topic was decomposed).
 */
function scoreSeedCandidate(
  candidateTitle: string,
  topicTitle: string,
  domainKeywords: string[],
): number {
  const candidateLower = candidateTitle.toLowerCase();
  const topicLower = topicTitle.toLowerCase();

  if (candidateLower === topicLower) return 10000;

  let score = 0;
  const topicWords = topicLower.split(/\W+/).filter((w) => w.length > 2);
  for (const word of topicWords) {
    if (candidateLower.includes(word)) score += 10;
  }
  const domainWords = domainKeywords.filter((w) => w.length > 2);
  for (const word of domainWords) {
    if (candidateLower.includes(word)) score += 3;
  }
  return score;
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

        // Build a flat list of domain keywords from the goal prompt and mini-goals
        // so the candidate scorer can reward results that stay in the user's domain.
        const domainKeywords = [
          request.prompt,
          ...(request.miniGoals ?? []).map((mg) => mg.title),
        ]
          .flatMap((t) => t.toLowerCase().split(/\W+/))
          .filter((w) => w.length > 2);

        const seedPagesMap = new Map<number, ResolvedSeedPage>();

        for (const topic of topics) {
          const results = await deps.mediawiki.search(topic.title);
          if (results.length === 0) continue;

          // Pick the best domain-matching candidate from the top 10 results
          // rather than blindly trusting the first result.
          const best = results
            .slice(0, 10)
            .map((r) => ({ page: r, score: scoreSeedCandidate(r.title, topic.title, domainKeywords) }))
            .sort((a, b) => b.score - a.score)[0];

          const topMatch = best?.page;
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
