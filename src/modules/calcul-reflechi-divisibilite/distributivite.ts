import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumericInput, pick, randInt, shuffle } from './helpers';

export type DistributivitePayload =
  | {
      subKind: 'distributivite-choix';
      promptLatex: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
      steps: DecompositionStep[];
    }
  | {
      subKind: 'calcul-malin';
      promptLatex: string;
      expectedValue: number;
      smartBreakdownLatex: string;
      explanation: string;
      steps: DecompositionStep[];
    };

export function generateDistributivite(difficulty: Difficulty): DistributivitePayload {
  const useCalculMalin = Math.random() < 0.5;

  if (!useCalculMalin) {
    if (difficulty === 1) {
      const k = randInt(3, 9);
      const a = randInt(4, 12);
      const b = randInt(2, Math.max(3, a - 1));
      const sign: '+' | '-' = Math.random() < 0.5 ? '+' : '-';
      const oppSign = sign === '+' ? '-' : '+';

      const promptLatex = `${k} \\times (${a} ${sign} ${b})`;
      const correctLatex = `${k} \\times ${a} ${sign} ${k} \\times ${b}`;
      const decoys = [
        `${k} \\times ${a} ${sign} ${b}`,
        `${k} \\times ${a} ${oppSign} ${k} \\times ${b}`,
        `${k} + ${a} ${sign} ${k} + ${b}`,
      ];
      const choices = shuffle<ChoiceOption>([
        { id: 'c-ok', content: { kind: 'latex', value: correctLatex } },
        ...decoys.map((ltx, i) => ({
          id: `c-err-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]);

      return {
        subKind: 'distributivite-choix',
        promptLatex,
        choices,
        correctChoiceId: 'c-ok',
        explanation: `On distribue le facteur ${k} sur chacun des deux nombres dans la parenthèse.`,
        steps: [
          {
            badge: '×',
            title: 'Appliquer la distributivité simple',
            description: `On multiplie ${k} par ${a}, puis ${k} par ${b}, en conservant le signe "${sign}".`,
            mathLatex: `${promptLatex} = ${correctLatex}`,
          },
        ],
      };
    }

    if (difficulty === 2) {
      const k = randInt(11, 24);
      const delta = pick([1, 2, 3]);
      const isPlus = Math.random() < 0.5;
      const target = isPlus ? 100 + delta : 100 - delta;
      const sign = isPlus ? '+' : '-';
      const oppSign = isPlus ? '-' : '+';

      const promptLatex = `${k} \\times ${target}`;
      const correctLatex = `${k} \\times 100 ${sign} ${k} \\times ${delta}`;
      const decoys = [
        `${k} \\times 100 ${sign} ${delta}`,
        `${k} \\times 100 ${oppSign} ${k} \\times ${delta}`,
        `${k} \\times 10 ${sign} ${k} \\times ${delta}`,
      ];
      const choices = shuffle<ChoiceOption>([
        { id: 'c-ok', content: { kind: 'latex', value: correctLatex } },
        ...decoys.map((ltx, i) => ({
          id: `c-err-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]);

      return {
        subKind: 'distributivite-choix',
        promptLatex,
        choices,
        correctChoiceId: 'c-ok',
        explanation: `On décompose ${target} autour de 100 (${target} = 100 ${sign} ${delta}) puis on distribue ${k}.`,
        steps: [
          {
            badge: '=',
            title: 'Décomposer autour de 100',
            description: `On écrit ${target} sous la forme 100 ${sign} ${delta}.`,
            mathLatex: `${k} \\times (100 ${sign} ${delta}) = ${correctLatex}`,
          },
        ],
      };
    }

    // Niveau 3 : factorisation maligne avec décimaux complémentaires
    const k = randInt(12, 35);
    const tenths = randInt(1, 9);
    const baseInt = randInt(2, 7);
    const a = Number((baseInt + tenths / 10).toFixed(1));
    const b = Number((10 - a).toFixed(1));
    const promptLatex = `${k} \\times ${formatLtx(a)} + ${k} \\times ${formatLtx(b)}`;
    const correctLatex = `${k} \\times (${formatLtx(a)} + ${formatLtx(b)})`;
    const decoys = [
      `${k} \\times ${formatLtx(a)} \\times ${formatLtx(b)}`,
      `(${k} + ${k}) \\times (${formatLtx(a)} + ${formatLtx(b)})`,
      `${k} + (${formatLtx(a)} \\times ${formatLtx(b)})`,
    ];
    const choices = shuffle<ChoiceOption>([
      { id: 'c-ok', content: { kind: 'latex', value: correctLatex } },
      ...decoys.map((ltx, i) => ({
        id: `c-err-${i}`,
        content: { kind: 'latex' as const, value: ltx },
      })),
    ]);

    return {
      subKind: 'distributivite-choix',
      promptLatex,
      choices,
      correctChoiceId: 'c-ok',
      explanation: `On repère le facteur commun ${k} et on factorise pour faire apparaître ${formatFr(a)} + ${formatFr(b)} = 10.`,
      steps: [
        {
          badge: '×',
          title: 'Factoriser par le facteur commun',
          description: `${k} multiplie chacun des deux termes : on le met en facteur.`,
          mathLatex: `${promptLatex} = ${correctLatex} = ${k} \\times 10 = ${k * 10}`,
        },
      ],
    };
  }

  // calcul-malin (saisie numérique + chrono bienveillant 10 s)
  if (difficulty === 1) {
    const k = randInt(3, 9);
    const a = randInt(2, 8);
    const b = 10 - a;
    const promptLatex = `${k} \\times ${a} + ${k} \\times ${b}`;
    const expectedValue = k * 10;
    return {
      subKind: 'calcul-malin',
      promptLatex,
      expectedValue,
      smartBreakdownLatex: `${k} \\times (${a} + ${b}) = ${k} \\times 10 = ${expectedValue}`,
      explanation: `En factorisant par ${k}, on obtient ${k} × (${a} + ${b}) = ${k} × 10 = ${expectedValue}.`,
      steps: [
        {
          badge: '×',
          title: 'Factoriser pour faire apparaître 10',
          description: `Les deux termes ont ${k} comme facteur commun.`,
          mathLatex: `${promptLatex} = ${k} \\times (${a} + ${b}) = ${k} \\times 10 = ${expectedValue}`,
        },
      ],
    };
  }

  if (difficulty === 2) {
    const k = randInt(12, 26);
    const delta = pick([1, 2]);
    const isPlus = Math.random() < 0.5;
    const factor = isPlus ? 100 + delta : 100 - delta;
    const sign = isPlus ? '+' : '-';
    const expectedValue = k * factor;
    const promptLatex = `${k} \\times ${factor}`;
    return {
      subKind: 'calcul-malin',
      promptLatex,
      expectedValue,
      smartBreakdownLatex: `${k} \\times (100 ${sign} ${delta}) = ${k * 100} ${sign} ${k * delta} = ${expectedValue}`,
      explanation: `Calcule ${k} × 100 ${sign} ${k} × ${delta} = ${expectedValue}.`,
      steps: [
        {
          badge: '=',
          title: 'Décomposer autour de 100',
          description: `${factor} = 100 ${sign} ${delta}.`,
          mathLatex: `${promptLatex} = ${k} \\times (100 ${sign} ${delta})`,
        },
        {
          badge: '×',
          title: 'Distribuer et calculer de tête',
          description: `On calcule séparément ${k * 100} et ${k * delta}.`,
          mathLatex: `${k * 100} ${sign} ${k * delta} = ${expectedValue}`,
        },
      ],
    };
  }

  // Niveau 3 : factorisation décimale ou 98 / 103
  if (Math.random() < 0.6) {
    const k = randInt(13, 38);
    const tenths = randInt(1, 9);
    const baseInt = randInt(2, 7);
    const a = Number((baseInt + tenths / 10).toFixed(1));
    const b = Number((10 - a).toFixed(1));
    const expectedValue = k * 10;
    const promptLatex = `${k} \\times ${formatLtx(a)} + ${k} \\times ${formatLtx(b)}`;
    return {
      subKind: 'calcul-malin',
      promptLatex,
      expectedValue,
      smartBreakdownLatex: `${k} \\times (${formatLtx(a)} + ${formatLtx(b)}) = ${k} \\times 10 = ${expectedValue}`,
      explanation: `${formatFr(a)} + ${formatFr(b)} = 10 ! Donc le calcul vaut ${k} × 10 = ${expectedValue}.`,
      steps: [
        {
          badge: '×',
          title: 'Regrouper le facteur commun',
          description: `Factorise par ${k} : les deux nombres décimaux se complètent exactement à 10.`,
          mathLatex: `${promptLatex} = ${k} \\times (${formatLtx(a)} + ${formatLtx(b)}) = ${k} \\times 10 = ${expectedValue}`,
        },
      ],
    };
  }

  const k = randInt(11, 24);
  const delta = pick([2, 3]);
  const isPlus = Math.random() < 0.5;
  const factor = isPlus ? 100 + delta : 100 - delta;
  const sign = isPlus ? '+' : '-';
  const expectedValue = k * factor;
  const promptLatex = `${k} \\times ${factor}`;
  return {
    subKind: 'calcul-malin',
    promptLatex,
    expectedValue,
    smartBreakdownLatex: `${k} \\times (100 ${sign} ${delta}) = ${k * 100} ${sign} ${k * delta} = ${expectedValue}`,
    explanation: `On écrit ${factor} = 100 ${sign} ${delta}, ce qui donne ${k * 100} ${sign} ${k * delta} = ${expectedValue}.`,
    steps: [
      {
        badge: '×',
        title: 'Distributivité autour de 100',
        description: `Décompose ${factor} en 100 ${sign} ${delta}.`,
        mathLatex: `${promptLatex} = ${k * 100} ${sign} ${k * delta} = ${expectedValue}`,
      },
    ],
  };
}

export function validateDistributivite(
  payload: DistributivitePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'distributivite-choix') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;

    if (selectedId === payload.correctChoiceId) {
      return {
        isCorrect: true,
        feedback: `Bravo ! ${payload.explanation}`,
        expectedDisplay: expected.content,
        userDisplay: selected?.content ?? expected.content,
      };
    }

    return {
      isCorrect: false,
      feedback: `Ce n’est pas la bonne égalité. ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: payload.steps,
      },
    };
  }

  const parsed = parseNumericInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);

  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition: {
        summary: payload.explanation,
        steps: payload.steps,
      },
    };
  }

  if (Math.abs(parsed.value - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Calcul malin réussi ! ${payload.explanation}`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Utilise la distributivité pour simplifier de tête !`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: {
      summary: payload.explanation,
      steps: payload.steps,
    },
  };
}
