import { describe, expect, it } from 'vitest';
import { validateEchelleVitesse } from '../echellesVitesses';
import { validatePourcentage } from '../pourcentages';
import { validateReconnaitre } from '../reconnaitre';
import { validateTableauProp } from '../tableaux';

describe('proportionnalite-pourcentages validators', () => {
  it('valide la reconnaissance de proportionnalité et explique les contre-exemples', () => {
    const res = validateReconnaitre(
      {
        subKind: 'reconnaitre-graphique',
        promptText: 'Test',
        isProportional: false,
        explanation: 'La droite ne passe pas par (0 ; 0).',
        choices: [
          { id: 'yes', content: { kind: 'text', value: 'Oui' } },
          { id: 'no', content: { kind: 'text', value: 'Non' } },
        ],
      },
      'yes',
    );
    expect(res.isCorrect).toBe(false);
    expect(res.feedback).toContain('(0 ; 0)');
  });

  it('valide tableaux, pourcentages et échelles', () => {
    expect(
      validateTableauProp(
        {
          subKind: 'tableau-manquant',
          storyText: 'Test',
          visual: { kind: 'data-table', rows: [] },
          expectedValue: 300,
          steps: [],
          summary: '300',
        },
        '300',
      ).isCorrect,
    ).toBe(true);

    expect(
      validatePourcentage(
        {
          subKind: 'appliquer-pourcentage',
          pct: 25,
          total: 80,
          expectedValue: 20,
          steps: [],
          summary: '20',
        },
        '20',
      ).isCorrect,
    ).toBe(true);

    expect(
      validateEchelleVitesse(
        {
          subKind: 'echelle',
          promptText: 'Test',
          unitLabel: 'm',
          expectedValue: 12.5,
          steps: [],
          summary: '12,5 m',
        },
        '12,5',
      ).isCorrect,
    ).toBe(true);
  });
});
