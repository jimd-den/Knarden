import type { GoalTopic, PromptUnderstandingPort } from '../../../application/ports/ai';

/**
 * Literate Documentation:
 * This is the mock implementation of the PromptUnderstandingPort.
 * It decomposes the goal into deterministic encyclopedic topics based on key
 * terms in the prompt, and maps each mini-goal to a topic carrying its id —
 * mirroring the live adapter's goal→topic mapping so full pipeline tests can
 * run offline or in Jest environments without calling OpenRouter.
 */

export const mockPromptUnderstanding: PromptUnderstandingPort = {
  async understandPrompt(req): Promise<GoalTopic[]> {
    const query = req.prompt.toLowerCase();
    const topics: GoalTopic[] = [];

    if (query.includes('quantum')) {
      topics.push(
        { title: 'Quantum computing', miniGoalId: null },
        { title: 'Qubit', miniGoalId: null },
        { title: 'Quantum algorithm', miniGoalId: null },
      );
    } else if (query.includes('memory') || query.includes('study')) {
      topics.push(
        { title: 'Memory', miniGoalId: null },
        { title: 'Spaced repetition', miniGoalId: null },
        { title: 'Recall (memory)', miniGoalId: null },
      );
    } else {
      topics.push({ title: req.prompt, miniGoalId: null });
    }

    // Each mini-goal contributes its title as a topic mapped back to it.
    for (const mg of req.miniGoals ?? []) {
      if (!topics.some((t) => t.title.toLowerCase() === mg.title.toLowerCase())) {
        topics.push({ title: mg.title, miniGoalId: mg.id });
      }
    }

    return topics;
  },
};
