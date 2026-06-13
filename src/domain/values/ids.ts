declare const brand: unique symbol;

/** Branded string IDs so a PassageId can never be passed where a GoalId belongs. */
export type Brand<T, B extends string> = T & { readonly [brand]: B };

export type GoalId = Brand<string, 'GoalId'>;
export type MiniGoalId = Brand<string, 'MiniGoalId'>;
export type SourceId = Brand<string, 'SourceId'>;
export type SectionId = Brand<string, 'SectionId'>;
export type PassageId = Brand<string, 'PassageId'>;
export type NoteId = Brand<string, 'NoteId'>;
export type QuestionId = Brand<string, 'QuestionId'>;
export type AttemptId = Brand<string, 'AttemptId'>;
export type SyllabusTopicId = Brand<string, 'SyllabusTopicId'>;
export type TopicReportId = Brand<string, 'TopicReportId'>;
