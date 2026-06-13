import { z } from 'zod';

/**
 * Response contracts shared by the OpenRouter adapters and their tests.
 * Models are asked for JSON matching these exactly; zod is the gate.
 */

export const goalPlanSchema = z.object({
  outcomeStatement: z.string().min(1),
  miniGoals: z
    .array(
      z.object({
        title: z.string().min(1),
        successCriterion: z.string().min(1),
      }),
    )
    .min(1)
    .max(6),
});

export const reframeSchema = z.object({
  reframe: z.string().min(1),
});

export const questionsSchema = z.object({
  questions: z
    .array(
      z.object({
        passageIndex: z.number().int().min(0),
        prompt: z.string().min(1),
        targetPoints: z.array(z.string().min(1)).min(1).max(5),
        kind: z.enum(['factual', 'conceptual', 'open']),
      }),
    )
    .min(1),
});

export const evaluationSchema = z.object({
  score: z.number().min(0).max(1),
  right: z.array(z.string()),
  missing: z.array(z.string()),
  revisit: z.array(z.string()),
});

/**
 * Deliberately tolerant: a model that forgets one array or leaves reasoning
 * empty should not fail the whole research round — missing pieces default to
 * empty and the loop continues.
 */
export const syllabusResearchSchema = z.object({
  topicClusters: z.array(z.string()).default([]),
  assumptions: z.array(z.string()).default([]),
  reasoning: z.string().default(''),
  acceptedSeeds: z
    .array(
      z.object({
        title: z.string().min(1),
        miniGoalId: z.string().nullable().optional(),
      }),
    )
    .default([]),
  nextQueries: z
    .array(
      z.object({
        query: z.string().min(1),
        miniGoalId: z.string().nullable().optional(),
      }),
    )
    .default([]),
});

/**
 * Supplemental topic report. Tolerant of omitted arrays so a model that drops
 * one section does not fail the whole generation — the report is assistive.
 */
export const topicReportSchema = z.object({
  overview: z.string().min(1),
  keyConcepts: z.array(z.string()).default([]),
  practicalRelevance: z.string().default(''),
  limitations: z.string().default(''),
  followUpReadings: z.array(z.string()).default([]),
  openQuestions: z.array(z.string()).default([]),
});

export const promptUnderstandingSchema = z.object({
  topics: z
    .array(
      z.object({
        title: z.string().min(1),
        miniGoalId: z.string().nullable().optional(),
      }),
    )
    .min(1)
    .max(12),
});
