import { and, count, eq, gte, inArray, lte, max, min } from 'drizzle-orm';

import type { StatsPort } from '../../application/ports/repositories';
import type { GoalAggregates } from '../../domain/services/derive-garden-state';
import type { GoalId } from '../../domain/values/ids';
import type { Db } from '../db/client';
import * as t from '../db/schema';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const FORGOT_WINDOW_DAYS = 14;

/** Read model assembling the aggregates deriveGardenState needs. */
export function makeStatsRepo(db: Db): StatsPort {
  return {
    async getGoalAggregates(goalId: GoalId, now: Date): Promise<GoalAggregates> {
      const [miniGoalRow] = await db
        .select({ n: count() })
        .from(t.miniGoals)
        .where(
          and(eq(t.miniGoals.goalId, goalId), inArray(t.miniGoals.status, ['approved', 'done'])),
        );

      const [questionRow] = await db
        .select({ n: count() })
        .from(t.questions)
        .where(eq(t.questions.goalId, goalId));

      const [dueRow] = await db
        .select({ n: count() })
        .from(t.masteryStates)
        .where(and(eq(t.masteryStates.goalId, goalId), lte(t.masteryStates.dueAt, now)));

      const [intervalRow] = await db
        .select({ v: min(t.masteryStates.intervalDays) })
        .from(t.masteryStates)
        .where(eq(t.masteryStates.goalId, goalId));

      const forgotSince = new Date(now.getTime() - FORGOT_WINDOW_DAYS * MS_PER_DAY);
      const [forgotRow] = await db
        .select({ n: count() })
        .from(t.answerAttempts)
        .innerJoin(t.questions, eq(t.answerAttempts.questionId, t.questions.id))
        .where(
          and(
            eq(t.questions.goalId, goalId),
            eq(t.answerAttempts.grade, 'forgot'),
            gte(t.answerAttempts.createdAt, forgotSince),
          ),
        );

      const [readRow] = await db
        .select({ v: max(t.readingProgress.updatedAt) })
        .from(t.readingProgress)
        .where(eq(t.readingProgress.goalId, goalId));

      const [attemptRow] = await db
        .select({ v: max(t.answerAttempts.createdAt) })
        .from(t.answerAttempts)
        .innerJoin(t.questions, eq(t.answerAttempts.questionId, t.questions.id))
        .where(eq(t.questions.goalId, goalId));

      const [noteRow] = await db
        .select({ v: max(t.notes.createdAt) })
        .from(t.notes)
        .innerJoin(t.passages, eq(t.notes.passageId, t.passages.id))
        .innerJoin(t.sources, eq(t.passages.sourceId, t.sources.id))
        .where(eq(t.sources.goalId, goalId));

      const activityTimes = [readRow?.v, attemptRow?.v, noteRow?.v]
        .filter((v): v is Date => v != null)
        .map((v) => v.getTime());
      const lastActivityAt = activityTimes.length > 0 ? new Date(Math.max(...activityTimes)) : null;

      return {
        approvedMiniGoals: miniGoalRow?.n ?? 0,
        totalQuestions: questionRow?.n ?? 0,
        dueCount: dueRow?.n ?? 0,
        minIntervalDays: intervalRow?.v ?? null,
        recentForgotCount: forgotRow?.n ?? 0,
        lastActivityAt,
        hasAnyProgress: lastActivityAt !== null,
      };
    },
  };
}
