import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export type SubstitutionPayload =
  | {
      subKind: 'substituer';
      exprLatex: string;
      substitutedLatex: string;
      xValue: number;
      expectedValue: number;
      concatTrap?: number;
      steps: DecompositionStep[];
    }
  | {
      subKind: 'tester-egalite';
      leftLatex: string;
      rightLatex: string;
      xValue: number;
      leftResult: number;
      rightResult: number;
      isTrue: boolean;
      choices: ChoiceOption[];
    }
  | {
      subKind: 'nature-litterale';
      exprLatex: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    };

const TRUE_FALSE_CHOICES: ChoiceOption[] = [
  { id: 'true', content: { kind: 'text', value: 'Vraie' }, subtitle: 'Les deux côtés sont égaux' },
  { id: 'false', content: { kind: 'text', value: 'Fausse' }, subtitle: 'Les résultats sont différents' },
];

export function generateSubstitution(difficulty: Difficulty): SubstitutionPayload {
  const roll = Math.random();

  if (roll < 0.45) {
    // substituer
    if (difficulty === 1) {
      const a = randInt(2, 6);
      const b = randInt(1, 9);
      const x = randInt(2, 8);
      const isPlus = Math.random() < 0.6;
      const prod = a * x;
      const expected = isPlus ? prod + b : prod - b;
      const sign = isPlus ? '+' : '-';
      const exprLatex = `${a}x ${sign} ${b}`;
      const substitutedLatex = `${a} \\times ${x} ${sign} ${b}`;
      const concatTrap = Number(`${a}${x}`) + (isPlus ? b : -b);

      return {
        subKind: 'substituer',
        exprLatex,
        substitutedLatex,
        xValue: x,
        expectedValue: expected,
        concatTrap,
        steps: [
          {
            badge: '×',
            title: 'Rétablir le signe × caché devant la lettre',
            description: `${a}x signifie ${a} × x. Pour x = ${x}, on remplace x par ${x}.`,
            mathLatex: `${substitutedLatex} = ${prod} ${sign} ${b} = ${expected}`,
          },
        ],
      };
    }

    if (difficulty === 2) {
      const k = randInt(2, 5);
      const b = randInt(1, 7);
      const x = randInt(2, 7);
      const isParen = Math.random() < 0.5;
      if (isParen) {
        const expected = k * (x + b);
        return {
          subKind: 'substituer',
          exprLatex: `${k}(x + ${b})`,
          substitutedLatex: `${k} \\times (${x} + ${b})`,
          xValue: x,
          expectedValue: expected,
          steps: [
            {
              badge: '()',
              title: 'Remplacer x et calculer la parenthèse',
              description: `On remplace x par ${x} : ${k}(x + ${b}) = ${k} × (${x} + ${b}).`,
              mathLatex: `${k} \\times ${x + b} = ${expected}`,
            },
          ],
        };
      }
      const a = randInt(2, 4);
      const expected = a * x * x + b;
      return {
        subKind: 'substituer',
        exprLatex: `${a}x^2 + ${b}`,
        substitutedLatex: `${a} \\times ${x}^2 + ${b}`,
        xValue: x,
        expectedValue: expected,
        steps: [
          {
            badge: 'x²',
            title: 'Calculer d’abord x²',
            description: `Pour x = ${x}, x² = ${x} × ${x} = ${x * x}.`,
            mathLatex: `${a} \\times ${x * x} + ${b} = ${a * x * x} + ${b} = ${expected}`,
          },
        ],
      };
    }

    // Niveau 3 : x décimal simple
    const x = pick([1.5, 2.5, 3.5, 0.5]);
    const a = pick([2, 4, 6]);
    const b = randInt(2, 9);
    const prod = Number((a * x).toFixed(1));
    const expected = Number((prod + b).toFixed(1));
    return {
      subKind: 'substituer',
      exprLatex: `${a}x + ${b}`,
      substitutedLatex: `${a} \\times ${formatLtx(x)} + ${b}`,
      xValue: x,
      expectedValue: expected,
      steps: [
        {
          badge: '×',
          title: 'Substituer x par le nombre décimal',
          description: `${a} × ${formatFr(x)} = ${formatFr(prod)}.`,
          mathLatex: `${formatLtx(prod)} + ${b} = ${formatLtx(expected)}`,
        },
      ],
    };
  }

  if (roll < 0.75) {
    // tester-egalite
    const makeTrue = Math.random() < 0.5;
    const x = randInt(2, 6);
    const a = randInt(2, 5);
    const b = randInt(1, 8);
    const leftResult = a * x + b;

    if (makeTrue) {
      const c = randInt(1, 3);
      const d = leftResult - c * x;
      // Garder d >= 1 pour lisibilité
      if (d >= 1) {
        return {
          subKind: 'tester-egalite',
          leftLatex: `${a}x + ${b}`,
          rightLatex: `${c}x + ${d}`,
          xValue: x,
          leftResult,
          rightResult: leftResult,
          isTrue: true,
          choices: TRUE_FALSE_CHOICES,
        };
      }
      return {
        subKind: 'tester-egalite',
        leftLatex: `${a}x + ${b}`,
        rightLatex: `${a * x + b}`,
        xValue: x,
        leftResult,
        rightResult: leftResult,
        isTrue: true,
        choices: TRUE_FALSE_CHOICES,
      };
    }

    const offset = pick([-3, -2, 2, 3, 4]);
    const c = Math.max(1, a - 1);
    const d = Math.max(1, leftResult - c * x + offset);
    const rightResult = c * x + d;
    return {
      subKind: 'tester-egalite',
      leftLatex: `${a}x + ${b}`,
      rightLatex: `${c}x + ${d}`,
      xValue: x,
      leftResult,
      rightResult,
      isTrue: leftResult === rightResult,
      choices: TRUE_FALSE_CHOICES,
    };
  }

  // nature-litterale : somme, différence ou produit
  const a = randInt(2, 8);
  const b = randInt(2, 9);
  const variant = randInt(0, 2);
  const choices: ChoiceOption[] = [
    { id: 'sum', content: { kind: 'text', value: 'Une somme' } },
    { id: 'diff', content: { kind: 'text', value: 'Une différence' } },
    { id: 'prod', content: { kind: 'text', value: 'Un produit' } },
  ];

  if (variant === 0) {
    return {
      subKind: 'nature-litterale',
      exprLatex: `${a}x + ${b}`,
      choices,
      correctChoiceId: 'sum',
      explanation: `${a}x + ${b} est la somme de ${a}x et de ${b} (la multiplication ${a} × x se fait avant l’addition).`,
    };
  }
  if (variant === 1) {
    return {
      subKind: 'nature-litterale',
      exprLatex: `${a}x - ${b}`,
      choices,
      correctChoiceId: 'diff',
      explanation: `${a}x − ${b} est la différence entre ${a}x et ${b}.`,
    };
  }
  return {
    subKind: 'nature-litterale',
    exprLatex: `${a}(x + ${b})`,
    choices,
    correctChoiceId: 'prod',
    explanation: `${a}(x + ${b}) signifie ${a} × (x + ${b}) : la dernière opération effectuée est la multiplication, c’est donc un produit !`,
  };
}

export function validateSubstitution(
  payload: SubstitutionPayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'nature-litterale') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;

    if (selectedId === payload.correctChoiceId) {
      return {
        isCorrect: true,
        feedback: `Exact ! ${payload.explanation}`,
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
            badge: '?',
            title: 'Repérer la dernière opération effectuée',
            description: payload.explanation,
            mathLatex: payload.exprLatex,
          },
        ],
      },
    };
  }

  if (payload.subKind === 'tester-egalite') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const expectedId = payload.isTrue ? 'true' : 'false';
    const expected = payload.choices.find((c) => c.id === expectedId)!;
    const selected = payload.choices.find((c) => c.id === selectedId);

    const decomp = {
      summary: `Pour x = ${payload.xValue} : membre de gauche = ${payload.leftResult}, membre de droite = ${payload.rightResult}.`,
      steps: [
        {
          badge: 'G',
          title: 'Calculer le membre de gauche séparément',
          description: `On remplace x par ${payload.xValue} dans ${payload.leftLatex}.`,
          mathLatex: `${payload.leftLatex} = ${payload.leftResult}`,
        },
        {
          badge: 'D',
          title: 'Calculer le membre de droite séparément',
          description: `On remplace x par ${payload.xValue} dans ${payload.rightLatex}.`,
          mathLatex: `${payload.rightLatex} = ${payload.rightResult}`,
        },
      ],
    };

    if (selectedId === expectedId) {
      return {
        isCorrect: true,
        feedback: `Bravo ! Pour x = ${payload.xValue}, gauche = ${payload.leftResult} et droite = ${payload.rightResult}.`,
        expectedDisplay: expected.content,
        userDisplay: selected?.content ?? expected.content,
      };
    }

    return {
      isCorrect: false,
      feedback: `Attention ! Pour x = ${payload.xValue}, on trouve ${payload.leftResult} à gauche et ${payload.rightResult} à droite : l’égalité est donc ${payload.isTrue ? 'vraie' : 'fausse'}.`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: decomp,
    };
  }

  // substituer
  const parsed = parseNumInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);
  const decomp = {
    summary: `Pour x = ${formatFr(payload.xValue)}, ${payload.substitutedLatex.replace(/\\times/g, '×')} = ${formatFr(payload.expectedValue)}.`,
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
      feedback: `Bravo ! L’expression vaut bien ${formatFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  let feedback = `Ce n’est pas ${formatFr(parsed.value)}.`;
  if (payload.concatTrap !== undefined && Math.abs(parsed.value - payload.concatTrap) < 1e-6) {
    feedback = `Attention ! Dans 3x, il y a un signe × caché : on ne colle pas les chiffres, on multiplie par ${formatFr(
      payload.xValue,
    )} !`;
  }

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
