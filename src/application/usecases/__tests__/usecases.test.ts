import type { AnswerAttempt } from '../../../domain/entities/answer-attempt';
import type { Goal } from '../../../domain/entities/goal';
import type { MasteryState } from '../../../domain/entities/mastery-state';
import type { MiniGoal } from '../../../domain/entities/mini-goal';
import type { Passage } from '../../../domain/entities/passage';
import type { Source } from '../../../domain/entities/source';
import type { SourceSection } from '../../../domain/entities/source-section';
import type { Question } from '../../../domain/entities/question';
import type { GoalId, QuestionId } from '../../../domain/values/ids';
import type { RecallEvaluatorPort } from '../../ports/ai';
import type { Clock, IdGenerator } from '../../ports/system';
import { makeAddSource } from '../add-source';
import { makeGetReviewQueue } from '../get-review-queue';
import { makePlantGoal } from '../plant-goal';
import { makeSubmitAnswer } from '../submit-answer';

const now = new Date('2026-06-11T12:00:00Z');
const clock: Clock = { now: () => now };

function sequentialIds(): IdGenerator {
  let n = 0;
  return { newId: () => `id-${++n}` };
}

function fakeStores() {
  const goals = new Map<string, Goal>();
  const miniGoals = new Map<string, MiniGoal>();
  const sources = new Map<string, Source>();
  const sections = new Map<string, SourceSection>();
  const passages = new Map<string, Passage>();
  const questions = new Map<string, Question>();
  const attempts = new Map<string, AnswerAttempt>();
  const mastery = new Map<string, MasteryState>();

  return {
    goals,
    miniGoals,
    sources,
    sections,
    passages,
    questions,
    attempts,
    mastery,
    goalRepo: {
      create: async (g: Goal) => void goals.set(g.id, g),
      getById: async (id: GoalId) => goals.get(id) ?? null,
      listAll: async () => [...goals.values()],
    },
    miniGoalRepo: {
      createMany: async (mgs: MiniGoal[]) => mgs.forEach((m) => miniGoals.set(m.id, m)),
      listByGoal: async (goalId: GoalId) =>
        [...miniGoals.values()].filter((m) => m.goalId === goalId),
      setStatus: async () => {},
    },
    sourceRepo: {
      createWithContent: async (s: Source, secs: SourceSection[], ps: Passage[]) => {
        sources.set(s.id, s);
        secs.forEach((sec) => sections.set(sec.id, sec));
        ps.forEach((p) => passages.set(p.id, p));
      },
      getById: async (id: string) => sources.get(id) ?? null,
      listByGoal: async (goalId: GoalId) =>
        [...sources.values()].filter((s) => s.goalId === goalId),
      appendSection: async () => {},
      updateUserNotes: async () => {},
    },
    questionRepo: {
      createMany: async (qs: Question[]) => qs.forEach((q) => questions.set(q.id, q)),
      getByIds: async (ids: QuestionId[]) =>
        ids.flatMap((id) => (questions.has(id) ? [questions.get(id)!] : [])),
      listByGoal: async (goalId: GoalId) =>
        [...questions.values()].filter((q) => q.goalId === goalId),
    },
    attemptRepo: {
      create: async (a: AnswerAttempt) => void attempts.set(a.id, a),
    },
    masteryRepo: {
      upsert: async (s: MasteryState) => void mastery.set(s.questionId, s),
      upsertMany: async (ss: MasteryState[]) => ss.forEach((s) => mastery.set(s.questionId, s)),
      getByQuestion: async (id: QuestionId) => mastery.get(id) ?? null,
      listAll: async () => [...mastery.values()],
    },
  };
}

describe('plantGoal', () => {
  it('persists the goal with approved, ordered mini-goals', async () => {
    const stores = fakeStores();
    const plantGoal = makePlantGoal({
      goalRepo: stores.goalRepo,
      miniGoalRepo: stores.miniGoalRepo,
      ids: sequentialIds(),
      clock,
    });

    const goal = await plantGoal({
      title: 'Learn botany',
      outcomeStatement: 'Explain how plants grow.',
      miniGoals: [
        { title: 'Roots', successCriterion: 'Explain root systems.' },
        { title: 'Leaves', successCriterion: 'Explain photosynthesis.' },
      ],
    });

    expect(stores.goals.get(goal.id)?.title).toBe('Learn botany');
    const mgs = await stores.miniGoalRepo.listByGoal(goal.id);
    expect(mgs.map((m) => [m.order, m.status])).toEqual([
      [0, 'approved'],
      [1, 'approved'],
    ]);
  });
});

describe('addSource', () => {
  it('segments text into one-sentence passages with global order', async () => {
    const stores = fakeStores();
    const addSource = makeAddSource({
      sourceRepo: stores.sourceRepo,
      ids: sequentialIds(),
      clock,
    });

    await addSource({
      goalId: 'g1' as GoalId,
      title: 'Sample',
      kind: 'pasted',
      attribution: 'Public domain',
      sections: [{ title: 'Intro', text: 'First idea. Second idea.\n\nThird idea.' }],
    });

    const stored = [...stores.passages.values()].sort((a, b) => a.order - b.order);
    expect(stored.map((p) => p.text)).toEqual(['First idea.', 'Second idea.', 'Third idea.']);
    expect(stored.map((p) => p.order)).toEqual([0, 1, 2]);
  });

  it('rejects sources with no readable sentences', async () => {
    const stores = fakeStores();
    const addSource = makeAddSource({
      sourceRepo: stores.sourceRepo,
      ids: sequentialIds(),
      clock,
    });
    await expect(
      addSource({
        goalId: 'g1' as GoalId,
        title: 'Empty',
        kind: 'pasted',
        attribution: '',
        sections: [{ title: '', text: '   ' }],
      }),
    ).rejects.toThrow('no readable sentences');
  });

  it('preserves wikipediaUrl for wikipedia kind sources', async () => {
    const stores = fakeStores();
    const addSource = makeAddSource({
      sourceRepo: stores.sourceRepo,
      ids: sequentialIds(),
      clock,
    });

    const source = await addSource({
      goalId: 'g1' as GoalId,
      title: 'Photosynthesis',
      kind: 'wikipedia',
      attribution: 'Wikipedia contributors, CC BY-SA 4.0',
      wikipediaUrl: 'https://en.wikipedia.org/wiki/Photosynthesis',
      sections: [{ title: 'Intro', text: 'Plants use sunlight to grow.' }],
    });

    expect(source.kind).toBe('wikipedia');
    expect(source.wikipediaUrl).toBe('https://en.wikipedia.org/wiki/Photosynthesis');
  });

  it('sets wikipediaUrl to null for non-wikipedia source kinds', async () => {
    const stores = fakeStores();
    const addSource = makeAddSource({
      sourceRepo: stores.sourceRepo,
      ids: sequentialIds(),
      clock,
    });

    const source = await addSource({
      goalId: 'g1' as GoalId,
      title: 'My Notes',
      kind: 'pasted',
      attribution: 'Added by me',
      sections: [{ title: '', text: 'Some personal notes here.' }],
    });

    expect(source.wikipediaUrl).toBeNull();
  });
});

describe('submitAnswer', () => {
  const evaluator: RecallEvaluatorPort = {
    evaluate: async ({ response }) =>
      response.includes('spacing')
        ? { score: 0.9, feedback: { right: ['spacing improves retention'], missing: [], revisit: [] } }
        : { score: 0.1, feedback: { right: [], missing: ['spacing improves retention'], revisit: ['spacing improves retention'] } },
  };

  async function setup() {
    const stores = fakeStores();
    const question: Question = {
      id: 'q1' as QuestionId,
      goalId: 'g1' as GoalId,
      passageId: null,
      prompt: 'What improves retention?',
      targetPoints: ['spacing improves retention'],
      authorKind: 'generated',
      kind: 'conceptual',
      createdAt: now,
    };
    await stores.questionRepo.createMany([question]);
    const submitAnswer = makeSubmitAnswer({
      recallEvaluator: evaluator,
      questionRepo: stores.questionRepo,
      attemptRepo: stores.attemptRepo,
      masteryRepo: stores.masteryRepo,
      ids: sequentialIds(),
      clock,
    });
    return { stores, submitAnswer };
  }

  it('strong answer: easy grade, scheduled out, attempt persisted', async () => {
    const { stores, submitAnswer } = await setup();
    const { attempt, mastery } = await submitAnswer({
      questionId: 'q1' as QuestionId,
      responseText: 'spacing reviews over time',
    });
    expect(attempt.grade).toBe('easy');
    expect(mastery.repetitions).toBe(1);
    expect(mastery.dueAt.getTime()).toBeGreaterThan(now.getTime());
    expect(stores.attempts.size).toBe(1);
    expect(stores.mastery.get('q1')).toEqual(mastery);
  });

  it('weak answer: forgot grade, lapse recorded, due again in minutes', async () => {
    const { submitAnswer } = await setup();
    const { attempt, mastery } = await submitAnswer({
      questionId: 'q1' as QuestionId,
      responseText: 'no idea',
    });
    expect(attempt.grade).toBe('forgot');
    expect(mastery.lapses).toBe(1);
    expect(mastery.dueAt).toEqual(new Date(now.getTime() + 10 * 60 * 1000));
  });
});

describe('getReviewQueue', () => {
  it('groups due questions by goal and skips future items', async () => {
    const stores = fakeStores();
    await stores.goalRepo.create({
      id: 'g1' as GoalId,
      title: 'Botany',
      outcomeStatement: '',
      createdAt: now,
    });
    const question: Question = {
      id: 'q1' as QuestionId,
      goalId: 'g1' as GoalId,
      passageId: null,
      prompt: 'Due question',
      targetPoints: [],
      authorKind: 'generated',
      kind: 'open',
      createdAt: now,
    };
    const futureQuestion: Question = { ...question, id: 'q2' as QuestionId, prompt: 'Future' };
    await stores.questionRepo.createMany([question, futureQuestion]);
    await stores.masteryRepo.upsertMany([
      {
        questionId: 'q1' as QuestionId,
        goalId: 'g1' as GoalId,
        repetitions: 0,
        easiness: 2.5,
        intervalDays: 0,
        lapses: 0,
        dueAt: new Date(now.getTime() - 1000),
        lastReviewedAt: null,
      },
      {
        questionId: 'q2' as QuestionId,
        goalId: 'g1' as GoalId,
        repetitions: 1,
        easiness: 2.5,
        intervalDays: 1,
        lapses: 0,
        dueAt: new Date(now.getTime() + 86_400_000),
        lastReviewedAt: now,
      },
    ]);

    const getReviewQueue = makeGetReviewQueue({
      masteryRepo: stores.masteryRepo,
      questionRepo: stores.questionRepo,
      goalRepo: stores.goalRepo,
      clock,
    });
    const queue = await getReviewQueue();
    expect(queue.totalDue).toBe(1);
    expect(queue.groups[0]?.goalTitle).toBe('Botany');
    expect(queue.groups[0]?.questions[0]?.prompt).toBe('Due question');
  });
});
