import type { PromptUnderstandingPort } from '../../../application/ports/ai';

/**
 * Literate Documentation:
 * This is the mock implementation of the PromptUnderstandingPort.
 * It provides deterministic list of Wikipedia queries based on key terms in the user prompt,
 * allowing full pipeline tests to run offline or in Jest environments without calling OpenRouter.
 */

export const mockPromptUnderstanding: PromptUnderstandingPort = {
  async understandPrompt(rawPrompt: string): Promise<string[]> {
    const query = rawPrompt.toLowerCase();
    if (query.includes('quantum')) {
      return ['Quantum computing', 'Qubits', 'Quantum algorithm'];
    }
    if (query.includes('memory') || query.includes('study')) {
      return ['Memory', 'Spaced repetition', 'Recall'];
    }
    return [rawPrompt];
  },
};
