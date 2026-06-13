import { asc, desc, eq, inArray } from 'drizzle-orm';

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
import type { SyllabusTopic } from '../../domain/entities/syllabus-topic';
import type { TopicReport } from '../../domain/entities/topic-report';
import type { CoverageStatus } from '../../domain/values/coverage-status';
import type {
  GoalId,
  MiniGoalId,
  PassageId,
  QuestionId,
  SourceId,
  SyllabusTopicId,
  TopicReportId,
} from '../../domain/values/ids';
import type {
  AttemptRepo,
  GoalRepo,
  MasteryRepo,
  MiniGoalRepo,
  NoteRepo,
  PassageRepo,
  QuestionRepo,
  ReadingProgressRepo,
  SourceRepo,
  SyllabusTopicRepo,
  TopicReportRepo,
} from '../../application/ports/repositories';
import type { Db } from '../db/client';
import * as t from '../db/schema';
import * as map from './mappers';

export function makeGoalRepo(db: Db): GoalRepo {
  return {
    async create(goal: Goal) {
      await db.insert(t.goals).values({
        id: goal.id,
        title: goal.title,
        outcomeStatement: goal.outcomeStatement,
        createdAt: goal.createdAt,
      });
    },
    async getById(id: GoalId) {
      const rows = await db.select().from(t.goals).where(eq(t.goals.id, id)).limit(1);
      return rows[0] ? map.toGoal(rows[0]) : null;
    },
    async listAll() {
      const rows = await db.select().from(t.goals).orderBy(asc(t.goals.createdAt));
      return rows.map(map.toGoal);
    },
  };
}

export function makeMiniGoalRepo(db: Db): MiniGoalRepo {
  return {
    async createMany(miniGoals: MiniGoal[]) {
      if (miniGoals.length === 0) return;
      await db.insert(t.miniGoals).values(
        miniGoals.map((mg) => ({
          id: mg.id,
          goalId: mg.goalId,
          title: mg.title,
          successCriterion: mg.successCriterion,
          ord: mg.order,
          status: mg.status,
        })),
      );
    },
    async listByGoal(goalId: GoalId) {
      const rows = await db
        .select()
        .from(t.miniGoals)
        .where(eq(t.miniGoals.goalId, goalId))
        .orderBy(asc(t.miniGoals.ord));
      return rows.map(map.toMiniGoal);
    },
    async setStatus(id: MiniGoalId, status: MiniGoalStatus) {
      await db.update(t.miniGoals).set({ status }).where(eq(t.miniGoals.id, id));
    },
  };
}

export function makeSourceRepo(db: Db): SourceRepo {
  return {
    async createWithContent(source: Source, sections: SourceSection[], passages: Passage[]) {
      await db.transaction(async (tx) => {
        await tx.insert(t.sources).values({
          id: source.id,
          goalId: source.goalId,
          title: source.title,
          kind: source.kind,
          attribution: source.attribution,
          wikipediaUrl: source.wikipediaUrl ?? null,
          createdAt: source.createdAt,
        });
        await tx.insert(t.sourceSections).values(
          sections.map((s) => ({
            id: s.id,
            sourceId: s.sourceId,
            title: s.title,
            ord: s.order,
          })),
        );
        await tx.insert(t.passages).values(
          passages.map((p) => ({
            id: p.id,
            sectionId: p.sectionId,
            sourceId: p.sourceId,
            ord: p.order,
            text: p.text,
          })),
        );
      });
    },
    async getById(id: SourceId) {
      const rows = await db.select().from(t.sources).where(eq(t.sources.id, id)).limit(1);
      return rows[0] ? map.toSource(rows[0]) : null;
    },
    async listByGoal(goalId: GoalId) {
      const rows = await db
        .select()
        .from(t.sources)
        .where(eq(t.sources.goalId, goalId))
        .orderBy(asc(t.sources.createdAt));
      return rows.map(map.toSource);
    },
  };
}

export function makePassageRepo(db: Db): PassageRepo {
  return {
    async listBySource(sourceId: SourceId) {
      const rows = await db
        .select()
        .from(t.passages)
        .where(eq(t.passages.sourceId, sourceId))
        .orderBy(asc(t.passages.ord));
      return rows.map(map.toPassage);
    },
    async getById(id: PassageId) {
      const rows = await db.select().from(t.passages).where(eq(t.passages.id, id)).limit(1);
      return rows[0] ? map.toPassage(rows[0]) : null;
    },
  };
}

export function makeNoteRepo(db: Db): NoteRepo {
  return {
    async create(note: Note) {
      await db.insert(t.notes).values({
        id: note.id,
        passageId: note.passageId,
        kind: note.kind,
        reframeMode: note.reframeMode,
        body: note.body,
        createdAt: note.createdAt,
      });
    },
    async listByPassage(passageId: PassageId) {
      const rows = await db
        .select()
        .from(t.notes)
        .where(eq(t.notes.passageId, passageId))
        .orderBy(asc(t.notes.createdAt));
      return rows.map(map.toNote);
    },
  };
}

export function makeQuestionRepo(db: Db): QuestionRepo {
  return {
    async createMany(questions: Question[]) {
      if (questions.length === 0) return;
      await db.insert(t.questions).values(
        questions.map((q) => ({
          id: q.id,
          goalId: q.goalId,
          passageId: q.passageId,
          prompt: q.prompt,
          targetPoints: JSON.stringify(q.targetPoints),
          authorKind: q.authorKind,
          kind: q.kind,
          createdAt: q.createdAt,
        })),
      );
    },
    async getByIds(ids: QuestionId[]) {
      if (ids.length === 0) return [];
      const rows = await db.select().from(t.questions).where(inArray(t.questions.id, ids));
      return rows.map(map.toQuestion);
    },
    async listByGoal(goalId: GoalId) {
      const rows = await db
        .select()
        .from(t.questions)
        .where(eq(t.questions.goalId, goalId))
        .orderBy(asc(t.questions.createdAt));
      return rows.map(map.toQuestion);
    },
  };
}

export function makeAttemptRepo(db: Db): AttemptRepo {
  return {
    async create(attempt: AnswerAttempt) {
      await db.insert(t.answerAttempts).values({
        id: attempt.id,
        questionId: attempt.questionId,
        responseText: attempt.responseText,
        score: attempt.score,
        feedback: JSON.stringify(attempt.feedback),
        grade: attempt.grade,
        createdAt: attempt.createdAt,
      });
    },
  };
}

export function makeMasteryRepo(db: Db): MasteryRepo {
  const toRow = (s: MasteryState) => ({
    questionId: s.questionId,
    goalId: s.goalId,
    repetitions: s.repetitions,
    easiness: s.easiness,
    intervalDays: s.intervalDays,
    lapses: s.lapses,
    dueAt: s.dueAt,
    lastReviewedAt: s.lastReviewedAt,
  });
  const upsertOne = async (s: MasteryState) => {
    const row = toRow(s);
    await db
      .insert(t.masteryStates)
      .values(row)
      .onConflictDoUpdate({ target: t.masteryStates.questionId, set: row });
  };
  return {
    upsert: upsertOne,
    async upsertMany(states: MasteryState[]) {
      for (const s of states) await upsertOne(s);
    },
    async getByQuestion(questionId: QuestionId) {
      const rows = await db
        .select()
        .from(t.masteryStates)
        .where(eq(t.masteryStates.questionId, questionId))
        .limit(1);
      return rows[0] ? map.toMastery(rows[0]) : null;
    },
    async listAll() {
      const rows = await db.select().from(t.masteryStates);
      return rows.map(map.toMastery);
    },
  };
}

export function makeReadingProgressRepo(db: Db): ReadingProgressRepo {
  return {
    async upsert(progress: ReadingProgress) {
      const row = {
        sourceId: progress.sourceId,
        goalId: progress.goalId,
        passageId: progress.passageId,
        updatedAt: progress.updatedAt,
      };
      await db
        .insert(t.readingProgress)
        .values(row)
        .onConflictDoUpdate({ target: t.readingProgress.sourceId, set: row });
    },
    async getBySource(sourceId: SourceId) {
      const rows = await db
        .select()
        .from(t.readingProgress)
        .where(eq(t.readingProgress.sourceId, sourceId))
        .limit(1);
      return rows[0] ? map.toReadingProgress(rows[0]) : null;
    },
    async getLatestForGoal(goalId: GoalId) {
      const rows = await db
        .select()
        .from(t.readingProgress)
        .where(eq(t.readingProgress.goalId, goalId))
        .orderBy(desc(t.readingProgress.updatedAt))
        .limit(1);
      return rows[0] ? map.toReadingProgress(rows[0]) : null;
    },
  };
}

export function makeSyllabusTopicRepo(db: Db): SyllabusTopicRepo {
  return {
    async createMany(topics: SyllabusTopic[]) {
      if (topics.length === 0) return;
      await db.insert(t.syllabusTopics).values(
        topics.map((tp) => ({
          id: tp.id,
          goalId: tp.goalId,
          title: tp.title,
          description: tp.description,
          ord: tp.order,
          role: tp.role,
          wikipediaTitle: tp.wikipediaTitle,
          wikipediaUrl: tp.wikipediaUrl,
          relevantSections: JSON.stringify(tp.relevantSections),
          whyHelpful: tp.whyHelpful,
          limitations: tp.limitations,
          recommendedNext: JSON.stringify(tp.recommendedNextTitles),
          coverageStatus: tp.coverageStatus,
          reportId: tp.reportId,
          sourceId: tp.sourceId,
          miniGoalId: tp.miniGoalId,
        }))
      );
    },
    async getById(id: SyllabusTopicId) {
      const rows = await db
        .select()
        .from(t.syllabusTopics)
        .where(eq(t.syllabusTopics.id, id))
        .limit(1);
      return rows[0] ? map.toSyllabusTopic(rows[0]) : null;
    },
    async listByGoal(goalId: GoalId) {
      const rows = await db
        .select()
        .from(t.syllabusTopics)
        .where(eq(t.syllabusTopics.goalId, goalId))
        .orderBy(asc(t.syllabusTopics.ord));
      return rows.map(map.toSyllabusTopic);
    },
    async setSourceId(id: SyllabusTopicId, sourceId: SourceId) {
      await db
        .update(t.syllabusTopics)
        .set({ sourceId })
        .where(eq(t.syllabusTopics.id, id));
    },
    async setReportId(id: SyllabusTopicId, reportId: TopicReportId) {
      await db
        .update(t.syllabusTopics)
        .set({ reportId })
        .where(eq(t.syllabusTopics.id, id));
    },
    async setCoverageStatus(id: SyllabusTopicId, status: CoverageStatus) {
      await db
        .update(t.syllabusTopics)
        .set({ coverageStatus: status })
        .where(eq(t.syllabusTopics.id, id));
    },
    async deleteByGoal(goalId: GoalId) {
      await db.delete(t.syllabusTopics).where(eq(t.syllabusTopics.goalId, goalId));
    },
    async deleteByMiniGoal(miniGoalId: MiniGoalId) {
      await db
        .delete(t.syllabusTopics)
        .where(eq(t.syllabusTopics.miniGoalId, miniGoalId));
    },
  };
}

export function makeTopicReportRepo(db: Db): TopicReportRepo {
  const toRow = (report: TopicReport) => ({
    id: report.id,
    topicId: report.topicId,
    goalId: report.goalId,
    overview: report.overview,
    keyConcepts: JSON.stringify(report.keyConcepts),
    practicalRelevance: report.practicalRelevance,
    limitations: report.limitations,
    followUpReadings: JSON.stringify(report.followUpReadings),
    openQuestions: JSON.stringify(report.openQuestions),
    isAiGenerated: report.isAiGenerated,
    model: report.model,
    createdAt: report.createdAt,
  });
  return {
    async create(report: TopicReport) {
      await db.insert(t.topicReports).values(toRow(report));
    },
    async getById(id: TopicReportId) {
      const rows = await db
        .select()
        .from(t.topicReports)
        .where(eq(t.topicReports.id, id))
        .limit(1);
      return rows[0] ? map.toTopicReport(rows[0]) : null;
    },
    async getByTopic(topicId: SyllabusTopicId) {
      const rows = await db
        .select()
        .from(t.topicReports)
        .where(eq(t.topicReports.topicId, topicId))
        .orderBy(desc(t.topicReports.createdAt))
        .limit(1);
      return rows[0] ? map.toTopicReport(rows[0]) : null;
    },
  };
}
