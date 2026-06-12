import type { GoalPlanDraft, GoalPlannerPort } from '../../../application/ports/ai';

/**
 * Deterministic practice planner: structures any goal into a clear
 * outcome and three editable mini-goals. No network, no key.
 */
export const mockGoalPlanner: GoalPlannerPort = {
  async planGoal(rawGoal: string): Promise<GoalPlanDraft> {
    const topic = rawGoal.replace(/[.?!]+$/, '').trim() || 'this subject';
    return {
      outcomeStatement: `Understand ${topic} well enough to explain it in plain words and apply it to a real situation.`,
      miniGoals: [
        {
          title: `Map the landscape of ${topic}`,
          successCriterion: 'Name the main ideas and how they relate, from memory.',
        },
        {
          title: 'Understand the core concepts deeply',
          successCriterion: 'Explain each key concept in your own words with one concrete example.',
        },
        {
          title: `Apply ${topic} to something real`,
          successCriterion: 'Work through one realistic example or problem end to end.',
        },
      ],
    };
  },
};
