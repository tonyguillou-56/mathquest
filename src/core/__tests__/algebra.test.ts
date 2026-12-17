import { describe, expect, it } from 'vitest';
import {
  areAlgebraExpressionsEquivalent,
  parseAlgebraExpression,
  tokensToAlgebraString,
  validateAlgebraAnswer,
} from '../algebra';
import { type MathToken, tokensToLatex } from '../mathTokens';

describe('algebra equivalence & parser', () => {
  it('convertit les MathToken algébriques (x, n, ², ³, fractions) en chaîne et LaTeX valides', () => {
    const tokens: MathToken[] = [
      { type: 'char', value: '2' },
      { type: 'char', value: 'x' },
      { type: 'char', value: '²' },
      { type: 'char', value: '+' },
      { type: 'char', value: '3' },
      { type: 'char', value: 'n' },
    ];
    expect(tokensToLatex(tokens)).toBe('2x^{2}+3n');
    expect(tokensToAlgebraString(tokens)).toEqual({ ok: true, value: '2x^2+3n' });

    // Exposant isolé en début de saisie -> pas d'erreur KaTeX
    expect(tokensToLatex([{ type: 'char', value: '²' }])).toBe('{}^2');
  });

  it('gère la multiplication implicite, la commutativité et la précédence des puissances', () => {
    const a = parseAlgebraExpression('3x + 6');
    const b = parseAlgebraExpression('6 + 3 × x');
    const c = parseAlgebraExpression('3(x + 2)');
    expect(a.ok && b.ok && c.ok).toBe(true);
    expect(areAlgebraExpressionsEquivalent(a.ast!, b.ast!)).toBe(true);
    expect(areAlgebraExpressionsEquivalent(a.ast!, c.ast!)).toBe(true);

    // 2x² == 2 * (x^2) != (2x)² == 4x²
    const p1 = parseAlgebraExpression('2x²');
    const p2 = parseAlgebraExpression('2 * x^2');
    const p3 = parseAlgebraExpression('(2x)^2');
    expect(areAlgebraExpressionsEquivalent(p1.ast!, p2.ast!)).toBe(true);
    expect(areAlgebraExpressionsEquivalent(p1.ast!, p3.ast!)).toBe(false);
  });

  it('contrôle la forme attendue (expanded, factored, power, any) avec retours guidés', () => {
    // Forme développée & réduite
    expect(
      validateAlgebraAnswer({
        userAnswer: '15 + 3x',
        expectedExpr: '3x + 15',
        allowedVariables: ['x'],
        requiredForm: 'expanded',
      }).isCorrect,
    ).toBe(true);

    const unexpanded = validateAlgebraAnswer({
      userAnswer: '3(x + 5)',
      expectedExpr: '3x + 15',
      allowedVariables: ['x'],
      requiredForm: 'expanded',
    });
    expect(unexpanded.isCorrect).toBe(false);
    expect(unexpanded.formIssue).toBe('unexpanded');

    const uncombined = validateAlgebraAnswer({
      userAnswer: '2x + 3x + 15',
      expectedExpr: '5x + 15',
      allowedVariables: ['x'],
      requiredForm: 'expanded',
    });
    expect(uncombined.isCorrect).toBe(false);
    expect(uncombined.formIssue).toBe('uncombined');

    // Forme factorisée (y compris facteur partiel)
    expect(
      validateAlgebraAnswer({
        userAnswer: '(x + 3) × 4',
        expectedExpr: '4(x + 3)',
        allowedVariables: ['x'],
        requiredForm: 'factored',
        expectedFactor: 4,
      }).isCorrect,
    ).toBe(true);

    const partial = validateAlgebraAnswer({
      userAnswer: '2(2x + 6)',
      expectedExpr: '4(x + 3)',
      allowedVariables: ['x'],
      requiredForm: 'factored',
      expectedFactor: 4,
    });
    expect(partial.isCorrect).toBe(false);
    expect(partial.formIssue).toBe('partial-factor');

    // Forme puissance
    expect(
      validateAlgebraAnswer({
        userAnswer: '5²',
        expectedExpr: '5^2',
        allowedVariables: [],
        requiredForm: 'power',
      }).isCorrect,
    ).toBe(true);
    expect(
      validateAlgebraAnswer({
        userAnswer: '4³',
        expectedExpr: '8^2',
        allowedVariables: [],
        requiredForm: 'power',
      }).isCorrect,
    ).toBe(true);
    const plainValue = validateAlgebraAnswer({
      userAnswer: '25',
      expectedExpr: '5^2',
      allowedVariables: [],
      requiredForm: 'power',
    });
    expect(plainValue.isCorrect).toBe(false);
    expect(plainValue.formIssue).toBe('not-power');
  });

  it('rejette proprement les variables non autorisées et les syntaxes invalides', () => {
    const wrongVar = validateAlgebraAnswer({
      userAnswer: '2n + 1',
      expectedExpr: '2x + 1',
      allowedVariables: ['x'],
    });
    expect(wrongVar.ok).toBe(false);
    expect(wrongVar.parseError).toContain('x');

    const empty = validateAlgebraAnswer({
      userAnswer: [],
      expectedExpr: '2x',
      allowedVariables: ['x'],
    });
    expect(empty.ok).toBe(false);

    const unclosed = validateAlgebraAnswer({
      userAnswer: '3(x + 2',
      expectedExpr: '3x + 6',
      allowedVariables: ['x'],
    });
    expect(unclosed.ok).toBe(false);
  });
});
