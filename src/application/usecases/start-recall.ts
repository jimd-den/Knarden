import type { Question } from '../../domain/entities/question';
import type { QuestionId } from '../../domain/values/ids';
import type { QuestionRepo } from '../ports/repositories';

/** Loads questions in the queue's order. */
export function makeStartRecall(deps: { questionRepo: QuestionRepo }) {
  return async function startRecall(questionIds: QuestionId[]): Promise<Question[]> {
    const questions = await deps.questionRepo.getByIds(questionIds);
    const byId = new Map(questions.map((q) => [q.id, q]));
    return questionIds.flatMap((id) => {
      const q = byId.get(id);
      return q ? [q] : [];
    });
  };
}
