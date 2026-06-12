import type { AiPorts } from '../../../application/ports/ai';
import {
  evaluationSchema,
  goalPlanSchema,
  questionsSchema,
  reframeSchema,
} from '../prompts/schemas';
import {
  goalPlannerPrompt,
  passageTutorPrompt,
  questionEnginePrompt,
  recallEvaluatorPrompt,
} from '../prompts/templates';
import { ModelProfile, modelProfiles, makeOpenRouterClient } from './client';

/** The four AI task ports backed by OpenRouter. */
export function makeOpenRouterAiPorts(apiKey: string, profile: ModelProfile = 'anthropic'): AiPorts {
  const client = makeOpenRouterClient(apiKey);
  const models = modelProfiles[profile] ?? modelProfiles.anthropic;

  return {
    goalPlanner: {
      async planGoal(rawGoal) {
        return client.completeJson({
          model: models.goalPlanner,
          system: goalPlannerPrompt.system,
          user: goalPlannerPrompt.user(rawGoal),
          schema: goalPlanSchema,
        });
      },
    },
    passageTutor: {
      async reframe(req) {
        const result = await client.completeJson({
          model: models.passageTutor,
          system: passageTutorPrompt.system(req.mode),
          user: passageTutorPrompt.user(req),
          schema: reframeSchema,
        });
        return result.reframe;
      },
    },
    questionEngine: {
      async generateQuestions(req) {
        const result = await client.completeJson({
          model: models.questionEngine,
          system: questionEnginePrompt.system,
          user: questionEnginePrompt.user(req),
          schema: questionsSchema,
        });
        // Drop drafts pointing outside the passage run rather than failing the batch.
        return result.questions.filter((q) => q.passageIndex < req.passages.length);
      },
    },
    recallEvaluator: {
      async evaluate(req) {
        const result = await client.completeJson({
          model: models.recallEvaluator,
          system: recallEvaluatorPrompt.system,
          user: recallEvaluatorPrompt.user(req),
          schema: evaluationSchema,
          temperature: 0.2,
        });
        return {
          score: result.score,
          feedback: { right: result.right, missing: result.missing, revisit: result.revisit },
        };
      },
    },
  };
}
