import type { AiPorts } from '../../../application/ports/ai';
import {
  evaluationSchema,
  goalPlanSchema,
  questionsSchema,
  reframeSchema,
  promptUnderstandingSchema,
} from '../prompts/schemas';
import {
  goalPlannerPrompt,
  passageTutorPrompt,
  questionEnginePrompt,
  recallEvaluatorPrompt,
  promptUnderstandingPrompt,
} from '../prompts/templates';
import { defaultModels, makeOpenRouterClient } from './client';

/** The four AI task ports backed by OpenRouter. */
export function makeOpenRouterAiPorts(apiKey: string, model: string = 'default'): AiPorts {
  const client = makeOpenRouterClient(apiKey);
  const isDefault = model === 'default' || !model;
  const getModel = (fallback: string) => (isDefault ? fallback : model);

  return {
    goalPlanner: {
      async planGoal(rawGoal) {
        return client.completeJson({
          model: getModel(defaultModels.goalPlanner),
          system: goalPlannerPrompt.system,
          user: goalPlannerPrompt.user(rawGoal),
          schema: goalPlanSchema,
        });
      },
    },
    passageTutor: {
      async reframe(req) {
        const result = await client.completeJson({
          model: getModel(defaultModels.passageTutor),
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
          model: getModel(defaultModels.questionEngine),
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
          model: getModel(defaultModels.recallEvaluator),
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
    promptUnderstanding: {
      async understandPrompt(rawPrompt) {
        const result = await client.completeJson({
          model: getModel(defaultModels.promptUnderstanding),
          system: promptUnderstandingPrompt.system,
          user: promptUnderstandingPrompt.user(rawPrompt),
          schema: promptUnderstandingSchema,
        });
        return result.topics;
      },
    },
  };
}
