/**
 * Tests for the generateTopicReport use case.
 *
 * Business context:
 * When a topic has thin/missing coverage the learner can generate a
 * supplemental report. We verify that:
 *  1. The report is stored as a SEPARATE artifact (TopicReportRepo), never
 *     written into the topic's Wikipedia source.
 *  2. The report is flagged AI-generated and linked back to the topic.
 *  3. Sufficiently-covered topics are refused — reports fill gaps only.
 */

import { makeGenerateTopicReport } from '../generate-topic-report';
import type {
  GoalRepo,
  MiniGoalRepo,
  SyllabusTopicRepo,
  TopicReportRepo,
} from '../../ports/repositories';
import type { SyllabusReportPort } from '../../ports/ai';
import type { Clock, IdGenerator } from '../../ports/system';
import type { Goal } from '../../../domain/entities/goal';
import type { SyllabusTopic } from '../../../domain/entities/syllabus-topic';
import type { TopicReport } from '../../../domain/entities/topic-report';
import type { CoverageStatus } from '../../../domain/values/coverage-status';
import type { GoalId, SyllabusTopicId } from '../../../domain/values/ids';

const goalId = 'g-1' as GoalId;

function makeTopic(coverageStatus: CoverageStatus): SyllabusTopic {
  return {
    id: 'st-1' as SyllabusTopicId,
    goalId,
    title: 'Backpropagation',
    description: 'Discovered via "Neural network"',
    order: 1,
    role: 'core',
    wikipediaTitle: 'Backpropagation',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Backpropagation',
    relevantSections: ['Overview'],
    whyHelpful: 'Core training algorithm',
    limitations: 'Light coverage',
    recommendedNextTitles: [],
    coverageStatus,
    reportId: null,
    sourceId: null,
    miniGoalId: null,
  };
}

function makeDeps() {
  const createdReports: TopicReport[] = [];
  const topicReportRepo: TopicReportRepo = {
    create: jest.fn().mockImplementation(async (r: TopicReport) => {
      createdReports.push(r);
    }),
    getById: jest.fn(),
    getByTopic: jest.fn(),
  };
  const syllabusTopicRepo: SyllabusTopicRepo = {
    createMany: jest.fn(),
    getById: jest.fn(),
    listByGoal: jest.fn(),
    setSourceId: jest.fn(),
    setReportId: jest.fn(),
    setCoverageStatus: jest.fn(),
    deleteByGoal: jest.fn(),
    deleteByMiniGoal: jest.fn(),
  };
  const goal: Goal = {
    id: goalId,
    title: 'Train a neural network',
    outcomeStatement: 'Build and train a small classifier',
    createdAt: new Date(0),
  };
  const goalRepo: GoalRepo = {
    create: jest.fn(),
    getById: jest.fn().mockResolvedValue(goal),
    listAll: jest.fn(),
  };
  const miniGoalRepo: MiniGoalRepo = {
    createMany: jest.fn(),
    listByGoal: jest.fn().mockResolvedValue([]),
    setStatus: jest.fn(),
  };
  const syllabusReport: SyllabusReportPort = {
    generateReport: jest.fn().mockResolvedValue({
      overview: 'AI notes on backpropagation.',
      keyConcepts: ['Chain rule', 'Gradient flow'],
      practicalRelevance: 'Helps you train networks.',
      limitations: 'AI-generated; verify against sources.',
      followUpReadings: ['Wikipedia: Backpropagation'],
      openQuestions: ['Where does it fail?'],
    }),
  };
  const ids: IdGenerator = { newId: jest.fn().mockReturnValue('rep-1') };
  const clock: Clock = { now: jest.fn().mockReturnValue(new Date(1000)) };

  return {
    createdReports,
    topicReportRepo,
    syllabusTopicRepo,
    goalRepo,
    miniGoalRepo,
    syllabusReport,
    ids,
    clock,
  };
}

describe('generateTopicReport Use Case', () => {
  it('stores the report as a separate AI-generated artifact and links it to the topic', async () => {
    const deps = makeDeps();
    const generateTopicReport = makeGenerateTopicReport(deps);

    const report = await generateTopicReport({ topic: makeTopic('thin'), model: 'test-model' });

    // Stored in its own repository — never folded into source content.
    expect(deps.topicReportRepo.create).toHaveBeenCalledTimes(1);
    expect(deps.createdReports).toHaveLength(1);

    const stored = deps.createdReports[0]!;
    expect(stored.id).toBe('rep-1');
    expect(stored.topicId).toBe('st-1');
    expect(stored.isAiGenerated).toBe(true);
    expect(stored.model).toBe('test-model');
    expect(stored.overview).toContain('backpropagation');

    // Linked back to the topic so the UI can show it as AI-supplemented.
    expect(deps.syllabusTopicRepo.setReportId).toHaveBeenCalledWith('st-1', 'rep-1');

    expect(report).toBe(stored);
  });

  it('passes the gap context (coverage + known sections) to the report port', async () => {
    const deps = makeDeps();
    const generateTopicReport = makeGenerateTopicReport(deps);

    await generateTopicReport({ topic: makeTopic('missing') });

    expect(deps.syllabusReport.generateReport).toHaveBeenCalledWith(
      expect.objectContaining({
        topicTitle: 'Backpropagation',
        wikipediaTitle: 'Backpropagation',
        goalTitle: 'Train a neural network',
        coverageStatus: 'missing',
        knownSections: ['Overview'],
      }),
    );
  });

  it('refuses to generate a report for a sufficiently-covered topic', async () => {
    const deps = makeDeps();
    const generateTopicReport = makeGenerateTopicReport(deps);

    await expect(generateTopicReport({ topic: makeTopic('sufficient') })).rejects.toThrow(
      /sufficient coverage/i,
    );

    // Nothing is written when the guard rejects.
    expect(deps.syllabusReport.generateReport).not.toHaveBeenCalled();
    expect(deps.topicReportRepo.create).not.toHaveBeenCalled();
    expect(deps.syllabusTopicRepo.setReportId).not.toHaveBeenCalled();
  });
});
