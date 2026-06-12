import type { GoalPlanDraft, GoalPlannerPort } from '../ports/ai';

/**
 * AI proposes; the user disposes. The draft never persists until the
 * user approves it through plantGoal (spec: autonomy support).
 */
export function makeProposeMiniGoals(deps: { goalPlanner: GoalPlannerPort }) {
  return async function proposeMiniGoals(rawGoal: string): Promise<GoalPlanDraft> {
    return deps.goalPlanner.planGoal(rawGoal.trim());
  };
}
