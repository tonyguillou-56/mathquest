import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { validateDistributiviteLitterale } from '../distributiviteLitterale';
import { validateMotifsEquations } from '../motifsEquations';
import { validatePuissances } from '../puissances';
import { validateSubstitution } from '../substitution';

describe('puissances-calcul-litteral validators', () => {
  it('détecte le piège a^2 -> 2a et a^3 -> 3a sur les puissances et valide la saisie active ²/³', () => {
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

    const writePowOk = validatePuissances(
      {
        subKind: 'ecrire-puissance',
        targetNumber: 64,
        expectedExpr: '8^2',
        expectedLatex: '8^2',
        explanation: '8 × 8 = 64',
      },
      [
        { type: 'char', value: '4' },
        { type: 'char', value: '³' },
      ] satisfies MathToken[],
    );
    expect(writePowOk.isCorrect).toBe(true);

    const writePowNotPower = validatePuissances(
      {
        subKind: 'ecrire-puissance',
        targetNumber: 25,
        expectedExpr: '5^2',
        expectedLatex: '5^2',
        explanation: '5 × 5 = 25',
      },
      '25',
    );
    expect(writePowNotPower.isCorrect).toBe(false);
    expect(writePowNotPower.hint).toContain('puissance');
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

  it('valide développement/factorisation/réduction par équivalence algébrique et les équations simples', () => {
    // Commutativité sur forme développée (15 + 3x === 3x + 15)
    expect(
      validateDistributiviteLitterale(
        {
          subKind: 'developper',
          promptLatex: '3(x + 5)',
          expectedExpr: '3x + 15',
          expectedLatex: '3x + 15',
          explanation: '3 × x + 3 × 5 = 3x + 15',
        },
        '15 + 3x',
      ).isCorrect,
    ).toBe(true);

    // Développement avec carré x(x + 4) -> x² + 4x
    expect(
      validateDistributiviteLitterale(
        {
          subKind: 'developper',
          promptLatex: 'x(x + 4)',
          expectedExpr: 'x^2 + 4x',
          expectedLatex: 'x^2 + 4x',
          allowPowers: true,
          explanation: 'x² + 4x',
        },
        'x² + 4x',
      ).isCorrect,
    ).toBe(true);

    // Expression non développée rejetée avec indice
    const notExpanded = validateDistributiviteLitterale(
      {
        subKind: 'developper',
        promptLatex: '3(x + 5)',
        expectedExpr: '3x + 15',
        expectedLatex: '3x + 15',
        explanation: '3x + 15',
      },
      '3(x + 5)',
    );
    expect(notExpanded.isCorrect).toBe(false);
    expect(notExpanded.hint).toContain('parenthèses');

    // Factorisation commutative acceptée et factorisation partielle guidée
    expect(
      validateDistributiviteLitterale(
        {
          subKind: 'factoriser',
          promptLatex: '4x + 12',
          expectedExpr: '4(x + 3)',
          expectedLatex: '4(x + 3)',
          expectedFactor: 4,
          explanation: '4(x + 3)',
        },
        '(3 + x) × 4',
      ).isCorrect,
    ).toBe(true);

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

    expect(
      validateMotifsEquations(
        {
          subKind: 'motif-formule',
          variable: 'n',
          expectedExpr: '2n + 1',
          expectedLatex: '2n + 1',
          explanation: '2n + 1',
          visual: { kind: 'dot-pattern', steps: [] },
        },
        '1 + 2 × n',
      ).isCorrect,
    ).toBe(true);
  });
});
