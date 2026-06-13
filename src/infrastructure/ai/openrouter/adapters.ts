import type { AiPorts } from '../../../application/ports/ai';
import type { SettingsPort } from '../../../application/ports/system';
import {
  chapterWriterSchema,
  evaluationSchema,
  goalPlanSchema,
  questionsSchema,
  reframeSchema,
  promptUnderstandingSchema,
  syllabusResearchSchema,
} from '../prompts/schemas';
import {
  chapterRewritePrompt,
  chapterExtendPrompt,
  goalPlannerPrompt,
  passageTutorPrompt,
  questionEnginePrompt,
  recallEvaluatorPrompt,
  promptUnderstandingPrompt,
  syllabusResearchPrompt,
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
      async understandPrompt(req) {
        const system = settings
          ? await settings.getCustomPrompt('promptUnderstanding', promptUnderstandingPrompt.system)
          : promptUnderstandingPrompt.system;

        const result = await client.completeJson({
          model: getModel(defaultModels.promptUnderstanding),
          system,
          user: promptUnderstandingPrompt.user(req),
          schema: promptUnderstandingSchema,
        });
        // Models occasionally hallucinate mini-goal ids; drop links that don't
        // point at a mini-goal we actually sent.
        const knownIds = new Set((req.miniGoals ?? []).map((m) => m.id));
        return result.topics.map((t) => ({
          title: t.title,
          miniGoalId: t.miniGoalId && knownIds.has(t.miniGoalId) ? t.miniGoalId : null,
        }));
      },
    },
    chapterWriter: {
      async rewriteChapter(req) {
        const result = await client.completeJson({
          model: getModel(defaultModels.chapterWriter),
          system: chapterRewritePrompt.system,
          user: chapterRewritePrompt.user(req),
          schema: chapterWriterSchema,
          temperature: 0.5,
        });
        return result.text;
      },
      async extendChapter(req) {
        const result = await client.completeJson({
          model: getModel(defaultModels.chapterWriter),
          system: chapterExtendPrompt.system,
          user: chapterExtendPrompt.user(req),
          schema: chapterWriterSchema,
          temperature: 0.5,
        });
        return result.text;
      },
    },
    syllabusResearch: {
      async deliberate(req) {
        const system = settings
          ? await settings.getCustomPrompt('syllabusResearch', syllabusResearchPrompt.system)
          : syllabusResearchPrompt.system;

        // On Round 1 with web search requested, use the user's configured
        // research model (or the default search-preview model). These models
        // search the web before responding and do not support json_object mode,
        // so we pass webSearch: true to skip response_format.
        let model = getModel(defaultModels.syllabusResearch);
        let useWebSearchMode = false;
        if (req.useWebSearch && settings) {
          const researchModel = await settings.getResearchModel();
          if (researchModel) {
            model = researchModel;
            useWebSearchMode = true;
          }
        }

        const result = await client.completeJson({
          model,
          system,
          user: syllabusResearchPrompt.user(req),
          schema: syllabusResearchSchema,
          webSearch: useWebSearchMode,
        });

        const knownIds = new Set((req.goal.miniGoals ?? []).map((m) => m.id));
        const cleanId = (id: string | null | undefined) =>
          id && knownIds.has(id) ? id : null;

        return {
          topicClusters: result.topicClusters,
          assumptions: result.assumptions,
          reasoning: result.reasoning,
          acceptedSeeds: result.acceptedSeeds.map((s) => ({
            title: s.title,
            miniGoalId: cleanId(s.miniGoalId),
          })),
          nextQueries: result.nextQueries.map((q) => ({
            query: q.query,
            miniGoalId: cleanId(q.miniGoalId),
          })),
        };
      },
    },
  };
}
