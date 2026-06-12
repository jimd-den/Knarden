import type { QuestionKind } from '../../domain/entities/question';
import type { RecallFeedback } from '../../domain/values/recall-feedback';
import type { ReframeMode } from '../../domain/values/reframe-mode';

/**
 * The four AI task ports (spec subsystem names: Goal Planner, Passage
 * Tutor, Question Engine, Recall Evaluator). Both the OpenRouter and
 * the deterministic mock adapters satisfy these.
 */

export interface GoalPlanDraft {
  outcomeStatement: string;
  miniGoals: { title: string; successCriterion: string }[];
}

export interface GoalPlannerPort {
  planGoal(rawGoal: string): Promise<GoalPlanDraft>;
}

export interface ReframeRequest {
  sentence: string;
  mode: ReframeMode;
  goalTitle: string;
  contextBefore?: string;
}

export interface PassageTutorPort {
  reframe(req: ReframeRequest): Promise<string>;
}

export interface QuestionDraft {
  /** Index into the request's passages array. */
  passageIndex: number;
  prompt: string;
  targetPoints: string[];
  kind: QuestionKind;
}

export interface QuestionEnginePort {
  generateQuestions(req: {
    goalTitle: string;
    passages: string[];
    count: number;
  }): Promise<QuestionDraft[]>;
}

export interface EvaluationResult {
  /** 0..1 */
  score: number;
  feedback: RecallFeedback;
}

export interface RecallEvaluatorPort {
  evaluate(req: {
    prompt: string;
    targetPoints: string[];
    response: string;
  }): Promise<EvaluationResult>;
}

export interface PromptUnderstandingPort {
  understandPrompt(rawPrompt: string): Promise<string[]>;
}

export interface AiPorts {
  goalPlanner: GoalPlannerPort;
  passageTutor: PassageTutorPort;
  questionEngine: QuestionEnginePort;
  recallEvaluator: RecallEvaluatorPort;
  promptUnderstanding: PromptUnderstandingPort;
}

export interface ModelInfo {
  id: string;
  name: string;
  isFree: boolean;
}

export interface ModelProviderPort {
  fetchModels(apiKey?: string | null): Promise<ModelInfo[]>;
}
