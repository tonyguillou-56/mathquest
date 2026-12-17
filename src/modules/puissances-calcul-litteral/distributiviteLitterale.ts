import { validateAlgebraAnswer } from '../../core/algebra';
import type { Difficulty, ValidationResult } from '../../core/types';
import { pick, randInt } from './helpers';

export interface DistributiviteLitteralePayload {
  subKind: 'developper' | 'factoriser' | 'reduire';
  promptLatex: string;
  expectedExpr: string;
  expectedLatex: string;
  expectedFactor?: number;
  allowPowers?: boolean;
  explanation: string;
}

export function generateDistributiviteLitterale(
  difficulty: Difficulty,
): DistributiviteLitteralePayload {
  const mode = pick(['developper', 'factoriser', 'reduire'] as const);

  if (mode === 'developper') {
    const k = randInt(2, 7);
    const b = randInt(2, 9);
    const sign: '+' | '-' = Math.random() < 0.5 ? '+' : '-';

    if (difficulty <= 2) {
      const promptLatex = `${k}(x ${sign} ${b})`;
      const expectedExpr = `${k}x ${sign} ${k * b}`;
      return {
        subKind: 'developper',
        promptLatex,
        expectedExpr,
        expectedLatex: expectedExpr,
        explanation: `On multiplie ${k} par x (ce qui donne ${k}x) ET ${k} par ${b} (ce qui donne ${k * b}), en gardant le signe « ${sign} ».`,
      };
    }

    // Niveau 3 : soit x(x ± b) avec carré actif, soit k(ax ± b)
    if (Math.random() < 0.45) {
      const promptLatex = `x(x ${sign} ${b})`;
      const expectedExpr = `x^2 ${sign} ${b}x`;
      return {
        subKind: 'developper',
        promptLatex,
        expectedExpr,
        expectedLatex: expectedExpr,
        allowPowers: true,
        explanation: `On distribue x sur x (x × x = x²) et sur ${b} (x × ${b} = ${b}x), soit x² ${sign} ${b}x.`,
      };
    }

    const a = randInt(2, 4);
    const promptLatex = `${k}(${a}x ${sign} ${b})`;
    const expectedExpr = `${k * a}x ${sign} ${k * b}`;
    return {
      subKind: 'developper',
      promptLatex,
      expectedExpr,
      expectedLatex: expectedExpr,
      explanation: `On distribue ${k} sur ${a}x (${k} × ${a}x = ${k * a}x) et sur ${b} (${k} × ${b} = ${k * b}).`,
    };
  }

  if (mode === 'factoriser') {
    const k = randInt(2, 7);
    const b = randInt(2, 8);
    const sign: '+' | '-' = Math.random() < 0.5 ? '+' : '-';

    if (difficulty <= 2) {
      const promptLatex = `${k}x ${sign} ${k * b}`;
      const expectedExpr = `${k}(x ${sign} ${b})`;
      return {
        subKind: 'factoriser',
        promptLatex,
        expectedExpr,
        expectedLatex: expectedExpr,
        expectedFactor: k,
        explanation: `${k}x ${sign} ${k * b} = ${k} × x ${sign} ${k} × ${b} = ${k}(x ${sign} ${b}).`,
      };
    }

    // Niveau 3 : facteur commun k avec a premier par rapport à b ou b=1 pour éviter facteur ambigu plus grand
    const a = pick([2, 3]);
    const bCoprime = a === 2 ? pick([3, 5, 7]) : pick([2, 4, 5, 7]);
    const promptLatex = `${k * a}x ${sign} ${k * bCoprime}`;
    const expectedExpr = `${k}(${a}x ${sign} ${bCoprime})`;
    return {
      subKind: 'factoriser',
      promptLatex,
      expectedExpr,
      expectedLatex: expectedExpr,
      expectedFactor: k,
      explanation: `On repère le plus grand facteur commun ${k} : ${k * a}x = ${k} × ${a}x et ${k * bCoprime} = ${k} × ${bCoprime}.`,
    };
  }

  // reduire : regrouper termes en x et constantes
  const a1 = randInt(2, 6);
  const a2 = randInt(2, 6);
  const b1 = randInt(3, 12);
  const b2 = randInt(1, b1 - 1);
  const signConst: '+' | '-' = difficulty === 1 ? '+' : '-';

  const sumX = a1 + a2;
  const resConst = signConst === '+' ? b1 + b2 : b1 - b2;
  const promptLatex = `${a1}x + ${b1} + ${a2}x ${signConst} ${b2}`;
  const expectedExpr = `${sumX}x + ${resConst}`;

  return {
    subKind: 'reduire',
    promptLatex,
    expectedExpr,
    expectedLatex: expectedExpr,
    explanation: `On regroupe les termes en x ensemble (${a1}x + ${a2}x = ${sumX}x) et les nombres seuls ensemble (${b1} ${signConst} ${b2} = ${resConst}).`,
  };
}

export function validateDistributiviteLitterale(
  payload: DistributiviteLitteralePayload,
  userAnswer: unknown,
): ValidationResult {
  const requiredForm = payload.subKind === 'factoriser' ? 'factored' : 'expanded';
  const check = validateAlgebraAnswer({
    userAnswer,
    expectedExpr: payload.expectedExpr,
    expectedLatex: payload.expectedLatex,
    allowedVariables: ['x'],
    requiredForm,
    expectedFactor: payload.expectedFactor,
  });

  if (check.isCorrect) {
    return {
      isCorrect: true,
      feedback: `Bravo ! ${payload.explanation}`,
      expectedDisplay: { kind: 'latex', value: check.expectedLatex },
      userDisplay: { kind: 'latex', value: check.userLatex },
    };
  }

  return {
    isCorrect: false,
    feedback: check.parseError
      ? check.parseError
      : check.formIssue
        ? 'Ton expression a la bonne valeur, mais pas encore la forme attendue.'
        : `Pas tout à fait ! ${payload.explanation}`,
    ...(check.hint ? { hint: check.hint } : {}),
    expectedDisplay: { kind: 'latex', value: check.expectedLatex },
    userDisplay: { kind: 'latex', value: check.userLatex },
    decomposition: {
      summary: payload.explanation,
      steps: [
        {
          badge: '=',
          title:
            payload.subKind === 'developper'
              ? 'Développer avec k(a ± b)'
              : payload.subKind === 'factoriser'
                ? 'Mettre le facteur commun devant'
                : 'Regrouper les termes de même nature',
          description: payload.explanation,
          mathLatex: `${payload.promptLatex} = ${check.expectedLatex}`,
        },
      ],
    },
  };
}
