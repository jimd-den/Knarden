import type { QuestionDraft, QuestionEnginePort } from '../../../application/ports/ai';
import { contentWords } from './text-overlap';

/**
 * Deterministic practice question engine: picks the most idea-dense
 * sentences from the run of passages and asks for free recall of each.
 * Target points are the sentence's own clauses — exactly what the
 * token-overlap evaluator can verify honestly.
 */
function targetPointsFor(sentence: string): string[] {
  const clauses = sentence
    .split(/[,;:—–]/)
    .map((c) => c.trim())
    .filter((c) => contentWords(c).length >= 2);
  if (clauses.length >= 2) return clauses.slice(0, 3);
  return [sentence.trim()];
}

export const mockQuestionEngine: QuestionEnginePort = {
  async generateQuestions({ passages, count }): Promise<QuestionDraft[]> {
    const ranked = passages
      .map((text, passageIndex) => ({ passageIndex, text, density: contentWords(text).length }))
      .filter((p) => p.density >= 4)
      .sort((a, b) => b.density - a.density || a.passageIndex - b.passageIndex)
      .slice(0, count)
      .sort((a, b) => a.passageIndex - b.passageIndex);

    return ranked.map(({ passageIndex, text }) => ({
      passageIndex,
      prompt: 'From memory, what did this part of the reading say about the following idea — and why does it matter?\n\nIt began: “' +
        text.split(/\s+/).slice(0, 5).join(' ') +
        '…”',
      targetPoints: targetPointsFor(text),
      kind: 'conceptual',
    }));
  },
};
