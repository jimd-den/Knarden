import type { SyllabusReportPort } from '../../../application/ports/ai';

/**
 * Literate Documentation:
 * Deterministic mock of the SyllabusReportPort. It produces a clearly
 * supplemental, AI-flavoured report scoped to the topic and goal so the full
 * "Generate report" flow runs offline and in Jest. The text never claims to be
 * sourced from Wikipedia — it is openly study support, with stated limitations
 * and follow-up readings that point back to real sources.
 *
 * Same input always yields the same output, mirroring the other mock adapters.
 */

export const mockSyllabusReport: SyllabusReportPort = {
  async generateReport(req) {
    const goalLine = req.outcomeStatement
      ? `${req.goalTitle} (${req.outcomeStatement})`
      : req.goalTitle;

    return {
      overview:
        `AI-generated study notes on "${req.topicTitle}", written to support your goal: ${goalLine}. ` +
        `This supplements the "${req.wikipediaTitle}" article, whose source coverage was judged ${req.coverageStatus}.`,
      keyConcepts: [
        `Core idea behind ${req.topicTitle}`,
        `How ${req.topicTitle} connects to ${req.goalTitle}`,
        `A common misconception about ${req.topicTitle}`,
      ],
      practicalRelevance:
        `Understanding ${req.topicTitle} helps you make progress toward ${req.goalTitle} by ` +
        `giving you a working mental model you can apply and test.`,
      limitations:
        'This is AI-generated supplemental material, not a primary source. It may omit nuance or ' +
        'recent developments. Verify key claims against the linked readings before relying on them.',
      followUpReadings: [
        `Wikipedia: ${req.wikipediaTitle}`,
        ...(req.knownSections ?? []).slice(0, 2).map((s) => `Section: ${s}`),
      ],
      openQuestions: [
        `Where does ${req.topicTitle} break down or stop applying?`,
        `What would you need to read next to deepen ${req.topicTitle}?`,
      ],
    };
  },
};
