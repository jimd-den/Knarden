import type { RecallFeedback } from '../values/recall-feedback';
import type { ReviewGrade } from '../values/review-grade';

/**
 * Maps the evaluator's score + layered feedback to a scheduler grade.
 * Thresholds are the product contract, locked by unit tests.
 */
export function gradeFromFeedback(score: number, feedback: RecallFeedback): ReviewGrade {
  if (score >= 0.85 && feedback.missing.length === 0) return 'easy';
  if (score >= 0.6) return 'good';
  if (score >= 0.3) return 'partial';
  return 'forgot';
}
