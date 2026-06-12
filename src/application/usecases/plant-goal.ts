import type { Goal } from '../../domain/entities/goal';
import type { MiniGoal } from '../../domain/entities/mini-goal';
import type { GoalId, MiniGoalId } from '../../domain/values/ids';
import type { GoalRepo, MiniGoalRepo } from '../ports/repositories';
import type { Clock, IdGenerator } from '../ports/system';

export interface PlantGoalInput {
  title: string;
  outcomeStatement: string;
  /** User-approved mini-goals, in display order. */
  miniGoals: { title: string; successCriterion: string }[];
}

export function makePlantGoal(deps: {
  goalRepo: GoalRepo;
  miniGoalRepo: MiniGoalRepo;
  ids: IdGenerator;
  clock: Clock;
}) {
  return async function plantGoal(input: PlantGoalInput): Promise<Goal> {
    const goal: Goal = {
      id: deps.ids.newId() as GoalId,
      title: input.title.trim(),
      outcomeStatement: input.outcomeStatement.trim(),
      createdAt: deps.clock.now(),
    };
    const miniGoals: MiniGoal[] = input.miniGoals.map((mg, order) => ({
      id: deps.ids.newId() as MiniGoalId,
      goalId: goal.id,
      title: mg.title.trim(),
      successCriterion: mg.successCriterion.trim(),
      order,
      status: 'approved',
    }));
    await deps.goalRepo.create(goal);
    await deps.miniGoalRepo.createMany(miniGoals);
    return goal;
  };
}
