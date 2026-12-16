import type {
  ChoiceOption,
  Difficulty,
  Exercise,
  ExerciseVisual,
  GeometryPrimitive,
  ValidationResult,
} from '../../core/types';
import {
  formatNumberFr,
  generateExerciseId,
  latexContent,
  makeDecomposition,
  parseDecimalInput,
  pickRandom,
  randInt,
  shuffle,
  textChoice,
  textContent,
} from './helpers';
import type { TrianglePayload } from './triangles';

const MODULE_ID = 'triangles-parallelogrammes';

type QuadKind = 'parallelogramme' | 'rectangle' | 'losange' | 'carre';

function buildQuadVisual(kind: QuadKind): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [];

  if (kind === 'parallelogramme') {
    primitives.push(
      {
        kind: 'polygon',
        points: '90,45 245,45 215,135 60,135',
        fill: 'indigo-soft',
        stroke: 'slate',
        strokeWidth: 2.3,
      },
      { kind: 'line', x1: 90, y1: 45, x2: 215, y2: 135, stroke: 'indigo', strokeWidth: 1.5, dashed: true },
      { kind: 'line', x1: 245, y1: 45, x2: 60, y2: 135, stroke: 'indigo', strokeWidth: 1.5, dashed: true },
      { kind: 'dot', cx: 152.5, cy: 90, r: 3.5, color: 'rose' },
      { kind: 'text', x: 118, y: 69, text: '//', color: 'indigo', size: 10, bold: true },
      { kind: 'text', x: 185, y: 114, text: '//', color: 'indigo', size: 10, bold: true },
      { kind: 'text', x: 196, y: 69, text: 'o', color: 'emerald', size: 10, bold: true },
      { kind: 'text', x: 106, y: 114, text: 'o', color: 'emerald', size: 10, bold: true },
    );
  } else if (kind === 'rectangle') {
    primitives.push(
      {
        kind: 'rect',
        x: 75,
        y: 42,
        width: 170,
        height: 92,
        fill: 'indigo-soft',
        stroke: 'slate',
        strokeWidth: 2.3,
      },
      { kind: 'rect', x: 75, y: 42, width: 15, height: 15, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'rect', x: 230, y: 42, width: 15, height: 15, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'rect', x: 75, y: 119, width: 15, height: 15, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'text', x: 160, y: 36, text: '//', color: 'indigo', size: 10, bold: true },
      { kind: 'text', x: 160, y: 147, text: '//', color: 'indigo', size: 10, bold: true },
    );
  } else if (kind === 'losange') {
    primitives.push(
      {
        kind: 'polygon',
        points: '160,28 245,88 160,148 75,88',
        fill: 'emerald-soft',
        stroke: 'slate',
        strokeWidth: 2.3,
      },
      { kind: 'line', x1: 160, y1: 28, x2: 160, y2: 148, stroke: 'slate', strokeWidth: 1.2, dashed: true },
      { kind: 'line', x1: 75, y1: 88, x2: 245, y2: 88, stroke: 'slate', strokeWidth: 1.2, dashed: true },
      { kind: 'rect', x: 160, y: 74, width: 13, height: 13, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'text', x: 112, y: 54, text: '//', color: 'rose', size: 10, bold: true },
      { kind: 'text', x: 208, y: 54, text: '//', color: 'rose', size: 10, bold: true },
      { kind: 'text', x: 112, y: 126, text: '//', color: 'rose', size: 10, bold: true },
      { kind: 'text', x: 208, y: 126, text: '//', color: 'rose', size: 10, bold: true },
    );
  } else {
    primitives.push(
      {
        kind: 'rect',
        x: 110,
        y: 38,
        width: 100,
        height: 100,
        fill: 'amber-soft',
        stroke: 'slate',
        strokeWidth: 2.3,
      },
      { kind: 'rect', x: 110, y: 38, width: 15, height: 15, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'text', x: 160, y: 32, text: '//', color: 'rose', size: 10, bold: true },
      { kind: 'text', x: 160, y: 152, text: '//', color: 'rose', size: 10, bold: true },
      { kind: 'text', x: 96, y: 92, text: '//', color: 'rose', size: 10, bold: true },
      { kind: 'text', x: 224, y: 92, text: '//', color: 'rose', size: 10, bold: true },
    );
  }

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 175,
    ariaLabel: 'Quadrilatère codé',
    primitives,
  };
}

export function generateNatureCodages(difficulty: Difficulty): Exercise {
  if (difficulty === 1) {
    const items: Array<{ kind: QuadKind; label: string; why: string }> = [
      {
        kind: 'parallelogramme',
        label: 'Un parallélogramme',
        why: 'Ses diagonales se coupent en leur milieu, sans codage d’angle droit ni d’égalité des 4 côtés.',
      },
      {
        kind: 'rectangle',
        label: 'Un rectangle',
        why: 'Il possède 3 (donc 4) angles droits et des côtés opposés égaux.',
      },
      {
        kind: 'losange',
        label: 'Un losange',
        why: 'Ses 4 côtés ont la même longueur et ses diagonales sont perpendiculaires.',
      },
      {
        kind: 'carre',
        label: 'Un carré',
        why: 'Il a ses 4 côtés égaux ET un angle droit.',
      },
    ];
    const chosen = pickRandom(items);
    const choices = shuffle<ChoiceOption>([
      textChoice('parallelogramme', 'Un parallélogramme'),
      textChoice('rectangle', 'Un rectangle'),
      textChoice('losange', 'Un losange'),
      textChoice('carre', 'Un carré'),
    ]);

    return {
      id: generateExerciseId('quad-codage'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'nature-codages',
      skillTag: `quad-reconnaitre-${chosen.kind}`,
      skillLabel: 'Reconnaître un quadrilatère codé',
      prompt: {
        instruction: 'Observe les codages sur la figure.',
        content: textContent('Quelle est la nature précise de ce quadrilatère ?'),
        visual: buildQuadVisual(chosen.kind),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'choice',
        expectedChoiceId: chosen.kind,
        expectedLabel: chosen.label,
        choices,
        hint: 'Observe les angles droits et les codages de longueur sur les côtés ou les diagonales.',
        ruleSummary: [chosen.why],
      } satisfies TrianglePayload,
    };
  }

  if (difficulty === 2) {
    const alpha = randInt(48, 128);
    const askOpposite = Math.random() < 0.45;
    const expected = askOpposite ? alpha : 180 - alpha;

    return {
      id: generateExerciseId('para-angle'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'nature-codages',
      skillTag: 'parallelogramme-angles',
      skillLabel: 'Angles d’un parallélogramme',
      prompt: {
        instruction: askOpposite
          ? 'ABCD est un parallélogramme. Calcule l’angle opposé Ĉ (en °).'
          : 'ABCD est un parallélogramme. Calcule l’angle consécutif B̂ (en °).',
        content: latexContent(`ABCD\\text{ parallélogramme}, \\quad \\widehat{A} = ${alpha}^\\circ`),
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
        kind: 'numeric',
        expected,
        unit: '°',
        trapValues: [
          {
            value: askOpposite ? 180 - alpha : alpha,
            message: askOpposite
              ? 'Les angles opposés d’un parallélogramme sont égaux (les angles consécutifs sont supplémentaires).'
              : 'Deux angles consécutifs d’un parallélogramme sont supplémentaires (somme = 180°).',
          },
        ],
        hint: askOpposite
          ? 'Dans un parallélogramme, les angles opposés ont la même mesure.'
          : 'Dans un parallélogramme, deux angles qui se suivent sont supplémentaires (180°).',
        ruleSummary: [
          askOpposite
            ? `Angles opposés égaux ⇒ Ĉ = Â = ${alpha}°.`
            : `Angles consécutifs supplémentaires ⇒ B̂ = 180° − ${alpha}° = ${expected}°.`,
        ],
      } satisfies TrianglePayload,
    };
  }

  const deduction = pickRandom([
    {
      statement:
        'Un parallélogramme possède en plus des diagonales perpendiculaires. On peut affirmer que c’est toujours :',
      expectedId: 'losange',
      label: 'Un losange',
      why: 'Parallélogramme + diagonales perpendiculaires = losange.',
    },
    {
      statement:
        'Un parallélogramme possède en plus des diagonales de même longueur. C’est toujours :',
      expectedId: 'rectangle',
      label: 'Un rectangle',
      why: 'Parallélogramme + diagonales de même longueur = rectangle.',
    },
    {
      statement: 'Un losange possède en plus un angle droit. On obtient alors :',
      expectedId: 'carre',
      label: 'Un carré',
      why: 'Un carré est à la fois un losange (4 côtés égaux) et un rectangle (angles droits).',
    },
    {
      statement:
        'Si un quadrilatère a ses diagonales qui se coupent en leur milieu, c’est forcément :',
      expectedId: 'parallelogramme',
      label: 'Un parallélogramme',
      why: 'Des diagonales qui ont le même milieu caractérisent exactement le parallélogramme.',
    },
  ]);

  const choices = shuffle<ChoiceOption>([
    textChoice('parallelogramme', 'Un parallélogramme'),
    textChoice('rectangle', 'Un rectangle'),
    textChoice('losange', 'Un losange'),
    textChoice('carre', 'Un carré'),
  ]);

  return {
    id: generateExerciseId('quad-deduc'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'nature-codages',
    skillTag: 'quad-deduction-diagonales',
    skillLabel: 'Déduire la nature d’un quadrilatère',
    prompt: {
      instruction: 'Propriétés caractéristiques des parallélogrammes particuliers.',
      content: textContent(deduction.statement),
    },
    inputKind: 'choice-cards',
    inputConfig: { choices, choiceColumns: 2 },
    payload: {
      kind: 'choice',
      expectedChoiceId: deduction.expectedId,
      expectedLabel: deduction.label,
      choices,
      hint: 'Pense aux propriétés caractéristiques des diagonales (milieu, égalité, perpendicularité).',
      ruleSummary: [deduction.why],
    } satisfies TrianglePayload,
  };
}

function buildAreaVisual(
  shape: 'triangle' | 'parallelogramme',
  base: number,
  height: number,
  slant?: number,
): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [];

  if (shape === 'triangle') {
    primitives.push(
      {
        kind: 'polygon',
        points: '130,34 55,142 265,142',
        fill: 'indigo-soft',
        stroke: 'slate',
        strokeWidth: 2.3,
      },
      { kind: 'line', x1: 130, y1: 34, x2: 130, y2: 142, stroke: 'rose', strokeWidth: 2, dashed: true },
      { kind: 'rect', x: 130, y: 129, width: 13, height: 13, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'text', x: 160, y: 160, text: `b = ${formatNumberFr(base)} cm`, bold: true, color: 'indigo', size: 12 },
      { kind: 'text', x: 164, y: 92, text: `h = ${height} cm`, bold: true, color: 'rose', size: 12 },
    );
    if (slant !== undefined) {
      primitives.push({
        kind: 'text',
        x: 218,
        y: 82,
        text: `${slant} cm`,
        color: 'slate',
        size: 11,
      });
    }
  } else {
    primitives.push(
      {
        kind: 'polygon',
        points: '105,38 265,38 220,142 60,142',
        fill: 'emerald-soft',
        stroke: 'slate',
        strokeWidth: 2.3,
      },
      { kind: 'line', x1: 105, y1: 38, x2: 105, y2: 142, stroke: 'rose', strokeWidth: 2, dashed: true },
      { kind: 'rect', x: 105, y: 129, width: 13, height: 13, fill: 'amber-soft', stroke: 'amber', strokeWidth: 1.5 },
      { kind: 'text', x: 145, y: 160, text: `b = ${formatNumberFr(base)} cm`, bold: true, color: 'emerald', size: 12 },
      { kind: 'text', x: 138, y: 95, text: `h = ${height} cm`, bold: true, color: 'rose', size: 12 },
    );
    if (slant !== undefined) {
      primitives.push({
        kind: 'text',
        x: 68,
        y: 86,
        text: `${slant} cm`,
        color: 'slate',
        size: 11,
      });
    }
  }

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 175,
    ariaLabel:
      shape === 'triangle'
        ? `Triangle de base ${base} cm et de hauteur ${height} cm`
        : `Parallélogramme de base ${base} cm et de hauteur ${height} cm`,
    primitives,
  };
}

export function generateAiresConversions(difficulty: Difficulty): Exercise {
  const doConversion = difficulty >= 2 ? Math.random() < 0.45 : Math.random() < 0.3;

  if (doConversion) {
    const units = ['mm²', 'cm²', 'dm²', 'm²'] as const;
    let fromIdx = 1;
    let toIdx = 2;
    let rawVal = 3;

    if (difficulty === 1) {
      fromIdx = pickRandom([1, 2, 3]);
      toIdx = fromIdx - 1;
      rawVal = randInt(2, 15);
    } else if (difficulty === 2) {
      fromIdx = pickRandom([0, 1, 2]);
      toIdx = Math.random() < 0.5 ? fromIdx + 1 : Math.max(0, fromIdx - 1);
      if (fromIdx === toIdx) toIdx = fromIdx + 1;
      rawVal = toIdx > fromIdx ? pickRandom([250, 400, 650, 820]) : pickRandom([2.5, 4.2, 7.5]);
    } else {
      fromIdx = Math.random() < 0.5 ? 3 : 1;
      toIdx = fromIdx === 3 ? 1 : 3;
      rawVal = fromIdx === 3 ? pickRandom([1.5, 2, 3.4]) : pickRandom([15000, 24000, 8500]);
    }

    const steps = fromIdx - toIdx;
    const expected = Number((rawVal * Math.pow(100, steps)).toFixed(4));
    const trapFactor10 = Number((rawVal * Math.pow(10, steps)).toFixed(4));

    return {
      id: generateExerciseId('aire-conv'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'aires-conversions',
      skillTag: 'aires-conversions',
      skillLabel: 'Conversions d’unités d’aire',
      prompt: {
        instruction: `Convertis cette mesure d’aire en ${units[toIdx]!}.`,
        content: latexContent(`${formatNumberFr(rawVal)}\\text{ ${units[fromIdx]!}} = \\text{ ? ${units[toIdx]!}}`),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: true,
        allowNegative: false,
        placeholder: `Valeur en ${units[toIdx]!}…`,
      },
      payload: {
        kind: 'numeric',
        expected,
        unit: units[toIdx]!,
        trapValues: [
          {
            value: trapFactor10,
            message: 'Attention ! Pour les aires (²), chaque rang vaut 100 (deux colonnes par unité), et non 10.',
          },
        ],
        hint: 'Pour les unités d’aire, on multiplie ou on divise par 100 à chaque changement d’unité.',
        ruleSummary: [
          '1 m² = 100 dm² = 10 000 cm² ; 1 dm² = 100 cm² ; 1 cm² = 100 mm².',
          `${formatNumberFr(rawVal)} ${units[fromIdx]!} = ${formatNumberFr(expected)} ${units[toIdx]!}.`,
        ],
      } satisfies TrianglePayload,
    };
  }

  const isTriangle = Math.random() < 0.55;
  const base = difficulty === 1 ? randInt(4, 12) : pickRandom([4.5, 6, 7.5, 8, 9, 10, 12]);
  const height =
    difficulty === 1
      ? isTriangle
        ? pickRandom([4, 6, 8, 10])
        : randInt(3, 9)
      : randInt(3, 9);
  const slant = difficulty >= 2 ? height + randInt(2, 4) : undefined;

  const rawArea = isTriangle ? (base * height) / 2 : base * height;
  const expected = Number(rawArea.toFixed(2));

  return {
    id: generateExerciseId(isTriangle ? 'aire-tri' : 'aire-para'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'aires-conversions',
    skillTag: isTriangle ? 'aire-triangle' : 'aire-parallelogramme',
    skillLabel: isTriangle ? 'Aire d’un triangle' : 'Aire d’un parallélogramme',
    prompt: {
      instruction: `Calcule l’aire de ce ${isTriangle ? 'triangle' : 'parallélogramme'} (en cm²).`,
      content: latexContent(`b = ${formatNumberFr(base)}\\text{ cm} \\quad ; \\quad h = ${height}\\text{ cm}`),
      visual: buildAreaVisual(isTriangle ? 'triangle' : 'parallelogramme', base, height, slant),
    },
    inputKind: 'math-editor',
    inputConfig: {
      allowFraction: false,
      allowOperators: false,
      allowParens: false,
      allowDecimal: true,
      allowNegative: false,
      placeholder: 'Aire en cm²…',
    },
    payload: {
      kind: 'numeric',
      expected,
      unit: 'cm²',
      trapValues: [
        ...(isTriangle
          ? [
              {
                value: Number((base * height).toFixed(2)),
                message: 'N’oublie pas de diviser par 2 pour l’aire d’un triangle !',
              },
            ]
          : []),
        ...(slant !== undefined
          ? [
              {
                value: Number((isTriangle ? (base * slant) / 2 : base * slant).toFixed(2)),
                message: `Attention au piège : il faut multiplier par la hauteur (${height} cm), pas par le côté oblique (${slant} cm).`,
              },
            ]
          : []),
      ],
      hint: isTriangle ? 'Formule : (base × hauteur) ÷ 2.' : 'Formule : base × hauteur (perpendiculaire).',
      ruleSummary: isTriangle
        ? [
            'Aire du triangle = (base × hauteur) ÷ 2',
            `= (${formatNumberFr(base)} × ${height}) ÷ 2 = ${formatNumberFr(expected)} cm².`,
          ]
        : [
            'Aire du parallélogramme = base × hauteur',
            `= ${formatNumberFr(base)} × ${height} = ${formatNumberFr(expected)} cm².`,
          ],
    } satisfies TrianglePayload,
  };
}

export function validateTrianglesParallelogrammes(
  exercise: Exercise,
  userAnswer: unknown,
): ValidationResult {
  const payload = exercise.payload as TrianglePayload;

  if (payload.kind === 'numeric') {
    const val = parseDecimalInput(userAnswer);
    const expectedStr = `${formatNumberFr(payload.expected)} ${payload.unit}`;
    if (val === null) {
      return {
        isCorrect: false,
        feedback: 'Saisis une valeur numérique valide.',
        expectedDisplay: textContent(expectedStr),
        userDisplay: textContent('Réponse invalide'),
      };
    }

    const isCorrect = Math.abs(val - payload.expected) < 1e-4;
    const trap = payload.trapValues?.find((t) => Math.abs(t.value - val) < 1e-4);

    return {
      isCorrect,
      feedback: isCorrect
        ? `Bravo ! La réponse est bien ${expectedStr}.`
        : trap
          ? trap.message
          : `Ce n’est pas ${formatNumberFr(val)} ${payload.unit}.`,
      hint: payload.hint,
      expectedDisplay: textContent(expectedStr),
      userDisplay: textContent(`${formatNumberFr(val)} ${payload.unit}`),
      decomposition: makeDecomposition('Méthode de résolution', payload.ruleSummary),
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
    feedback: isCorrect ? `Exact ! ${payload.expectedLabel}.` : 'Ce n’est pas la bonne réponse.',
    hint: payload.hint,
    expectedDisplay: textContent(payload.expectedLabel),
    userDisplay: chosen.content,
    decomposition: makeDecomposition('Explication géométrique', payload.ruleSummary),
  };
}
