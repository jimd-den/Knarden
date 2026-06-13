import type {
  GoalDecompositionRequest,
  ResearchDeliberation,
  ResearchObservation,
  ResearchQuery,
  SyllabusResearchPort,
} from '../ports/ai';
import type { MediaWikiPort } from '../../domain/ports/mediawiki';

/**
 * Literate Documentation:
 * Syllabus Research Service — the engine behind the "living status report".
 *
 * The AI does not get one shot at picking course material. It works in
 * rounds: propose searches → observe what Wikipedia actually returned (top
 * match, alternates, categories) → deliberate on what serves the goal →
 * refine. Every step is emitted as an event so the UI can render the AI's
 * assumptions and decisions live, and the learner's steering text
 * (`userGuidance`) is part of every deliberation.
 *
 * Safety: the AI may only accept page titles that genuinely appeared in an
 * observation — accepted titles are validated here, so a hallucinated page
 * can never seed the course.
 *
 * Clean Architecture: Application Service coordinating the AI research port
 * and the MediaWiki port. No persistence, no UI.
 */

/** A confirmed seed page, with the mini-goal it serves when known. */
export interface ResearchSeed {
  title: string;
  miniGoalId: string | null;
  /** One sentence explaining why this page serves the goal. */
  rationale?: string;
}

/** One completed deliberation round, for display in the status report. */
export interface ResearchRound {
  round: number;
  /**
   * High-level subject areas identified on Round 1 when web grounding is
   * active. Empty on later rounds.
   */
  topicClusters: string[];
  assumptions: string[];
  reasoning: string;
  acceptedSeeds: ResearchSeed[];
  observations: ResearchObservation[];
}

/** The full research session: what happened, and the vetted seed set. */
export interface ResearchSession {
  rounds: ResearchRound[];
  seeds: ResearchSeed[];
  /** Topics the AI flagged as essential but lacking good Wikipedia coverage. */
  uncoveredTopics: string[];
}

/** Progress events for the living status report. */
export type ResearchEvent =
  | { kind: 'deliberating'; round: number }
  | { kind: 'searching'; round: number; query: string }
  | { kind: 'observed'; round: number; observation: ResearchObservation }
  | { kind: 'round-complete'; round: ResearchRound };

export interface ResearchInput {
  goal: GoalDecompositionRequest;
  /** The learner's steering text, included in every deliberation. */
  userGuidance?: string;
  maxRounds?: number;
  /** Live progress for the UI; never required. */
  onEvent?: (event: ResearchEvent) => void;
}

export function makeSyllabusResearchService(deps: {
  research: SyllabusResearchPort;
  mediawiki: MediaWikiPort;
}) {
  /** Runs the queries and reports what Wikipedia actually returned. */
  async function gatherObservations(
    queries: ResearchQuery[],
    round: number,
    onEvent?: (event: ResearchEvent) => void,
  ): Promise<ResearchObservation[]> {
    const observations: ResearchObservation[] = [];
    for (const q of queries) {
      onEvent?.({ kind: 'searching', round, query: q.query });
      let observation: ResearchObservation;
      try {
        const results = await deps.mediawiki.search(q.query);
        const topMatch = results[0]?.title ?? null;
        let categories: string[] = [];
        if (topMatch) {
          try {
            const details = await deps.mediawiki.getCategoriesAndLinks(topMatch);
            categories = details.categories.slice(0, 8);
          } catch {
            // Categories are a deliberation aid, not a requirement.
          }
        }
        observation = {
          query: q.query,
          miniGoalId: q.miniGoalId ?? null,
          topMatch,
          alternates: results.slice(1, 5).map((r) => r.title),
          categories,
        };
      } catch {
        observation = {
          query: q.query,
          miniGoalId: q.miniGoalId ?? null,
          topMatch: null,
          alternates: [],
          categories: [],
        };
      }
      observations.push(observation);
      onEvent?.({ kind: 'observed', round, observation });
    }
    return observations;
  }

  /** Keeps only accepted titles that actually appeared in an observation. */
  function validateAcceptedSeeds(
    deliberation: ResearchDeliberation,
    observedTitles: Set<string>,
  ): ResearchSeed[] {
    return deliberation.acceptedSeeds
      .filter((s) => observedTitles.has(s.title))
      .map((s) => ({
        title: s.title,
        miniGoalId: s.miniGoalId ?? null,
        rationale: s.rationale || undefined,
      }));
  }

  return {
    async research(input: ResearchInput): Promise<ResearchSession> {
      const maxRounds = input.maxRounds ?? 3;
      const funcName = 'services.syllabusResearch.research';
      console.log(
        `[${new Date().toISOString()}] [${funcName}] START prompt="${input.goal.prompt}" guidance=${input.userGuidance ? `"${input.userGuidance}"` : 'none'}`,
      );

      const rounds: ResearchRound[] = [];
      const observedTitles = new Set<string>();
      const acceptedByTitle = new Map<string, ResearchSeed>();
      const uncoveredTopicSet = new Set<string>();
      let observations: ResearchObservation[] = [];
      let previous:
        | { assumptions: string[]; acceptedSeeds: ResearchSeed[] }
        | undefined;

      for (let round = 1; round <= maxRounds; round++) {
        input.onEvent?.({ kind: 'deliberating', round });

        const deliberation = await deps.research.deliberate({
          goal: input.goal,
          userGuidance: input.userGuidance,
          observations,
          previous,
          round,
          maxRounds,
          // Round 1 has no Wikipedia observations yet — web grounding gives the
          // model live knowledge to produce better initial topic clusters and
          // search queries rather than relying on training data alone.
          useWebSearch: round === 1,
        });

        for (const seed of validateAcceptedSeeds(deliberation, observedTitles)) {
          acceptedByTitle.set(seed.title, seed);
        }
        for (const topic of deliberation.uncoveredTopics ?? []) {
          uncoveredTopicSet.add(topic);
        }

        const roundRecord: ResearchRound = {
          round,
          topicClusters: deliberation.topicClusters,
          assumptions: deliberation.assumptions,
          reasoning: deliberation.reasoning,
          acceptedSeeds: Array.from(acceptedByTitle.values()),
          observations,
        };
        rounds.push(roundRecord);
        input.onEvent?.({ kind: 'round-complete', round: roundRecord });

        previous = {
          assumptions: deliberation.assumptions,
          acceptedSeeds: Array.from(acceptedByTitle.values()),
        };

        if (deliberation.nextQueries.length === 0) break;
        if (round === maxRounds) break;

        observations = await gatherObservations(
          deliberation.nextQueries,
          round + 1,
          input.onEvent,
        );
        for (const o of observations) {
          if (o.topMatch) observedTitles.add(o.topMatch);
          for (const alt of o.alternates) observedTitles.add(alt);
        }
      }

      const seeds = Array.from(acceptedByTitle.values());
      const uncoveredTopics = Array.from(uncoveredTopicSet);
      console.log(
        `[${new Date().toISOString()}] [${funcName}] DONE rounds=${rounds.length} seeds=${seeds.length} uncovered=${uncoveredTopics.length}`,
      );
      return { rounds, seeds, uncoveredTopics };
    },
  };
}
