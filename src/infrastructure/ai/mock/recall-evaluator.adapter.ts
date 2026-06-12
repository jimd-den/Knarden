import type { EvaluationResult, RecallEvaluatorPort } from '../../../application/ports/ai';
import { coverage } from './text-overlap';

const POINT_COVERED_THRESHOLD = 0.6;
const POINT_PARTIAL_THRESHOLD = 0.3;

/**
 * Deterministic token-overlap evaluator. Each target point is covered,
 * partially touched, or missing based on how many of its content words
 * the answer recalls. Score is mean per-point coverage.
 */
export const mockRecallEvaluator: RecallEvaluatorPort = {
  async evaluate({ targetPoints, response }): Promise<EvaluationResult> {
    if (targetPoints.length === 0 || response.trim().length === 0) {
      return {
        score: 0,
        feedback: { right: [], missing: [...targetPoints], revisit: [...targetPoints] },
      };
    }

    const right: string[] = [];
    const missing: string[] = [];
    const revisit: string[] = [];
    let total = 0;

    for (const point of targetPoints) {
      const c = coverage(point, response);
      total += c;
      if (c >= POINT_COVERED_THRESHOLD) {
        right.push(point);
      } else if (c >= POINT_PARTIAL_THRESHOLD) {
        right.push(point);
        revisit.push(point);
      } else {
        missing.push(point);
        revisit.push(point);
      }
    }

    return {
      score: total / targetPoints.length,
      feedback: { right, missing, revisit },
    };
  },
};
