import type {
  ChoiceOption,
  Difficulty,
  Exercise,
  ExerciseVisual,
  GeometryPrimitive,
  ValidationResult,
} from '../../core/types';
import {
  formatPointCoords,
  generateExerciseId,
  latexContent,
  makeDecomposition,
  parseGridPoint,
  parseIntInput,
  pickRandom,
  randInt,
  shuffle,
  textChoice,
  textContent,
} from './helpers';

const MODULE_ID = 'reperage-symetrie-centrale';

export interface ReperagePayload {
  kind: 'lire-paire' | 'lire-composante' | 'placer-point';
  pointLabel: string;
  targetX: number;
  targetY: number;
  component?: 'abscisse' | 'ordonnee';
  expectedChoiceId?: string;
  choices?: ChoiceOption[];
}

function buildPlaneSvg(
  pointLabel: string,
  px: number,
  py: number,
  xMin = -4,
  xMax = 4,
  yMin = -4,
  yMax = 4,
): ExerciseVisual {
  const width = 340;
  const height = 270;
  const pad = 28;
  const plotW = width - pad * 2;
  const plotH = height - pad * 2;
  const toX = (x: number) => pad + ((x - xMin) / (xMax - xMin)) * plotW;
  const toY = (y: number) => pad + ((yMax - y) / (yMax - yMin)) * plotH;

  const primitives: GeometryPrimitive[] = [];
  for (let x = xMin; x <= xMax; x++) {
    const isAxis = x === 0;
    primitives.push({
      kind: 'line',
      x1: toX(x),
      y1: toY(yMin),
      x2: toX(x),
      y2: toY(yMax),
      stroke: 'slate',
      strokeWidth: isAxis ? 2 : 0.7,
    });
    if (x !== 0) {
      primitives.push({
        kind: 'text',
        x: toX(x),
        y: toY(0) + 14,
        text: String(x),
        size: 10,
      });
    }
  }

  for (let y = yMin; y <= yMax; y++) {
    const isAxis = y === 0;
    primitives.push({
      kind: 'line',
      x1: toX(xMin),
      y1: toY(y),
      x2: toX(xMax),
      y2: toY(y),
      stroke: 'slate',
      strokeWidth: isAxis ? 2 : 0.7,
    });
    if (y !== 0) {
      primitives.push({
        kind: 'text',
        x: toX(0) - 10,
        y: toY(y) + 3.5,
        text: String(y),
        size: 10,
        anchor: 'end',
      });
    }
  }

  primitives.push(
    {
      kind: 'text',
      x: toX(0) - 8,
      y: toY(0) + 13,
      text: 'O',
      size: 10,
      bold: true,
      anchor: 'end',
    },
    {
      kind: 'text',
      x: toX(xMax) + 11,
      y: toY(0) + 4,
      text: 'x',
      size: 11,
      bold: true,
      color: 'indigo',
    },
    {
      kind: 'text',
      x: toX(0) + 10,
      y: toY(yMax) - 6,
      text: 'y',
      size: 11,
      bold: true,
      color: 'indigo',
    },
  );

  if (px !== 0 && py !== 0) {
    primitives.push(
      {
        kind: 'line',
        x1: toX(px),
        y1: toY(py),
        x2: toX(px),
        y2: toY(0),
        stroke: 'indigo',
        strokeWidth: 1.4,
        dashed: true,
      },
      {
        kind: 'line',
        x1: toX(px),
        y1: toY(py),
        x2: toX(0),
        y2: toY(py),
        stroke: 'indigo',
        strokeWidth: 1.4,
        dashed: true,
      },
    );
  }

  primitives.push(
    { kind: 'dot', cx: toX(px), cy: toY(py), r: 5, color: 'rose' },
    {
      kind: 'text',
      x: toX(px) + (px >= 0 ? 11 : -11),
      y: toY(py) + (py >= 0 ? -9 : 14),
      text: pointLabel,
      size: 13,
      bold: true,
      color: 'rose',
    },
  );

  return {
    kind: 'geometry-svg',
    width,
    height,
    ariaLabel: `Repère orthogonal avec le point ${pointLabel}`,
    primitives,
  };
}

function buildCoordDistractors(x: number, y: number): ChoiceOption[] {
  const candidates: Array<{ cx: number; cy: number }> = [
    { cx: y, cy: x },
    { cx: -x, cy: y },
    { cx: x, cy: -y },
    { cx: -x, cy: -y },
    { cx: x + 1 <= 4 ? x + 1 : x - 1, cy: y },
    { cx: x, cy: y + 1 <= 4 ? y + 1 : y - 1 },
  ];

  const seen = new Set<string>([`${x};${y}`]);
  const distractors: Array<{ cx: number; cy: number }> = [];
  for (const cand of candidates) {
    const key = `${cand.cx};${cand.cy}`;
    if (!seen.has(key)) {
      seen.add(key);
      distractors.push(cand);
    }
    if (distractors.length === 3) break;
  }

  const all = shuffle([
    { id: 'correct', cx: x, cy: y },
    ...distractors.map((d, idx) => ({ id: `d${idx}`, cx: d.cx, cy: d.cy })),
  ]);

  return all.map((item) => textChoice(item.id, formatPointCoords(item.cx, item.cy)));
}

export function generateLireCoordonnees(difficulty: Difficulty): Exercise {
  const pointLabel = pickRandom(['A', 'B', 'C', 'M', 'P']);
  let x = 0;
  let y = 0;
  let xMin = -4;
  let xMax = 4;
  let yMin = -4;
  let yMax = 4;

  if (difficulty === 1) {
    xMin = 0;
    xMax = 5;
    yMin = 0;
    yMax = 5;
    x = randInt(1, 5);
    y = randInt(1, 5);
    while (x === y) {
      y = randInt(1, 5);
    }
  } else if (difficulty === 2) {
    x = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
    y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
    while (Math.abs(x) === Math.abs(y)) {
      y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
    }
  } else {
    if (Math.random() < 0.6) {
      if (Math.random() < 0.5) {
        x = 0;
        y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      } else {
        x = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
        y = 0;
      }
    } else {
      x = randInt(-4, 4);
      y = randInt(-4, 4);
      while (x === y) {
        y = randInt(-4, 4);
      }
    }
  }

  const askSingleComponent = difficulty >= 2 && Math.random() < 0.4;

  if (askSingleComponent) {
    const component = pickRandom(['abscisse', 'ordonnee'] as const);
    return {
      id: generateExerciseId('rep-comp'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'lire-coordonnees',
      skillTag: `reperage-${component}`,
      skillLabel: component === 'abscisse' ? 'Lire une abscisse' : 'Lire une ordonnée',
      prompt: {
        instruction: `Lis le repère ci-dessous (x = axe horizontal, y = axe vertical).`,
        content: textContent(
          component === 'abscisse'
            ? `Quelle est l'abscisse du point ${pointLabel} ?`
            : `Quelle est l'ordonnée du point ${pointLabel} ?`,
        ),
        visual: buildPlaneSvg(pointLabel, x, y, xMin, xMax, yMin, yMax),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: difficulty >= 2,
        placeholder: 'Nombre entier…',
      },
      payload: {
        kind: 'lire-composante',
        pointLabel,
        targetX: x,
        targetY: y,
        component,
      } satisfies ReperagePayload,
    };
  }

  const choices = buildCoordDistractors(x, y);

  return {
    id: generateExerciseId('rep-lire'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'lire-coordonnees',
    skillTag: 'reperage-lire',
    skillLabel: 'Lire les coordonnées d’un point',
    prompt: {
      instruction: 'Lis les coordonnées du point (abscisse en premier, ordonnée en second).',
      content: textContent(`Quelles sont les coordonnées du point ${pointLabel} ?`),
      visual: buildPlaneSvg(pointLabel, x, y, xMin, xMax, yMin, yMax),
    },
    inputKind: 'choice-cards',
    inputConfig: {
      choices,
      choiceColumns: 2,
    },
    payload: {
      kind: 'lire-paire',
      pointLabel,
      targetX: x,
      targetY: y,
      expectedChoiceId: 'correct',
      choices,
    } satisfies ReperagePayload,
  };
}

export function generatePlacerCoordonnees(difficulty: Difficulty): Exercise {
  const pointLabel = pickRandom(['A', 'B', 'M', 'K']);
  let x = 0;
  let y = 0;
  let xMin = -4;
  let xMax = 4;
  let yMin = -4;
  let yMax = 4;

  if (difficulty === 1) {
    xMin = 0;
    xMax = 5;
    yMin = 0;
    yMax = 5;
    x = randInt(1, 5);
    y = randInt(1, 5);
    while (x === y) {
      y = randInt(1, 5);
    }
  } else if (difficulty === 2) {
    x = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
    y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
    while (Math.abs(x) === Math.abs(y)) {
      y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
    }
  } else {
    if (Math.random() < 0.55) {
      if (Math.random() < 0.5) {
        x = 0;
        y = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
      } else {
        x = pickRandom([-4, -3, -2, -1, 1, 2, 3, 4]);
        y = 0;
      }
    } else {
      x = randInt(-4, 4);
      y = randInt(-4, 4);
      while (x === y) {
        y = randInt(-4, 4);
      }
    }
  }

  return {
    id: generateExerciseId('rep-placer'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'placer-coordonnees',
    skillTag: 'reperage-placer',
    skillLabel: 'Placer un point dans le repère',
    prompt: {
      instruction: `Place le point ${pointLabel} sur le repère ci-dessous.`,
      content: latexContent(`${pointLabel}${formatPointCoords(x, y)}`),
    },
    inputKind: 'cartesian-grid',
    inputConfig: {
      cartesianGrid: {
        xMin,
        xMax,
        yMin,
        yMax,
        pointLabel,
      },
    },
    payload: {
      kind: 'placer-point',
      pointLabel,
      targetX: x,
      targetY: y,
    } satisfies ReperagePayload,
  };
}

export function validateReperage(exercise: Exercise, userAnswer: unknown): ValidationResult {
  const payload = exercise.payload as ReperagePayload;
  const expectedStr = formatPointCoords(payload.targetX, payload.targetY);

  if (payload.kind === 'lire-paire') {
    const choiceId = typeof userAnswer === 'string' ? userAnswer : '';
    const chosen = payload.choices?.find((c) => c.id === choiceId);
    if (!chosen) {
      return {
        isCorrect: false,
        feedback: 'Choisis une paire de coordonnées.',
        expectedDisplay: textContent(expectedStr),
        userDisplay: textContent('Aucune réponse'),
      };
    }
    const isCorrect = choiceId === payload.expectedChoiceId;
    const swapped = chosen.content.value === formatPointCoords(payload.targetY, payload.targetX);
    return {
      isCorrect,
      feedback: isCorrect
        ? `Bravo ! ${payload.pointLabel} a pour abscisse ${payload.targetX} et pour ordonnée ${payload.targetY}.`
        : swapped
          ? 'Attention à l’ordre : on lit toujours l’abscisse (horizontal) en premier, puis l’ordonnée (vertical) !'
          : `Ce n’est pas la bonne position pour ${payload.pointLabel}.`,
      hint: `Pars de O : déplace-toi de ${payload.targetX} horizontalement, puis de ${payload.targetY} verticalement.`,
      expectedDisplay: textContent(expectedStr),
      userDisplay: chosen.content,
      decomposition: makeDecomposition('Méthode de lecture des coordonnées', [
        `Abscisse (axe horizontal) : ${payload.targetX}.`,
        `Ordonnée (axe vertical) : ${payload.targetY}.`,
        `Notation : ${payload.pointLabel}${expectedStr}.`,
      ]),
    };
  }

  if (payload.kind === 'lire-composante') {
    const val = parseIntInput(userAnswer);
    const expected = payload.component === 'abscisse' ? payload.targetX : payload.targetY;
    const other = payload.component === 'abscisse' ? payload.targetY : payload.targetX;

    if (val === null) {
      return {
        isCorrect: false,
        feedback: 'Saisis un nombre entier relatif.',
        expectedDisplay: textContent(String(expected)),
        userDisplay: textContent('Réponse invalide'),
      };
    }
    const isCorrect = val === expected;
    return {
      isCorrect,
      feedback: isCorrect
        ? `Exact ! L’${payload.component === 'abscisse' ? 'abscisse' : 'ordonnée'} de ${payload.pointLabel} est ${expected}.`
        : val === other
          ? `Tu as donné l’${payload.component === 'abscisse' ? 'ordonnée' : 'abscisse'} ! L’abscisse est sur l’axe horizontal et l’ordonnée sur l’axe vertical.`
          : `Ce n’est pas ${val}. Regarde la projection sur l’axe ${payload.component === 'abscisse' ? 'horizontal' : 'vertical'}.`,
      expectedDisplay: textContent(String(expected)),
      userDisplay: textContent(String(val)),
      decomposition: makeDecomposition('Repérer une coordonnée', [
        `Les coordonnées complètes sont ${payload.pointLabel}${expectedStr}.`,
        `${payload.component === 'abscisse' ? 'Abscisse (1er nombre)' : 'Ordonnée (2e nombre)'} = ${expected}.`,
      ]),
    };
  }

  const pt = parseGridPoint(userAnswer);
  if (!pt) {
    return {
      isCorrect: false,
      feedback: 'Clique sur un nœud du quadrillage pour placer le point.',
      expectedDisplay: textContent(expectedStr),
      userDisplay: textContent('Non placé'),
    };
  }

  const isCorrect = pt.x === payload.targetX && pt.y === payload.targetY;
  const swapped = pt.x === payload.targetY && pt.y === payload.targetX;
  return {
    isCorrect,
    feedback: isCorrect
      ? `Parfait ! Le point ${payload.pointLabel} est bien placé en ${expectedStr}.`
      : swapped
        ? 'Tu as inversé abscisse et ordonnée ! Le 1er nombre est horizontal, le 2e est vertical.'
        : `Le point placé est en ${formatPointCoords(pt.x, pt.y)}, ce n’est pas ${expectedStr}.`,
    hint: `Commence par ${payload.targetX} sur l’axe horizontal, puis monte/descends jusqu’à ${payload.targetY}.`,
    expectedDisplay: textContent(expectedStr),
    userDisplay: textContent(formatPointCoords(pt.x, pt.y)),
    decomposition: makeDecomposition('Méthode de placement', [
      `Abscisse ${payload.targetX} : déplacement sur l’axe horizontal.`,
      `Ordonnée ${payload.targetY} : déplacement sur l’axe vertical.`,
    ]),
  };
}
