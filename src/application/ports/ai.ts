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

/** Everything the AI needs to understand what the learner is working toward. */
export interface GoalDecompositionRequest {
  /** The goal's title, e.g. "Machine learning". */
  prompt: string;
  /** What achieving the goal looks like, when the goal has one. */
  outcomeStatement?: string;
  /** The goal's mini-goals, so topics can be mapped back to them. */
  miniGoals?: { id: string; title: string }[];
}

/**
 * A single encyclopedic topic in the goal's decomposition. The title must be
 * a canonical concept name that plausibly exists as a Wikipedia article
 * ("Linear regression"), never an instruction or keyword fragment
 * ("learn regression basics").
 */
export interface GoalTopic {
  title: string;
  /** The mini-goal this topic supports, or null when it serves the goal broadly. */
  miniGoalId?: string | null;
}

export interface PromptUnderstandingPort {
  understandPrompt(req: GoalDecompositionRequest): Promise<GoalTopic[]>;
}

/** A Wikipedia search the research loop should run next. */
export interface ResearchQuery {
  query: string;
  /** The mini-goal this query serves, when known. */
  miniGoalId?: string | null;
}

/** What one search query actually returned from Wikipedia. */
export interface ResearchObservation {
  query: string;
  miniGoalId: string | null;
  /** Title of the best match, or null when the search came back empty. */
  topMatch: string | null;
  /** Other candidate page titles from the same search. */
  alternates: string[];
  /** Categories of the top match — exposes disambiguation/list pages. */
  categories: string[];
}

/** One round of the AI's deliberation over the source material. */
export interface ResearchDeliberation {
  /**
   * High-level subject areas the goal decomposes into (e.g. "supervised learning",
   * "optimization theory"). Populated on Round 1 when the model has web grounding;
   * empty on later rounds.
   */
  topicClusters: string[];
  /** User-visible assumptions the AI is making about the learner's intent. */
  assumptions: string[];
  /** Short user-visible explanation of this round's choices. */
  reasoning: string;
  /**
   * Wikipedia pages confirmed as course seeds. Titles must come from the
   * observations (top match or alternate) — never invented.
   */
  acceptedSeeds: { title: string; miniGoalId?: string | null }[];
  /** Refined searches to run next round. Empty means the AI is satisfied. */
  nextQueries: ResearchQuery[];
}

/**
 * Iterative seed research: the AI proposes searches, observes what Wikipedia
 * returns, and deliberates — keeping pages that serve the goal, re-searching
 * where results missed. `userGuidance` carries the learner's steering text.
 */
export interface SyllabusResearchPort {
  deliberate(req: {
    goal: GoalDecompositionRequest;
    userGuidance?: string;
    /** Observations from the previous round's queries; empty on round 1. */
    observations: ResearchObservation[];
    /** Carried context from earlier rounds. */
    previous?: {
      assumptions: string[];
      acceptedSeeds: { title: string; miniGoalId?: string | null }[];
    };
    round: number;
    maxRounds: number;
    /**
     * When true the adapter should use a web-search-capable model so the AI
     * can ground its initial topic clusters and queries in live knowledge
     * rather than training data alone.
     */
    useWebSearch?: boolean;
  }): Promise<ResearchDeliberation>;
}

/**
 * Everything the report generator needs to produce supplemental study
 * material scoped to one syllabus topic and the learner's goal. The adapter
 * must never claim the output came from Wikipedia — it is AI-generated support.
 */
export interface TopicReportRequest {
  topicTitle: string;
  /** The canonical Wikipedia article the topic is anchored to, for context. */
  wikipediaTitle: string;
  goalTitle: string;
  outcomeStatement?: string;
  /** The success criterion of the mini-goal this topic supports, when known. */
  miniGoalTitle?: string;
  /** Why coverage was judged thin/missing — focuses the report on the gap. */
  coverageStatus: 'thin' | 'missing';
  /** Section headings the source already covers, so the report fills gaps. */
  knownSections?: string[];
}

/** Structured supplemental report. Clearly AI-generated, never a source. */
export interface TopicReportDraft {
  overview: string;
  keyConcepts: string[];
  practicalRelevance: string;
  limitations: string;
  followUpReadings: string[];
  openQuestions: string[];
}

export interface SyllabusReportPort {
  generateReport(req: TopicReportRequest): Promise<TopicReportDraft>;
}

export interface AiPorts {
  goalPlanner: GoalPlannerPort;
  passageTutor: PassageTutorPort;
  questionEngine: QuestionEnginePort;
  recallEvaluator: RecallEvaluatorPort;
  promptUnderstanding: PromptUnderstandingPort;
  syllabusResearch: SyllabusResearchPort;
  syllabusReport: SyllabusReportPort;
}

export interface ModelInfo {
  id: string;
  name: string;
  isFree: boolean;
}

export interface ModelProviderPort {
  fetchModels(apiKey?: string | null): Promise<ModelInfo[]>;
}
