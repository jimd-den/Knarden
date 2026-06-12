import type { AnswerAttempt } from '../../domain/entities/answer-attempt';
import type { MasteryState } from '../../domain/entities/mastery-state';
import { gradeFromFeedback } from '../../domain/services/grade-from-feedback';
import { initialMastery, schedule } from '../../domain/services/scheduler';
import type { AttemptId, QuestionId } from '../../domain/values/ids';
import type { RecallEvaluatorPort } from '../ports/ai';
import type { AttemptRepo, MasteryRepo, QuestionRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';

export interface SubmitAnswerResult {
  attempt: AnswerAttempt;
  mastery: MasteryState;
}

/**
 * The recall-before-reveal payoff: evaluate the free response against
 * source-backed target points, persist the attempt, and reschedule.
 */
export function makeSubmitAnswer(deps: {
  recallEvaluator: RecallEvaluatorPort;
  questionRepo: QuestionRepo;
  attemptRepo: AttemptRepo;
  masteryRepo: MasteryRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  return async function submitAnswer(input: {
    questionId: QuestionId;
    responseText: string;
  }): Promise<SubmitAnswerResult> {
    const [question] = await deps.questionRepo.getByIds([input.questionId]);
    if (!question) throw new Error('Question not found.');

    const now = deps.clock.now();
    const { score, feedback } = await deps.recallEvaluator.evaluate({
      prompt: question.prompt,
      targetPoints: question.targetPoints,
      response: input.responseText,
    });
    const grade = gradeFromFeedback(score, feedback);

    const attempt: AnswerAttempt = {
      id: deps.ids.newId() as AttemptId,
      questionId: question.id,
      responseText: input.responseText.trim(),
      score,
      feedback,
      grade,
      createdAt: now,
    };

    const prev =
      (await deps.masteryRepo.getByQuestion(question.id)) ??
      initialMastery(question.id, question.goalId, now);
    const mastery = schedule(prev, grade, now);

    await deps.attemptRepo.create(attempt);
    await deps.masteryRepo.upsert(mastery);
    return { attempt, mastery };
  };
}
