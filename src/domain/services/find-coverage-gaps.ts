/**
 * Coverage Gap Detection Domain Service
 *
 * Business context:
 * A living textbook is only complete if it accounts for the WHOLE goal — not
 * just the parts Wikipedia happens to cover well. This service compares the
 * goal's mini-goals (each with a success criterion) against the source-backed
 * topics that were actually assembled, and reports the mini-goals that no
 * source-backed topic addresses.
 *
 * Each gap becomes a candidate "generate to complete" chapter: the AI knows
 * how it would teach the goal with Wikipedia articles, sees what is missing,
 * and offers to complement it with supplemental material. The gap carries a
 * goal-tailored note explaining why the learner needs it.
 *
 * Deterministic and pure: a mini-goal is a gap when no assembled topic is
 * linked to it. This mirrors how topics are linked to mini-goals elsewhere, so
 * the rule is predictable and explainable.
 *
 * Clean Architecture: Pure Domain Service. No I/O; all inputs are parameters.
 */

export interface GapMiniGoal {
  id: string;
  title: string;
  successCriterion: string;
}

/** Minimal shape of an assembled topic needed to decide coverage. */
export interface CoveredTopic {
  miniGoalId: string | null;
}

export interface CoverageGap {
  miniGoalId: string;
  /** Suggested chapter title (the mini-goal's concept). */
  title: string;
  successCriterion: string;
  /** Goal-tailored note on why reading a chapter here helps the learner. */
  whyHelpful: string;
}

/**
 * Returns one gap per mini-goal that no assembled source-backed topic covers.
 * `goalTitle` is woven into the why-it-helps note so each gap chapter explains
 * its place in the overall goal.
 */
export function findCoverageGaps(params: {
  miniGoals: GapMiniGoal[];
  topics: CoveredTopic[];
  goalTitle: string;
}): CoverageGap[] {
  const { miniGoals, topics, goalTitle } = params;

  const coveredMiniGoalIds = new Set(
    topics.map((t) => t.miniGoalId).filter((id): id is string => id !== null),
  );

  return miniGoals
    .filter((mg) => !coveredMiniGoalIds.has(mg.id))
    .map((mg) => ({
      miniGoalId: mg.id,
      title: mg.title,
      successCriterion: mg.successCriterion,
      whyHelpful:
        `The recommended Wikipedia chapters don't directly cover "${mg.successCriterion}". ` +
        `This complementary chapter fills that gap so you can ${lowerFirst(mg.successCriterion)} ` +
        `on the way to ${goalTitle}.`,
    }));
}

function lowerFirst(value: string): string {
  return value.length > 0 ? value[0]!.toLowerCase() + value.slice(1) : value;
}
