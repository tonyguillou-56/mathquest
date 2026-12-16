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
  randInt,
  shuffle,
  textChoice,
  textContent,
} from './helpers';

const MODULE_ID = 'triangles-parallelogrammes';

export interface TriangleNumericPayload {
  kind: 'numeric';
  expected: number;
  unit: string;
  trapValues?: Array<{ value: number; message: string }>;
  hint: string;
  ruleSummary: string[];
}

export interface TriangleChoicePayload {
  kind: 'choice';
  expectedChoiceId: string;
  expectedLabel: string;
  choices: ChoiceOption[];
  hint: string;
  ruleSummary: string[];
}

export type TrianglePayload = TriangleNumericPayload | TriangleChoicePayload;

function makeTriangleVisual(options: {
  labelA?: string;
  labelB?: string;
  labelC?: string;
  isosceles?: boolean;
  rightAngleAtB?: boolean;
}): ExerciseVisual {
  const ax = 155;
  const ay = 34;
  const bx = 65;
  const by = 148;
  const cx = 255;
  const cy = 148;

  const primitives: GeometryPrimitive[] = [
    {
      kind: 'polygon',
      points: `${ax},${ay} ${bx},${by} ${cx},${cy}`,
      fill: 'indigo-soft',
      stroke: 'slate',
      strokeWidth: 2.3,
    },
    { kind: 'text', x: ax, y: ay - 10, text: 'A', bold: true, size: 13 },
    { kind: 'text', x: bx - 12, y: by + 6, text: 'B', bold: true, size: 13 },
    { kind: 'text', x: cx + 12, y: cy + 6, text: 'C', bold: true, size: 13 },
  ];

  if (options.isosceles) {
    primitives.push(
      { kind: 'line', x1: 103, y1: 86, x2: 117, y2: 96, stroke: 'rose', strokeWidth: 2 },
      { kind: 'line', x1: 198, y1: 96, x2: 212, y2: 86, stroke: 'rose', strokeWidth: 2 },
    );
  }

  if (options.rightAngleAtB) {
    primitives.push({
      kind: 'rect',
      x: bx,
      y: by - 16,
      width: 16,
      height: 16,
      fill: 'amber-soft',
      stroke: 'amber',
      strokeWidth: 1.5,
    });
  }

  if (options.labelA) {
    primitives.push({
      kind: 'text',
      x: ax,
      y: ay + 32,
      text: options.labelA,
      bold: true,
      color: options.labelA === '?' ? 'amber' : 'indigo',
      size: 12,
    });
  }
  if (options.labelB) {
    primitives.push({
      kind: 'text',
      x: bx + 32,
      y: by - 10,
      text: options.labelB,
      bold: true,
      color: options.labelB === '?' ? 'amber' : 'indigo',
      size: 12,
    });
  }
  if (options.labelC) {
    primitives.push({
      kind: 'text',
      x: cx - 34,
      y: cy - 10,
      text: options.labelC,
      bold: true,
      color: options.labelC === '?' ? 'amber' : 'indigo',
      size: 12,
    });
  }

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 175,
    ariaLabel: 'Triangle ABC avec mesures d’angles',
    primitives,
  };
}

export function generateAnglesTriangle(difficulty: Difficulty): Exercise {
  if (difficulty === 1) {
    const b = randInt(32, 76);
    const c = randInt(28, 72);
    const a = 180 - b - c;

    return {
      id: generateExerciseId('tri-ang1'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'angles-triangle',
      skillTag: 'triangle-somme-angles',
      skillLabel: 'Somme des angles d’un triangle',
      prompt: {
        instruction: 'Calcule la mesure de l’angle Â dans le triangle ABC (en °).',
        content: latexContent(`\\widehat{B} = ${b}^\\circ \\quad \\text{et} \\quad \\widehat{C} = ${c}^\\circ`),
        visual: makeTriangleVisual({ labelA: '?', labelB: `${b}°`, labelC: `${c}°` }),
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
        expected: a,
        unit: '°',
        hint: 'Dans tout triangle, la somme des trois angles vaut 180°.',
        ruleSummary: [
          'Dans le triangle ABC : Â + B̂ + Ĉ = 180°.',
          `B̂ + Ĉ = ${b}° + ${c}° = ${b + c}°.`,
          `Â = 180° − ${b + c}° = ${a}°.`,
        ],
      } satisfies TriangleNumericPayload,
    };
  }

  if (difficulty === 2) {
    const variant = pickRandom(['iso-base', 'iso-sommet', 'equilateral'] as const);
    if (variant === 'equilateral') {
      return {
        id: generateExerciseId('tri-equi'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'angles-triangle',
        skillTag: 'triangle-equilateral-angle',
        skillLabel: 'Angles d’un triangle équilatéral',
        prompt: {
          instruction: 'Un triangle ABC a ses trois côtés de même longueur.',
          content: textContent('Quelle est la mesure de chacun de ses angles (en °) ?'),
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
          expected: 60,
          unit: '°',
          hint: 'Les 3 angles sont égaux et leur somme fait 180°.',
          ruleSummary: ['180° ÷ 3 = 60° pour chacun des trois angles.'],
        } satisfies TriangleNumericPayload,
      };
    }

    if (variant === 'iso-base') {
      const base = randInt(34, 78);
      const apex = 180 - 2 * base;
      return {
        id: generateExerciseId('tri-iso-b'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'angles-triangle',
        skillTag: 'triangle-isocele-angle',
        skillLabel: 'Angles d’un triangle isocèle',
        prompt: {
          instruction: 'Le triangle ABC est isocèle en A (AB = AC). Calcule l’angle principal Â (en °).',
          content: latexContent(`AB = AC \\quad \\text{et} \\quad \\widehat{B} = ${base}^\\circ`),
          visual: makeTriangleVisual({ isosceles: true, labelA: '?', labelB: `${base}°` }),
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
          expected: apex,
          unit: '°',
          trapValues: [
            {
              value: 180 - base,
              message: `Attention ! Il y a DEUX angles à la base égaux à ${base}°.`,
            },
          ],
          hint: 'Dans un triangle isocèle, les deux angles à la base ont la même mesure.',
          ruleSummary: [
            `Triangle isocèle en A ⇒ Ĉ = B̂ = ${base}°.`,
            `Â = 180° − 2 × ${base}° = 180° − ${2 * base}° = ${apex}°.`,
          ],
        } satisfies TriangleNumericPayload,
      };
    }

    const halfSum = randInt(28, 72);
    const apex = 180 - 2 * halfSum;
    return {
      id: generateExerciseId('tri-iso-s'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'angles-triangle',
      skillTag: 'triangle-isocele-angle-base',
      skillLabel: 'Angle à la base d’un triangle isocèle',
      prompt: {
        instruction: 'Le triangle ABC est isocèle en A (AB = AC). Calcule l’angle à la base B̂ (en °).',
        content: latexContent(`AB = AC \\quad \\text{et} \\quad \\widehat{A} = ${apex}^\\circ`),
        visual: makeTriangleVisual({ isosceles: true, labelA: `${apex}°`, labelB: '?' }),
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
        expected: halfSum,
        unit: '°',
        trapValues: [
          {
            value: 180 - apex,
            message: `N’oublie pas de diviser par 2 car ${180 - apex}° est la somme des DEUX angles égaux B̂ et Ĉ !`,
          },
        ],
        hint: 'Retranche l’angle Â à 180°, puis partage équitablement entre les deux angles à la base.',
        ruleSummary: [
          `B̂ + Ĉ = 180° − ${apex}° = ${180 - apex}°.`,
          `Comme B̂ = Ĉ, B̂ = ${180 - apex}° ÷ 2 = ${halfSum}°.`,
        ],
      } satisfies TriangleNumericPayload,
    };
  }

  if (Math.random() < 0.55) {
    const constructible = Math.random() < 0.5;
    const a = randInt(4, 8);
    const b = randInt(5, 9);
    const c = constructible ? randInt(Math.max(a, b), a + b - 1) : a + b + pickRandom([0, 1, 3]);
    const sides = shuffle([a, b, c]);
    const maxSide = Math.max(...sides);
    const sumOther = a + b + c - maxSide;
    const isDegenerate = maxSide === sumOther;

    const expectedId = constructible ? 'oui' : 'non';
    const expectedLabel = constructible
      ? `Oui, car ${maxSide} < ${sumOther}`
      : isDegenerate
        ? `Non (points alignés), car ${maxSide} = ${sumOther}`
        : `Non, car ${maxSide} > ${sumOther}`;

    const choices = shuffle<ChoiceOption>([
      textChoice('oui', `Oui, car ${maxSide} < ${sumOther}`),
      textChoice(
        'non',
        isDegenerate
          ? `Non (points alignés), car ${maxSide} = ${sumOther}`
          : `Non, car ${maxSide} > ${sumOther}`,
      ),
      textChoice(
        'trap1',
        constructible
          ? 'Non, car la somme est inférieure à 25'
          : 'Oui, car trois longueurs forment toujours un triangle',
      ),
      textChoice('trap2', 'Impossible à savoir sans les angles'),
    ]);

    return {
      id: generateExerciseId('tri-ineg'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'angles-triangle',
      skillTag: 'triangle-inegalite',
      skillLabel: 'Inégalité triangulaire',
      prompt: {
        instruction: 'Peut-on construire un triangle (non aplati) avec ces trois longueurs ?',
        content: latexContent(`${sides[0]}\\text{ cm} \\quad ; \\quad ${sides[1]}\\text{ cm} \\quad ; \\quad ${sides[2]}\\text{ cm}`),
      },
      inputKind: 'choice-cards',
      inputConfig: { choices, choiceColumns: 2 },
      payload: {
        kind: 'choice',
        expectedChoiceId: expectedId,
        expectedLabel,
        choices,
        hint: 'Compare la plus grande longueur à la somme des deux autres.',
        ruleSummary: [
          `Plus long côté : ${maxSide} cm.`,
          `Somme des deux autres côtés : ${sumOther} cm.`,
          constructible
            ? `${maxSide} < ${sumOther}, l’inégalité triangulaire est vérifiée.`
            : `${maxSide} ≥ ${sumOther}, les deux petits côtés sont trop courts (ou alignés).`,
        ],
      } satisfies TriangleChoicePayload,
    };
  }

  const scenario = pickRandom([
    {
      a1: 42,
      a2: 48,
      id: 'rect',
      label: 'Triangle rectangle (car le 3e angle mesure 90°)',
      why: '180° − (42° + 48°) = 90°, donc le triangle possède un angle droit.',
    },
    {
      a1: 52,
      a2: 76,
      id: 'iso',
      label: 'Triangle isocèle (car le 3e angle mesure 52°)',
      why: '180° − (52° + 76°) = 52° : deux angles sont égaux, donc le triangle est isocèle.',
    },
    {
      a1: 45,
      a2: 45,
      id: 'rect-iso',
      label: 'Triangle rectangle isocèle (angles 45°, 45°, 90°)',
      why: '180° − (45° + 45°) = 90° et deux angles sont égaux : il est rectangle et isocèle.',
    },
    {
      a1: 60,
      a2: 60,
      id: 'equi',
      label: 'Triangle équilatéral (trois angles de 60°)',
      why: '180° − (60° + 60°) = 60° : les trois angles valent 60°.',
    },
  ]);

  const choices = shuffle<ChoiceOption>([
    textChoice('rect', 'Triangle rectangle (car le 3e angle mesure 90°)'),
    textChoice('iso', 'Triangle isocèle (car le 3e angle mesure 52°)'),
    textChoice('rect-iso', 'Triangle rectangle isocèle (angles 45°, 45°, 90°)'),
    textChoice('equi', 'Triangle équilatéral (trois angles de 60°)'),
  ]);

  return {
    id: generateExerciseId('tri-nature-ang'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'angles-triangle',
    skillTag: 'triangle-nature-par-angles',
    skillLabel: 'Nature d’un triangle par ses angles',
    prompt: {
      instruction: 'Calcule le 3e angle pour déduire la nature précise de ce triangle.',
      content: latexContent(`\\alpha = ${scenario.a1}^\\circ \\quad \\text{et} \\quad \\beta = ${scenario.a2}^\\circ`),
    },
    inputKind: 'choice-cards',
    inputConfig: { choices, choiceColumns: 2 },
    payload: {
      kind: 'choice',
      expectedChoiceId: scenario.id,
      expectedLabel: scenario.label,
      choices,
      hint: 'Calcule d’abord le 3e angle en soustrayant la somme des deux angles à 180°.',
      ruleSummary: [scenario.why],
    } satisfies TriangleChoicePayload,
  };
}

function buildRemarkableLineVisual(kind: 'hauteur' | 'mediane' | 'mediatrice'): ExerciseVisual {
  const ax = 170;
  const ay = 34;
  const bx = 55;
  const by = 148;
  const cx = 265;
  const cy = 148;
  const mx = (bx + cx) / 2;

  const primitives: GeometryPrimitive[] = [
    {
      kind: 'polygon',
      points: `${ax},${ay} ${bx},${by} ${cx},${cy}`,
      fill: 'slate-soft',
      stroke: 'slate',
      strokeWidth: 2,
    },
    { kind: 'text', x: ax, y: ay - 10, text: 'A', bold: true, size: 12 },
    { kind: 'text', x: bx - 12, y: by + 6, text: 'B', bold: true, size: 12 },
    { kind: 'text', x: cx + 12, y: cy + 6, text: 'C', bold: true, size: 12 },
  ];

  if (kind === 'hauteur') {
    primitives.push(
      { kind: 'line', x1: ax, y1: ay, x2: ax, y2: by, stroke: 'rose', strokeWidth: 2.5 },
      {
        kind: 'rect',
        x: ax,
        y: by - 14,
        width: 14,
        height: 14,
        fill: 'amber-soft',
        stroke: 'amber',
        strokeWidth: 1.5,
      },
      { kind: 'text', x: ax, y: by + 16, text: 'H', bold: true, color: 'rose', size: 12 },
    );
  } else if (kind === 'mediane') {
    primitives.push(
      { kind: 'line', x1: ax, y1: ay, x2: mx, y2: by, stroke: 'indigo', strokeWidth: 2.5 },
      { kind: 'dot', cx: mx, cy: by, r: 3.5, color: 'indigo' },
      { kind: 'text', x: mx, y: by + 16, text: 'M', bold: true, color: 'indigo', size: 12 },
      { kind: 'line', x1: 103, y1: by - 5, x2: 111, y2: by + 5, stroke: 'emerald', strokeWidth: 2 },
      { kind: 'line', x1: 209, y1: by - 5, x2: 217, y2: by + 5, stroke: 'emerald', strokeWidth: 2 },
    );
  } else {
    primitives.push(
      { kind: 'line', x1: mx, y1: 18, x2: mx, y2: 170, stroke: 'emerald', strokeWidth: 2.5 },
      {
        kind: 'rect',
        x: mx,
        y: by - 14,
        width: 14,
        height: 14,
        fill: 'amber-soft',
        stroke: 'amber',
        strokeWidth: 1.5,
      },
      { kind: 'line', x1: 103, y1: by - 5, x2: 111, y2: by + 5, stroke: 'emerald', strokeWidth: 2 },
      { kind: 'line', x1: 209, y1: by - 5, x2: 217, y2: by + 5, stroke: 'emerald', strokeWidth: 2 },
    );
  }

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 180,
    ariaLabel: 'Triangle ABC avec une droite remarquable tracée',
    primitives,
  };
}

export function generateDroitesRemarquables(difficulty: Difficulty): Exercise {
  if (difficulty === 3 && Math.random() < 0.5) {
    const halfArea = randInt(9, 28);
    const totalArea = halfArea * 2;
    return {
      id: generateExerciseId('tri-med-aire'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'droites-remarquables',
      skillTag: 'triangle-mediane-aire',
      skillLabel: 'Médiane et partage d’aire',
      prompt: {
        instruction: '[AM] est la médiane issue de A (M milieu de [BC]). Calcule l’aire de ABM (en cm²).',
        content: latexContent(`\\text{Aire}(ABC) = ${totalArea}\\text{ cm}^2 \\implies \\text{Aire}(ABM) = \\text{ ? cm}^2`),
        visual: buildRemarkableLineVisual('mediane'),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: false,
        placeholder: 'Aire en cm²…',
      },
      payload: {
        kind: 'numeric',
        expected: halfArea,
        unit: 'cm²',
        trapValues: [
          { value: totalArea, message: 'ABM ne représente que la moitié du triangle ABC.' },
        ],
        hint: 'ABM et AMC ont la même base (BM = MC) et la même hauteur issue de A.',
        ruleSummary: [
          'Une médiane partage un triangle en deux triangles de même aire.',
          `Aire(ABM) = ${totalArea} ÷ 2 = ${halfArea} cm².`,
        ],
      } satisfies TriangleNumericPayload,
    };
  }

  const items: Array<{
    kind: 'hauteur' | 'mediane' | 'mediatrice';
    label: string;
    why: string;
    hint: string;
  }> = [
    {
      kind: 'hauteur',
      label: 'La hauteur issue de A',
      why: 'Elle passe par le sommet A et est perpendiculaire au côté opposé (BC).',
      hint: 'Regarde si la droite passe par A et s’il y a un angle droit.',
    },
    {
      kind: 'mediane',
      label: 'La médiane issue de A',
      why: 'Elle passe par le sommet A et le milieu M du côté opposé [BC] (sans angle droit obligatoire).',
      hint: 'Regarde les codages de milieu [BM] = [MC] et le sommet A.',
    },
    {
      kind: 'mediatrice',
      label: 'La médiatrice du segment [BC]',
      why: 'Elle coupe [BC] perpendiculairement en son milieu, sans passer par le sommet A.',
      hint: 'Il y a à la fois l’angle droit et le codage du milieu sur [BC], et elle ne passe pas par A.',
    },
  ];

  const chosen = pickRandom(items);
  const choices = shuffle<ChoiceOption>([
    textChoice('hauteur', 'La hauteur issue de A'),
    textChoice('mediane', 'La médiane issue de A'),
    textChoice('mediatrice', 'La médiatrice du segment [BC]'),
    textChoice('bissectrice', 'La bissectrice de l’angle Â'),
  ]);

  return {
    id: generateExerciseId('tri-droite'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'droites-remarquables',
    skillTag: `triangle-${chosen.kind}`,
    skillLabel: 'Reconnaître hauteur, médiane ou médiatrice',
    prompt: {
      instruction: 'Observe les codages de la figure.',
      content: textContent('Quelle est cette droite remarquable tracée en couleur ?'),
      visual: buildRemarkableLineVisual(chosen.kind),
    },
    inputKind: 'choice-cards',
    inputConfig: { choices, choiceColumns: 2 },
    payload: {
      kind: 'choice',
      expectedChoiceId: chosen.kind,
      expectedLabel: chosen.label,
      choices,
      hint: chosen.hint,
      ruleSummary: [chosen.why],
    } satisfies TriangleChoicePayload,
  };
}
