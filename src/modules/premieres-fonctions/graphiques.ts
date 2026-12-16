import type {
  CartesianGridInputConfig,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export type GraphiquePayload =
  | {
      subKind: 'lire-graphique';
      questionText: string;
      askAxis: 'x' | 'y';
      givenCoord: number;
      expectedValue: number;
      visual: ExerciseVisual;
    }
  | {
      subKind: 'placer-point';
      pointLabel: string;
      targetX: number;
      targetY: number;
      formulaNote?: string;
      gridConfig: CartesianGridInputConfig;
    };

export function generateLireGraphique(difficulty: Difficulty): Extract<
  GraphiquePayload,
  { subKind: 'lire-graphique' }
> {
  const askForY = difficulty === 1 ? true : Math.random() < 0.65;
  const slope = pick([1, 2]);
  const offset = difficulty === 1 ? 0 : randInt(1, 3);
  const xs = [0, 1, 2, 3, 4, 5];
  const points = xs.map((x) => ({ x, y: slope * x + offset }));
  const yMax = Math.max(10, slope * 5 + offset + 2);

  const chosenIdx = randInt(1, 4);
  const chosenPt = points[chosenIdx]!;

  if (askForY) {
    return {
      subKind: 'lire-graphique',
      askAxis: 'y',
      givenCoord: chosenPt.x,
      expectedValue: chosenPt.y,
      questionText: `Lis sur le graphique la valeur de y qui correspond à x = ${chosenPt.x} :`,
      visual: {
        kind: 'cartesian-plot',
        xMin: 0,
        xMax: 5,
        yMin: 0,
        yMax,
        xLabel: 'x',
        yLabel: 'y',
        points: points.map((p) =>
          p.x === chosenPt.x ? { ...p, label: `(${p.x} ; ?)` } : p,
        ),
        connectLines: true,
      },
    };
  }

  return {
    subKind: 'lire-graphique',
    askAxis: 'x',
    givenCoord: chosenPt.y,
    expectedValue: chosenPt.x,
    questionText: `Lis sur le graphique la valeur de x qui correspond à y = ${chosenPt.y} :`,
    visual: {
      kind: 'cartesian-plot',
      xMin: 0,
      xMax: 5,
      yMin: 0,
      yMax,
      xLabel: 'x',
      yLabel: 'y',
      points: points.map((p) =>
        p.x === chosenPt.x ? { ...p, label: `(? ; ${p.y})` } : p,
      ),
      connectLines: true,
    },
  };
}

export function generatePlacerPoint(difficulty: Difficulty): Extract<
  GraphiquePayload,
  { subKind: 'placer-point' }
> {
  const label = pick(['A', 'B', 'M', 'P']);

  if (difficulty <= 2) {
    const x = randInt(1, 5);
    let y = randInt(1, 5);
    if (x === y) y = (y % 5) + 1;
    const useFormula = difficulty === 2 && Math.random() < 0.5;

    return {
      subKind: 'placer-point',
      pointLabel: label,
      targetX: x,
      targetY: y,
      formulaNote: useFormula
        ? `Pour la relation y = x + ${y - x} avec x = ${x}, on obtient y = ${y}.`
        : undefined,
      gridConfig: {
        xMin: 0,
        xMax: 6,
        yMin: 0,
        yMax: 6,
        pointLabel: label,
      },
    };
  }

  // Niveau 3 : repère complet [-4..4] × [-4..4]
  let x = randInt(-4, 4);
  let y = randInt(-4, 4);
  if (x === 0 && y === 0) x = -3;
  if (x === y) y = x > 0 ? -x : x === 0 ? 2 : -x;

  return {
    subKind: 'placer-point',
    pointLabel: label,
    targetX: x,
    targetY: y,
    gridConfig: {
      xMin: -4,
      xMax: 4,
      yMin: -4,
      yMax: 4,
      pointLabel: label,
    },
  };
}

export function validateGraphique(
  payload: GraphiquePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'lire-graphique') {
    const parsed = parseNumInput(userAnswer);
    const expectedLatex = formatLtx(payload.expectedValue);
    const decomp = {
      summary:
        payload.askAxis === 'y'
          ? `On part de x = ${payload.givenCoord} sur l’axe horizontal, on monte jusqu’au point, puis on lit y = ${payload.expectedValue} sur l’axe vertical.`
          : `On part de y = ${payload.givenCoord} sur l’axe vertical, on rejoint le point, puis on descend lire x = ${payload.expectedValue} sur l’axe horizontal.`,
      steps: [
        {
          badge: '(x;y)',
          title:
            payload.askAxis === 'y'
              ? 'Lire l’ordonnée (axe vertical)'
              : 'Lire l’abscisse (axe horizontal)',
          description: 'L’axe horizontal porte x (l’abscisse) et l’axe vertical porte y (l’ordonnée).',
          mathLatex:
            payload.askAxis === 'y'
              ? `(${payload.givenCoord} \\,;\\, ${payload.expectedValue})`
              : `(${payload.expectedValue} \\,;\\, ${payload.givenCoord})`,
        },
      ],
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
        feedback: `Bravo ! La valeur lue sur le graphique est bien ${formatFr(payload.expectedValue)}.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      };
    }

    return {
      isCorrect: false,
      feedback: `Ce n’est pas ${formatFr(parsed.value)}. ${decomp.summary}`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      decomposition: decomp,
    };
  }

  // placer-point
  const pt =
    userAnswer && typeof userAnswer === 'object' && 'x' in userAnswer && 'y' in userAnswer
      ? (userAnswer as { x: number; y: number })
      : null;

  const expectedLatex = `${payload.pointLabel}(${payload.targetX} \\,;\\, ${payload.targetY})`;
  const decomp = {
    summary: `L’abscisse x = ${payload.targetX} se lit horizontalement (gauche/droite), et l’ordonnée y = ${payload.targetY} se lit verticalement (haut/bas).`,
    steps: [
      {
        badge: 'x',
        title: `1. Repérer l’abscisse x = ${payload.targetX} (horizontal)`,
        description: 'On se place d’abord sur l’axe horizontal.',
      },
      {
        badge: 'y',
        title: `2. Monter ou descendre jusqu’à y = ${payload.targetY} (vertical)`,
        description: 'On place le point à l’intersection des deux lignes.',
        mathLatex: expectedLatex,
      },
    ],
  };

  if (!pt || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
    return {
      isCorrect: false,
      feedback: 'Touche une intersection du repère pour placer le point.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: 'Aucun point placé' },
      decomposition: decomp,
    };
  }

  if (pt.x === payload.targetX && pt.y === payload.targetY) {
    return {
      isCorrect: true,
      feedback: `Parfait ! Le point ${payload.pointLabel}(${payload.targetX} ; ${payload.targetY}) est bien placé.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: `${payload.pointLabel}(${pt.x} \\,;\\, ${pt.y})` },
    };
  }

  const swapped =
    payload.targetX !== payload.targetY &&
    pt.x === payload.targetY &&
    pt.y === payload.targetX;

  return {
    isCorrect: false,
    feedback: swapped
      ? `Attention, tu as inversé x et y ! Le premier nombre (${payload.targetX}) est l’abscisse horizontale, le second (${payload.targetY}) est l’ordonnée verticale.`
      : `Tu as placé ${payload.pointLabel} en (${pt.x} ; ${pt.y}) au lieu de (${payload.targetX} ; ${payload.targetY}).`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: `${payload.pointLabel}(${pt.x} \\,;\\, ${pt.y})` },
    decomposition: decomp,
  };
}
