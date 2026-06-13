import type { AnswerAttempt } from '../../domain/entities/answer-attempt';
import type { Goal } from '../../domain/entities/goal';
import type { MasteryState } from '../../domain/entities/mastery-state';
import type { MiniGoal } from '../../domain/entities/mini-goal';
import type { Note } from '../../domain/entities/note';
import type { Passage } from '../../domain/entities/passage';
import type { ReadingProgress } from '../../domain/entities/reading-progress';
import type { Source } from '../../domain/entities/source';
import type { Question } from '../../domain/entities/question';
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';
import type { TopicReport } from '../../domain/entities/topic-report';
import type {
  AttemptId,
  GoalId,
  NoteId,
  PassageId,
  QuestionId,
  SectionId,
  SourceId,
  SyllabusTopicId,
  TopicReportId,
} from '../../domain/values/ids';
import type { CoverageStatus } from '../../domain/values/coverage-status';
import type { RecallFeedback } from '../../domain/values/recall-feedback';
import type { ReframeMode } from '../../domain/values/reframe-mode';
import type * as schema from '../db/schema';

type Row<T extends { $inferSelect: unknown }> = T['$inferSelect'];

export const toGoal = (r: Row<typeof schema.goals>): Goal => ({
  id: r.id as GoalId,
  title: r.title,
  outcomeStatement: r.outcomeStatement,
  createdAt: r.createdAt,
});

export const toMiniGoal = (r: Row<typeof schema.miniGoals>): MiniGoal => ({
  id: r.id as MiniGoal['id'],
  goalId: r.goalId as GoalId,
  title: r.title,
  successCriterion: r.successCriterion,
  order: r.ord,
  status: r.status,
});

export const toSource = (r: Row<typeof schema.sources>): Source => ({
  id: r.id as SourceId,
  goalId: r.goalId as GoalId,
  title: r.title,
  kind: r.kind,
  attribution: r.attribution,
  wikipediaUrl: r.wikipediaUrl ?? null,
  createdAt: r.createdAt,
});

export const toPassage = (r: Row<typeof schema.passages>): Passage => ({
  id: r.id as PassageId,
  sectionId: r.sectionId as SectionId,
  sourceId: r.sourceId as SourceId,
  order: r.ord,
  text: r.text,
});

export const toNote = (r: Row<typeof schema.notes>): Note => ({
  id: r.id as NoteId,
  passageId: r.passageId as PassageId,
  kind: r.kind,
  reframeMode: (r.reframeMode as ReframeMode | null) ?? null,
  body: r.body,
  createdAt: r.createdAt,
});

export const toQuestion = (r: Row<typeof schema.questions>): Question => ({
  id: r.id as QuestionId,
  goalId: r.goalId as GoalId,
  passageId: (r.passageId as PassageId | null) ?? null,
  prompt: r.prompt,
  targetPoints: JSON.parse(r.targetPoints) as string[],
  authorKind: r.authorKind,
  kind: r.kind,
  createdAt: r.createdAt,
});

export const toAttempt = (r: Row<typeof schema.answerAttempts>): AnswerAttempt => ({
  id: r.id as AttemptId,
  questionId: r.questionId as QuestionId,
  responseText: r.responseText,
  score: r.score,
  feedback: JSON.parse(r.feedback) as RecallFeedback,
  grade: r.grade,
  createdAt: r.createdAt,
});

export const toMastery = (r: Row<typeof schema.masteryStates>): MasteryState => ({
  questionId: r.questionId as QuestionId,
  goalId: r.goalId as GoalId,
  repetitions: r.repetitions,
  easiness: r.easiness,
  intervalDays: r.intervalDays,
  lapses: r.lapses,
  dueAt: r.dueAt,
  lastReviewedAt: r.lastReviewedAt ?? null,
});

export const toReadingProgress = (r: Row<typeof schema.readingProgress>): ReadingProgress => ({
  sourceId: r.sourceId as SourceId,
  goalId: r.goalId as GoalId,
  passageId: r.passageId as PassageId,
  updatedAt: r.updatedAt,
});

/** Parses a JSON-encoded string array column, tolerating null/legacy rows. */
const parseStringArray = (value: string | null): string[] => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? (parsed as string[]) : [];
  } catch {
    return [];
  }
};

export const toSyllabusTopic = (r: Row<typeof schema.syllabusTopics>): SyllabusTopic => ({
  id: r.id as SyllabusTopicId,
  goalId: r.goalId as GoalId,
  title: r.title,
  description: r.description,
  order: r.ord,
  role: r.role,
  wikipediaTitle: r.wikipediaTitle,
  wikipediaUrl: r.wikipediaUrl ?? `https://en.wikipedia.org/wiki/${r.wikipediaTitle.replace(/ /g, '_')}`,
  relevantSections: parseStringArray(r.relevantSections),
  whyHelpful: r.whyHelpful ?? r.description,
  limitations: r.limitations ?? '',
  recommendedNextTitles: parseStringArray(r.recommendedNext),
  coverageStatus: (r.coverageStatus as CoverageStatus | null) ?? 'sufficient',
  reportId: (r.reportId as TopicReport['id'] | null) ?? null,
  sourceId: (r.sourceId as SourceId | null) ?? null,
  miniGoalId: (r.miniGoalId as MiniGoal['id'] | null) ?? null,
});

export const toTopicReport = (r: Row<typeof schema.topicReports>): TopicReport => ({
  id: r.id as TopicReportId,
  topicId: r.topicId as SyllabusTopicId,
  goalId: r.goalId as GoalId,
  overview: r.overview,
  keyConcepts: parseStringArray(r.keyConcepts),
  practicalRelevance: r.practicalRelevance,
  limitations: r.limitations,
  followUpReadings: parseStringArray(r.followUpReadings),
  openQuestions: parseStringArray(r.openQuestions),
  isAiGenerated: true,
  model: r.model ?? null,
  createdAt: r.createdAt,
});
