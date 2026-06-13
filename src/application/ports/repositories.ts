import type { AnswerAttempt } from '../../domain/entities/answer-attempt';
import type { Goal } from '../../domain/entities/goal';
import type { MasteryState } from '../../domain/entities/mastery-state';
import type { MiniGoal, MiniGoalStatus } from '../../domain/entities/mini-goal';
import type { Note } from '../../domain/entities/note';
import type { Passage } from '../../domain/entities/passage';
import type { ReadingProgress } from '../../domain/entities/reading-progress';
import type { Source } from '../../domain/entities/source';
import type { SourceSection } from '../../domain/entities/source-section';
import type { Question } from '../../domain/entities/question';
import type { GoalAggregates } from '../../domain/services/derive-garden-state';
import type {
  GoalId,
  MiniGoalId,
  PassageId,
  QuestionId,
  SourceId,
  SyllabusTopicId,
} from '../../domain/values/ids';
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';

export interface GoalRepo {
  create(goal: Goal): Promise<void>;
  getById(id: GoalId): Promise<Goal | null>;
  listAll(): Promise<Goal[]>;
}

export interface MiniGoalRepo {
  createMany(miniGoals: MiniGoal[]): Promise<void>;
  listByGoal(goalId: GoalId): Promise<MiniGoal[]>;
  setStatus(id: MiniGoalId, status: MiniGoalStatus): Promise<void>;
}

export interface SourceRepo {
  /** Source + sections + passages persist together or not at all. */
  createWithContent(source: Source, sections: SourceSection[], passages: Passage[]): Promise<void>;
  /** Append a new section and its passages to an existing source. */
  appendSection(sourceId: SourceId, section: SourceSection, passages: Passage[]): Promise<void>;
  getById(id: SourceId): Promise<Source | null>;
  listByGoal(goalId: GoalId): Promise<Source[]>;
  updateUserNotes(id: SourceId, notes: string | null): Promise<void>;
}

export interface PassageRepo {
  /** Ordered by reading order. */
  listBySource(sourceId: SourceId): Promise<Passage[]>;
  getById(id: PassageId): Promise<Passage | null>;
}

export interface NoteRepo {
  create(note: Note): Promise<void>;
  listByPassage(passageId: PassageId): Promise<Note[]>;
  /** All notes across every passage of the source, ordered by passage reading order. */
  listBySource(sourceId: SourceId): Promise<Note[]>;
}

export interface QuestionRepo {
  createMany(questions: Question[]): Promise<void>;
  getByIds(ids: QuestionId[]): Promise<Question[]>;
  listByGoal(goalId: GoalId): Promise<Question[]>;
}

export interface AttemptRepo {
  create(attempt: AnswerAttempt): Promise<void>;
}

export interface MasteryRepo {
  upsert(state: MasteryState): Promise<void>;
  upsertMany(states: MasteryState[]): Promise<void>;
  getByQuestion(questionId: QuestionId): Promise<MasteryState | null>;
  listAll(): Promise<MasteryState[]>;
}

export interface ReadingProgressRepo {
  upsert(progress: ReadingProgress): Promise<void>;
  getBySource(sourceId: SourceId): Promise<ReadingProgress | null>;
  getLatestForGoal(goalId: GoalId): Promise<ReadingProgress | null>;
}

export interface SyllabusTopicRepo {
  createMany(topics: SyllabusTopic[]): Promise<void>;
  listByGoal(goalId: GoalId): Promise<SyllabusTopic[]>;
  /** Records the ingested source for a topic once the user starts reading it. */
  setSourceId(id: SyllabusTopicId, sourceId: SourceId): Promise<void>;
  /** Clears the goal's roadmap so an approved regeneration can replace it. */
  deleteByGoal(goalId: GoalId): Promise<void>;
  /** Clears one mini-goal's topics so a scoped regeneration can replace them. */
  deleteByMiniGoal(miniGoalId: MiniGoalId): Promise<void>;
}

/** Read model: per-goal aggregates feeding deriveGardenState. */
export interface StatsPort {
  getGoalAggregates(goalId: GoalId, now: Date): Promise<GoalAggregates>;
}
