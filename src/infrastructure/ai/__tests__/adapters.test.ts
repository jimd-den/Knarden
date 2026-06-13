import { mockGoalPlanner } from '../mock/goal-planner.adapter';
import { mockPassageTutor } from '../mock/passage-tutor.adapter';
import { mockQuestionEngine } from '../mock/question-engine.adapter';
import { mockRecallEvaluator } from '../mock/recall-evaluator.adapter';
import {
  evaluationSchema,
  goalPlanSchema,
  questionsSchema,
  reframeSchema,
  syllabusResearchSchema,
} from '../prompts/schemas';

describe('mock adapters are deterministic and well-formed', () => {
  it('goal planner returns a valid plan, same output for same input', async () => {
    const a = await mockGoalPlanner.planGoal('learn how memory works');
    const b = await mockGoalPlanner.planGoal('learn how memory works');
    expect(a).toEqual(b);
    expect(goalPlanSchema.parse(a)).toBeTruthy();
    expect(a.miniGoals.length).toBeGreaterThanOrEqual(3);
  });

  it('passage tutor answers every mode', async () => {
    for (const mode of ['simplify', 'analogize', 'unpackJargon', 'connectToGoal'] as const) {
      const out = await mockPassageTutor.reframe({
        sentence: 'Natural selection preserves favourable variations, and rejects injurious ones.',
        mode,
        goalTitle: 'understand evolution',
      });
      expect(out.length).toBeGreaterThan(0);
    }
  });

  it('question engine picks dense passages and stays in bounds', async () => {
    const passages = [
      'Yes.',
      'Retrieval practice strengthens memory because recalling information from memory, rather than re-reading it, forces deeper processing.',
      'Spacing review over days improves retention compared with massed study in a single session.',
    ];
    const drafts = await mockQuestionEngine.generateQuestions({
      goalTitle: 'learn how memory works',
      passages,
      count: 2,
    });
    expect(drafts.length).toBeGreaterThan(0);
    expect(drafts.length).toBeLessThanOrEqual(2);
    for (const d of drafts) {
      expect(d.passageIndex).toBeGreaterThan(0); // 'Yes.' is too thin to test
      expect(d.targetPoints.length).toBeGreaterThan(0);
    }
  });

  it('recall evaluator rewards coverage and reports gaps', async () => {
    const targetPoints = [
      'retrieval practice strengthens memory',
      'spacing review improves retention',
    ];
    const strong = await mockRecallEvaluator.evaluate({
      prompt: 'What improves memory?',
      targetPoints,
      response:
        'Retrieval practice strengthens memory, and spacing review over time improves retention.',
    });
    expect(strong.score).toBeGreaterThan(0.8);
    expect(strong.feedback.missing).toHaveLength(0);

    const weak = await mockRecallEvaluator.evaluate({
      prompt: 'What improves memory?',
      targetPoints,
      response: 'something about practice maybe',
    });
    expect(weak.score).toBeLessThan(0.5);
    expect(weak.feedback.missing.length).toBeGreaterThan(0);

    const empty = await mockRecallEvaluator.evaluate({
      prompt: 'What improves memory?',
      targetPoints,
      response: '',
    });
    expect(empty.score).toBe(0);
  });
});

describe('openrouter response schemas accept recorded completions', () => {
  it('goal plan fixture', () => {
    expect(() =>
      goalPlanSchema.parse({
        outcomeStatement: 'Explain how memory consolidation works and apply it to a study plan.',
        miniGoals: [
          { title: 'Survey the memory systems', successCriterion: 'Name and contrast them.' },
          { title: 'Understand consolidation', successCriterion: 'Explain it with one example.' },
          { title: 'Design a study plan', successCriterion: 'Produce a one-week spaced plan.' },
        ],
      }),
    ).not.toThrow();
  });

  it('reframe fixture', () => {
    expect(() => reframeSchema.parse({ reframe: 'Plainly: memories stick when you recall them.' })).not.toThrow();
  });

  it('questions fixture', () => {
    expect(() =>
      questionsSchema.parse({
        questions: [
          {
            passageIndex: 0,
            prompt: 'Why does recalling beat re-reading?',
            targetPoints: ['recall forces deeper processing'],
            kind: 'conceptual',
          },
        ],
      }),
    ).not.toThrow();
  });

  it('evaluation fixture', () => {
    expect(() =>
      evaluationSchema.parse({
        score: 0.7,
        right: ['recall strengthens memory'],
        missing: ['spacing improves retention'],
        revisit: ['spacing improves retention'],
      }),
    ).not.toThrow();
  });

  it('syllabus research fixture tolerates omitted fields', () => {
    const parsed = syllabusResearchSchema.parse({
      acceptedSeeds: [{ title: 'Machine learning' }],
    });
    expect(parsed.topicClusters).toEqual([]);
    expect(parsed.assumptions).toEqual([]);
    expect(parsed.reasoning).toBe('');
    expect(parsed.nextQueries).toEqual([]);
    expect(parsed.acceptedSeeds[0]!.title).toBe('Machine learning');
  });

  it('syllabus research fixture preserves topicClusters', () => {
    const parsed = syllabusResearchSchema.parse({
      topicClusters: ['Supervised learning', 'Neural networks'],
      acceptedSeeds: [],
    });
    expect(parsed.topicClusters).toEqual(['Supervised learning', 'Neural networks']);
  });

  it('rejects out-of-range scores', () => {
    expect(() =>
      evaluationSchema.parse({ score: 1.4, right: [], missing: [], revisit: [] }),
    ).toThrow();
  });
});
