/**
 * Tests for the Coverage Analysis domain service.
 *
 * Business context:
 * Coverage status gates the "Generate report" action, so the rule must be
 * deterministic and explainable. These tests pin the three outcomes.
 */

import { analyzeCoverage } from '../analyze-coverage';

describe('analyzeCoverage', () => {
  it('reports "missing" when no sections cover the topic and the title misses the criteria', () => {
    const result = analyzeCoverage({
      title: 'Obscure tangent',
      relevantSections: [],
      criteriaTerms: ['regression', 'classification'],
    });
    expect(result.status).toBe('missing');
    expect(result.reasons.length).toBeGreaterThan(0);
  });

  it('reports "thin" when only a single relevant section exists', () => {
    const result = analyzeCoverage({
      title: 'Linear regression',
      relevantSections: ['Overview'],
      criteriaTerms: ['regression'],
    });
    expect(result.status).toBe('thin');
  });

  it('reports "thin" when sections exist but none touch the goal criteria', () => {
    const result = analyzeCoverage({
      title: 'Linear regression',
      relevantSections: ['History', 'Etymology'],
      criteriaTerms: ['neural', 'backpropagation'],
    });
    expect(result.status).toBe('thin');
  });

  it('reports "sufficient" with multiple sections that touch the criteria', () => {
    const result = analyzeCoverage({
      title: 'Linear regression',
      relevantSections: ['Model', 'Estimation', 'Regression diagnostics'],
      criteriaTerms: ['regression', 'model'],
    });
    expect(result.status).toBe('sufficient');
  });

  it('treats no criteria as automatically satisfied (so sections alone decide)', () => {
    const result = analyzeCoverage({
      title: 'Anything',
      relevantSections: ['A', 'B'],
      criteriaTerms: [],
    });
    expect(result.status).toBe('sufficient');
  });
});
