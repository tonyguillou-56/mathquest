import type {
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export type PourcentagePayload =
  | {
      subKind: 'appliquer-pourcentage';
      pct: number;
      total: number;
      expectedValue: number;
      steps: DecompositionStep[];
      summary: string;
    }
  | {
      subKind: 'calculer-pourcentage';
      part: number;
      total: number;
      storyText: string;
      expectedValue: number;
      steps: DecompositionStep[];
      summary: string;
    };

export function generatePourcentage(difficulty: Difficulty): PourcentagePayload {
  const isApply = Math.random() < 0.55;

  if (isApply) {
    const pct =
      difficulty === 1
        ? pick([10, 50, 25])
        : difficulty === 2
          ? pick([1, 10, 20, 25, 50, 75])
          : pick([15, 30, 40, 60, 75, 80]);

    const mult =
      pct === 1 ? 100 : pct === 25 || pct === 75 ? 4 : pct === 10 || pct === 20 || pct === 30 || pct === 40 || pct === 60 || pct === 80 ? 10 : pct === 50 ? 2 : 20;
    const base = difficulty === 1 ? randInt(2, 12) : randInt(3, 18);
    const total = base * mult;
    const expected = Number(((total * pct) / 100).toFixed(2));

    const explanation =
      pct === 50
        ? `50 % d’un nombre, c’est la moitié (${total} ÷ 2 = ${expected}).`
        : pct === 25
          ? `25 % d’un nombre, c’est le quart (${total} ÷ 4 = ${expected}).`
          : pct === 10
            ? `10 % d’un nombre, c’est le dixième (${total} ÷ 10 = ${expected}).`
            : pct === 1
              ? `1 % d’un nombre, c’est le centième (${total} ÷ 100 = ${expected}).`
              : `On calcule (${total} ÷ 100) × ${pct} = ${expected}.`;

    return {
      subKind: 'appliquer-pourcentage',
      pct,
      total,
      expectedValue: expected,
      summary: explanation,
      steps: [
        {
          badge: '%',
          title: `Calculer ${pct} % de ${total}`,
          description: explanation,
          mathLatex: `\\frac{${pct}}{100} \\times ${total} = ${formatLtx(expected)}`,
        },
      ],
    };
  }

  // calculer-pourcentage
  const total = difficulty === 1 ? pick([10, 20, 50, 100]) : pick([20, 25, 40, 50, 80, 200]);
  const pctChoices: number[] = [];
  for (let p = 5; p <= 90; p += 5) {
    if ((total * p) % 100 === 0) pctChoices.push(p);
  }
  const pct = pick(pctChoices);
  const part = (total * pct) / 100;

  const stories = [
    `Lors d’une élection de délégués sur ${total} élèves votants, ${part} élèves ont voté pour Chloé. Quel pourcentage des voix a-t-elle obtenu ?`,
    `Dans un collège, ${part} élèves sur ${total} viennent à vélo. Quel pourcentage cela représente-t-il ?`,
    `Sur ${total} questions d’un quiz, Jodie en a réussi ${part}. Quel est son taux de réussite en pourcentage ?`,
  ];

  return {
    subKind: 'calculer-pourcentage',
    part,
    total,
    storyText: pick(stories),
    expectedValue: pct,
    summary: `${part} sur ${total} équivaut à ${pct} sur 100, soit ${pct} %.`,
    steps: [
      {
        badge: '%',
        title: 'Ramener la proportion sur 100',
        description: `On écrit la proportion ${part}/${total} puis on calcule (${part} ÷ ${total}) × 100.`,
        mathLatex: `\\frac{${part}}{${total}} \\times 100 = ${pct}\\,\\%`,
      },
    ],
  };
}

export function validatePourcentage(
  payload: PourcentagePayload,
  userAnswer: unknown,
): ValidationResult {
  const parsed = parseNumInput(userAnswer);
  const expectedLatex =
    payload.subKind === 'calculer-pourcentage'
      ? `${payload.expectedValue}\\,\\%`
      : formatLtx(payload.expectedValue);

  const decomp = {
    summary: payload.summary,
    steps: payload.steps,
  };

  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition: decomp,
    };
  }

  if (Math.abs(parsed.value - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Bravo ! ${payload.summary}`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: {
        kind: 'latex',
        value:
          payload.subKind === 'calculer-pourcentage'
            ? `${formatLtx(parsed.value)}\\,\\%`
            : formatLtx(parsed.value),
      },
    };
  }

  return {
    isCorrect: false,
    feedback:
      payload.subKind === 'appliquer-pourcentage'
        ? `Ce n’est pas ${formatFr(parsed.value)}. Rappelle-toi : 50 % = ÷2, 25 % = ÷4, 10 % = ÷10.`
        : `Ce n’est pas ${formatFr(parsed.value)} %. Cherche à ramener le total sur 100.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
