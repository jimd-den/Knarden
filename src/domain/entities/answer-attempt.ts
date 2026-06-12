import type { AttemptId, QuestionId } from '../values/ids';
import type { RecallFeedback } from '../values/recall-feedback';
import type { ReviewGrade } from '../values/review-grade';

export interface AnswerAttempt {
  id: AttemptId;
  questionId: QuestionId;
  responseText: string;
  /** 0..1 evaluator score. */
  score: number;
  feedback: RecallFeedback;
  grade: ReviewGrade;
  createdAt: Date;
}
