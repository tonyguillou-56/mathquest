import { describe, expect, it } from 'vitest';
import { validateDistributiviteLitterale } from '../distributiviteLitterale';
import { validateMotifsEquations } from '../motifsEquations';
import { validatePuissances } from '../puissances';
import { validateSubstitution } from '../substitution';

describe('puissances-calcul-litteral validators', () => {
  it('détecte le piège a^2 -> 2a et a^3 -> 3a sur les puissances', () => {
    const res = validatePuissances(
      {
        subKind: 'flash-carre-cube',
        base: 7,
        exp: 2,
        expectedValue: 49,
        promptLatex: '7^{2}',
      },
      '14',
    );
    expect(res.isCorrect).toBe(false);
    expect(res.feedback).toContain('n’est PAS');
    expect(res.decomposition?.steps).toHaveLength(1);
  });

  it('valide la substitution et détecte le piège de concaténation', () => {
    const resTrap = validateSubstitution(
      {
        subKind: 'substituer',
        exprLatex: '3x + 2',
        substitutedLatex: '3 \\times 4 + 2',
        xValue: 4,
        expectedValue: 14,
        concatTrap: 36,
        steps: [],
      },
      '36',
    );
    expect(resTrap.isCorrect).toBe(false);
    expect(resTrap.feedback).toContain('signe × caché');

    const resTrue = validateSubstitution(
      {
        subKind: 'tester-egalite',
        leftLatex: '2x + 3',
        rightLatex: 'x + 7',
        xValue: 4,
        leftResult: 11,
        rightResult: 11,
        isTrue: true,
        choices: [
          { id: 'true', content: { kind: 'text', value: 'Vraie' } },
          { id: 'false', content: { kind: 'text', value: 'Fausse' } },
        ],
      },
      'true',
    );
    expect(resTrue.isCorrect).toBe(true);
  });

  it('valide le développement/factorisation/réduction et les équations simples', () => {
    const dist = validateDistributiviteLitterale(
      {
        subKind: 'developper',
        promptLatex: '3(x + 5)',
        choices: [
          { id: 'ok', content: { kind: 'latex', value: '3x + 15' } },
          { id: 'ko', content: { kind: 'latex', value: '3x + 5' } },
        ],
        correctChoiceId: 'ok',
        explanation: '3 × x + 3 × 5 = 3x + 15',
      },
      'ok',
    );
    expect(dist.isCorrect).toBe(true);

    const eq = validateMotifsEquations(
      {
        subKind: 'equation-simple',
        equationLatex: '4x = 18',
        kind: 'mul',
        b: 4,
        c: 18,
        expectedValue: 4.5,
      },
      '4,5',
    );
    expect(eq.isCorrect).toBe(true);
  });
});
