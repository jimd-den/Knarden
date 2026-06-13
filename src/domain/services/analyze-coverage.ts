/**
 * Coverage Analysis Domain Service
 *
 * Business context:
 * Every syllabus topic must declare, honestly and deterministically, how well
 * its source-backed material covers the learner's goal and the success
 * criteria of the mini-goal it supports. That judgement gates the "Generate
 * report" action, so it must be predictable — never an AI guess.
 *
 * The rule compares what the source actually offers (the chosen anchor
 * article and its goal-ranked relevant sections) against the goal's outcome
 * statement and mini-goal success criteria:
 *
 *   - "missing"    — the source surfaced no relevant sections AND its title
 *                    does not even reflect the goal's criteria. There is
 *                    effectively nothing source-backed to read for this topic.
 *   - "thin"       — only light coverage: a single relevant section, or
 *                    several sections that nonetheless miss every success
 *                    criterion (related, but not goal-aligned).
 *   - "sufficient" — multiple relevant sections that touch the goal criteria.
 *
 * Clean Architecture: Pure Domain Service. No I/O; all inputs are parameters.
 */

import type { CoverageStatus } from '../values/coverage-status';

export interface AnalyzeCoverageParams {
  /** The topic's article title (used for criteria-overlap detection). */
  title: string;
  /** Goal-ranked relevant section headings found in the anchor article. */
  relevantSections: string[];
  /**
   * Lowercased terms drawn from the goal outcome statement and the relevant
   * mini-goal success criteria. These are what the topic must help satisfy.
   */
  criteriaTerms: string[];
}

export interface CoverageAnalysis {
  status: CoverageStatus;
  /** User-readable reasons behind the status. */
  reasons: string[];
}

/** Minimum relevant sections for coverage to count as more than "thin". */
const SUFFICIENT_SECTION_FLOOR = 2;

function countCriteriaHits(haystack: string, criteriaTerms: string[]): number {
  const lower = haystack.toLowerCase();
  let hits = 0;
  for (const term of criteriaTerms) {
    if (term && lower.includes(term)) hits++;
  }
  return hits;
}

/**
 * Deterministically classifies a topic's source coverage. See the module
 * docblock for the exact rule.
 */
export function analyzeCoverage(params: AnalyzeCoverageParams): CoverageAnalysis {
  const { title, relevantSections, criteriaTerms } = params;

  const sectionCount = relevantSections.length;
  const haystack = [title, ...relevantSections].join(' ');
  const criteriaHits =
    criteriaTerms.length === 0 ? 1 : countCriteriaHits(haystack, criteriaTerms);

  const reasons: string[] = [];

  if (sectionCount === 0) {
    if (criteriaHits > 0) {
      reasons.push('No relevant sections were extracted, but the topic matches the goal.');
      return { status: 'thin', reasons };
    }
    reasons.push('No source-backed sections cover this topic.');
    return { status: 'missing', reasons };
  }

  if (sectionCount < SUFFICIENT_SECTION_FLOOR) {
    reasons.push('Only one relevant section was found in the source.');
    return { status: 'thin', reasons };
  }

  if (criteriaHits === 0) {
    reasons.push(
      'The source has relevant sections but none clearly address the goal criteria.',
    );
    return { status: 'thin', reasons };
  }

  reasons.push(
    `${sectionCount} relevant sections cover the topic and touch the goal criteria.`,
  );
  return { status: 'sufficient', reasons };
}
