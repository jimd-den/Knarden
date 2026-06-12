import type { PassageTutorPort, ReframeRequest } from '../../../application/ports/ai';

/**
 * Deterministic practice tutor. The output is honest about being a
 * reading aid rather than a model: it restructures the sentence rather
 * than pretending to understand it.
 */
function keyPhrases(sentence: string): string[] {
  return sentence
    .split(/[,;:—–]/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0);
}

export const mockPassageTutor: PassageTutorPort = {
  async reframe(req: ReframeRequest): Promise<string> {
    const phrases = keyPhrases(req.sentence);
    const first = phrases[0] ?? req.sentence;

    switch (req.mode) {
      case 'simplify':
        return phrases.length > 1
          ? `One piece at a time:\n${phrases.map((p) => `• ${p}`).join('\n')}`
          : `Read it slowly — the whole idea is: ${first}`;
      case 'analogize':
        return `Think of it like tending a garden: "${first}" is the seed of this sentence — the rest describes the conditions around it.`;
      case 'unpackJargon': {
        const longWords = req.sentence
          .split(/\s+/)
          .map((w) => w.replace(/[^A-Za-z-]/g, ''))
          .filter((w) => w.length >= 9);
        return longWords.length > 0
          ? `Words worth looking up before moving on: ${[...new Set(longWords)].join(', ')}.`
          : 'No heavy jargon here — every word is doing ordinary work.';
      }
      case 'connectToGoal':
        return `Ask yourself: how does "${first}" move you toward “${req.goalTitle}”? If you can answer in one sentence, you own this idea.`;
    }
  },
};
