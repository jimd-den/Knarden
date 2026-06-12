import { validateSyllabus, validateSyllabusNode } from '../syllabus';

describe('Syllabus validation', () => {
  describe('validateSyllabusNode', () => {
    it('passes valid nodes', () => {
      const validNode = {
        title: 'Linear Algebra',
        whyBelongs: 'Required for machine learning foundation',
        role: 'prerequisite',
        difficulty: 'beginner',
        suggestedOrder: 1,
        prerequisites: [],
      };
      expect(() => validateSyllabusNode(validNode)).not.toThrow();
    });

    it('fails invalid role', () => {
      const invalidNode = {
        title: 'Linear Algebra',
        whyBelongs: 'Required',
        role: 'invalid_role',
        difficulty: 'beginner',
        suggestedOrder: 1,
        prerequisites: [],
      };
      expect(() => validateSyllabusNode(invalidNode)).toThrow();
    });

    it('fails empty title', () => {
      const invalidNode = {
        title: '',
        whyBelongs: 'Required',
        role: 'prerequisite',
        difficulty: 'beginner',
        suggestedOrder: 1,
        prerequisites: [],
      };
      expect(() => validateSyllabusNode(invalidNode)).toThrow();
    });
  });

  describe('validateSyllabus', () => {
    it('passes valid syllabus DAG', () => {
      const validSyllabus = {
        prompt: 'machine learning',
        targetDomain: 'Machine learning',
        sections: [
          {
            title: 'Foundations',
            pages: [
              {
                title: 'Linear algebra',
                whyBelongs: 'Basic math',
                role: 'prerequisite',
                difficulty: 'beginner',
                suggestedOrder: 1,
                prerequisites: [],
              },
            ],
          },
        ],
      };
      expect(() => validateSyllabus(validSyllabus)).not.toThrow();
    });

    it('fails syllabus with missing sections', () => {
      const invalidSyllabus = {
        prompt: 'machine learning',
        targetDomain: 'Machine learning',
        sections: [],
      };
      expect(() => validateSyllabus(invalidSyllabus)).toThrow();
    });
  });
});
