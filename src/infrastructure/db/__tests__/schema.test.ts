import { goals, syllabusTopics } from '../schema';

describe('Drizzle DB Schema', () => {
  it('defines the syllabusTopics table with correct columns', () => {
    expect(syllabusTopics).toBeDefined();
    
    // Check key fields exist on the table object
    expect(syllabusTopics.id).toBeDefined();
    expect(syllabusTopics.goalId).toBeDefined();
    expect(syllabusTopics.title).toBeDefined();
    expect(syllabusTopics.description).toBeDefined();
    expect(syllabusTopics.ord).toBeDefined();
    expect(syllabusTopics.role).toBeDefined();
    expect(syllabusTopics.wikipediaTitle).toBeDefined();
    expect(syllabusTopics.sourceId).toBeDefined();
  });
});
