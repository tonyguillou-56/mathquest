import type {
  ChoiceOption,
  Difficulty,
  Exercise,
  ExerciseVisual,
  GeometryPrimitive,
  ValidationResult,
} from '../../core/types';
import {
  generateExerciseId,
  latexContent,
  makeDecomposition,
  parseIntInput,
  pickRandom,
  polarPoint,
  randInt,
  sectorPath,
  shuffle,
  textChoice,
  textContent,
} from './helpers';

const MODULE_ID = 'angles-parallelisme';

export interface AngleChoicePayload {
  kind: 'choice';
  expectedChoiceId: string;
  expectedLabel: string;
  choices: ChoiceOption[];
  ruleSummary: string[];
  hint: string;
}

export interface AngleNumericPayload {
  kind: 'numeric';
  expected: number;
  trapValues?: Array<{ value: number; message: string }>;
  ruleSummary: string[];
  hint: string;
}

export type AnglesPayload = AngleChoicePayload | AngleNumericPayload;

function buildSingleAngleSvg(deg: number, label = ''): ExerciseVisual {
  const cx = 135;
  const cy = 135;
  const rayLen = 105;
  const pEnd = polarPoint(cx, cy, rayLen, deg);
  const labelPos = polarPoint(cx, cy, 46, deg / 2);

  const primitives: GeometryPrimitive[] = [
    {
      kind: 'arc',
      d: sectorPath(cx, cy, 32, 0, deg),
      fill: 'indigo-soft',
      stroke: 'indigo',
      strokeWidth: 2,
    },
    { kind: 'line', x1: cx, y1: cy, x2: cx + rayLen, y2: cy, stroke: 'slate', strokeWidth: 2.5 },
    { kind: 'line', x1: cx, y1: cy, x2: pEnd.x, y2: pEnd.y, stroke: 'slate', strokeWidth: 2.5 },
    { kind: 'dot', cx, cy, r: 3.5, color: 'indigo' },
  ];

  if (deg === 90) {
    primitives.push({
      kind: 'rect',
      x: cx,
      y: cy - 16,
      width: 16,
      height: 16,
      fill: 'amber-soft',
      stroke: 'amber',
      strokeWidth: 1.5,
    });
  }

  if (label) {
    primitives.push({
      kind: 'text',
      x: labelPos.x,
      y: labelPos.y + 4,
      text: label,
      color: 'indigo',
      bold: true,
      size: 12,
    });
  }

  return {
    kind: 'geometry-svg',
    width: 300,
    height: 170,
    ariaLabel: `Représentation d’un angle de ${deg} degrés`,
    primitives,
  };
}

type Quadrant = 'NE' | 'NW' | 'SW' | 'SE';

function quadrantBounds(quad: Quadrant, secDeg: number): [number, number] {
  switch (quad) {
    case 'NE':
      return [0, secDeg];
    case 'NW':
      return [secDeg, 180];
    case 'SW':
      return [180, 180 + secDeg];
    case 'SE':
      return [180 + secDeg, 360];
  }
}

function buildTransversalSvg(options: {
  parallel: boolean;
  q1: Quadrant;
  q2?: Quadrant;
  q1SecondOnI1?: Quadrant;
  label1?: string;
  label2?: string;
  showParallelMarks?: boolean;
}): ExerciseVisual {
  const width = 340;
  const height = 210;
  const y1 = 66;
  const y2 = 148;
  const tilt = options.parallel ? 0 : -14;
  const i1x = 192;
  const i1y = y1;
  const i2x = 142;
  const i2y = y2;
  const secDeg = 59;

  const primitives: GeometryPrimitive[] = [
    {
      kind: 'line',
      x1: 36,
      y1: y1 - tilt,
      x2: 304,
      y2: y1 + tilt,
      stroke: 'slate',
      strokeWidth: 2.2,
    },
    { kind: 'line', x1: 36, y1: y2, x2: 304, y2: y2, stroke: 'slate', strokeWidth: 2.2 },
    { kind: 'line', x1: 112, y1: 196, x2: 222, y2: 18, stroke: 'slate', strokeWidth: 2.2 },
    { kind: 'text', x: 292, y: y1 + tilt - 8, text: '(d₁)', size: 11, bold: true },
    { kind: 'text', x: 292, y: y2 - 8, text: '(d₂)', size: 11, bold: true },
    { kind: 'text', x: 232, y: 26, text: '(Δ)', size: 11, bold: true },
  ];

  if (options.showParallelMarks) {
    primitives.push(
      { kind: 'text', x: 76, y: y1 + 4, text: '//', size: 11, bold: true, color: 'emerald' },
      { kind: 'text', x: 76, y: y2 + 4, text: '//', size: 11, bold: true, color: 'emerald' },
    );
  }

  const drawAngleAt = (
    cx: number,
    cy: number,
    q: Quadrant,
    color: 'indigo' | 'amber',
    text?: string,
  ) => {
    const [s, e] = quadrantBounds(q, secDeg);
    primitives.push({
      kind: 'arc',
      d: sectorPath(cx, cy, 24, s, e),
      fill: color === 'indigo' ? 'indigo-soft' : 'amber-soft',
      stroke: color,
      strokeWidth: 2,
    });
    if (text) {
      const pos = polarPoint(cx, cy, 41, (s + e) / 2);
      primitives.push({
        kind: 'text',
        x: pos.x,
        y: pos.y + 4,
        text,
        color,
        bold: true,
        size: 12,
      });
    }
  };

  drawAngleAt(i1x, i1y, options.q1, 'indigo', options.label1);
  if (options.q1SecondOnI1) {
    drawAngleAt(i1x, i1y, options.q1SecondOnI1, 'amber', options.label2);
  } else if (options.q2) {
    drawAngleAt(i2x, i2y, options.q2, 'amber', options.label2);
  }

  return {
    kind: 'geometry-svg',
    width,
    height,
    ariaLabel: 'Deux droites coupées par une sécante avec deux angles marqués',
    primitives,
  };
}

export function generateVocabulaireAngles(difficulty: Difficulty): Exercise {
  if (difficulty === 1) {
    const typeItem = pickRandom([
      {
        deg: randInt(28, 70),
        expected: 'aigu',
        label: 'Angle aigu (entre 0° et 90°)',
        why: 'Sa mesure est strictement comprise entre 0° et 90°.',
      },
      {
        deg: 90,
        expected: 'droit',
        label: 'Angle droit (90°)',
        why: 'Ses deux côtés sont perpendiculaires : il mesure exactement 90°.',
      },
      {
        deg: randInt(108, 152),
        expected: 'obtus',
        label: 'Angle obtus (entre 90° et 180°)',
        why: 'Sa mesure est comprise entre 90° et 180°.',
      },
      {
        deg: 180,
        expected: 'plat',
        label: 'Angle plat (180°)',
        why: 'Les deux côtés forment une droite : il mesure exactement 180°.',
      },
    ]);

    const choices = shuffle<ChoiceOption>([
      textChoice('aigu', 'Angle aigu (entre 0° et 90°)'),
      textChoice('droit', 'Angle droit (90°)'),
      textChoice('obtus', 'Angle obtus (entre 90° et 180°)'),
      textChoice('plat', 'Angle plat (180°)'),
    ]);

    return {
      id: generateExerciseId('ang-nature'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'vocabulaire-angles',
      skillTag: 'angles-nature',
      skillLabel: 'Nature d’un angle',
      prompt: {
        instruction: 'Quelle est la nature de cet angle ?',
        content: latexContent(`\\text{Mesure} = ${typeItem.deg}^\\circ`),
        visual: buildSingleAngleSvg(typeItem.deg, `${typeItem.deg}°`),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'choice',
        expectedChoiceId: typeItem.expected,
        expectedLabel: typeItem.label,
        choices,
        hint: 'Compare la mesure à l’angle droit (90°) et à l’angle plat (180°).',
        ruleSummary: [typeItem.why],
      } satisfies AngleChoicePayload,
    };
  }

  if (difficulty === 2) {
    const sub = pickRandom(['equerre', 'bissectrice', 'comp-supp'] as const);
    if (sub === 'equerre') {
      const choices = shuffle<ChoiceOption>([
        textChoice('ok', '90°, 60° et 30° (ou 90°, 45° et 45°)'),
        textChoice('d1', '90°, 70° et 20°'),
        textChoice('d2', '100°, 50° et 30°'),
        textChoice('d3', '80°, 60° et 40°'),
      ]);
      return {
        id: generateExerciseId('ang-equerre'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'vocabulaire-angles',
        skillTag: 'angles-equerre',
        skillLabel: 'Angles des équerres usuelles',
        prompt: {
          instruction: 'Connaissance des angles usuels.',
          content: textContent(
            'Quelles sont les mesures classiques des trois angles d’une équerre de géométrie ?',
          ),
        },
        inputKind: 'choice-cards',
        inputConfig: { choices, choiceColumns: 2 },
        payload: {
          kind: 'choice',
          expectedChoiceId: 'ok',
          expectedLabel: '90°, 60° et 30° (ou 90°, 45° et 45°)',
          choices,
          hint: 'Il existe deux équerres classiques : la demi-carré (45°) et la demi-triangle équilatéral (30° et 60°).',
          ruleSummary: [
            'Équerre classique : angles de 90°, 60° et 30°.',
            'Équerre isocèle : angles de 90°, 45° et 45°.',
          ],
        } satisfies AngleChoicePayload,
      };
    }

    if (sub === 'bissectrice') {
      const half = randInt(18, 64);
      const total = half * 2;
      return {
        id: generateExerciseId('ang-biss'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'vocabulaire-angles',
        skillTag: 'angles-bissectrice',
        skillLabel: 'Bissectrice d’un angle',
        prompt: {
          instruction: 'La demi-droite [Oz) est la bissectrice de l’angle xOy. Calcule xOz (en °).',
          content: latexContent(`\\widehat{xOy} = ${total}^\\circ \\implies \\widehat{xOz} = \\text{ ?}^\\circ`),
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
          expected: half,
          trapValues: [
            {
              value: total * 2,
              message: 'La bissectrice partage l’angle en deux parts égales (on divise par 2).',
            },
          ],
          hint: 'La bissectrice coupe un angle en deux angles égaux.',
          ruleSummary: [
            'La bissectrice partage un angle en deux angles adjacents de même mesure.',
            `${total}° ÷ 2 = ${half}°.`,
          ],
        } satisfies AngleNumericPayload,
      };
    }
  }

  const isSupp = difficulty === 3 || Math.random() < 0.5;
  const total = isSupp ? 180 : 90;
  const given = isSupp ? randInt(32, 145) : randInt(18, 72);
  const expected = total - given;
  const mot = isSupp ? 'supplémentaires' : 'complémentaires';

  return {
    id: generateExerciseId('ang-cs'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'vocabulaire-angles',
    skillTag: `angles-${mot}`,
    skillLabel: `Angles ${mot}`,
    prompt: {
      instruction: `Deux angles sont ${mot}. L’un mesure ${given}°. Calcule la mesure du second (en °).`,
      content: latexContent(`\\alpha = ${given}^\\circ \\quad (${mot}) \\quad \\implies \\beta = \\text{ ?}^\\circ`),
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
      trapValues: [
        {
          value: (isSupp ? 90 : 180) - given,
          message: isSupp
            ? 'Attention : deux angles supplémentaires font 180° (pas 90° comme les complémentaires).'
            : 'Attention : deux angles complémentaires font 90° (pas 180° comme les supplémentaires).',
        },
      ],
      hint: `Deux angles ${mot} ont une somme égale à ${total}°.`,
      ruleSummary: [
        `Somme de deux angles ${mot} = ${total}°.`,
        `${total}° − ${given}° = ${expected}°.`,
      ],
    } satisfies AngleNumericPayload,
  };
}

export function generateAnglesDroites(difficulty: Difficulty): Exercise {
  const configs: Array<{
    expectedId: string;
    label: string;
    visual: ExerciseVisual;
    rule: string;
    hint: string;
  }> = [
    {
      expectedId: 'opposes',
      label: 'Opposés par le sommet',
      visual: buildTransversalSvg({
        parallel: false,
        q1: 'NE',
        q1SecondOnI1: 'SW',
        label1: 'α',
        label2: 'β',
      }),
      rule: 'Deux angles opposés par le sommet ont le même sommet et des côtés dans le prolongement l’un de l’autre.',
      hint: 'Regarde si les deux angles partagent le même sommet en se faisant face.',
    },
    {
      expectedId: 'alternes-internes',
      label: 'Alternes-internes',
      visual: buildTransversalSvg({
        parallel: difficulty >= 2,
        q1: 'SW',
        q2: 'NE',
        label1: 'α',
        label2: 'β',
      }),
      rule: 'Alternes = de part et d’autre de la sécante (Δ) ; internes = entre les droites (d₁) et (d₂).',
      hint: 'Ils sont entre les deux droites (internes) et chacun d’un côté différent de la sécante (alternes).',
    },
    {
      expectedId: 'correspondants',
      label: 'Correspondants',
      visual: buildTransversalSvg({
        parallel: difficulty >= 2,
        q1: 'NE',
        q2: 'NE',
        label1: 'α',
        label2: 'β',
      }),
      rule: 'Deux angles correspondants sont situés du même côté de (Δ), l’un à l’intérieur et l’autre à l’extérieur.',
      hint: 'Ils occupent « la même position » à chacune des deux intersections.',
    },
    {
      expectedId: 'supplementaires',
      label: 'Adjacents et supplémentaires',
      visual: buildTransversalSvg({
        parallel: true,
        q1: 'NE',
        q1SecondOnI1: 'NW',
        label1: 'α',
        label2: 'β',
      }),
      rule: 'Ces deux angles ont le même sommet, un côté commun et forment un angle plat (180°).',
      hint: 'Ils sont côte à côte le long d’une même droite.',
    },
  ];

  const pool = difficulty === 1 ? configs.slice(0, 3) : configs;
  const chosen = pickRandom(pool);

  const choices = shuffle<ChoiceOption>([
    textChoice('opposes', 'Opposés par le sommet'),
    textChoice('alternes-internes', 'Alternes-internes'),
    textChoice('correspondants', 'Correspondants'),
    textChoice('supplementaires', 'Adjacents et supplémentaires'),
  ]);

  return {
    id: generateExerciseId('ang-pair'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'angles-droites',
    skillTag: `angles-paire-${chosen.expectedId}`,
    skillLabel: 'Reconnaître une paire d’angles',
    prompt: {
      instruction: 'Observe les deux angles α (bleu) et β (orange).',
      content: textContent('Comment appelle-t-on ces deux angles ?'),
      visual: chosen.visual,
    },
    inputKind: 'choice-cards',
    inputConfig: { choices, choiceColumns: 2 },
    payload: {
      kind: 'choice',
      expectedChoiceId: chosen.expectedId,
      expectedLabel: chosen.label,
      choices,
      hint: chosen.hint,
      ruleSummary: [chosen.rule],
    } satisfies AngleChoicePayload,
  };
}

export function generateCalculAngle(difficulty: Difficulty): Exercise {
  const deg = pickRandom([42, 48, 53, 58, 64, 71, 112, 124, 132]);

  if (difficulty === 1) {
    const isOpp = Math.random() < 0.5;
    if (isOpp) {
      return {
        id: generateExerciseId('ang-calc-opp'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'calcul-angle',
        skillTag: 'angles-calcul-opposes',
        skillLabel: 'Calculer un angle opposé par le sommet',
        prompt: {
          instruction: 'Calcule la mesure de l’angle marqué ? (en degrés).',
          content: latexContent(`\\alpha = ${deg}^\\circ \\quad \\implies \\quad ? = \\text{ ?}^\\circ`),
          visual: buildTransversalSvg({
            parallel: false,
            q1: 'NE',
            q1SecondOnI1: 'SW',
            label1: `${deg}°`,
            label2: '?',
          }),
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
          expected: deg,
          hint: 'Deux angles opposés par le sommet ont toujours la même mesure.',
          ruleSummary: [`Angles opposés par le sommet ⇒ ils sont égaux : ${deg}°.`],
        } satisfies AngleNumericPayload,
      };
    }

    const expected = 180 - deg;
    return {
      id: generateExerciseId('ang-calc-supp'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'calcul-angle',
      skillTag: 'angles-calcul-alignes',
      skillLabel: 'Angle supplémentaire sur une droite',
      prompt: {
        instruction: 'Les deux angles forment un angle plat sur la droite (d₁). Donne la mesure orange (en °).',
        content: latexContent(`180^\\circ - ${deg}^\\circ = \\text{ ?}^\\circ`),
        visual: buildTransversalSvg({
          parallel: true,
          q1: 'NE',
          q1SecondOnI1: 'NW',
          label1: `${deg}°`,
          label2: '?',
        }),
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
        hint: 'Un angle plat mesure 180°.',
        ruleSummary: [`180° − ${deg}° = ${expected}°.`],
      } satisfies AngleNumericPayload,
    };
  }

  const acute = randInt(38, 78);
  const obtuse = 180 - acute;

  if (difficulty === 2) {
    const useAltInt = Math.random() < 0.5;
    return {
      id: generateExerciseId('ang-par-n2'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'calcul-angle',
      skillTag: 'angles-calcul-paralleles',
      skillLabel: 'Angles et droites parallèles',
      prompt: {
        instruction: 'Les droites (d₁) et (d₂) sont parallèles. Calcule la mesure de l’angle orange (en °).',
        content: latexContent(`(d_1) \\parallel (d_2) \\quad \\text{et} \\quad \\alpha = ${acute}^\\circ`),
        visual: buildTransversalSvg({
          parallel: true,
          showParallelMarks: true,
          q1: useAltInt ? 'SW' : 'NE',
          q2: 'NE',
          label1: `${acute}°`,
          label2: '?',
        }),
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
        expected: acute,
        trapValues: [
          {
            value: obtuse,
            message: useAltInt
              ? 'Ces deux angles sont alternes-internes entre droites parallèles : ils sont égaux !'
              : 'Ces deux angles sont correspondants entre droites parallèles : ils sont égaux !',
          },
        ],
        hint: useAltInt
          ? 'Repère des angles alternes-internes formés par deux droites parallèles.'
          : 'Repère des angles correspondants formés par deux droites parallèles.',
        ruleSummary: [
          `Comme (d₁) // (d₂), les angles ${useAltInt ? 'alternes-internes' : 'correspondants'} ont la même mesure.`,
          `Donc l’angle orange mesure ${acute}°.`,
        ],
      } satisfies AngleNumericPayload,
    };
  }

  return {
    id: generateExerciseId('ang-par-n3'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'calcul-angle',
    skillTag: 'angles-calcul-paralleles-2etapes',
    skillLabel: 'Calcul d’angle en deux étapes',
    prompt: {
      instruction: 'Les droites (d₁) et (d₂) sont parallèles. Calcule la mesure de l’angle obtus orange (en °).',
      content: latexContent(`(d_1) \\parallel (d_2) \\quad \\text{et} \\quad \\alpha = ${acute}^\\circ`),
      visual: buildTransversalSvg({
        parallel: true,
        showParallelMarks: true,
        q1: 'NE',
        q2: 'NW',
        label1: `${acute}°`,
        label2: '?',
      }),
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
      expected: obtuse,
      trapValues: [
        {
          value: acute,
          message:
            'Attention ! L’angle bleu est aigu et l’angle orange est obtus : ils sont supplémentaires, pas égaux.',
        },
      ],
      hint: 'Trouve d’abord l’angle correspondant, puis utilise l’angle plat de 180°.',
      ruleSummary: [
        `1. Par parallélisme, l’angle correspondant à l’angle bleu (${acute}°) mesure aussi ${acute}°.`,
        `2. L’angle orange lui est supplémentaire sur (d₂) : 180° − ${acute}° = ${obtuse}°.`,
      ],
    } satisfies AngleNumericPayload,
  };
}

export function generateProuverParallelisme(difficulty: Difficulty): Exercise {
  const isParallel = Math.random() < 0.5;
  const a1 = randInt(42, 74);
  const delta = pickRandom([3, 4, 5, 6]);
  const useCorresponding = Math.random() < 0.5;

  if (difficulty <= 2) {
    const a2 = isParallel ? a1 : a1 + delta;
    const pairWord = useCorresponding ? 'correspondants' : 'alternes-internes';
    const expectedId = isParallel ? 'oui-egal' : 'non-diff';
    const expectedLabel = isParallel
      ? `Oui, car les angles ${pairWord} ont la même mesure`
      : `Non, car les angles ${pairWord} n’ont pas la même mesure`;

    const choices = shuffle<ChoiceOption>([
      textChoice('oui-egal', `Oui, car les angles ${pairWord} ont la même mesure`),
      textChoice('non-diff', `Non, car les angles ${pairWord} n’ont pas la même mesure`),
      textChoice('oui-toujours', 'Oui, car une sécante forme toujours des droites parallèles'),
      textChoice('impossible', 'On ne peut pas savoir sans mesurer les longueurs'),
    ]);

    return {
      id: generateExerciseId('ang-prouver'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'prouver-parallelisme',
      skillTag: 'angles-prouver-parallelisme',
      skillLabel: 'Prouver que deux droites sont parallèles',
      prompt: {
        instruction: 'Les droites (d₁) et (d₂) sont-elles parallèles ?',
        content: latexContent(`\\alpha = ${a1}^\\circ \\quad \\text{et} \\quad \\beta = ${a2}^\\circ`),
        visual: buildTransversalSvg({
          parallel: isParallel,
          q1: useCorresponding ? 'NE' : 'SW',
          q2: 'NE',
          label1: `${a1}°`,
          label2: `${a2}°`,
        }),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'choice',
        expectedChoiceId: expectedId,
        expectedLabel,
        choices,
        hint: `Compare les mesures des deux angles ${pairWord}.`,
        ruleSummary: [
          isParallel
            ? `Les deux angles ${pairWord} mesurent tous les deux ${a1}°. Donc (d₁) // (d₂).`
            : `Les deux angles ${pairWord} mesurent ${a1}° et ${a2}° (mesures différentes). Donc (d₁) et (d₂) ne sont pas parallèles.`,
        ],
      } satisfies AngleChoicePayload,
    };
  }

  const obtus1 = 180 - a1;
  const a2 = isParallel ? a1 : a1 + delta;
  const expectedId = isParallel ? 'oui' : 'non';
  const expectedLabel = isParallel
    ? `Oui, car 180° − ${obtus1}° = ${a1}°, donc les angles correspondants sont égaux`
    : `Non, car 180° − ${obtus1}° = ${a1}° ≠ ${a2}°`;

  const choices = shuffle<ChoiceOption>([
    textChoice('oui', `Oui, car 180° − ${obtus1}° = ${a1}°, donc les angles correspondants sont égaux`),
    textChoice('non', `Non, car 180° − ${obtus1}° = ${a1}° ≠ ${a2}°`),
    textChoice('trap1', `Non, car ${obtus1}° ≠ ${a2}°`),
    textChoice('trap2', 'Oui, car la somme des deux angles dépasse 150°'),
  ]);

  return {
    id: generateExerciseId('ang-prouver-n3'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'prouver-parallelisme',
    skillTag: 'angles-prouver-parallelisme-2etapes',
    skillLabel: 'Prouver le parallélisme en deux étapes',
    prompt: {
      instruction: 'Les droites (d₁) et (d₂) sont-elles parallèles ?',
      content: latexContent(
        `\\alpha\\text{ (obtus)} = ${obtus1}^\\circ \\quad \\text{et} \\quad \\beta\\text{ (aigu)} = ${a2}^\\circ`,
      ),
      visual: buildTransversalSvg({
        parallel: isParallel,
        q1: 'NW',
        q2: 'NE',
        label1: `${obtus1}°`,
        label2: `${a2}°`,
      }),
    },
    inputKind: 'choice-cards',
    inputConfig: { choices, choiceColumns: 2 },
    payload: {
      kind: 'choice',
      expectedChoiceId: expectedId,
      expectedLabel,
      choices,
      hint: `Calcule d’abord l’angle adjacent supplémentaire de ${obtus1}° sur la droite (d₁).`,
      ruleSummary: [
        `Sur (d₁), l’angle adjacent à ${obtus1}° mesure 180° − ${obtus1}° = ${a1}°.`,
        isParallel
          ? `Il est égal à son angle correspondant (${a2}°), donc (d₁) // (d₂).`
          : `Il est différent de son angle correspondant (${a2}°), donc les droites ne sont pas parallèles.`,
      ],
    } satisfies AngleChoicePayload,
  };
}

export function validateAngles(exercise: Exercise, userAnswer: unknown): ValidationResult {
  const payload = exercise.payload as AnglesPayload;

  if (payload.kind === 'numeric') {
    const val = parseIntInput(userAnswer);
    if (val === null) {
      return {
        isCorrect: false,
        feedback: 'Saisis une mesure entière en degrés.',
        expectedDisplay: textContent(`${payload.expected}°`),
        userDisplay: textContent('Réponse invalide'),
      };
    }
    const isCorrect = val === payload.expected;
    const trap = payload.trapValues?.find((t) => t.value === val);
    return {
      isCorrect,
      feedback: isCorrect
        ? `Bravo ! L’angle mesure bien ${payload.expected}°.`
        : trap
          ? trap.message
          : `Ce n’est pas ${val}°. Vérifie ta relation entre les angles.`,
      hint: payload.hint,
      expectedDisplay: textContent(`${payload.expected}°`),
      userDisplay: textContent(`${val}°`),
      decomposition: makeDecomposition('Règle utilisée', payload.ruleSummary),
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
    feedback: isCorrect ? `Exact ! ${payload.expectedLabel}.` : 'Ce n’est pas la bonne justification.',
    hint: payload.hint,
    expectedDisplay: textContent(payload.expectedLabel),
    userDisplay: chosen.content,
    decomposition: makeDecomposition('Justification géométrique', payload.ruleSummary),
  };
}
