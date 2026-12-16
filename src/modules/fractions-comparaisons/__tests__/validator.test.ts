import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { validateEcrituresDroite } from '../ecrituresDroite';
import type { FractionsPayload } from '../generator';
import { fractionsComparaisonsModule } from '../index';
import { validateFractionsAnswer } from '../validator';

function fracToken(num: string, den: string): MathToken[] {
  return [
    {
      type: 'fraction',
      id: 'f1',
      num: num.split('').map((v) => ({ type: 'char', value: v })),
      den: den.split('').map((v) => ({ type: 'char', value: v })),
    },
  ];
}

describe('fractions-comparaisons validator', () => {
  it('valide et diagnostique la simplification', () => {
    const payload: FractionsPayload = {
      kind: 'simplifier',
      initial: { num: 12, den: 18 },
      expected: { num: 2, den: 3 },
    };

    expect(validateFractionsAnswer(payload, fracToken('2', '3')).isCorrect).toBe(true);

    // Égale mais non irréductible
    const notMax = validateFractionsAnswer(payload, fracToken('4', '6'));
    expect(notMax.isCorrect).toBe(false);
    expect(notMax.feedback).toContain('irréductible');
    expect(notMax.decomposition?.steps.length).toBeGreaterThanOrEqual(2);

    // Inversion
    const inverted = validateFractionsAnswer(payload, fracToken('3', '2'));
    expect(inverted.isCorrect).toBe(false);
    expect(inverted.feedback).toContain('inversé');

    // Piège soustractif : 12-4 / 18-4 = 8/14
    const subTrap = validateFractionsAnswer(payload, fracToken('8', '14'));
    expect(subTrap.isCorrect).toBe(false);
    expect(subTrap.feedback).toContain('DIVISER');
  });

  it('valide et diagnostique la comparaison (y compris piège du même numérateur)', () => {
    const ex = fractionsComparaisonsModule.generateExercise(1, { mode: 'comparer' });
    const payload = ex.payload as Extract<FractionsPayload, { kind: 'comparer' }>;
    expect(fractionsComparaisonsModule.validateAnswer(ex, payload.expectedSymbol).isCorrect).toBe(
      true,
    );

    const sameNumPayload: FractionsPayload = {
      kind: 'comparer',
      left: { num: 3, den: 4 },
      right: { num: 3, den: 7 },
      expectedSymbol: '>',
      choices: payload.choices,
    };
    const wrong = validateFractionsAnswer(sameNumPayload, '<');
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.feedback).toContain('même numérateur');
    expect(wrong.decomposition?.steps.length).toBeGreaterThanOrEqual(1);
  });

  it('valide les opérations et détecte l’addition des dénominateurs', () => {
    const payload: FractionsPayload = {
      kind: 'operations',
      left: { num: 1, den: 2 },
      right: { num: 1, den: 3 },
      op: '+',
      expected: { num: 5, den: 6 },
    };

    expect(validateFractionsAnswer(payload, fracToken('5', '6')).isCorrect).toBe(true);

    const denTrap = validateFractionsAnswer(payload, fracToken('2', '5'));
    expect(denTrap.isCorrect).toBe(false);
    expect(denTrap.feedback).toContain('dénominateurs');
    expect(denTrap.decomposition?.steps.length).toBeGreaterThanOrEqual(2);

    // Résultat entier accepté avec astuce si écrit /1
    const intPayload: FractionsPayload = {
      kind: 'operations',
      left: { num: 1, den: 4 },
      right: { num: 3, den: 4 },
      op: '+',
      expected: { num: 1, den: 1 },
    };
    expect(validateFractionsAnswer(intPayload, '1').isCorrect).toBe(true);
    const asFrac = validateFractionsAnswer(intPayload, fracToken('1', '1'));
    expect(asFrac.isCorrect).toBe(true);
    expect(asFrac.hint).toBeDefined();
  });

  it('valide les égalités manquantes et détecte le piège additif', () => {
    const payload: FractionsPayload = {
      kind: 'egalite-manquante',
      left: { num: 3, den: 4 },
      rightNum: null,
      rightDen: 12,
      expectedValue: 9,
    };

    expect(validateFractionsAnswer(payload, '9').isCorrect).toBe(true);

    // 3 + (12 - 4) = 11
    const addTrap = validateFractionsAnswer(payload, '11');
    expect(addTrap.isCorrect).toBe(false);
    expect(addTrap.feedback).toContain('MULTIPLIE');
  });

  it('valide les fractions d’une quantité', () => {
    const payload: FractionsPayload = {
      kind: 'fraction-quantite',
      frac: { num: 3, den: 4 },
      quantity: 28,
      expectedValue: 21,
    };

    expect(validateFractionsAnswer(payload, '21').isCorrect).toBe(true);
    const wrong = validateFractionsAnswer(payload, '15');
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.decomposition?.steps).toHaveLength(2);
  });

  it('valide les écritures fractionnaires et la droite graduée', () => {
    const qRes = validateEcrituresDroite(
      {
        kind: 'nombre-quotient',
        multiplier: 3,
        product: 7,
        expected: { num: 7, den: 3 },
      },
      fracToken('7', '3'),
    );
    expect(qRes.isCorrect).toBe(true);

    const lineRes = validateEcrituresDroite(
      {
        kind: 'droite-fraction',
        markerLabel: 'A',
        subdivisions: 4,
        numeratorSteps: 2,
        rawExpected: { num: 2, den: 4 },
        expected: { num: 1, den: 2 },
        visual: {
          kind: 'number-line',
          min: 0,
          max: 2,
          subdivisions: 4,
          markerValue: 0.5,
          markerLabel: 'A',
        },
      },
      fracToken('2', '4'),
    );
    expect(lineRes.isCorrect).toBe(true);
    expect(lineRes.hint).toContain('simplifier');
  });
});
