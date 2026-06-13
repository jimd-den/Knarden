/**
 * Tests for the openSyllabusTopic use case.
 *
 * Business context: Tapping a syllabus topic must open its reading material.
 * The first tap ingests the Wikipedia article and records the sourceId on the
 * topic; later taps reuse the stored source without re-ingesting.
 */

import { makeOpenSyllabusTopic } from '../open-syllabus-topic';
import type { SourceRepo, SyllabusTopicRepo } from '../../ports/repositories';
import type { Source } from '../../../domain/entities/source';
import type { SyllabusTopic } from '../../../domain/entities/syllabus-topic';
import type { GoalId, SourceId, SyllabusTopicId } from '../../../domain/values/ids';

const goalId = 'g-1' as GoalId;

function makeTopic(overrides: Partial<SyllabusTopic> = {}): SyllabusTopic {
  return {
    id: 'st-1' as SyllabusTopicId,
    goalId,
    title: 'Neural network',
    description: 'Core concept',
    order: 1,
    role: 'core',
    wikipediaTitle: 'Neural network',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Neural_network',
    relevantSections: [],
    whyHelpful: 'Core concept',
    limitations: '',
    recommendedNextTitles: [],
    coverageStatus: 'sufficient',
    reportId: null,
    sourceId: null,
    miniGoalId: null,
    ...overrides,
  };
}

function makeSource(id: string): Source {
  return {
    id: id as SourceId,
    goalId,
    title: 'Neural network',
    kind: 'wikipedia',
    attribution: 'Wikipedia contributors — CC BY-SA 4.0',
    wikipediaUrl: 'https://en.wikipedia.org/wiki/Neural_network',
    createdAt: new Date(0),
  };
}

describe('openSyllabusTopic Use Case', () => {
  it('ingests the Wikipedia article on first open and stamps the sourceId on the topic', async () => {
    const ingested = makeSource('src-new');
    const addWikipediaSource = jest.fn().mockResolvedValue(ingested);
    const sourceRepo: SourceRepo = {
      createWithContent: jest.fn(),
      getById: jest.fn(),
      listByGoal: jest.fn(),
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

    const openSyllabusTopic = makeOpenSyllabusTopic({
      sourceRepo,
      syllabusTopicRepo,
      addWikipediaSource,
    });

    const result = await openSyllabusTopic({ topic: makeTopic() });

    expect(addWikipediaSource).toHaveBeenCalledWith({
      goalId,
      title: 'Neural network',
    });
    expect(syllabusTopicRepo.setSourceId).toHaveBeenCalledWith('st-1', 'src-new');
    expect(result).toBe(ingested);
  });

  it('reuses the stored source on later opens without re-ingesting', async () => {
    const existing = makeSource('src-existing');
    const addWikipediaSource = jest.fn();
    const sourceRepo: SourceRepo = {
      createWithContent: jest.fn(),
      getById: jest.fn().mockResolvedValue(existing),
      listByGoal: jest.fn(),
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

    const openSyllabusTopic = makeOpenSyllabusTopic({
      sourceRepo,
      syllabusTopicRepo,
      addWikipediaSource,
    });

    const topic = makeTopic({ sourceId: 'src-existing' as SourceId });
    const result = await openSyllabusTopic({ topic });

    expect(sourceRepo.getById).toHaveBeenCalledWith('src-existing');
    expect(addWikipediaSource).not.toHaveBeenCalled();
    expect(syllabusTopicRepo.setSourceId).not.toHaveBeenCalled();
    expect(result).toBe(existing);
  });

  it('re-ingests when the stored source no longer exists', async () => {
    const ingested = makeSource('src-reingested');
    const addWikipediaSource = jest.fn().mockResolvedValue(ingested);
    const sourceRepo: SourceRepo = {
      createWithContent: jest.fn(),
      getById: jest.fn().mockResolvedValue(null),
      listByGoal: jest.fn(),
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

    const openSyllabusTopic = makeOpenSyllabusTopic({
      sourceRepo,
      syllabusTopicRepo,
      addWikipediaSource,
    });

    const topic = makeTopic({ sourceId: 'src-gone' as SourceId });
    const result = await openSyllabusTopic({ topic });

    expect(addWikipediaSource).toHaveBeenCalled();
    expect(syllabusTopicRepo.setSourceId).toHaveBeenCalledWith('st-1', 'src-reingested');
    expect(result).toBe(ingested);
  });
});
