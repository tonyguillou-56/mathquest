import { describe, expect, it } from 'vitest';
import { validateProbabilite } from '../probabilites';
import { validateStatistiques } from '../statistiques';

describe('statistiques-probabilites validators', () => {
  it('valide les moyennes et effectifs', () => {
    expect(
      validateStatistiques(
        {
          subKind: 'moyenne-simple',
          askMissing: false,
          values: [10, 14, 12, 16],
          targetMean: 13,
          expectedValue: 13,
          questionText: 'Moyenne ?',
          steps: [],
          summary: '13',
        },
        '13',
      ).isCorrect,
    ).toBe(true);
  });

  it('valide les fractions de probabilité avec astuce si réductible', () => {
    const res = validateProbabilite(
      {
        subKind: 'urne-equiprobabilite',
        promptText: 'Probabilité ?',
        favorable: 4,
        total: 10,
        expectedNum: 2,
        expectedDen: 5,
        steps: [],
        summary: '2/5',
      },
      '4/10',
    );
    expect(res.isCorrect).toBe(true);
    expect(res.hint).toContain('simplifier');

    const bad = validateProbabilite(
      {
        subKind: 'urne-equiprobabilite',
        promptText: 'Probabilité ?',
        favorable: 4,
        total: 10,
        expectedNum: 2,
        expectedDen: 5,
        steps: [{ badge: '?', title: 'Issues', description: '4 sur 10' }],
        summary: '2/5',
      },
      '3/10',
    );
    expect(bad.isCorrect).toBe(false);
    expect(bad.decomposition?.steps).toHaveLength(1);
  });
});
