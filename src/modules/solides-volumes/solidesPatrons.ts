import type {
  ChoiceOption,
  Difficulty,
  Exercise,
  ExerciseVisual,
  GeometryPrimitive,
} from '../../core/types';
import {
  generateExerciseId,
  latexContent,
  pickRandom,
  pushIsoCube,
  randInt,
  shuffle,
  textChoice,
  textContent,
} from './helpers';

const MODULE_ID = 'solides-volumes';

export interface SolideNumericPayload {
  kind: 'numeric';
  expected: number;
  unit: string;
  tolerance?: number;
  trapValues?: Array<{ value: number; message: string }>;
  hint: string;
  ruleSummary: string[];
}

export interface SolideChoicePayload {
  kind: 'choice';
  expectedChoiceId: string;
  expectedLabel: string;
  choices: ChoiceOption[];
  hint: string;
  ruleSummary: string[];
}

export type SolidesPayload = SolideNumericPayload | SolideChoicePayload;

function buildIsoStackVisual(heights: number[][]): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [];
  const rows = heights.length;
  const cols = heights[0]!.length;
  const originX = 165;
  const originY = 92;

  for (let gx = 0; gx < rows; gx++) {
    for (let gy = 0; gy < cols; gy++) {
      const h = heights[gx]![gy]!;
      for (let gz = 0; gz < h; gz++) {
        pushIsoCube(primitives, gx, gy, gz, originX, originY, 22);
      }
    }
  }

  return {
    kind: 'geometry-svg',
    width: 330,
    height: 185,
    ariaLabel: 'Empilement de cubes en perspective',
    primitives,
  };
}

function buildCubeNetVisual(valid: boolean): ExerciseVisual {
  const s = 26;
  const ox = 82;
  const oy = 46;
  const squares: Array<[number, number]> = valid
    ? [
        [1, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [3, 1],
        [2, 2],
      ]
    : [
        [1, 0],
        [2, 0],
        [0, 1],
        [1, 1],
        [2, 1],
        [3, 1],
      ];

  const primitives: GeometryPrimitive[] = squares.map(([col, row]) => ({
    kind: 'rect',
    x: ox + col * s,
    y: oy + row * s,
    width: s,
    height: s,
    fill: col === 1 && row === 1 ? 'amber-soft' : 'indigo-soft',
    stroke: 'slate',
    strokeWidth: 1.8,
  }));

  return {
    kind: 'geometry-svg',
    width: 280,
    height: 155,
    ariaLabel: 'Patron proposé composé de 6 carrés',
    primitives,
  };
}

function buildCylinderNetVisual(valid: boolean): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [
    {
      kind: 'rect',
      x: 95,
      y: 56,
      width: 130,
      height: 54,
      fill: 'indigo-soft',
      stroke: 'slate',
      strokeWidth: 2,
    },
    {
      kind: 'circle',
      cx: 160,
      cy: 34,
      r: 22,
      fill: 'emerald-soft',
      stroke: 'slate',
      strokeWidth: 2,
    },
    {
      kind: 'circle',
      cx: valid ? 160 : 210,
      cy: valid ? 132 : 34,
      r: 22,
      fill: 'emerald-soft',
      stroke: 'slate',
      strokeWidth: 2,
    },
  ];

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 165,
    ariaLabel: 'Patron proposé avec un rectangle et deux disques',
    primitives,
  };
}

function buildPrismNetVisual(): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [
    { kind: 'rect', x: 75, y: 54, width: 52, height: 64, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'rect', x: 127, y: 54, width: 52, height: 64, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'rect', x: 179, y: 54, width: 52, height: 64, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'polygon', points: '127,54 179,54 153,16', fill: 'amber-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'polygon', points: '127,118 179,118 153,156', fill: 'amber-soft', stroke: 'slate', strokeWidth: 2 },
  ];

  return {
    kind: 'geometry-svg',
    width: 310,
    height: 172,
    ariaLabel: 'Patron composé de trois rectangles et deux triangles',
    primitives,
  };
}

export function generateSolidesPatrons(difficulty: Difficulty): Exercise {
  if (difficulty === 1) {
    if (Math.random() < 0.6) {
      const h00 = randInt(2, 3);
      const h01 = randInt(1, h00);
      const h10 = randInt(1, h00);
      const h11 = randInt(0, Math.min(h01, h10));
      const total = h00 + h01 + h10 + h11;

      return {
        id: generateExerciseId('sol-cubes1'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'solides-patrons',
        skillTag: 'solides-compter-cubes',
        skillLabel: 'Compter les cubes d’un empilement',
        prompt: {
          instruction: 'Compte tous les petits cubes (sans trou caché sous les colonnes).',
          content: textContent('Combien de cubes composent cet assemblage ?'),
          visual: buildIsoStackVisual([
            [h00, h01],
            [h10, h11],
          ]),
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          allowNegative: false,
          placeholder: 'Nombre de cubes…',
        },
        payload: {
          kind: 'numeric',
          expected: total,
          unit: 'cubes',
          hint: 'Compte colonne par colonne en additionnant les hauteurs (sans oublier les cubes sous la colonne du fond).',
          ruleSummary: [
            `Hauteurs des colonnes : ${h00}, ${h01}, ${h10}${h11 > 0 ? `, ${h11}` : ''}.`,
            `Total = ${h00} + ${h01} + ${h10} + ${h11} = ${total} cubes.`,
          ],
        } satisfies SolideNumericPayload,
      };
    }

    const choices = shuffle<ChoiceOption>([
      textChoice('prisme', 'Un prisme droit à base triangulaire'),
      textChoice('cylindre', 'Un cylindre de révolution'),
      textChoice('cube', 'Un cube'),
      textChoice('pave', 'Un pavé droit'),
    ]);

    return {
      id: generateExerciseId('sol-pat-prisme'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'solides-patrons',
      skillTag: 'solides-patron-prisme',
      skillLabel: 'Reconnaître le patron d’un prisme droit',
      prompt: {
        instruction: 'Observe les faces de ce patron.',
        content: textContent('Quel solide obtient-on en pliant ce patron ?'),
        visual: buildPrismNetVisual(),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'choice',
        expectedChoiceId: 'prisme',
        expectedLabel: 'Un prisme droit à base triangulaire',
        choices,
        hint: 'Repère les deux bases identiques (triangles) et les faces latérales (rectangles).',
        ruleSummary: [
          'Un prisme droit à base triangulaire a 2 bases triangulaires superposables et 3 faces latérales rectangulaires.',
        ],
      } satisfies SolideChoicePayload,
    };
  }

  if (difficulty === 2) {
    const sub = pickRandom(['patron-cube', 'patron-cylindre', 'cubes'] as const);

    if (sub === 'patron-cube') {
      const valid = Math.random() < 0.5;
      const expectedId = valid ? 'oui' : 'non';
      const expectedLabel = valid
        ? 'Oui, c’est bien un patron de cube'
        : 'Non, deux faces vont se chevaucher au pliage';

      const choices = shuffle<ChoiceOption>([
        textChoice('oui', 'Oui, c’est bien un patron de cube'),
        textChoice('non', 'Non, deux faces vont se chevaucher au pliage'),
        textChoice('trap1', 'Non, il manque une septième face'),
        textChoice('trap2', 'Oui, c’est le patron d’un prisme'),
      ]);

      return {
        id: generateExerciseId('sol-pat-cube'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'solides-patrons',
        skillTag: 'solides-patron-cube',
        skillLabel: 'Valider un patron de cube',
        prompt: {
          instruction: 'Visualise le pliage des 6 carrés.',
          content: textContent('Cette figure est-elle un patron valide d’un cube ?'),
          visual: buildCubeNetVisual(valid),
        },
        inputKind: 'choice-cards',
        inputConfig: { choices, choiceColumns: 2 },
        payload: {
          kind: 'choice',
          expectedChoiceId: expectedId,
          expectedLabel,
          choices,
          hint: 'Imagine plier la bande centrale de 4 carrés : où vont se fermer les deux autres carrés ?',
          ruleSummary: [
            valid
              ? 'Les deux faces latérales sont de part et d’autre de la bande de 4 carrés : elles ferment bien le cube sans se superposer.'
              : 'Les deux faces sont du MÊME côté de la bande : au pliage, elles recouvrent le même côté et laissent l’autre ouvert !',
          ],
        } satisfies SolideChoicePayload,
      };
    }

    if (sub === 'patron-cylindre') {
      const valid = Math.random() < 0.5;
      const expectedId = valid ? 'oui' : 'non';
      const expectedLabel = valid
        ? 'Oui, c’est un patron possible d’un cylindre'
        : 'Non, les deux disques sont du même côté du rectangle';

      const choices = shuffle<ChoiceOption>([
        textChoice('oui', 'Oui, c’est un patron possible d’un cylindre'),
        textChoice('non', 'Non, les deux disques sont du même côté du rectangle'),
        textChoice('trap1', 'Non, il faut un carré et non un rectangle'),
        textChoice('trap2', 'Oui, c’est le patron d’un pavé droit'),
      ]);

      return {
        id: generateExerciseId('sol-pat-cyl'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'solides-patrons',
        skillTag: 'solides-patron-cylindre',
        skillLabel: 'Valider un patron de cylindre',
        prompt: {
          instruction: 'Observe la position des deux disques de base.',
          content: textContent('Peut-on fabriquer un cylindre fermé avec ce patron ?'),
          visual: buildCylinderNetVisual(valid),
        },
        inputKind: 'choice-cards',
        inputConfig: { choices, choiceColumns: 2 },
        payload: {
          kind: 'choice',
          expectedChoiceId: expectedId,
          expectedLabel,
          choices,
          hint: 'Les deux disques de base doivent fermer les deux extrémités opposées du rectangle enroulé.',
          ruleSummary: [
            valid
              ? 'Les deux disques sont placés de part et d’autre du rectangle (sur des côtés opposés).'
              : 'Les deux disques sont du même côté : il est impossible de fermer les deux bouts du cylindre.',
          ],
        } satisfies SolideChoicePayload,
      };
    }
  }

  const row0 = [randInt(2, 3), randInt(2, 3), randInt(1, 2)] as [number, number, number];
  const row1 = [randInt(1, 2), randInt(1, 2), randInt(0, 1)] as [number, number, number];
  row0[1] = Math.min(row0[0], row0[1]);
  row0[2] = Math.min(row0[1], row0[2]);
  row1[0] = Math.min(row0[0], row1[0]);
  row1[1] = Math.min(row0[1], row1[0], row1[1]);
  row1[2] = Math.min(row0[2], row1[1], row1[2]);
  const heights = [row0, row1];

  const currentTotal = heights.flat().reduce((a, b) => a + b, 0);

  if (difficulty === 3 && Math.random() < 0.5) {
    const boxTotal = 2 * 3 * 3;
    const missing = boxTotal - currentTotal;
    return {
      id: generateExerciseId('sol-cubes-comp'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'solides-patrons',
      skillTag: 'solides-completer-pave',
      skillLabel: 'Compléter un pavé de cubes',
      prompt: {
        instruction: 'Combien de cubes manque-t-il pour former un pavé complet ?',
        content: latexContent('2 \\times 3 \\times 3 = 18\\text{ cubes au total}'),
        visual: buildIsoStackVisual(heights),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: false,
        placeholder: 'Cubes manquants…',
      },
      payload: {
        kind: 'numeric',
        expected: missing,
        unit: 'cubes',
        trapValues: [
          {
            value: currentTotal,
            message: `Attention : ${currentTotal} est le nombre de cubes déjà présents, on te demande ceux qui MANQUENT !`,
          },
        ],
        hint: 'Compte d’abord le nombre de cubes présents, puis soustrais à 18.',
        ruleSummary: [
          `Cubes déjà présents : ${currentTotal}.`,
          'Pavé complet (2 × 3 × 3) : 18 cubes.',
          `Cubes manquants : 18 − ${currentTotal} = ${missing} cubes.`,
        ],
      } satisfies SolideNumericPayload,
    };
  }

  return {
    id: generateExerciseId('sol-cubes3'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'solides-patrons',
    skillTag: 'solides-compter-cubes',
    skillLabel: 'Compter les cubes d’un grand empilement',
    prompt: {
      instruction: 'Compte tous les cubes (sans trou caché).',
      content: textContent('Combien de cubes composent cette construction ?'),
      visual: buildIsoStackVisual(heights),
    },
    inputKind: 'math-editor',
    inputConfig: {
      allowFraction: false,
      allowOperators: false,
      allowParens: false,
      allowDecimal: false,
      allowNegative: false,
      placeholder: 'Nombre de cubes…',
    },
    payload: {
      kind: 'numeric',
      expected: currentTotal,
      unit: 'cubes',
      hint: 'Additionne les cubes étage par étage ou colonne par colonne.',
      ruleSummary: [
        `Ligne arrière : ${row0.join(' + ')} = ${row0.reduce((a, b) => a + b, 0)}.`,
        `Ligne avant : ${row1.join(' + ')} = ${row1.reduce((a, b) => a + b, 0)}.`,
        `Total = ${currentTotal} cubes.`,
      ],
    } satisfies SolideNumericPayload,
  };
}
