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
 *
 * TDD: Written before the use case implementation exists, ensuring we fail first (Red phase).
 */

import { makeSaveSyllabus } from '../save-syllabus';
import type { SyllabusTopicRepo } from '../../ports/repositories';
import type { IdGenerator } from '../../ports/system';
import type { Syllabus } from '../../../domain/entities/syllabus';
import type { GoalId } from '../../../domain/values/ids';
import type { SyllabusTopic } from '../../../domain/entities/syllabus-topic';

describe('saveSyllabus Use Case', () => {
  it('maps each SyllabusNode in the syllabus sections to a SyllabusTopic entity and persists them', async () => {
    // Arrange
    const savedTopics: SyllabusTopic[] = [];
    const mockRepo: SyllabusTopicRepo = {
      createMany: jest.fn().mockImplementation(async (topics) => {
        savedTopics.push(...topics);
      }),
      listByGoal: jest.fn(),
    };

    let idCounter = 1;
    const mockIds: IdGenerator = {
      newId: jest.fn().mockImplementation(() => `st-${idCounter++}`),
    };

    const goalId = 'g-101' as GoalId;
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

    const saveSyllabus = makeSaveSyllabus({
      syllabusTopicRepo: mockRepo,
      ids: mockIds,
    });

    // Act
    await saveSyllabus({ goalId, syllabus });

    // Assert
    expect(mockRepo.createMany).toHaveBeenCalledTimes(1);
    expect(savedTopics).toHaveLength(2);

    expect(savedTopics[0]).toEqual({
      id: 'st-1',
      goalId: 'g-101',
      title: 'Linear regression',
      description: 'Discovered via Machine learning',
      order: 1,
      role: 'prerequisite',
      wikipediaTitle: 'Linear regression',
      sourceId: null,
    });

    expect(savedTopics[1]).toEqual({
      id: 'st-2',
      goalId: 'g-101',
      title: 'Machine learning',
      description: 'Original seed topic',
      order: 2,
      role: 'core',
      wikipediaTitle: 'Machine learning',
      sourceId: null,
    });
  });
});
