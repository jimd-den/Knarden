import type { Goal } from '../../domain/entities/goal';
import { deriveGardenState } from '../../domain/services/derive-garden-state';
import type { GardenState } from '../../domain/values/garden-state';
import type { GoalId, PassageId, SourceId } from '../../domain/values/ids';
import type {
  GoalRepo,
  ReadingProgressRepo,
  SourceRepo,
  StatsPort,
} from '../ports/repositories';
import type { Clock } from '../ports/system';

export type ResumeAction =
  | { kind: 'review'; goalId: GoalId }
  | { kind: 'read'; goalId: GoalId; sourceId: SourceId; passageId: PassageId | null }
  | { kind: 'addSource'; goalId: GoalId };

export interface GardenPlot {
  goal: Goal;
  state: GardenState;
  dueCount: number;
  resume: ResumeAction;
}

export interface GardenOverview {
  plots: GardenPlot[];
  /** The single most useful next action across the garden. */
  resume: ResumeAction | null;
}

const statePriority: Record<GardenState, number> = {
  reviewing: 0,
  growing: 1,
  stalled: 2,
  planted: 3,
  readyToHarvest: 4,
};

export function makeGetGardenOverview(deps: {
  goalRepo: GoalRepo;
  sourceRepo: SourceRepo;
  readingProgressRepo: ReadingProgressRepo;
  stats: StatsPort;
  clock: Clock;
}) {
  return async function getGardenOverview(): Promise<GardenOverview> {
    const now = deps.clock.now();
    const goals = await deps.goalRepo.listAll();

    const plots: GardenPlot[] = [];
    for (const goal of goals) {
      const aggregates = await deps.stats.getGoalAggregates(goal.id, now);
      const state = deriveGardenState(aggregates, now);

      let resume: ResumeAction;
      if (aggregates.dueCount > 0) {
        resume = { kind: 'review', goalId: goal.id };
      } else {
        const progress = await deps.readingProgressRepo.getLatestForGoal(goal.id);
        if (progress) {
          resume = {
            kind: 'read',
            goalId: goal.id,
            sourceId: progress.sourceId,
            passageId: progress.passageId,
          };
        } else {
          const sources = await deps.sourceRepo.listByGoal(goal.id);
          const first = sources[0];
          resume = first
            ? { kind: 'read', goalId: goal.id, sourceId: first.id, passageId: null }
            : { kind: 'addSource', goalId: goal.id };
        }
      }
      plots.push({ goal, state, dueCount: aggregates.dueCount, resume });
    }

    const top = [...plots].sort(
      (a, b) => statePriority[a.state] - statePriority[b.state],
    )[0];
    return { plots, resume: top ? top.resume : null };
  };
}
