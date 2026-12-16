import type {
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
  textContent,
} from './helpers';
import type { SolidesPayload } from './solidesPatrons';

const MODULE_ID = 'solides-volumes';

function buildDiskVisual(kind: 'radius' | 'diameter' | 'semidisk', label: string): ExerciseVisual {
  const cx = 160;
  const cy = 92;
  const r = 56;
  const primitives: GeometryPrimitive[] = [];

  if (kind === 'semidisk') {
    primitives.push(
      {
        kind: 'arc',
        d: `M ${cx - r} ${cy + 20} A ${r} ${r} 0 0 1 ${cx + r} ${cy + 20} Z`,
        fill: 'indigo-soft',
        stroke: 'slate',
        strokeWidth: 2.2,
      },
      { kind: 'dot', cx, cy: cy + 20, r: 3.5, color: 'rose' },
      { kind: 'line', x1: cx, y1: cy + 20, x2: cx + r, y2: cy + 20, stroke: 'rose', strokeWidth: 2 },
      { kind: 'text', x: cx + r / 2, y: cy + 38, text: label, bold: true, color: 'rose', size: 12 },
    );
  } else if (kind === 'radius') {
    primitives.push(
      { kind: 'circle', cx, cy, r, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2.2 },
      { kind: 'dot', cx, cy, r: 3.5, color: 'rose' },
      { kind: 'line', x1: cx, y1: cy, x2: cx + r, y2: cy, stroke: 'rose', strokeWidth: 2.2 },
      { kind: 'text', x: cx + r / 2, y: cy - 8, text: label, bold: true, color: 'rose', size: 12 },
    );
  } else {
    primitives.push(
      { kind: 'circle', cx, cy, r, fill: 'emerald-soft', stroke: 'slate', strokeWidth: 2.2 },
      { kind: 'line', x1: cx - r, y1: cy, x2: cx + r, y2: cy, stroke: 'rose', strokeWidth: 2.2 },
      { kind: 'dot', cx, cy, r: 3.5, color: 'rose' },
      { kind: 'text', x: cx, y: cy - 10, text: label, bold: true, color: 'rose', size: 12 },
    );
  }

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 170,
    ariaLabel: 'Représentation du disque avec sa dimension',
    primitives,
  };
}

function buildPaveVisual(L: number, w: number, h: number, isCube = false): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [
    { kind: 'rect', x: 88, y: 66, width: 112, height: 76, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 88, y1: 66, x2: 126, y2: 40, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 200, y1: 66, x2: 238, y2: 40, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 200, y1: 142, x2: 238, y2: 116, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 126, y1: 40, x2: 238, y2: 40, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 238, y1: 40, x2: 238, y2: 116, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 88, y1: 142, x2: 126, y2: 116, stroke: 'slate', strokeWidth: 1.2, dashed: true },
    { kind: 'line', x1: 126, y1: 40, x2: 126, y2: 116, stroke: 'slate', strokeWidth: 1.2, dashed: true },
    { kind: 'line', x1: 126, y1: 116, x2: 238, y2: 116, stroke: 'slate', strokeWidth: 1.2, dashed: true },
    { kind: 'text', x: 144, y: 158, text: `${L} cm`, bold: true, color: 'indigo', size: 12 },
  ];

  if (!isCube) {
    primitives.push(
      { kind: 'text', x: 234, y: 138, text: `${w} cm`, bold: true, color: 'emerald', size: 11 },
      { kind: 'text', x: 64, y: 108, text: `${h} cm`, bold: true, color: 'rose', size: 11 },
    );
  }

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 175,
    ariaLabel: isCube ? `Cube d'arête ${L} cm` : `Pavé droit de dimensions ${L} × ${w} × ${h} cm`,
    primitives,
  };
}

function buildCylinderVisual(dimLabel: string, h: number): ExerciseVisual {
  const primitives: GeometryPrimitive[] = [
    { kind: 'ellipse', cx: 160, cy: 48, rx: 52, ry: 16, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'ellipse', cx: 160, cy: 132, rx: 52, ry: 16, fill: 'indigo-soft', stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 108, y1: 48, x2: 108, y2: 132, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 212, y1: 48, x2: 212, y2: 132, stroke: 'slate', strokeWidth: 2 },
    { kind: 'line', x1: 160, y1: 48, x2: 212, y2: 48, stroke: 'rose', strokeWidth: 2 },
    { kind: 'dot', cx: 160, cy: 48, r: 3, color: 'rose' },
    { kind: 'text', x: 186, y: 40, text: dimLabel, bold: true, color: 'rose', size: 11 },
    { kind: 'text', x: 242, y: 94, text: `h = ${h} cm`, bold: true, color: 'indigo', size: 12 },
  ];

  return {
    kind: 'geometry-svg',
    width: 320,
    height: 172,
    ariaLabel: `Cylindre de révolution de hauteur ${h} cm`,
    primitives,
  };
}

export function generateAireDisque(difficulty: Difficulty): Exercise {
  if (difficulty === 1) {
    const r = pickRandom([2, 3, 4, 5, 10]);
    const expected = Number((3.14 * r * r).toFixed(2));
    const perim = Number((2 * 3.14 * r).toFixed(2));
    return {
      id: generateExerciseId('disk-n1'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'aire-disque',
      skillTag: 'aire-disque-rayon',
      skillLabel: 'Aire d’un disque (rayon donné)',
      prompt: {
        instruction: 'Calcule l’aire du disque en cm² (prends π ≈ 3,14).',
        content: latexContent(`r = ${r}\\text{ cm}, \\quad \\pi \\approx 3{,}14`),
        visual: buildDiskVisual('radius', `r = ${r} cm`),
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
        tolerance: 0.05,
        trapValues: [
          {
            value: perim,
            message: 'Attention ! Tu as calculé le périmètre (2 × π × r), pas l’aire (π × r × r) !',
          },
        ],
        hint: 'Formule de l’aire du disque : π × r × r.',
        ruleSummary: [
          'Aire du disque = π × r²',
          `≈ 3,14 × ${r} × ${r} = 3,14 × ${r * r} = ${formatNumberFr(expected)} cm².`,
        ],
      } satisfies SolidesPayload,
    };
  }

  if (difficulty === 2) {
    const r = pickRandom([2, 3, 4, 5, 6]);
    const d = r * 2;
    const expected = Number((3.14 * r * r).toFixed(2));
    const trapDiameterSq = Number((3.14 * d * d).toFixed(2));

    return {
      id: generateExerciseId('disk-n2'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'aire-disque',
      skillTag: 'aire-disque-diametre',
      skillLabel: 'Aire d’un disque (diamètre donné)',
      prompt: {
        instruction: 'Calcule l’aire de ce disque en cm² (prends π ≈ 3,14). Attention, on donne le diamètre !',
        content: latexContent(`d = ${d}\\text{ cm}, \\quad \\pi \\approx 3{,}14`),
        visual: buildDiskVisual('diameter', `d = ${d} cm`),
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
        tolerance: 0.05,
        trapValues: [
          {
            value: trapDiameterSq,
            message: `Piège du diamètre ! Calcule d’abord le rayon r = ${d} ÷ 2 = ${r} cm avant d’appliquer π × r².`,
          },
          {
            value: Number((3.14 * d).toFixed(2)),
            message: '3,14 × d donne le périmètre du cercle, pas l’aire du disque !',
          },
        ],
        hint: `Trouve d’abord le rayon r = ${d} ÷ 2.`,
        ruleSummary: [
          `Rayon : r = ${d} ÷ 2 = ${r} cm.`,
          `Aire = π × r² ≈ 3,14 × ${r}² = 3,14 × ${r * r} = ${formatNumberFr(expected)} cm².`,
        ],
      } satisfies SolidesPayload,
    };
  }

  const r = pickRandom([2, 4, 6, 10]);
  const full = Number((3.14 * r * r).toFixed(2));
  const expected = Number((full / 2).toFixed(2));

  return {
    id: generateExerciseId('disk-n3'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'aire-disque',
    skillTag: 'aire-demi-disque',
    skillLabel: 'Aire d’un demi-disque',
    prompt: {
      instruction: 'Calcule l’aire de ce demi-disque en cm² (prends π ≈ 3,14).',
      content: latexContent(`\\text{Demi-disque de rayon } r = ${r}\\text{ cm}, \\quad \\pi \\approx 3{,}14`),
      visual: buildDiskVisual('semidisk', `r = ${r} cm`),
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
      tolerance: 0.05,
      trapValues: [
        {
          value: full,
          message: `Tu as calculé le disque entier (${formatNumberFr(full)} cm²). Divise par 2 pour le demi-disque !`,
        },
      ],
      hint: 'Calcule l’aire du disque entier puis divise par 2.',
      ruleSummary: [
        `Aire du disque entier : 3,14 × ${r}² = ${formatNumberFr(full)} cm².`,
        `Demi-disque : ${formatNumberFr(full)} ÷ 2 = ${formatNumberFr(expected)} cm².`,
      ],
    } satisfies SolidesPayload,
  };
}

export function generateVolumes(difficulty: Difficulty): Exercise {
  if (difficulty === 1) {
    const isCube = Math.random() < 0.45;
    if (isCube) {
      const c = randInt(2, 6);
      const expected = c * c * c;
      return {
        id: generateExerciseId('vol-cube'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'volumes',
        skillTag: 'volume-cube',
        skillLabel: 'Volume d’un cube',
        prompt: {
          instruction: 'Calcule le volume de ce cube (en cm³).',
          content: latexContent(`\\text{Arête } c = ${c}\\text{ cm}`),
          visual: buildPaveVisual(c, c, c, true),
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          allowNegative: false,
          placeholder: 'Volume en cm³…',
        },
        payload: {
          kind: 'numeric',
          expected,
          unit: 'cm³',
          trapValues: [
            { value: c * 3, message: 'Attention ! Volume = c × c × c (pas 3 × c).' },
            { value: 6 * c * c, message: '6 × c² est l’aire totale des faces, pas le volume !' },
          ],
          hint: 'Volume du cube = arête × arête × arête.',
          ruleSummary: [`V = ${c} × ${c} × ${c} = ${expected} cm³.`],
        } satisfies SolidesPayload,
      };
    }

    const L = randInt(4, 9);
    const w = randInt(2, 5);
    const h = randInt(2, 5);
    const expected = L * w * h;
    return {
      id: generateExerciseId('vol-pave'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'volumes',
      skillTag: 'volume-pave-droit',
      skillLabel: 'Volume d’un pavé droit',
      prompt: {
        instruction: 'Calcule le volume de ce pavé droit (en cm³).',
        content: latexContent(`L = ${L}\\text{ cm}, \\quad \\ell = ${w}\\text{ cm}, \\quad h = ${h}\\text{ cm}`),
        visual: buildPaveVisual(L, w, h),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: false,
        placeholder: 'Volume en cm³…',
      },
      payload: {
        kind: 'numeric',
        expected,
        unit: 'cm³',
        trapValues: [
          {
            value: L + w + h,
            message: 'On multiplie les trois dimensions (L × ℓ × h), on ne les additionne pas.',
          },
        ],
        hint: 'Multiplie la longueur, la largeur et la hauteur.',
        ruleSummary: [`V = ${L} × ${w} × ${h} = ${expected} cm³.`],
      } satisfies SolidesPayload,
    };
  }

  if (difficulty === 2) {
    if (Math.random() < 0.5) {
      const baseArea = randInt(12, 28);
      const height = randInt(4, 9);
      const expected = baseArea * height;
      return {
        id: generateExerciseId('vol-prisme-b'),
        moduleId: MODULE_ID,
        difficulty,
        mode: 'volumes',
        skillTag: 'volume-prisme-droit',
        skillLabel: 'Volume d’un prisme droit',
        prompt: {
          instruction: 'Calcule le volume de ce prisme droit (en cm³).',
          content: latexContent(`\\mathcal{B} = ${baseArea}\\text{ cm}^2 \\quad ; \\quad h = ${height}\\text{ cm}`),
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          allowNegative: false,
          placeholder: 'Volume en cm³…',
        },
        payload: {
          kind: 'numeric',
          expected,
          unit: 'cm³',
          hint: 'Volume d’un prisme droit = Aire de la base × hauteur.',
          ruleSummary: [`V = B × h = ${baseArea} × ${height} = ${expected} cm³.`],
        } satisfies SolidesPayload,
      };
    }

    const triBase = pickRandom([4, 6, 8]);
    const triH = randInt(3, 7);
    const prismH = randInt(4, 10);
    const baseArea = (triBase * triH) / 2;
    const expected = baseArea * prismH;
    return {
      id: generateExerciseId('vol-prisme-tri'),
      moduleId: MODULE_ID,
      difficulty,
      mode: 'volumes',
      skillTag: 'volume-prisme-base-triangle',
      skillLabel: 'Volume d’un prisme à base triangulaire',
      prompt: {
        instruction: 'Un prisme droit a pour base un triangle. Calcule son volume (en cm³).',
        content: latexContent(
          `\\text{Triangle : } b = ${triBase}\\text{ cm},\\; h_{\\text{tri}} = ${triH}\\text{ cm} \\quad ; \\quad h_{\\text{prisme}} = ${prismH}\\text{ cm}`,
        ),
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: false,
        placeholder: 'Volume en cm³…',
      },
      payload: {
        kind: 'numeric',
        expected,
        unit: 'cm³',
        trapValues: [
          {
            value: triBase * triH * prismH,
            message: 'N’oublie pas de diviser par 2 pour l’aire du triangle de base !',
          },
        ],
        hint: 'Calcule d’abord l’aire du triangle de base, puis multiplie par la hauteur du prisme.',
        ruleSummary: [
          `1. Aire du triangle de base : (${triBase} × ${triH}) ÷ 2 = ${baseArea} cm².`,
          `2. Volume du prisme : ${baseArea} × ${prismH} = ${expected} cm³.`,
        ],
      } satisfies SolidesPayload,
    };
  }

  const r = pickRandom([2, 3, 4, 5]);
  const h = randInt(4, 10);
  const useDiameter = Math.random() < 0.5;
  const expected = Number((3.14 * r * r * h).toFixed(2));
  const label = useDiameter ? `d = ${r * 2} cm` : `r = ${r} cm`;

  return {
    id: generateExerciseId('vol-cyl'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'volumes',
    skillTag: 'volume-cylindre',
    skillLabel: 'Volume d’un cylindre de révolution',
    prompt: {
      instruction: 'Calcule le volume de ce cylindre en cm³ (prends π ≈ 3,14).',
      content: latexContent(
        useDiameter
          ? `d = ${r * 2}\\text{ cm}, \\quad h = ${h}\\text{ cm}, \\quad \\pi \\approx 3{,}14`
          : `r = ${r}\\text{ cm}, \\quad h = ${h}\\text{ cm}, \\quad \\pi \\approx 3{,}14`,
      ),
      visual: buildCylinderVisual(label, h),
    },
    inputKind: 'math-editor',
    inputConfig: {
      allowFraction: false,
      allowOperators: false,
      allowParens: false,
      allowDecimal: true,
      allowNegative: false,
      placeholder: 'Volume en cm³…',
    },
    payload: {
      kind: 'numeric',
      expected,
      unit: 'cm³',
      tolerance: 0.05,
      trapValues: [
        ...(useDiameter
          ? [
              {
                value: Number((3.14 * (2 * r) * (2 * r) * h).toFixed(2)),
                message: `Attention au diamètre ! Le rayon vaut r = ${r * 2} ÷ 2 = ${r} cm.`,
              },
            ]
          : []),
        {
          value: Number((2 * 3.14 * r * h).toFixed(2)),
          message: 'Tu as utilisé 2 × π × r × h au lieu de π × r² × h (volume) !',
        },
      ],
      hint: 'Volume du cylindre = Aire du disque de base × hauteur = π × r² × h.',
      ruleSummary: [
        ...(useDiameter ? [`Rayon : r = ${r * 2} ÷ 2 = ${r} cm.`] : []),
        `Aire de base : 3,14 × ${r}² = ${formatNumberFr(Number((3.14 * r * r).toFixed(2)))} cm².`,
        `Volume : ${formatNumberFr(Number((3.14 * r * r).toFixed(2)))} × ${h} = ${formatNumberFr(expected)} cm³.`,
      ],
    } satisfies SolidesPayload,
  };
}

export function generateConversionsVolumes(difficulty: Difficulty): Exercise {
  interface ConvItem {
    val: number;
    from: string;
    to: string;
    expected: number;
    trap?: number;
    why: string;
  }

  let pool: ConvItem[];

  if (difficulty === 1) {
    const k = randInt(2, 12);
    const m = randInt(2, 8);
    pool = [
      {
        val: k,
        from: 'dm³',
        to: 'L',
        expected: k,
        trap: k * 1000,
        why: '1 dm³ = 1 L exactement.',
      },
      {
        val: m,
        from: 'dm³',
        to: 'cm³',
        expected: m * 1000,
        trap: m * 100,
        why: 'Pour les volumes (³), chaque rang multiplie ou divise par 1 000 : 1 dm³ = 1 000 cm³.',
      },
      {
        val: k * 10,
        from: 'cm³',
        to: 'mL',
        expected: k * 10,
        trap: (k * 10) / 1000,
        why: '1 cm³ = 1 mL exactement.',
      },
    ];
  } else if (difficulty === 2) {
    const l = pickRandom([1.5, 2.4, 3.8, 0.75]);
    const m3 = pickRandom([0.4, 1.2, 2.5]);
    pool = [
      {
        val: l,
        from: 'L',
        to: 'cm³',
        expected: Math.round(l * 1000),
        trap: Math.round(l * 100),
        why: `1 L = 1 dm³ = 1 000 cm³, donc ${formatNumberFr(l)} L = ${Math.round(l * 1000)} cm³.`,
      },
      {
        val: m3,
        from: 'm³',
        to: 'dm³',
        expected: Math.round(m3 * 1000),
        trap: Math.round(m3 * 100),
        why: `1 m³ = 1 000 dm³, donc ${formatNumberFr(m3)} m³ = ${Math.round(m3 * 1000)} dm³.`,
      },
      {
        val: 2500,
        from: 'cm³',
        to: 'L',
        expected: 2.5,
        trap: 25,
        why: '1 L = 1 000 cm³, donc 2 500 cm³ = 2,5 L.',
      },
    ];
  } else {
    pool = [
      {
        val: 0.25,
        from: 'm³',
        to: 'L',
        expected: 250,
        trap: 25,
        why: '1 m³ = 1 000 dm³ = 1 000 L, donc 0,25 m³ = 250 L.',
      },
      {
        val: 1.8,
        from: 'm³',
        to: 'L',
        expected: 1800,
        trap: 180,
        why: '1 m³ = 1 000 L, donc 1,8 m³ = 1 800 L.',
      },
      {
        val: 4200,
        from: 'mL',
        to: 'dm³',
        expected: 4.2,
        trap: 42,
        why: '4 200 mL = 4,2 L = 4,2 dm³.',
      },
      {
        val: 0.03,
        from: 'm³',
        to: 'cm³',
        expected: 30000,
        trap: 3000,
        why: '0,03 m³ = 30 dm³ = 30 000 cm³.',
      },
    ];
  }

  const item = pickRandom(pool);

  return {
    id: generateExerciseId('vol-conv'),
    moduleId: MODULE_ID,
    difficulty,
    mode: 'conversions',
    skillTag: 'volumes-contenances-conversions',
    skillLabel: 'Volumes et contenances (L, dm³, m³)',
    prompt: {
      instruction: `Convertis cette mesure de volume / contenance en ${item.to}.`,
      content: latexContent(`${formatNumberFr(item.val)}\\text{ ${item.from}} = \\text{ ? ${item.to}}`),
    },
    inputKind: 'math-editor',
    inputConfig: {
      allowFraction: false,
      allowOperators: false,
      allowParens: false,
      allowDecimal: true,
      allowNegative: false,
      placeholder: `Valeur en ${item.to}…`,
    },
    payload: {
      kind: 'numeric',
      expected: item.expected,
      unit: item.to,
      trapValues:
        item.trap !== undefined
          ? [
              {
                value: item.trap,
                message: 'Attention au facteur 1 000 entre deux unités de volume consécutives !',
              },
            ]
          : undefined,
      hint: 'Rappel clé : 1 dm³ = 1 L, 1 m³ = 1 000 L, et 1 cm³ = 1 mL.',
      ruleSummary: [
        'Repères : 1 m³ = 1 000 dm³ (L) ; 1 dm³ = 1 000 cm³ (mL).',
        item.why,
      ],
    } satisfies SolidesPayload,
  };
}

export function validateSolidesVolumes(
  exercise: Exercise,
  userAnswer: unknown,
): ValidationResult {
  const payload = exercise.payload as SolidesPayload;

  if (payload.kind === 'numeric') {
    const val = parseDecimalInput(userAnswer);
    const expectedStr = `${formatNumberFr(payload.expected)} ${payload.unit}`;
    if (val === null) {
      return {
        isCorrect: false,
        feedback: 'Saisis un nombre valide.',
        expectedDisplay: textContent(expectedStr),
        userDisplay: textContent('Réponse invalide'),
      };
    }

    const tol = payload.tolerance ?? 1e-4;
    const isCorrect = Math.abs(val - payload.expected) <= tol;
    const trap = payload.trapValues?.find((t) => Math.abs(t.value - val) <= tol);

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
      decomposition: makeDecomposition('Méthode de calcul', payload.ruleSummary),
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
