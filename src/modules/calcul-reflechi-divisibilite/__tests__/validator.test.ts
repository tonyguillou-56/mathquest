import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { validateDistributivite } from '../distributivite';
import { validateDivisibilite } from '../divisibilite';
import { validateDivisionDecimale } from '../divisionDecimale';
import { validateVraisemblance } from '../vraisemblance';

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

describe('calcul-reflechi-divisibilite validators', () => {
  it('valide le calcul malin par distributivité', () => {
    const resOk = validateDistributivite(
      {
        subKind: 'calcul-malin',
        promptLatex: '17 \\times 102',
        expectedValue: 1734,
        smartBreakdownLatex: '17 \\times (100 + 2) = 1734',
        explanation: '17 × 100 + 17 × 2 = 1734',
        steps: [],
      },
      '1734',
    );
    expect(resOk.isCorrect).toBe(true);

    const resKo = validateDistributivite(
      {
        subKind: 'calcul-malin',
        promptLatex: '17 \\times 102',
        expectedValue: 1734,
        smartBreakdownLatex: '17 \\times (100 + 2) = 1734',
        explanation: '17 × 100 + 17 × 2 = 1734',
        steps: [],
      },
      '1702',
    );
    expect(resKo.isCorrect).toBe(false);
    expect(resKo.decomposition?.summary).toContain('1734');
  });

  it('valide la transformation de quotient et détecte l’oubli sur le numérateur', () => {
    const payload = {
      subKind: 'transformer-quotient' as const,
      numValue: 4.5,
      denValue: 0.15,
      scale: 100 as const,
      scaledNumInt: 450,
      scaledDenInt: 15,
      steps: [],
    };

    expect(validateDivisionDecimale(payload, fracToken('450', '15')).isCorrect).toBe(true);
    // Fraction équivalente acceptée
    expect(validateDivisionDecimale(payload, fracToken('90', '3')).isCorrect).toBe(true);

    // Oubli de multiplier le numérateur autant que le dénominateur : 45/15
    const forgotNum = validateDivisionDecimale(payload, fracToken('45', '15'));
    expect(forgotNum.isCorrect).toBe(false);
    expect(forgotNum.feedback).toContain('numérateur');
  });

  it('valide l’ordre de grandeur et explique les erreurs', () => {
    const payload = {
      subKind: 'ordre-grandeur' as const,
      promptLatex: '49{,}8 \\times 19{,}2',
      choices: [
        { id: 'ok', content: { kind: 'latex' as const, value: '956{,}16' } },
        { id: 't1', content: { kind: 'latex' as const, value: '9561{,}6' } },
      ],
      correctChoiceId: 'ok',
      explanation: '50 × 20 = 1000',
      steps: [],
    };

    expect(validateVraisemblance(payload, 'ok').isCorrect).toBe(true);
    const bad = validateVraisemblance(payload, 't1');
    expect(bad.isCorrect).toBe(false);
    expect(bad.feedback).toContain('ordre de grandeur');
  });

  it('valide le tri de divisibilité (y compris le cas Aucun) et la division euclidienne', () => {
    // 4734 -> divisible par 2, 3, 9 (somme = 18)
    const divPayload = {
      subKind: 'tri-diviseurs' as const,
      targetNumber: 4734,
      expectedDivisors: ['2', '3', '9'],
      digitSum: 18,
      digits: [4, 7, 3, 4],
    };

    expect(validateDivisibilite(divPayload, ['9', '2', '3']).isCorrect).toBe(true);
    const missingNine = validateDivisibilite(divPayload, ['2', '3']);
    expect(missingNine.isCorrect).toBe(false);
    expect(missingNine.feedback).toContain('Il manque : 9');
    expect(missingNine.decomposition?.steps).toHaveLength(2);

    // Cas sans aucun diviseur parmi [2,3,5,9,10] : 1007 (somme=8, finit par 7)
    const nonePayload = {
      subKind: 'tri-diviseurs' as const,
      targetNumber: 1007,
      expectedDivisors: [],
      digitSum: 8,
      digits: [1, 0, 0, 7],
    };
    expect(validateDivisibilite(nonePayload, []).isCorrect).toBe(true);
    expect(validateDivisibilite(nonePayload, ['3']).isCorrect).toBe(false);

    // Division euclidienne : 47 = 5 × 9 + 2, reste demandé
    const euclidPayload = {
      subKind: 'division-euclidienne' as const,
      dividend: 47,
      divisor: 5,
      quotient: 9,
      remainder: 2,
      askFor: 'remainder' as const,
    };
    expect(validateDivisibilite(euclidPayload, '2').isCorrect).toBe(true);
    const badRem = validateDivisibilite(euclidPayload, '7'); // >= 5
    expect(badRem.isCorrect).toBe(false);
    expect(badRem.feedback).toContain('strictement plus petit');
  });
});
