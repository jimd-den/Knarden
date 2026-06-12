import type { RecallFeedback } from '../../values/recall-feedback';
import { gradeFromFeedback } from '../grade-from-feedback';

const fb = (missing: string[] = []): RecallFeedback => ({ right: [], missing, revisit: [] });

describe('gradeFromFeedback', () => {
  it('easy: high score with nothing missing', () => {
    expect(gradeFromFeedback(0.85, fb())).toBe('easy');
    expect(gradeFromFeedback(1, fb())).toBe('easy');
  });

  it('good: high score but something missing', () => {
    expect(gradeFromFeedback(0.9, fb(['the role of spacing']))).toBe('good');
  });

  it('good: 0.6 to 0.85', () => {
    expect(gradeFromFeedback(0.6, fb())).toBe('good');
    expect(gradeFromFeedback(0.84, fb(['x']))).toBe('good');
  });

  it('partial: 0.3 to 0.6', () => {
    expect(gradeFromFeedback(0.3, fb(['x']))).toBe('partial');
    expect(gradeFromFeedback(0.59, fb(['x']))).toBe('partial');
  });

  it('forgot: below 0.3', () => {
    expect(gradeFromFeedback(0.29, fb(['x']))).toBe('forgot');
    expect(gradeFromFeedback(0, fb(['x']))).toBe('forgot');
  });
});
