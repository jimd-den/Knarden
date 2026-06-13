import type { AiPorts, ModelProviderPort } from '../application/ports/ai';
import type { SettingsPort } from '../application/ports/system';
import { makeOpenRouterAiPorts } from '../infrastructure/ai/openrouter/adapters';
import { makeAddSource } from '../application/usecases/add-source';
import { makeAddWikipediaSource } from '../application/usecases/add-wikipedia-source';
import { makeAddGeneratedSource } from '../application/usecases/add-generated-source';
import { makeAdvanceSentence } from '../application/usecases/advance-sentence';
import { makeCaptureNote } from '../application/usecases/capture-note';
import { makeGenerateSyllabusPipeline } from '../application/usecases/generate-syllabus-pipeline';
import { makeOpenSyllabusTopic } from '../application/usecases/open-syllabus-topic';
import { makeSaveSyllabus } from '../application/usecases/save-syllabus';
import { makeGenerateTopicReport } from '../application/usecases/generate-topic-report';
import { makeAnalyzeSyllabusCoverage } from '../application/usecases/analyze-syllabus-coverage';
import { makeFetchModels } from '../application/usecases/fetch-models';
import { makeGenerateQuestions } from '../application/usecases/generate-questions';
import { makeGetGardenOverview } from '../application/usecases/get-garden-overview';
import { makeGetReadingSession } from '../application/usecases/get-reading-session';
import { makeGetReviewQueue } from '../application/usecases/get-review-queue';
import { makePlantGoal } from '../application/usecases/plant-goal';
import { makeProposeMiniGoals } from '../application/usecases/propose-mini-goals';
import { makeReframeSentence } from '../application/usecases/reframe-sentence';
import { makeStartRecall } from '../application/usecases/start-recall';
import { makeSubmitAnswer } from '../application/usecases/submit-answer';
import { bundledSources } from '../infrastructure/content/bundled-sources';
import { mockGoalPlanner } from '../infrastructure/ai/mock/goal-planner.adapter';
import { mockPassageTutor } from '../infrastructure/ai/mock/passage-tutor.adapter';
import { mockQuestionEngine } from '../infrastructure/ai/mock/question-engine.adapter';
import { mockRecallEvaluator } from '../infrastructure/ai/mock/recall-evaluator.adapter';
import { mockModelProvider } from '../infrastructure/ai/mock/model-provider.adapter';
import { mockPromptUnderstanding } from '../infrastructure/ai/mock/prompt-understanding.adapter';
import { mockSyllabusResearch } from '../infrastructure/ai/mock/syllabus-research.adapter';
import { mockSyllabusReport } from '../infrastructure/ai/mock/syllabus-report.adapter';
import { makeSyllabusResearchService } from '../application/services/syllabus-research';
import { makeOpenRouterClient } from '../infrastructure/ai/openrouter/client';
import { makeWikipediaResolutionService } from '../application/services/wikipedia-resolution';
import { makeMediaWikiClient } from '../infrastructure/content/mediawiki';
import type { Db } from '../infrastructure/db/client';
import {
  makeAttemptRepo,
  makeGoalRepo,
  makeMasteryRepo,
  makeMiniGoalRepo,
  makeNoteRepo,
  makePassageRepo,
  makeQuestionRepo,
  makeReadingProgressRepo,
  makeSourceRepo,
  makeSyllabusTopicRepo,
  makeTopicReportRepo,
} from '../infrastructure/repositories/sqlite-repos';
import { makeStatsRepo } from '../infrastructure/repositories/sqlite-stats.repo';
import {
  expoClock,
  getDevClockOffsetDays,
  setDevClockOffsetDays,
} from '../infrastructure/system/expo-clock';
import { expoIds } from '../infrastructure/system/expo-id';
import { secureSettings } from '../infrastructure/system/secure-settings';

export const mockAiPorts: AiPorts = {
  goalPlanner: mockGoalPlanner,
  passageTutor: mockPassageTutor,
  questionEngine: mockQuestionEngine,
  recallEvaluator: mockRecallEvaluator,
  promptUnderstanding: mockPromptUnderstanding,
  syllabusResearch: mockSyllabusResearch,
  syllabusReport: mockSyllabusReport,
};

/**
 * Picks the live adapters when the user has chosen OpenRouter and a key
 * exists; otherwise the deterministic mocks. Missing key always means a
 * graceful fall back to mock — never an error at startup.
 */
export async function resolveAiPorts(settings: SettingsPort): Promise<AiPorts> {
  const mode = await settings.getAdapterMode();
  if (mode !== 'openrouter') return mockAiPorts;
  const key = await settings.getOpenRouterKey();
  const model = await settings.getModel();
  return key ? makeOpenRouterAiPorts(key, model, settings) : mockAiPorts;
}

/**
 * Manual composition root: the only place where infrastructure and
 * presentation meet. Everything the screens call lives on this object.
 */
export function buildContainer(db: Db, ai: AiPorts = mockAiPorts) {
  const goalRepo = makeGoalRepo(db);
  const miniGoalRepo = makeMiniGoalRepo(db);
  // Created once and shared between the resolution service and the new
  // addWikipediaSource use case to avoid duplicate adapter instances.
  const mediawikiClient = makeMediaWikiClient();
  const sourceRepo = makeSourceRepo(db);
  const passageRepo = makePassageRepo(db);
  const noteRepo = makeNoteRepo(db);
  const questionRepo = makeQuestionRepo(db);
  const attemptRepo = makeAttemptRepo(db);
  const masteryRepo = makeMasteryRepo(db);
  const readingProgressRepo = makeReadingProgressRepo(db);
  const syllabusTopicRepo = makeSyllabusTopicRepo(db);
  const topicReportRepo = makeTopicReportRepo(db);
  const stats = makeStatsRepo(db);
  const clock = expoClock;
  const ids = expoIds;

  // Shared between the "Add something to read" flow and openSyllabusTopic so
  // both paths ingest Wikipedia articles identically.
  const addWikipediaSource = makeAddWikipediaSource({
    mediawiki: mediawikiClient,
    sourceRepo,
    ids,
    clock,
  });

  // Renders a generated TopicReport into a first-class 'generated' reading so
  // generated chapters read inline in the textbook alongside Wikipedia ones.
  const addGeneratedSource = makeAddGeneratedSource({ sourceRepo, ids, clock });

  // Design Pattern: Strategy Pattern.
  // We use the Strategy Pattern here to dynamically select between the live OpenRouter client 
  // and the mock model provider strategies at runtime based on the AdapterMode settings. 
  // This allows the usecase to remain completely decoupled from the runtime mode changes.
  const dynamicModelProvider: ModelProviderPort = {
    async fetchModels(apiKey?: string | null) {
      const mode = await secureSettings.getAdapterMode();
      if (mode === 'openrouter') {
        const client = makeOpenRouterClient(apiKey || '');
        return client.fetchModels();
      }
      return mockModelProvider.fetchModels(apiKey);
    }
  };

  const fetchModels = makeFetchModels({ modelProvider: dynamicModelProvider });

  return {
    clock,
    settings: secureSettings,
    bundledSources,
    /** Dev-only time travel for verifying spacing and garden states. */
    devClock: { setOffsetDays: setDevClockOffsetDays, getOffsetDays: getDevClockOffsetDays },
    repos: { goalRepo, miniGoalRepo, sourceRepo, passageRepo, noteRepo, questionRepo, syllabusTopicRepo, topicReportRepo },
    proposeMiniGoals: makeProposeMiniGoals({ goalPlanner: ai.goalPlanner }),
    plantGoal: makePlantGoal({ goalRepo, miniGoalRepo, ids, clock }),
    getGardenOverview: makeGetGardenOverview({
      goalRepo,
      sourceRepo,
      readingProgressRepo,
      stats,
      clock,
    }),
    addSource: makeAddSource({ sourceRepo, ids, clock }),
    addWikipediaSource,
    addGeneratedSource,
    openSyllabusTopic: makeOpenSyllabusTopic({
      sourceRepo,
      syllabusTopicRepo,
      topicReportRepo,
      addWikipediaSource,
      addGeneratedSource,
    }),
    getReadingSession: makeGetReadingSession({ sourceRepo, passageRepo, readingProgressRepo }),
    advanceSentence: makeAdvanceSentence({ readingProgressRepo, clock }),
    captureNote: makeCaptureNote({ noteRepo, ids, clock }),
    reframeSentence: makeReframeSentence({ passageTutor: ai.passageTutor }),
    generateQuestions: makeGenerateQuestions({
      questionEngine: ai.questionEngine,
      questionRepo,
      masteryRepo,
      ids,
      clock,
    }),
    startRecall: makeStartRecall({ questionRepo }),
    submitAnswer: makeSubmitAnswer({
      recallEvaluator: ai.recallEvaluator,
      questionRepo,
      attemptRepo,
      masteryRepo,
      ids,
      clock,
    }),
    getReviewQueue: makeGetReviewQueue({ masteryRepo, questionRepo, goalRepo, clock }),
    fetchModels,
    generateSyllabusPipeline: makeGenerateSyllabusPipeline({
      promptUnderstanding: ai.promptUnderstanding,
      mediawiki: mediawikiClient,
    }),
    saveSyllabus: makeSaveSyllabus({
      syllabusTopicRepo,
      miniGoalRepo,
      ids,
    }),
    generateTopicReport: makeGenerateTopicReport({
      syllabusReport: ai.syllabusReport,
      topicReportRepo,
      syllabusTopicRepo,
      goalRepo,
      miniGoalRepo,
      ids,
      clock,
    }),
    analyzeSyllabusCoverage: makeAnalyzeSyllabusCoverage({
      goalRepo,
      miniGoalRepo,
      syllabusTopicRepo,
    }),
    wikipediaResolution: makeWikipediaResolutionService({
      promptUnderstanding: ai.promptUnderstanding,
      mediawiki: mediawikiClient,
    }),
    syllabusResearch: makeSyllabusResearchService({
      research: ai.syllabusResearch,
      mediawiki: mediawikiClient,
    }),
  };
}

export type Services = ReturnType<typeof buildContainer>;
