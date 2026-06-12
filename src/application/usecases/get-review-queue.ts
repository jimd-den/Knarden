import type { Question } from '../../domain/entities/question';
import { buildReviewQueue } from '../../domain/services/build-review-queue';
import type { GoalId } from '../../domain/values/ids';
import type { GoalRepo, MasteryRepo, QuestionRepo } from '../ports/repositories';
import type { Clock } from '../ports/system';

export interface ReviewQueueGroup {
  goalId: GoalId;
  goalTitle: string;
  questions: Question[];
}

export interface ReviewQueue {
  groups: ReviewQueueGroup[];
  totalDue: number;
}

export function makeGetReviewQueue(deps: {
  masteryRepo: MasteryRepo;
  questionRepo: QuestionRepo;
  goalRepo: GoalRepo;
  clock: Clock;
}) {
  return async function getReviewQueue(): Promise<ReviewQueue> {
    const now = deps.clock.now();
    const due = buildReviewQueue(await deps.masteryRepo.listAll(), now);
    if (due.length === 0) return { groups: [], totalDue: 0 };

    const questions = await deps.questionRepo.getByIds(due.map((d) => d.questionId));
    const byId = new Map(questions.map((q) => [q.id, q]));

    const groups = new Map<GoalId, ReviewQueueGroup>();
    for (const state of due) {
      const question = byId.get(state.questionId);
      if (!question) continue;
      let group = groups.get(state.goalId);
      if (!group) {
        const goal = await deps.goalRepo.getById(state.goalId);
        group = { goalId: state.goalId, goalTitle: goal?.title ?? 'Unknown goal', questions: [] };
        groups.set(state.goalId, group);
      }
      group.questions.push(question);
    }

    const result = [...groups.values()];
    return {
      groups: result,
      totalDue: result.reduce((n, g) => n + g.questions.length, 0),
    };
  };
}
