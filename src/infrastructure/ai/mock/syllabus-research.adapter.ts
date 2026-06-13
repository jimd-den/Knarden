import type { ResearchQuery, SyllabusResearchPort } from '../../../application/ports/ai';

/**
 * Literate Documentation:
 * Deterministic mock of the SyllabusResearchPort. Round 1 proposes searches
 * derived from the goal, mini-goals, and any learner guidance. Later rounds
 * accept every observed top match and stop — mimicking the live adapter's
 * deliberation loop shape so the full research flow runs offline and in Jest.
 */

export const mockSyllabusResearch: SyllabusResearchPort = {
  async deliberate(req) {
    if (req.observations.length === 0) {
      // Round 1: propose searches from the goal structure.
      const queries: ResearchQuery[] = [{ query: req.goal.prompt, miniGoalId: null }];
      for (const mg of req.goal.miniGoals ?? []) {
        queries.push({ query: mg.title, miniGoalId: mg.id });
      }
      if (req.userGuidance) {
        queries.push({ query: req.userGuidance, miniGoalId: null });
      }
      // Build topic clusters from the goal and mini-goals (mock web grounding).
      const clusterBase = req.goal.prompt;
      const miniGoalClusters = (req.goal.miniGoals ?? []).map((mg) => mg.title);
      const topicClusters = [clusterBase, ...miniGoalClusters].slice(0, 5);

      return {
        topicClusters,
        assumptions: [
          `The course should center on "${req.goal.prompt}".`,
          ...(req.userGuidance ? [`You asked to focus on: ${req.userGuidance}.`] : []),
        ],
        reasoning: 'Starting with searches for the goal and each mini-goal.',
        acceptedSeeds: [],
        nextQueries: queries,
        uncoveredTopics: [],
      };
    }

    // Later rounds: accept every successful top match, keep earlier seeds.
    const accepted: { title: string; miniGoalId?: string | null; rationale?: string }[] = [
      ...(req.previous?.acceptedSeeds ?? []),
    ];
    for (const obs of req.observations) {
      if (obs.topMatch && !accepted.some((s) => s.title === obs.topMatch)) {
        accepted.push({
          title: obs.topMatch,
          miniGoalId: obs.miniGoalId,
          rationale: `Covers "${obs.query}" which is relevant to the goal.`,
        });
      }
    }
    return {
      topicClusters: [],
      assumptions: req.previous?.assumptions ?? [],
      reasoning: 'Accepted the pages the searches found; coverage looks sufficient.',
      acceptedSeeds: accepted,
      nextQueries: [],
      uncoveredTopics: [],
    };
  },
};
