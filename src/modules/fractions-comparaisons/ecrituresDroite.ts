import type {
  ChoiceOption,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import {
  type Fraction,
  areEqual,
  fractionToRawLatex,
  gcd,
  isIrreducible,
  parseUserFraction,
  simplify,
} from './rational';

export type EcrituresDroitePayload =
  | {
      kind: 'entier-plus-fraction';
      frac: Fraction;
      whole: number;
      rem: number;
      choices: ChoiceOption[];
      correctChoiceId: string;
    }
  | {
      kind: 'ecritures-multiples';
      promptLatex: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    }
  | {
      kind: 'nombre-quotient';
      multiplier: number;
      product: number;
      expected: Fraction;
    }
  | {
      kind: 'droite-fraction';
      visual: ExerciseVisual;
      markerLabel: string;
      subdivisions: number;
      numeratorSteps: number;
      expected: Fraction;
      rawExpected: Fraction;
    };

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function generateEcrituresDroite(difficulty: Difficulty): EcrituresDroitePayload {
  const roll = Math.random();

  if (roll < 0.25) {
    // entier-plus-fraction : ex 17/5 = 3 + 2/5
    const den = difficulty === 1 ? pick([2, 3, 4, 5]) : pick([3, 4, 5, 6, 7, 8]);
    let rem = randInt(1, den - 1);
    while (gcd(rem, den) !== 1 && den > 2) {
      rem = randInt(1, den - 1);
    }
    const whole = randInt(1, difficulty === 1 ? 3 : 5);
    const num = whole * den + rem;
    const altRem = den - rem === rem ? rem + 1 : den - rem;

    const correctLatex = `${whole} + \\frac{${rem}}{${den}}`;
    const decoySet = new Set<string>([
      `${whole + 1} + \\frac{${rem}}{${den}}`,
      `${whole} + \\frac{${altRem}}{${den}}`,
      `${rem} + \\frac{${whole}}{${den}}`,
    ]);
    const decoys = Array.from(decoySet)
      .filter((d) => d !== correctLatex)
      .slice(0, 3);
    while (decoys.length < 3) {
      decoys.push(`${whole + 2} + \\frac{${rem}}{${den}}`);
    }

    const choices = shuffle<ChoiceOption>([
      { id: 'epf-ok', content: { kind: 'latex', value: correctLatex } },
      ...decoys.map((ltx, i) => ({
        id: `epf-d-${i}`,
        content: { kind: 'latex' as const, value: ltx },
      })),
    ]);

    return {
      kind: 'entier-plus-fraction',
      frac: { num, den },
      whole,
      rem,
      choices,
      correctChoiceId: 'epf-ok',
    };
  }

  if (roll < 0.5) {
    // ecritures-multiples
    const bank: Array<{
      promptLatex: string;
      okLatex: string;
      decoys: [string, string, string];
      exp: string;
    }> = [
      {
        promptLatex: '\\frac{1}{2}',
        okLatex: '50\\,\\%',
        decoys: ['20\\,\\%', '25\\,\\%', '5\\,\\%'],
        exp: '1/2 = 0,5 = 50/100 = 50 %.',
      },
      {
        promptLatex: '\\frac{1}{4}',
        okLatex: '0{,}25',
        decoys: ['0{,}4', '0{,}14', '2{,}5'],
        exp: '1 ÷ 4 = 0,25 = 25 %.',
      },
      {
        promptLatex: '\\frac{3}{4}',
        okLatex: '75\\,\\%',
        decoys: ['34\\,\\%', '60\\,\\%', '0{,}75\\,\\%'],
        exp: '3/4 = 0,75 = 75/100 = 75 %.',
      },
      {
        promptLatex: '0{,}2',
        okLatex: '\\frac{1}{5}',
        decoys: ['\\frac{1}{2}', '\\frac{2}{5}', '\\frac{1}{20}'],
        exp: '0,2 = 2/10 = 1/5.',
      },
      {
        promptLatex: '\\frac{3}{2}',
        okLatex: '1{,}5',
        decoys: ['0{,}32', '1{,}2', '3{,}2'],
        exp: '3/2 = 1 + 1/2 = 1,5.',
      },
      {
        promptLatex: '1{,}2',
        okLatex: '\\frac{6}{5}',
        decoys: ['\\frac{1}{2}', '\\frac{5}{6}', '\\frac{12}{100}'],
        exp: '1,2 = 12/10 = 6/5 = 120 %.',
      },
      {
        promptLatex: '\\frac{2}{5}',
        okLatex: '40\\,\\%',
        decoys: ['25\\,\\%', '20\\,\\%', '4\\,\\%'],
        exp: '2/5 = 4/10 = 40/100 = 40 %.',
      },
    ];
    const item = pick(bank);
    return {
      kind: 'ecritures-multiples',
      promptLatex: item.promptLatex,
      correctChoiceId: 'em-ok',
      explanation: item.exp,
      choices: shuffle<ChoiceOption>([
        { id: 'em-ok', content: { kind: 'latex', value: item.okLatex } },
        ...item.decoys.map((ltx, i) => ({
          id: `em-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  if (roll < 0.72) {
    // nombre-quotient : a × ? = b -> b/a
    let a = randInt(2, difficulty === 1 ? 6 : 9);
    let b = randInt(2, difficulty === 1 ? 11 : 15);
    while (b % a === 0 || gcd(a, b) !== 1) {
      a = randInt(2, 9);
      b = randInt(2, 15);
    }
    return {
      kind: 'nombre-quotient',
      multiplier: a,
      product: b,
      expected: { num: b, den: a },
    };
  }

  // droite-fraction
  const subdivisions =
    difficulty === 1
      ? pick([2, 3])
      : difficulty === 2
        ? pick([3, 4, 5])
        : pick([4, 5, 10]);
  const max = subdivisions === 10 ? 2 : difficulty === 1 ? 3 : 2;
  let k = randInt(1, max * subdivisions - 1);
  while (k % subdivisions === 0) {
    k = randInt(1, max * subdivisions - 1);
  }
  const markerLabel = pick(['A', 'B', 'M', 'P']);
  const rawExpected: Fraction = { num: k, den: subdivisions };

  return {
    kind: 'droite-fraction',
    markerLabel,
    subdivisions,
    numeratorSteps: k,
    rawExpected,
    expected: simplify(rawExpected),
    visual: {
      kind: 'number-line',
      min: 0,
      max,
      subdivisions,
      markerValue: k / subdivisions,
      markerLabel,
    },
  };
}

export function validateEcrituresDroite(
  payload: EcrituresDroitePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.kind === 'entier-plus-fraction') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;
    const explanation = `Dans ${payload.frac.num}, il y a ${payload.whole} fois ${payload.frac.den} (${payload.whole * payload.frac.den}) et il reste ${payload.rem}.`;

    if (selectedId === payload.correctChoiceId) {
      return {
        isCorrect: true,
        feedback: `Bravo ! ${explanation}`,
        expectedDisplay: expected.content,
        userDisplay: selected?.content ?? expected.content,
      };
    }

    return {
      isCorrect: false,
      feedback: `Pas celle-ci ! ${explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: explanation,
        steps: [
          {
            badge: '÷',
            title: 'Effectuer la division euclidienne',
            description: `${payload.frac.num} = ${payload.frac.den} × ${payload.whole} + ${payload.rem}.`,
            mathLatex: `${fractionToRawLatex(payload.frac)} = ${payload.whole} + \\frac{${payload.rem}}{${payload.frac.den}}`,
          },
        ],
      },
    };
  }

  if (payload.kind === 'ecritures-multiples') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;

    if (selectedId === payload.correctChoiceId) {
      return {
        isCorrect: true,
        feedback: `Exact ! ${payload.explanation}`,
        expectedDisplay: expected.content,
        userDisplay: selected?.content ?? expected.content,
      };
    }

    return {
      isCorrect: false,
      feedback: `Ce n’est pas équivalent ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: '=',
            title: 'Passer d’une écriture à une autre',
            description: payload.explanation,
            mathLatex: `${payload.promptLatex} = ${expected.content.value}`,
          },
        ],
      },
    };
  }

  if (payload.kind === 'nombre-quotient') {
    const expectedLatex = fractionToRawLatex(payload.expected);
    const decomp = {
      summary: `Par définition du quotient, ${payload.expected.num}/${payload.expected.den} est le nombre qui, multiplié par ${payload.multiplier}, donne ${payload.product}.`,
      steps: [
        {
          badge: 'a/b',
          title: 'Définition de la fraction quotient',
          description: `Pour trouver le nombre manquant dans ${payload.multiplier} × ? = ${payload.product}, on écrit la fraction ${payload.product}/${payload.multiplier}.`,
          mathLatex: `${payload.multiplier} \\times ${expectedLatex} = ${payload.product}`,
        },
      ],
    };

    const parsed = parseUserFraction(userAnswer);
    if (!parsed.ok || !parsed.fraction) {
      return {
        isCorrect: false,
        feedback: parsed.error ?? 'Réponse invalide.',
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'text', value: parsed.displayText },
        decomposition: decomp,
      };
    }

    const userLatex = parsed.displayLatex ?? fractionToRawLatex(parsed.fraction);
    if (areEqual(parsed.fraction, payload.expected)) {
      return {
        isCorrect: true,
        feedback: `Bravo ! ${payload.multiplier} × ${payload.product}/${payload.multiplier} = ${payload.product}.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: userLatex },
      };
    }

    return {
      isCorrect: false,
      feedback:
        parsed.fraction.num === payload.expected.den && parsed.fraction.den === payload.expected.num
          ? 'Attention, tu as inversé numérateur et dénominateur !'
          : `Ce n’est pas la bonne fraction. Le nombre cherché est le quotient de ${payload.product} par ${payload.multiplier}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: userLatex },
      decomposition: decomp,
    };
  }

  // droite-fraction
  const expectedLatex = fractionToRawLatex(payload.expected);
  const decomp = {
    summary: `Chaque unité est partagée en ${payload.subdivisions} parts égales et le point ${payload.markerLabel} est à ${payload.numeratorSteps} graduations de 0.`,
    steps: [
      {
        badge: '1/d',
        title: 'Trouver le dénominateur (partage de l’unité)',
        description: `Entre 0 et 1, l’unité est découpée en ${payload.subdivisions} intervalles égaux : on compte en ${payload.subdivisions}ᵉs.`,
        mathLatex: `\\text{1 graduation} = \\frac{1}{${payload.subdivisions}}`,
      },
      {
        badge: '✓',
        title: 'Compter les graduations depuis 0',
        description: `Le point ${payload.markerLabel} est sur la ${payload.numeratorSteps}ᵉ graduation.`,
        mathLatex:
          payload.rawExpected.den !== payload.expected.den
            ? `${fractionToRawLatex(payload.rawExpected)} = ${expectedLatex}`
            : expectedLatex,
      },
    ],
  };

  const parsed = parseUserFraction(userAnswer);
  if (!parsed.ok || !parsed.fraction) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition: decomp,
    };
  }

  const userLatex = parsed.displayLatex ?? fractionToRawLatex(parsed.fraction);
  if (areEqual(parsed.fraction, payload.expected)) {
    const hint = !isIrreducible(parsed.fraction)
      ? `Bien joué ! Note qu’on peut simplifier cette fraction en ${payload.expected.num}/${payload.expected.den}.`
      : undefined;
    return {
      isCorrect: true,
      feedback: `Bravo ! Le point ${payload.markerLabel} a bien pour abscisse ${parsed.fraction.num}/${parsed.fraction.den}.`,
      ...(hint ? { hint } : {}),
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: userLatex },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas cette fraction. Compte d’abord en combien de parts égales est découpée 1 unité.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: userLatex },
    decomposition: decomp,
  };
}
