/**
 * Tests for the saveSyllabus use case.
 *
 * Business context:
 * Once the user approves a generated syllabus DAG, the system must save all its
 * topics under the user's Goal. Each syllabus node maps to a row in the
 * `syllabus_topics` database table. We verify that:
 * 1. Each section page is correctly mapped to a SyllabusTopic entity.
 * 2. An ID is generated for each topic.
 * 3. The role, suggestedOrder, whyBelongs (description), and title are correctly persisted.
 * 4. The initial sourceId is null.
 * 5. Topics are linked to mini-goals via seed provenance and token overlap.
 */

import { makeSaveSyllabus } from '../save-syllabus';
import type { MiniGoalRepo, SyllabusTopicRepo } from '../../ports/repositories';
import type { IdGenerator } from '../../ports/system';
import type { MiniGoal } from '../../../domain/entities/mini-goal';
import type { Syllabus } from '../../../domain/entities/syllabus';
import type { GoalId, MiniGoalId } from '../../../domain/values/ids';
import type { SyllabusTopic } from '../../../domain/entities/syllabus-topic';

const goalId = 'g-101' as GoalId;

function makeMocks(miniGoals: MiniGoal[] = []) {
  const savedTopics: SyllabusTopic[] = [];
  const syllabusTopicRepo: SyllabusTopicRepo = {
    createMany: jest.fn().mockImplementation(async (topics) => {
      savedTopics.push(...topics);
    }),
    getById: jest.fn(),
    listByGoal: jest.fn(),
    setSourceId: jest.fn(),
    setReportId: jest.fn(),
    setCoverageStatus: jest.fn(),
    deleteByGoal: jest.fn(),
    deleteByMiniGoal: jest.fn(),
  };
  const miniGoalRepo: MiniGoalRepo = {
    createMany: jest.fn(),
    listByGoal: jest.fn().mockResolvedValue(miniGoals),
    setStatus: jest.fn(),
  };
  let idCounter = 1;
  const ids: IdGenerator = {
    newId: jest.fn().mockImplementation(() => `st-${idCounter++}`),
  };
  return { savedTopics, syllabusTopicRepo, miniGoalRepo, ids };
}

describe('saveSyllabus Use Case', () => {
  it('maps each SyllabusNode in the syllabus sections to a SyllabusTopic entity and persists them', async () => {
    const { savedTopics, syllabusTopicRepo, miniGoalRepo, ids } = makeMocks();

    const syllabus: Syllabus = {
      prompt: 'machine learning',
      targetDomain: 'Machine learning',
      sections: [
        {
          title: 'Foundations',
          pages: [
            {
              title: 'Linear regression',
              whyBelongs: 'Discovered via Machine learning',
              role: 'prerequisite',
              difficulty: 'beginner',
              suggestedOrder: 1,
              prerequisites: [],
            },
          ],
        },
        {
          title: 'Advanced Topics',
          pages: [
            {
              title: 'Machine learning',
              whyBelongs: 'Original seed topic',
              role: 'core',
              difficulty: 'advanced',
              suggestedOrder: 2,
              prerequisites: [],
            },
          ],
        },
      ],
    };

    const saveSyllabus = makeSaveSyllabus({ syllabusTopicRepo, miniGoalRepo, ids });

    await saveSyllabus({ goalId, syllabus });

    expect(syllabusTopicRepo.createMany).toHaveBeenCalledTimes(1);
    // Approving a syllabus replaces any previous roadmap for the goal.
    expect(syllabusTopicRepo.deleteByGoal).toHaveBeenCalledWith(goalId);
    expect(savedTopics).toHaveLength(2);

    expect(savedTopics[0]).toEqual({
      id: 'st-1',
      goalId: 'g-101',
      title: 'Linear regression',
      description: 'Discovered via Machine learning',
      order: 1,
      role: 'prerequisite',
      wikipediaTitle: 'Linear regression',
      wikipediaUrl: 'https://en.wikipedia.org/wiki/Linear_regression',
      relevantSections: [],
      whyHelpful: 'Discovered via Machine learning',
      limitations: '',
      recommendedNextTitles: [],
      coverageStatus: 'sufficient',
      reportId: null,
      sourceId: null,
      miniGoalId: null,
    });

    expect(savedTopics[1]).toEqual({
      id: 'st-2',
      goalId: 'g-101',
      title: 'Machine learning',
      description: 'Original seed topic',
      order: 2,
      role: 'core',
      wikipediaTitle: 'Machine learning',
      wikipediaUrl: 'https://en.wikipedia.org/wiki/Machine_learning',
      relevantSections: [],
      whyHelpful: 'Original seed topic',
      limitations: '',
      recommendedNextTitles: [],
      coverageStatus: 'sufficient',
      reportId: null,
      sourceId: null,
      miniGoalId: null,
    });
  });

  it('links topics to mini-goals using seed provenance first, then token overlap', async () => {
    const miniGoals: MiniGoal[] = [
      {
        id: 'mg-1' as MiniGoalId,
        goalId,
        title: 'Understand neural networks',
        successCriterion: 'Can explain backpropagation',
        order: 1,
        status: 'approved',
      },
      {
        id: 'mg-2' as MiniGoalId,
        goalId,
        title: 'Apply regression models',
        successCriterion: 'Can fit a linear regression',
        order: 2,
        status: 'approved',
      },
    ];
    const { savedTopics, syllabusTopicRepo, miniGoalRepo, ids } = makeMocks(miniGoals);

    const syllabus: Syllabus = {
      prompt: 'machine learning',
      targetDomain: 'Machine learning',
      seedOrigins: [
        { seedTitle: 'Artificial neural network', miniGoalId: 'mg-1' },
        { seedTitle: 'Machine learning', miniGoalId: null },
      ],
      sections: [
        {
          title: 'Foundations',
          pages: [
            {
              // Seed provenance: discovered via the mg-1 seed.
              title: 'Perceptron',
              whyBelongs: 'Discovered via "Artificial neural network"',
              role: 'core',
              difficulty: 'beginner',
              suggestedOrder: 1,
              prerequisites: [],
              discoveredViaSeed: 'Artificial neural network',
            },
            {
              // No seed provenance: falls back to token overlap with mg-2.
              title: 'Linear regression',
              whyBelongs: 'Discovered via "Machine learning"',
              role: 'prerequisite',
              difficulty: 'beginner',
              suggestedOrder: 2,
              prerequisites: [],
              discoveredViaSeed: 'Machine learning',
            },
            {
              // No signal at all: stays unlinked.
              title: 'History of mathematics',
              whyBelongs: 'Discovered via "Machine learning"',
              role: 'reference',
              difficulty: 'beginner',
              suggestedOrder: 3,
              prerequisites: [],
              discoveredViaSeed: 'Machine learning',
            },
          ],
        },
      ],
    };

    const saveSyllabus = makeSaveSyllabus({ syllabusTopicRepo, miniGoalRepo, ids });

    await saveSyllabus({ goalId, syllabus });

    expect(savedTopics[0]!.miniGoalId).toBe('mg-1');
    expect(savedTopics[1]!.miniGoalId).toBe('mg-2');
    expect(savedTopics[2]!.miniGoalId).toBeNull();
  });

  it('persists coverage status and rationale fields from the syllabus node', async () => {
    const { savedTopics, syllabusTopicRepo, miniGoalRepo, ids } = makeMocks();

    const syllabus: Syllabus = {
      prompt: 'machine learning',
      targetDomain: 'Machine learning',
      sections: [
        {
          title: 'Foundations',
          pages: [
            {
              title: 'Gradient descent',
              whyBelongs: 'Discovered via "Machine learning" with relevance score 8.',
              role: 'core',
              difficulty: 'beginner',
              suggestedOrder: 1,
              prerequisites: [],
              wikipediaUrl: 'https://en.wikipedia.org/wiki/Gradient_descent',
              relevantSections: ['Description', 'Examples'],
              whyHelpful: 'Read its Description, Examples sections — they advance your goal.',
              limitations: 'Source coverage is light here; a supplemental report can round it out.',
              recommendedNextTitles: ['Stochastic gradient descent'],
              coverageStatus: 'thin',
            },
          ],
        },
      ],
    };

    const saveSyllabus = makeSaveSyllabus({ syllabusTopicRepo, miniGoalRepo, ids });
    await saveSyllabus({ goalId, syllabus });

    expect(savedTopics[0]).toMatchObject({
      title: 'Gradient descent',
      wikipediaUrl: 'https://en.wikipedia.org/wiki/Gradient_descent',
      relevantSections: ['Description', 'Examples'],
      whyHelpful: 'Read its Description, Examples sections — they advance your goal.',
      limitations: 'Source coverage is light here; a supplemental report can round it out.',
      recommendedNextTitles: ['Stochastic gradient descent'],
      coverageStatus: 'thin',
      // A freshly saved topic never carries a report — that is a separate artifact.
      reportId: null,
    });
  });

  it('adds a generated-only gap chapter for a mini-goal no source-backed topic covers', async () => {
    const miniGoals: MiniGoal[] = [
      {
        id: 'mg-1' as MiniGoalId,
        goalId,
        title: 'Understand neural networks',
        successCriterion: 'Can explain backpropagation',
        order: 1,
        status: 'approved',
      },
      {
        id: 'mg-2' as MiniGoalId,
        goalId,
        title: 'Deploy a model to production',
        successCriterion: 'Can serve a model behind an API',
        order: 2,
        status: 'approved',
      },
    ];
    const { savedTopics, syllabusTopicRepo, miniGoalRepo, ids } = makeMocks(miniGoals);

    // The generated syllabus only covers mg-1 (neural networks); nothing serves
    // mg-2 (deployment) — Wikipedia's crawl missed it.
    const syllabus: Syllabus = {
      prompt: 'machine learning',
      targetDomain: 'Machine learning',
      seedOrigins: [{ seedTitle: 'Artificial neural network', miniGoalId: 'mg-1' }],
      sections: [
        {
          title: 'Foundations',
          pages: [
            {
              title: 'Backpropagation',
              whyBelongs: 'Discovered via "Artificial neural network"',
              role: 'core',
              difficulty: 'beginner',
              suggestedOrder: 1,
              prerequisites: [],
              discoveredViaSeed: 'Artificial neural network',
            },
          ],
        },
      ],
    };

    const saveSyllabus = makeSaveSyllabus({ syllabusTopicRepo, miniGoalRepo, ids });
    await saveSyllabus({ goalId, syllabus });

    // One source-backed chapter + one generated-only gap chapter for mg-2.
    expect(savedTopics).toHaveLength(2);

    const gap = savedTopics.find((t) => t.miniGoalId === 'mg-2')!;
    expect(gap).toBeDefined();
    // A gap chapter has no Wikipedia anchor and is missing coverage.
    expect(gap.wikipediaTitle).toBe('');
    expect(gap.coverageStatus).toBe('missing');
    expect(gap.reportId).toBeNull();
    expect(gap.title).toBe('Deploy a model to production');
    // It carries a goal-tailored note on why reading it helps.
    expect(gap.whyHelpful).toContain('Machine learning');
    // It is ordered after the source-backed chapters.
    expect(gap.order).toBeGreaterThan(1);
  });

  it('scopes a mini-goal generation: links every topic to it and replaces only its topics', async () => {
    const { savedTopics, syllabusTopicRepo, miniGoalRepo, ids } = makeMocks();

    const syllabus: Syllabus = {
      prompt: 'Understand neural networks',
      targetDomain: 'Artificial neural network',
      sections: [
        {
          title: 'Foundations',
          pages: [
            {
              title: 'Perceptron',
              whyBelongs: 'Foundational model',
              role: 'core',
              difficulty: 'beginner',
              suggestedOrder: 1,
              prerequisites: [],
            },
          ],
        },
      ],
    };

    const saveSyllabus = makeSaveSyllabus({ syllabusTopicRepo, miniGoalRepo, ids });

    await saveSyllabus({ goalId, syllabus, miniGoalId: 'mg-7' as MiniGoalId });

    expect(syllabusTopicRepo.deleteByMiniGoal).toHaveBeenCalledWith('mg-7');
    expect(syllabusTopicRepo.deleteByGoal).not.toHaveBeenCalled();
    expect(savedTopics[0]!.miniGoalId).toBe('mg-7');
  });
});
