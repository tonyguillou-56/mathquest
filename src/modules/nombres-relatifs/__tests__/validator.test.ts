import { describe, expect, it } from 'vitest';
import { validateAddSub } from '../addSub';
import { validateComparerRanger } from '../comparerRanger';
import { validateOpposeAbsolue } from '../opposeAbsolue';
import { validateReperage } from '../reperage';

describe('nombres-relatifs validators', () => {
  it('valide le repérage et détecte les erreurs de signe', () => {
    const readPayload = {
      subKind: 'lire-abscisse' as const,
      min: -4,
      max: 4,
      subdivisions: 2,
      markerLabel: 'A',
      expectedValue: -2.5,
    };
    expect(validateReperage(readPayload, '-2,5').isCorrect).toBe(true);
    const wrongSign = validateReperage(readPayload, '2,5');
    expect(wrongSign.isCorrect).toBe(false);
    expect(wrongSign.feedback).toContain('signe');

    const placePayload = {
      subKind: 'placer-point' as const,
      min: -5,
      max: 5,
      subdivisions: 1,
      pointLabel: 'M',
      expectedValue: -3,
    };
    expect(validateReperage(placePayload, -3).isCorrect).toBe(true);
    expect(validateReperage(placePayload, 3).feedback).toContain('signe');
  });

  it('distingue opposé et valeur absolue', () => {
    expect(
      validateOpposeAbsolue({ subKind: 'oppose', givenValue: -6.5, expectedValue: 6.5 }, '6,5')
        .isCorrect,
    ).toBe(true);

    const absPositiveTrap = validateOpposeAbsolue(
      { subKind: 'valeur-absolue', givenValue: 6, expectedValue: 6 },
      '-6',
    );
    expect(absPositiveTrap.isCorrect).toBe(false);
    expect(absPositiveTrap.feedback).toContain('toujours positive');
  });

  it('diagnostique la comparaison de deux négatifs et valide le tri', () => {
    const cmpPayload = {
      subKind: 'comparer' as const,
      left: -4.2,
      right: -4.5,
      expectedSymbol: '>' as const,
      choices: [
        { id: '<', content: { kind: 'text' as const, value: '<' } },
        { id: '=', content: { kind: 'text' as const, value: '=' } },
        { id: '>', content: { kind: 'text' as const, value: '>' } },
      ],
    };
    expect(validateComparerRanger(cmpPayload, '>').isCorrect).toBe(true);
    const wrong = validateComparerRanger(cmpPayload, '<');
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.feedback).toContain('plus proche de 0');
  });

  it('valide les additions/soustractions de relatifs et détecte les erreurs de signe', () => {
    const payload = {
      subKind: 'calcul' as const,
      exprLatex: '(-3) - (-8)',
      terms: [-3, -8],
      ops: ['-' as const],
      expectedValue: 5,
      steps: [],
      summary: '5',
    };
    expect(validateAddSub(payload, '5').isCorrect).toBe(true);
    const wrongSign = validateAddSub(payload, '-5');
    expect(wrongSign.isCorrect).toBe(false);
    expect(wrongSign.feedback).toContain('signe');
  });
});
