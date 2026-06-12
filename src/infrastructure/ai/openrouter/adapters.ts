import type { AiPorts } from '../../../application/ports/ai';
import type { SettingsPort } from '../../../application/ports/system';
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
export function makeOpenRouterAiPorts(
  apiKey: string,
  model: string = 'default',
  settings?: SettingsPort
): AiPorts {
  const client = makeOpenRouterClient(apiKey);
  const isDefault = model === 'default' || !model;
  const getModel = (fallback: string) => (isDefault ? fallback : model);

  return {
    goalPlanner: {
      async planGoal(rawGoal) {
        const system = settings
          ? await settings.getCustomPrompt('goalPlanner', goalPlannerPrompt.system)
          : goalPlannerPrompt.system;

        return client.completeJson({
          model: getModel(defaultModels.goalPlanner),
          system,
          user: goalPlannerPrompt.user(rawGoal),
          schema: goalPlanSchema,
        });
      },
    },
    passageTutor: {
      async reframe(req) {
        const defaultSystem = passageTutorPrompt.system(req.mode);
        const system = settings
          ? await settings.getCustomPrompt(`reframe_${req.mode}`, defaultSystem)
          : defaultSystem;

        const result = await client.completeJson({
          model: getModel(defaultModels.passageTutor),
          system,
          user: passageTutorPrompt.user(req),
          schema: reframeSchema,
        });
        return result.reframe;
      },
    },
    questionEngine: {
      async generateQuestions(req) {
        const system = settings
          ? await settings.getCustomPrompt('questionEngine', questionEnginePrompt.system)
          : questionEnginePrompt.system;

        const result = await client.completeJson({
          model: getModel(defaultModels.questionEngine),
          system,
          user: questionEnginePrompt.user(req),
          schema: questionsSchema,
        });
        // Drop drafts pointing outside the passage run rather than failing the batch.
        return result.questions.filter((q) => q.passageIndex < req.passages.length);
      },
    },
    recallEvaluator: {
      async evaluate(req) {
        const system = settings
          ? await settings.getCustomPrompt('recallEvaluator', recallEvaluatorPrompt.system)
          : recallEvaluatorPrompt.system;

        const result = await client.completeJson({
          model: getModel(defaultModels.recallEvaluator),
          system,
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
        const system = settings
          ? await settings.getCustomPrompt('promptUnderstanding', promptUnderstandingPrompt.system)
          : promptUnderstandingPrompt.system;

        const result = await client.completeJson({
          model: getModel(defaultModels.promptUnderstanding),
          system,
          user: promptUnderstandingPrompt.user(rawPrompt),
          schema: promptUnderstandingSchema,
        });
        return result.topics;
      },
    },
  };
}
