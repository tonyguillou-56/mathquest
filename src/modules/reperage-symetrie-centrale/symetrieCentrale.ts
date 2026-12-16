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

export interface SymetrieGridPayload {
  kind: 'symetrie-grid';
  modeSub: 'image-point' | 'trouver-centre';
  ax: number;
  ay: number;
  ix: number;
  iy: number;
  apx: number;
  apy: number;
  targetX: number;
  targetY: number;
  pointLabel: string;
}

export interface ConservationChoicePayload {
  kind: 'conservation-choice';
  expectedChoiceId: string;
  expectedLabel: string;
  choices: ChoiceOption[];
  ruleSummary: string[];
}

export interface ConservationValuePayload {
  kind: 'conservation-value';
  expected: number;
  unit: string;
  ruleSummary: string[];
}

export type SymetriePayload =
  | SymetrieGridPayload
  | ConservationChoicePayload
  | ConservationValuePayload;

export function generateSymetrieCentrale(difficulty: Difficulty): Exercise {
  let ax = 0;
  let ay = 0;
  let ix = 0;
  let iy = 0;
  let apx = 0;
  let apy = 0;

  if (difficulty === 1) {
    ix = 0;
    iy = 0;
    do {
      ax = randInt(-4, 4);
      ay = randInt(-4, 4);
    } while ((ax === 0 && ay === 0) || Math.abs(ax) === Math.abs(ay));
    apx = -ax;
    apy = -ay;
  } else if (difficulty === 2) {
    do {
      ix = randInt(-1, 1);
      iy = randInt(-1, 1);
      ax = randInt(-3, 3);
      ay = randInt(-3, 3);
      apx = 2 * ix - ax;
      apy = 2 * iy - ay;
    } while (
      (ix === 0 && iy === 0) ||
      (ax === ix && ay === iy) ||
      apx < -4 ||
      apx > 4 ||
      apy < -4 ||
      apy > 4
    );
  } else {
    const findCenter = Math.random() < 0.4;
    do {
      ix = randInt(-2, 2);
      iy = randInt(-2, 2);
      ax = randInt(-4, 4);
      ay = randInt(-4, 4);
      apx = 2 * ix - ax;
      apy = 2 * iy - ay;
    } while (
      (ax === ix && ay === iy) ||
      apx < -4 ||
      apx > 4 ||
      apy < -4 ||
      apy > 4
    );

    if (findCenter) {
      return {
        id: generateExerciseId('sym-centre'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'symetrie-centrale',
        skillTag: 'symetrie-trouver-centre',
        skillLabel: 'Trouver le centre de symétrie',
        prompt: {
          instruction: "Le point A' est le symétrique de A par rapport à un centre I. Place I sur le repère.",
          content: textContent("I est le milieu du segment [AA']."),
        },
        inputKind: 'cartesian-grid',
        inputConfig: {
          cartesianGrid: {
            xMin: -4,
            xMax: 4,
            yMin: -4,
            yMax: 4,
            pointLabel: 'I',
            referencePoints: [
              { x: ax, y: ay, label: 'A', color: 'indigo' },
              { x: apx, y: apy, label: "A'", color: 'emerald' },
            ],
          },
        },
        payload: {
          kind: 'symetrie-grid',
          modeSub: 'trouver-centre',
          ax,
          ay,
          ix,
          iy,
          apx,
          apy,
          targetX: ix,
          targetY: iy,
          pointLabel: 'I',
        } satisfies SymetrieGridPayload,
      };
    }
  }

  const centerName = ix === 0 && iy === 0 ? 'O' : 'I';

  return {
    id: generateExerciseId('sym-pt'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'symetrie-centrale',
    skillTag: 'symetrie-centrale-point',
    skillLabel: 'Symétrique d’un point par symétrie centrale',
    prompt: {
      instruction: `Place le point A', symétrique de A par rapport au centre ${centerName}.`,
      content: textContent(
        `A${formatPointCoords(ax, ay)}  →  centre ${centerName}${formatPointCoords(ix, iy)}`,
      ),
    },
    inputKind: 'cartesian-grid',
    inputConfig: {
      cartesianGrid: {
        xMin: -4,
        xMax: 4,
        yMin: -4,
        yMax: 4,
        pointLabel: "A'",
        referencePoints: [
          { x: ax, y: ay, label: 'A', color: 'indigo' },
          { x: ix, y: iy, label: centerName, color: 'rose' },
        ],
      },
    },
    payload: {
      kind: 'symetrie-grid',
      modeSub: 'image-point',
      ax,
      ay,
      ix,
      iy,
      apx,
      apy,
      targetX: apx,
      targetY: apy,
      pointLabel: "A'",
    } satisfies SymetrieGridPayload,
  };
}

function makeSegmentSymmetryVisual(len: number): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [
    { kind: 'line', x1: 50, y1: 55, x2: 125, y2: 35, stroke: 'indigo', strokeWidth: 2.5 },
    { kind: 'dot', cx: 50, cy: 55, r: 4, color: 'indigo' },
    { kind: 'dot', cx: 125, cy: 35, r: 4, color: 'indigo' },
    { kind: 'text', x: 40, y: 50, text: 'A', bold: true, color: 'indigo' },
    { kind: 'text', x: 132, y: 28, text: 'B', bold: true, color: 'indigo' },
    { kind: 'text', x: 86, y: 34, text: `${len} cm`, size: 11, color: 'indigo' },
    { kind: 'dot', cx: 170, cy: 85, r: 4.5, color: 'rose' },
    { kind: 'text', x: 170, y: 74, text: 'O', bold: true, color: 'rose' },
    { kind: 'line', x1: 50, y1: 55, x2: 290, y2: 115, stroke: 'slate', strokeWidth: 1, dashed: true },
    { kind: 'line', x1: 125, y1: 35, x2: 215, y2: 135, stroke: 'slate', strokeWidth: 1, dashed: true },
    { kind: 'line', x1: 290, y1: 115, x2: 215, y2: 135, stroke: 'emerald', strokeWidth: 2.5 },
    { kind: 'dot', cx: 290, cy: 115, r: 4, color: 'emerald' },
    { kind: 'dot', cx: 215, cy: 135, r: 4, color: 'emerald' },
    { kind: 'text', x: 300, y: 120, text: "A'", bold: true, color: 'emerald' },
    { kind: 'text', x: 205, y: 150, text: "B'", bold: true, color: 'emerald' },
    { kind: 'text', x: 256, y: 140, text: '? cm', size: 11, bold: true, color: 'emerald' },
  ];

  return {
    kind: 'geometry-svg',
    width: 340,
    height: 170,
    ariaLabel: 'Segment AB et son symétrique A prime B prime par rapport à O',
    primitives,
  };
}

export function generateProprietesConservation(difficulty: Difficulty): Exercise {
  const variant =
    difficulty === 1
      ? pickRandom(['longueur', 'milieu', 'centre-figure'] as const)
      : difficulty === 2
        ? pickRandom(['longueur', 'angle', 'droite-parallele', 'centre-figure'] as const)
        : pickRandom(['angle', 'droite-parallele', 'aire-perimetre', 'centre-figure'] as const);

  if (variant === 'longueur') {
    const len = randInt(3, 12);
    return {
      id: generateExerciseId('sym-long'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'proprietes-conservation',
      skillTag: 'symetrie-conservation-longueur',
      skillLabel: 'Conservation des longueurs',
      prompt: {
        instruction: "Le segment [A'B'] est le symétrique de [AB] par rapport à O.",
        content: latexContent(`AB = ${len}\\text{ cm} \\implies A'B' = \\text{ ? cm}`),
        visual: makeSegmentSymmetryVisual(len),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: false,
        placeholder: 'Longueur en cm…',
      },
      payload: {
        kind: 'conservation-value',
        expected: len,
        unit: 'cm',
        ruleSummary: [
          'La symétrie centrale conserve les longueurs.',
          `Donc A'B' = AB = ${len} cm.`,
        ],
      } satisfies ConservationValuePayload,
    };
  }

  if (variant === 'angle') {
    const deg = pickRandom([35, 42, 58, 65, 72, 110, 125]);
    return {
      id: generateExerciseId('sym-angle'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'proprietes-conservation',
      skillTag: 'symetrie-conservation-angle',
      skillLabel: 'Conservation des mesures d’angles',
      prompt: {
        instruction: "Par la symétrie de centre I, A', B', C' sont les symétriques de A, B, C. Donne la mesure en degrés.",
        content: latexContent(`\\widehat{ABC} = ${deg}^\\circ \\implies \\widehat{A'B'C'} = \\text{ ?}^\\circ`),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: false,
        placeholder: 'Mesure en °…',
      },
      payload: {
        kind: 'conservation-value',
        expected: deg,
        unit: '°',
        ruleSummary: [
          'La symétrie centrale conserve les mesures d’angles.',
          `Donc l’angle symétrique mesure aussi ${deg}°.`,
        ],
      } satisfies ConservationValuePayload,
    };
  }

  if (variant === 'milieu') {
    const choices = shuffle<ChoiceOption>([
      textChoice('milieu', "I est le milieu du segment [AA']"),
      textChoice('perpendiculaire', "(AI) est perpendiculaire à (AA')"),
      textChoice('triangle', "AIA' est un triangle équilatéral"),
      textChoice('confondu', "I est confondu avec A'"),
    ]);
    return {
      id: generateExerciseId('sym-milieu'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'proprietes-conservation',
      skillTag: 'symetrie-definition-milieu',
      skillLabel: 'Définition de la symétrie centrale',
      prompt: {
        instruction: 'Choisis la bonne propriété.',
        content: textContent("Dire que A' est le symétrique de A par rapport à I signifie que :"),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'conservation-choice',
        expectedChoiceId: 'milieu',
        expectedLabel: "I est le milieu du segment [AA']",
        choices,
        ruleSummary: [
          "Un demi-tour autour de I place A' à égale distance de I, de l'autre côté, sur la droite (AI).",
          "Autrement dit : I est le milieu de [AA'].",
        ],
      } satisfies ConservationChoicePayload,
    };
  }

  if (variant === 'droite-parallele') {
    const choices = shuffle<ChoiceOption>([
      textChoice('parallele', 'Une droite parallèle à (d)'),
      textChoice('perpendiculaire', 'Une droite perpendiculaire à (d)'),
      textChoice('secante', 'Une droite qui coupe toujours (d) à 45°'),
      textChoice('cercle', 'Un demi-cercle de centre O'),
    ]);
    return {
      id: generateExerciseId('sym-droite'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'proprietes-conservation',
      skillTag: 'symetrie-image-droite',
      skillLabel: 'Symétrique d’une droite',
      prompt: {
        instruction: 'Image d’une droite par symétrie centrale.',
        content: textContent('Soit une droite (d) ne passant pas par O. Quel est son symétrique par rapport à O ?'),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'conservation-choice',
        expectedChoiceId: 'parallele',
        expectedLabel: 'Une droite parallèle à (d)',
        choices,
        ruleSummary: [
          'La symétrie centrale transforme une droite en une droite parallèle.',
        ],
      } satisfies ConservationChoicePayload,
    };
  }

  if (variant === 'aire-perimetre') {
    const aire = randInt(12, 36);
    const choices = shuffle<ChoiceOption>([
      textChoice('egal', `${aire} cm²`),
      textChoice('double', `${aire * 2} cm²`),
      textChoice('moitie', `${aire / 2} cm²`),
      textChoice('oppose', `-${aire} cm²`),
    ]);
    return {
      id: generateExerciseId('sym-aire'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'proprietes-conservation',
      skillTag: 'symetrie-conservation-aire',
      skillLabel: 'Conservation des aires',
      prompt: {
        instruction: "Calcule l'aire de la figure image.",
        content: latexContent(
          `\\text{Aire}(P) = ${aire}\\text{ cm}^2 \\implies \\text{Aire}(P') = \\text{ ?}`,
        ),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'conservation-choice',
        expectedChoiceId: 'egal',
        expectedLabel: `${aire} cm²`,
        choices,
        ruleSummary: [
          'La symétrie centrale ne déforme pas la figure : elle conserve le périmètre et l’aire.',
          `L’aire reste donc ${aire} cm².`,
        ],
      } satisfies ConservationChoicePayload,
    };
  }

  const figureItem = pickRandom([
    {
      statement: 'Parmi ces figures usuelles, laquelle NE possède PAS de centre de symétrie ?',
      correct: 'Un triangle équilatéral',
      distractors: ['Un parallélogramme', 'Un rectangle', 'Un cercle'],
      why: 'En effectuant un demi-tour autour de son centre, un triangle équilatéral pointe dans le sens opposé.',
    },
    {
      statement: 'Parmi ces figures, laquelle possède un centre de symétrie ?',
      correct: 'Un losange',
      distractors: ['Un triangle isocèle', 'Un triangle rectangle', 'Un trapèze quelconque'],
      why: 'L’intersection des diagonales d’un losange est son centre de symétrie.',
    },
    {
      statement: 'Pour un segment [AB], quel est son centre de symétrie ?',
      correct: 'Le milieu du segment [AB]',
      distractors: ['Le point A', 'Tout point de sa médiatrice', 'Il n’en a pas'],
      why: 'Par demi-tour autour de son milieu, A va sur B et B va sur A.',
    },
  ]);

  const choices = shuffle<ChoiceOption>([
    textChoice('ok', figureItem.correct),
    ...figureItem.distractors.map((d, idx) => textChoice(`d${idx}`, d)),
  ]);

  return {
    id: generateExerciseId('sym-fig'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'proprietes-conservation',
    skillTag: 'symetrie-centre-figure',
    skillLabel: 'Centre de symétrie d’une figure',
    prompt: {
      instruction: 'Centre de symétrie des figures usuelles.',
      content: textContent(figureItem.statement),
    },
    inputKind: 'choice-cards',
    inputConfig: { choices, choiceColumns: 2 },
    payload: {
      kind: 'conservation-choice',
      expectedChoiceId: 'ok',
      expectedLabel: figureItem.correct,
      choices,
      ruleSummary: [figureItem.why],
    } satisfies ConservationChoicePayload,
  };
}

export function validateSymetrie(exercise: Exercise, userAnswer: unknown): ValidationResult {
  const payload = exercise.payload as SymetriePayload;

  if (payload.kind === 'symetrie-grid') {
    const pt = parseGridPoint(userAnswer);
    const expectedStr = formatPointCoords(payload.targetX, payload.targetY);
    if (!pt) {
      return {
        isCorrect: false,
        feedback: `Clique sur une intersection du quadrillage pour placer ${payload.pointLabel}.`,
        expectedDisplay: textContent(expectedStr),
        userDisplay: textContent('Non placé'),
      };
    }

    const isCorrect = pt.x === payload.targetX && pt.y === payload.targetY;
    if (payload.modeSub === 'trouver-centre') {
      return {
        isCorrect,
        feedback: isCorrect
          ? `Bravo ! I${formatPointCoords(payload.ix, payload.iy)} est bien le milieu de [AA'].`
          : `Ce n’est pas le bon centre. Le centre I est le milieu entre A${formatPointCoords(payload.ax, payload.ay)} et A'${formatPointCoords(payload.apx, payload.apy)}.`,
        hint: `Fais la moyenne : (${payload.ax} + ${payload.apx}) ÷ 2 et (${payload.ay} + ${payload.apy}) ÷ 2.`,
        expectedDisplay: textContent(expectedStr),
        userDisplay: textContent(formatPointCoords(pt.x, pt.y)),
        decomposition: makeDecomposition('Calcul du milieu', [
          `Abscisse de I : (${payload.ax} + ${payload.apx}) ÷ 2 = ${payload.ix}.`,
          `Ordonnée de I : (${payload.ay} + ${payload.apy}) ÷ 2 = ${payload.iy}.`,
        ]),
      };
    }

    const dx = payload.ix - payload.ax;
    const dy = payload.iy - payload.ay;
    return {
      isCorrect,
      feedback: isCorrect
        ? `Super ! A'${expectedStr} est bien le symétrique de A.`
        : 'Pas tout à fait : reporte le même déplacement de A vers le centre pour arriver en A\'.',
      hint: `De A au centre, on décale de (${dx >= 0 ? `+${dx}` : dx} ; ${dy >= 0 ? `+${dy}` : dy}). Répète ce décalage !`,
      expectedDisplay: textContent(expectedStr),
      userDisplay: textContent(formatPointCoords(pt.x, pt.y)),
      decomposition: makeDecomposition('Construction par déplacement', [
        `Déplacement de A vers le centre : Δx = ${dx}, Δy = ${dy}.`,
        `Depuis le centre : x = ${payload.ix} + (${dx}) = ${payload.apx}, y = ${payload.iy} + (${dy}) = ${payload.apy}.`,
      ]),
    };
  }

  if (payload.kind === 'conservation-value') {
    const val = parseIntInput(userAnswer);
    const expectedStr = `${payload.expected} ${payload.unit}`;
    if (val === null) {
      return {
        isCorrect: false,
        feedback: 'Saisis un nombre entier positif.',
        expectedDisplay: textContent(expectedStr),
        userDisplay: textContent('Réponse invalide'),
      };
    }
    const isCorrect = val === payload.expected;
    return {
      isCorrect,
      feedback: isCorrect
        ? `Exact ! La réponse est bien ${expectedStr}.`
        : `Ce n’est pas ${val} ${payload.unit}. Rappelle-toi ce que conserve la symétrie centrale.`,
      expectedDisplay: textContent(expectedStr),
      userDisplay: textContent(`${val} ${payload.unit}`),
      decomposition: makeDecomposition('Propriété de conservation', payload.ruleSummary),
    };
  }

  const choiceId = typeof userAnswer === 'string' ? userAnswer : '';
  const chosen = payload.choices.find((c) => c.id === choiceId);
  if (!chosen) {
    return {
      isCorrect: false,
      feedback: 'Sélectionne une réponse.',
      expectedDisplay: textContent(payload.expectedLabel),
      userDisplay: textContent('Aucune réponse'),
    };
  }
  const isCorrect = choiceId === payload.expectedChoiceId;
  return {
    isCorrect,
    feedback: isCorrect ? `Bravo ! ${payload.expectedLabel}.` : 'Ce n’est pas la bonne propriété.',
    expectedDisplay: textContent(payload.expectedLabel),
    userDisplay: chosen.content,
    decomposition: makeDecomposition('À retenir', payload.ruleSummary),
  };
}
