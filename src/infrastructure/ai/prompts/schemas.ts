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

export const promptUnderstandingSchema = z.object({
  topics: z.array(z.string().min(1)).min(1).max(5),
});
