import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt, shuffle } from './helpers';

export type EnFonctionPayload =
  | {
      subKind: 'produire-formule';
      promptText: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    }
  | {
      subKind: 'tableau-valeurs';
      formulaLatex: string;
      xTarget: number;
      expectedValue: number;
      visual: ExerciseVisual;
      steps: DecompositionStep[];
      summary: string;
    };

export function generateProduireFormule(difficulty: Difficulty): Extract<
  EnFonctionPayload,
  { subKind: 'produire-formule' }
> {
  const templates: Array<() => {
    text: string;
    ok: string;
    decoys: [string, string, string];
    exp: string;
  }> = [
    () => {
      const p = randInt(5, 9);
      return {
        text: `Une place de cinéma coûte ${p} €. Exprime le prix total P (en €) en fonction du nombre n de places achetées.`,
        ok: `P = ${p}n`,
        decoys: [`P = n + ${p}`, `P = \\frac{n}{${p}}`, `P = ${p} + 2n`],
        exp: `Chaque place coûte ${p} € : pour n places, on paie ${p} × n = ${p}n €.`,
      };
    },
    () => {
      const fixed = randInt(4, 10);
      const hourly = randInt(2, 5);
      return {
        text: `La location d’un vélo coûte ${fixed} € fixes plus ${hourly} € par heure. Exprime le prix P en fonction de la durée t (en heures).`,
        ok: `P = ${hourly}t + ${fixed}`,
        decoys: [
          `P = ${fixed}t + ${hourly}`,
          `P = (${fixed} + ${hourly})t`,
          `P = ${hourly}t - ${fixed}`,
        ],
        exp: `On paie ${hourly} € pour chacune des t heures (${hourly}t), plus les ${fixed} € fixes : P = ${hourly}t + ${fixed}.`,
      };
    },
    () => {
      const length = randInt(4, 10);
      return {
        text: `Un rectangle a pour longueur ${length} cm et pour largeur x cm. Exprime son périmètre P en fonction de x.`,
        ok: `P = 2x + ${2 * length}`,
        decoys: [`P = ${length}x`, `P = x + ${length}`, `P = 2x + ${length}`],
        exp: `Périmètre = 2 × longueur + 2 × largeur = 2 × ${length} + 2 × x = 2x + ${2 * length}.`,
      };
    },
    () => {
      const rate = pick([10, 12, 15]);
      return {
        text: `Une imprimante imprime ${rate} pages par minute. Exprime le nombre total N de pages en fonction du temps t (en minutes).`,
        ok: `N = ${rate}t`,
        decoys: [`N = t + ${rate}`, `N = ${rate} - t`, `N = t^2`],
        exp: `En t minutes, à ${rate} pages/min, on obtient ${rate} × t = ${rate}t pages.`,
      };
    },
  ];

  const chosen = difficulty === 1 ? templates[0]!() : pick(templates)();
  const choices = shuffle<ChoiceOption>([
    { id: 'fn-ok', content: { kind: 'latex', value: chosen.ok } },
    ...chosen.decoys.map((ltx, i) => ({
      id: `fn-d-${i}`,
      content: { kind: 'latex' as const, value: ltx },
    })),
  ]);

  return {
    subKind: 'produire-formule',
    promptText: chosen.text,
    choices,
    correctChoiceId: 'fn-ok',
    explanation: chosen.exp,
  };
}

export function generateTableauValeurs(difficulty: Difficulty): Extract<
  EnFonctionPayload,
  { subKind: 'tableau-valeurs' }
> {
  const xs = [1, 2, 3, 5];
  const missingIdx = randInt(1, 3);
  const xTarget = xs[missingIdx]!;

  let formulaLatex = '';
  let evalFn: (x: number) => number;
  let stepDesc = '';

  if (difficulty === 1) {
    const a = randInt(2, 6);
    formulaLatex = `y = ${a}x`;
    evalFn = (x) => a * x;
    stepDesc = `On multiplie ${xTarget} par ${a} : ${a} × ${xTarget} = ${a * xTarget}.`;
  } else if (difficulty === 2) {
    const a = randInt(2, 5);
    const b = randInt(1, 7);
    const isPlus = Math.random() < 0.65;
    formulaLatex = isPlus ? `y = ${a}x + ${b}` : `y = ${a}x - ${b}`;
    evalFn = (x) => (isPlus ? a * x + b : a * x - b);
    stepDesc = isPlus
      ? `On remplace x par ${xTarget} : ${a} × ${xTarget} + ${b} = ${evalFn(xTarget)}.`
      : `On remplace x par ${xTarget} : ${a} × ${xTarget} − ${b} = ${evalFn(xTarget)}.`;
  } else {
    if (Math.random() < 0.5) {
      const c = randInt(1, 5);
      formulaLatex = `y = x^2 + ${c}`;
      evalFn = (x) => x * x + c;
      stepDesc = `On remplace x par ${xTarget} : ${xTarget}² + ${c} = ${xTarget * xTarget} + ${c} = ${evalFn(xTarget)}.`;
    } else {
      const a = pick([1.5, 2.5]);
      const b = randInt(1, 5);
      formulaLatex = `y = ${formatLtx(a)}x + ${b}`;
      evalFn = (x) => Number((a * x + b).toFixed(1));
      stepDesc = `On remplace x par ${xTarget} : ${formatFr(a)} × ${xTarget} + ${b} = ${formatFr(
        evalFn(xTarget),
      )}.`;
    }
  }

  const expectedValue = evalFn(xTarget);
  const yCells = xs.map((x, idx) => (idx === missingIdx ? '?' : formatFr(evalFn(x))));

  return {
    subKind: 'tableau-valeurs',
    formulaLatex,
    xTarget,
    expectedValue,
    visual: {
      kind: 'data-table',
      rows: [
        { label: 'x', values: xs },
        { label: 'y', values: yCells, highlightCol: missingIdx },
      ],
    },
    summary: stepDesc,
    steps: [
      {
        badge: 'f(x)',
        title: `Substituer x = ${xTarget} dans la formule`,
        description: stepDesc,
        mathLatex: `x = ${xTarget} \\quad\\Longrightarrow\\quad y = ${formatLtx(expectedValue)}`,
      },
    ],
  };
}

export function validateEnFonction(
  payload: EnFonctionPayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'produire-formule') {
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
      feedback: `Pas tout à fait ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: 'y(x)',
            title: 'Traduire la dépendance entre grandeurs',
            description: payload.explanation,
            mathLatex: expected.content.value,
          },
        ],
      },
    };
  }

  const parsed = parseNumInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);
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
      feedback: `Exact ! Pour x = ${payload.xTarget}, on obtient y = ${formatFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Remplace x par ${payload.xTarget} dans ${payload.formulaLatex}.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
