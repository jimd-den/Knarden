import type { Passage } from '../../domain/entities/passage';
import type { Question } from '../../domain/entities/question';
import { initialMastery } from '../../domain/services/scheduler';
import type { GoalId, QuestionId } from '../../domain/values/ids';
import type { QuestionEnginePort } from '../ports/ai';
import type { MasteryRepo, QuestionRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';

/**
 * Generates questions for a run of just-read passages and seeds their
 * mastery state (due immediately — recall works best right after reading).
 */
export function makeGenerateQuestions(deps: {
  questionEngine: QuestionEnginePort;
  questionRepo: QuestionRepo;
  masteryRepo: MasteryRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  return async function generateQuestions(input: {
    goalId: GoalId;
    goalTitle: string;
    passages: Passage[];
    count?: number;
  }): Promise<Question[]> {
    if (input.passages.length === 0) return [];
    const now = deps.clock.now();
    const count = input.count ?? Math.min(3, input.passages.length);

    const drafts = await deps.questionEngine.generateQuestions({
      goalTitle: input.goalTitle,
      passages: input.passages.map((p) => p.text),
      count,
    });

    const questions: Question[] = [];
    for (const draft of drafts) {
      const passage = input.passages[draft.passageIndex];
      if (!passage || !draft.prompt.trim()) continue;
      questions.push({
        id: deps.ids.newId() as QuestionId,
        goalId: input.goalId,
        passageId: passage.id,
        prompt: draft.prompt.trim(),
        targetPoints: draft.targetPoints.filter((t) => t.trim().length > 0),
        authorKind: 'generated',
        kind: draft.kind,
        createdAt: now,
      });
    }
    if (questions.length === 0) return [];

    await deps.questionRepo.createMany(questions);
    await deps.masteryRepo.upsertMany(
      questions.map((q) => initialMastery(q.id, q.goalId, now)),
    );
    return questions;
  };
}
