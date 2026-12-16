import type {
  ChoiceOption,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt, shuffle } from './helpers';

export type MotifsEquationsPayload =
  | {
      subKind: 'motif-nombre';
      targetStep: number;
      expectedValue: number;
      formulaText: string;
      visual: ExerciseVisual;
    }
  | {
      subKind: 'motif-formule';
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
      visual: ExerciseVisual;
    }
  | {
      subKind: 'produire-formule';
      promptText: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    }
  | {
      subKind: 'equation-simple';
      equationLatex: string;
      kind: 'add' | 'sub' | 'mul';
      b: number;
      c: number;
      expectedValue: number;
    };

function buildPattern(type: 'row-plus' | 'l-shape' | 'cols' | 'double-plus', c: number): {
  visual: ExerciseVisual;
  countAt: (n: number) => number;
  formulaLatex: string;
  formulaText: string;
  decoys: [string, string, string];
  explanation: string;
} {
  const buildCells = (n: number) => {
    const cells: Array<{ x: number; y: number; accent?: boolean }> = [];
    if (type === 'row-plus') {
      for (let x = 0; x < n; x++) cells.push({ x, y: 0 });
      for (let x = 0; x < c; x++) cells.push({ x, y: 1, accent: true });
    } else if (type === 'l-shape') {
      cells.push({ x: 0, y: 0, accent: true });
      for (let i = 1; i <= n; i++) {
        cells.push({ x: i, y: 0 });
        cells.push({ x: 0, y: i });
      }
    } else if (type === 'cols') {
      for (let x = 0; x < n; x++) {
        for (let y = 0; y < c; y++) {
          cells.push({ x, y });
        }
      }
    } else {
      for (let x = 0; x < n; x++) {
        cells.push({ x, y: 0 });
        cells.push({ x, y: 1 });
      }
      cells.push({ x: n, y: 0, accent: true });
      cells.push({ x: n, y: 1, accent: true });
    }
    return cells;
  };

  const visual: ExerciseVisual = {
    kind: 'dot-pattern',
    steps: [1, 2, 3].map((n) => ({
      label: `Étape ${n}`,
      cells: buildCells(n),
    })),
  };

  if (type === 'row-plus') {
    return {
      visual,
      countAt: (n) => n + c,
      formulaLatex: `n + ${c}`,
      formulaText: `n + ${c}`,
      decoys: [`${c}n`, `n + ${c + 1}`, `2n + ${c}`],
      explanation: `À l’étape n, il y a n carrés bleus et toujours ${c} carrés oranges fixes : n + ${c}.`,
    };
  }
  if (type === 'l-shape') {
    return {
      visual,
      countAt: (n) => 2 * n + 1,
      formulaLatex: '2n + 1',
      formulaText: '2n + 1',
      decoys: ['2n', 'n + 2', '3n'],
      explanation: 'Il y a 1 carré orange au coin plus deux branches de longueur n : 2n + 1.',
    };
  }
  if (type === 'cols') {
    return {
      visual,
      countAt: (n) => c * n,
      formulaLatex: `${c}n`,
      formulaText: `${c} × n`,
      decoys: [`n + ${c}`, `${c + 1}n`, `n^2`],
      explanation: `À chaque étape n, il y a n colonnes de ${c} carrés : ${c}n.`,
    };
  }
  return {
    visual,
    countAt: (n) => 2 * n + 2,
    formulaLatex: '2n + 2',
    formulaText: '2n + 2',
    decoys: ['2n + 1', '4n', 'n + 4'],
    explanation: 'Il y a 2 rangées de n carrés bleus et 2 carrés oranges à droite : 2n + 2.',
  };
}

export function generateMotifsEquations(difficulty: Difficulty): MotifsEquationsPayload {
  const roll = Math.random();

  if (roll < 0.35) {
    const patternType =
      difficulty === 1
        ? pick(['row-plus', 'cols'] as const)
        : pick(['l-shape', 'double-plus', 'cols'] as const);
    const param = patternType === 'cols' ? randInt(2, 3) : randInt(2, 3);
    const pat = buildPattern(patternType, param);

    if (difficulty === 1 || Math.random() < 0.5) {
      const targetStep = difficulty === 1 ? randInt(4, 6) : randInt(6, 10);
      return {
        subKind: 'motif-nombre',
        targetStep,
        expectedValue: pat.countAt(targetStep),
        formulaText: pat.formulaText,
        visual: pat.visual,
      };
    }

    return {
      subKind: 'motif-formule',
      visual: pat.visual,
      correctChoiceId: 'pat-ok',
      explanation: pat.explanation,
      choices: shuffle<ChoiceOption>([
        { id: 'pat-ok', content: { kind: 'latex', value: pat.formulaLatex } },
        ...pat.decoys.map((ltx, i) => ({
          id: `pat-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  if (roll < 0.65) {
    // produire-formule
    const templates: Array<() => {
      prompt: string;
      ok: string;
      decoys: [string, string, string];
      exp: string;
    }> = [
      () => {
        const k = pick([2, 3]);
        const name = k === 2 ? 'double' : 'triple';
        const add = randInt(2, 8);
        return {
          prompt: `On note n un nombre entier. Quelle expression donne le ${name} de n augmenté de ${add} ?`,
          ok: `${k}n + ${add}`,
          decoys: [`${k}(n + ${add})`, `n + ${k + add}`, `n^${k} + ${add}`],
          exp: `Le ${name} de n est ${k}n ; augmenté de ${add}, cela donne ${k}n + ${add}.`,
        };
      },
      () => ({
        prompt: 'On note n un nombre entier. Quelle expression donne son successeur (le nombre juste après) ?',
        ok: 'n + 1',
        decoys: ['n - 1', '2n', 'n + 2'],
        exp: 'Le successeur d’un entier n est n + 1 (et son prédécesseur est n − 1).',
      }),
      () => ({
        prompt: 'Un carré a pour côté c. Quelle formule donne son périmètre ?',
        ok: '4c',
        decoys: ['c^2', '2c', 'c + 4'],
        exp: 'Un carré a 4 côtés égaux de longueur c : son périmètre est 4 × c = 4c (son aire est c²).',
      }),
      () => {
        const l = randInt(3, 9);
        return {
          prompt: `Un rectangle a pour longueur ${l} et pour largeur x. Quelle formule donne son aire ?`,
          ok: `${l}x`,
          decoys: [`2(${l} + x)`, `${l} + x`, `${l} + 2x`],
          exp: `L’aire d’un rectangle vaut longueur × largeur = ${l} × x = ${l}x.`,
        };
      },
    ];

    const chosen = pick(templates)();
    return {
      subKind: 'produire-formule',
      promptText: chosen.prompt,
      correctChoiceId: 'fm-ok',
      explanation: chosen.exp,
      choices: shuffle<ChoiceOption>([
        { id: 'fm-ok', content: { kind: 'latex', value: chosen.ok } },
        ...chosen.decoys.map((ltx, i) => ({
          id: `fm-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  // equation-simple : x + b = c, x - b = c ou ax = c
  const eqType = pick(['add', 'sub', 'mul'] as const);
  if (eqType === 'add') {
    const x = difficulty === 3 && Math.random() < 0.4 ? randInt(2, 12) + 0.5 : randInt(3, 25);
    const b = randInt(3, 18);
    const c = Number((x + b).toFixed(1));
    return {
      subKind: 'equation-simple',
      equationLatex: `x + ${b} = ${formatLtx(c)}`,
      kind: 'add',
      b,
      c,
      expectedValue: x,
    };
  }
  if (eqType === 'sub') {
    const x = randInt(8, 30);
    const b = randInt(2, x - 2);
    const c = x - b;
    return {
      subKind: 'equation-simple',
      equationLatex: `x - ${b} = ${c}`,
      kind: 'sub',
      b,
      c,
      expectedValue: x,
    };
  }

  // ax = c
  const a = randInt(2, difficulty === 1 ? 6 : 9);
  const x = difficulty === 3 && Math.random() < 0.4 ? randInt(2, 9) + 0.5 : randInt(2, 14);
  const c = Number((a * x).toFixed(1));
  return {
    subKind: 'equation-simple',
    equationLatex: `${a}x = ${formatLtx(c)}`,
    kind: 'mul',
    b: a,
    c,
    expectedValue: x,
  };
}

export function validateMotifsEquations(
  payload: MotifsEquationsPayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'motif-formule' || payload.subKind === 'produire-formule') {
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
      feedback: `Pas celle-ci ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: 'n',
            title: 'Repérer la structure générale',
            description: payload.explanation,
            mathLatex: expected.content.value,
          },
        ],
      },
    };
  }

  if (payload.subKind === 'motif-nombre') {
    const parsed = parseNumInput(userAnswer);
    const expectedLatex = String(payload.expectedValue);
    const decomp = {
      summary: `La règle du motif est ${payload.formulaText}, ce qui donne ${payload.expectedValue} carrés à l’étape ${payload.targetStep}.`,
      steps: [
        {
          badge: 'n',
          title: 'Identifier ce qui évolue et ce qui reste fixe',
          description: `On utilise la structure du motif (${payload.formulaText}) avec n = ${payload.targetStep}.`,
          mathLatex: `${payload.expectedValue}`,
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
        feedback: `Bravo ! À l’étape ${payload.targetStep}, il y a bien ${payload.expectedValue} carrés.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      };
    }

    return {
      isCorrect: false,
      feedback: `Ce n’est pas ${formatFr(parsed.value)}. Observe comment le motif grandit d’une étape à la suivante.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      decomposition: decomp,
    };
  }

  // equation-simple
  const parsed = parseNumInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);
  const opLatex =
    payload.kind === 'add'
      ? `${formatLtx(payload.c)} - ${payload.b} = ${expectedLatex}`
      : payload.kind === 'sub'
        ? `${formatLtx(payload.c)} + ${payload.b} = ${expectedLatex}`
        : `${formatLtx(payload.c)} \\div ${payload.b} = ${expectedLatex}`;

  const decomp = {
    summary: `On utilise l’opération inverse pour retrouver l’inconnue x : x = ${formatFr(payload.expectedValue)}.`,
    steps: [
      {
        badge: 'x',
        title: 'Inverser l’opération',
        description:
          payload.kind === 'add'
            ? `Pour annuler "+ ${payload.b}", on soustrait ${payload.b}.`
            : payload.kind === 'sub'
              ? `Pour annuler "− ${payload.b}", on ajoute ${payload.b}.`
              : `Pour annuler "× ${payload.b}", on divise par ${payload.b}.`,
        mathLatex: `x = ${opLatex}`,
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
      feedback: `Bravo ! La solution est bien x = ${formatFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Pense à utiliser l’opération inverse !`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
