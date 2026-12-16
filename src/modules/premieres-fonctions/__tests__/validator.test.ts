import { describe, expect, it } from 'vitest';
import { validateEnFonction } from '../enFonctionDe';
import { validateGraphique } from '../graphiques';

describe('premieres-fonctions validators', () => {
  it('valide les tableaux de valeurs et formules', () => {
    const res = validateEnFonction(
      {
        subKind: 'tableau-valeurs',
        formulaLatex: 'y = 2x + 3',
        xTarget: 5,
        expectedValue: 13,
        visual: { kind: 'data-table', rows: [] },
        steps: [],
        summary: '13',
      },
      '13',
    );
    expect(res.isCorrect).toBe(true);
  });

  it('détecte l’inversion (y ; x) lors du placement dans un repère', () => {
    const payload = {
      subKind: 'placer-point' as const,
      pointLabel: 'A',
      targetX: 2,
      targetY: 5,
      gridConfig: { xMin: 0, xMax: 6, yMin: 0, yMax: 6, pointLabel: 'A' },
    };

    expect(validateGraphique(payload, { x: 2, y: 5 }).isCorrect).toBe(true);
    const swapped = validateGraphique(payload, { x: 5, y: 2 });
    expect(swapped.isCorrect).toBe(false);
    expect(swapped.feedback).toContain('inversé x et y');
  });
});
