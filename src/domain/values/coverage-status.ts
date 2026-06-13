/**
 * CoverageStatus Value
 *
 * Business context:
 * Every syllabus topic carries a deterministic judgement of how well its
 * source material (the chosen Wikipedia anchor article and its most relevant
 * sections) covers the learner's goal and the success criteria of the
 * mini-goal it supports:
 *
 *   - "sufficient" — the source-backed material plausibly covers the topic.
 *   - "thin"       — some coverage exists, but it is light or only tangential
 *                    to the learner's goal; a supplemental report would help.
 *   - "missing"    — no usable source-backed coverage was found; a supplemental
 *                    report is the only way to fill the gap.
 *
 * Coverage status is computed by deterministic rules (see analyzeCoverage),
 * never by an AI guess — it gates the "Generate report" action, and gating
 * behaviour must be predictable and explainable.
 *
 * Clean Architecture: Domain value. No I/O, no dependencies.
 */

export type CoverageStatus = 'sufficient' | 'thin' | 'missing';

/** True when a topic's coverage warrants offering a supplemental report. */
export function coverageNeedsReport(status: CoverageStatus): boolean {
  return status === 'thin' || status === 'missing';
}
