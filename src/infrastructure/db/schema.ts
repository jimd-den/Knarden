import { integer, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const goals = sqliteTable('goals', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  outcomeStatement: text('outcome_statement').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const miniGoals = sqliteTable('mini_goals', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  title: text('title').notNull(),
  successCriterion: text('success_criterion').notNull(),
  ord: integer('ord').notNull(),
  status: text('status', { enum: ['proposed', 'approved', 'done'] }).notNull(),
});

export const sources = sqliteTable('sources', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  title: text('title').notNull(),
  kind: text('kind', { enum: ['pasted', 'bundled', 'wikipedia'] }).notNull(),
  attribution: text('attribution').notNull(),
  /** Stores the canonical Wikipedia page URL for CC BY-SA compliance. Null for non-Wikipedia sources. */
  wikipediaUrl: text('wikipedia_url'),
  /** Learner's chapter-level notes — null until the user writes something. */
  userNotes: text('user_notes'),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const sourceSections = sqliteTable('source_sections', {
  id: text('id').primaryKey(),
  sourceId: text('source_id')
    .notNull()
    .references(() => sources.id),
  title: text('title').notNull(),
  ord: integer('ord').notNull(),
});

export const passages = sqliteTable('passages', {
  id: text('id').primaryKey(),
  sectionId: text('section_id')
    .notNull()
    .references(() => sourceSections.id),
  sourceId: text('source_id')
    .notNull()
    .references(() => sources.id),
  ord: integer('ord').notNull(),
  text: text('text').notNull(),
});

export const notes = sqliteTable('notes', {
  id: text('id').primaryKey(),
  passageId: text('passage_id')
    .notNull()
    .references(() => passages.id),
  kind: text('kind', { enum: ['note', 'reframe'] }).notNull(),
  reframeMode: text('reframe_mode'),
  body: text('body').notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const questions = sqliteTable('questions', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  passageId: text('passage_id').references(() => passages.id),
  prompt: text('prompt').notNull(),
  /** JSON array of strings. */
  targetPoints: text('target_points').notNull(),
  authorKind: text('author_kind', { enum: ['generated', 'user'] }).notNull(),
  kind: text('kind', { enum: ['factual', 'conceptual', 'open'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const answerAttempts = sqliteTable('answer_attempts', {
  id: text('id').primaryKey(),
  questionId: text('question_id')
    .notNull()
    .references(() => questions.id),
  responseText: text('response_text').notNull(),
  score: real('score').notNull(),
  /** JSON RecallFeedback. */
  feedback: text('feedback').notNull(),
  grade: text('grade', { enum: ['forgot', 'partial', 'good', 'easy'] }).notNull(),
  createdAt: integer('created_at', { mode: 'timestamp_ms' }).notNull(),
});

export const masteryStates = sqliteTable('mastery_states', {
  questionId: text('question_id')
    .primaryKey()
    .references(() => questions.id),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  repetitions: integer('repetitions').notNull(),
  easiness: real('easiness').notNull(),
  intervalDays: real('interval_days').notNull(),
  lapses: integer('lapses').notNull(),
  dueAt: integer('due_at', { mode: 'timestamp_ms' }).notNull(),
  lastReviewedAt: integer('last_reviewed_at', { mode: 'timestamp_ms' }),
});

export const readingProgress = sqliteTable('reading_progress', {
  sourceId: text('source_id')
    .primaryKey()
    .references(() => sources.id),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  passageId: text('passage_id')
    .notNull()
    .references(() => passages.id),
  updatedAt: integer('updated_at', { mode: 'timestamp_ms' }).notNull(),
});

export const syllabusTopics = sqliteTable('syllabus_topics', {
  id: text('id').primaryKey(),
  goalId: text('goal_id')
    .notNull()
    .references(() => goals.id),
  title: text('title').notNull(),
  description: text('description').notNull(),
  ord: integer('ord').notNull(),
  role: text('role', { enum: ['prerequisite', 'core', 'optional', 'reference'] }).notNull(),
  wikipediaTitle: text('wikipedia_title').notNull(),
  sourceId: text('source_id').references(() => sources.id),
  miniGoalId: text('mini_goal_id').references(() => miniGoals.id),
});
