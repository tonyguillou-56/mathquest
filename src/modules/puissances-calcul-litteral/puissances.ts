import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt, shuffle } from './helpers';

export type PuissancesPayload =
  | {
      subKind: 'flash-carre-cube';
      base: number;
      exp: 2 | 3;
      expectedValue: number;
      promptLatex: string;
    }
  | {
      subKind: 'ecrire-puissance';
      targetNumber: number;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    }
  | {
      subKind: 'priorites-puissances';
      exprLatex: string;
      expectedValue: number;
      steps: DecompositionStep[];
      summary: string;
    };

export function generatePuissances(difficulty: Difficulty): PuissancesPayload {
  if (difficulty === 1) {
    if (Math.random() < 0.7) {
      const base = pick([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const exp: 2 | 3 = base === 10 && Math.random() < 0.35 ? 3 : 2;
      return {
        subKind: 'flash-carre-cube',
        base,
        exp,
        expectedValue: Math.pow(base, exp),
        promptLatex: `${base}^{${exp}}`,
      };
    }

    const pairs: Array<{ n: number; ok: string; decoys: [string, string, string]; expText: string }> = [
      { n: 9, ok: '3^2', decoys: ['3^3', '9^2', '2^3'], expText: '3 × 3 = 9, donc 9 = 3².' },
      { n: 25, ok: '5^2', decoys: ['5^3', '2^5', '12^2'], expText: '5 × 5 = 25, donc 25 = 5².' },
      { n: 49, ok: '7^2', decoys: ['7^3', '6^2', '8^2'], expText: '7 × 7 = 49, donc 49 = 7².' },
      { n: 100, ok: '10^2', decoys: ['10^3', '2^{10}', '50^2'], expText: '10 × 10 = 100, donc 100 = 10².' },
      { n: 1000, ok: '10^3', decoys: ['10^2', '100^2', '3^{10}'], expText: '10 × 10 × 10 = 1 000, donc 1 000 = 10³.' },
      { n: 27, ok: '3^3', decoys: ['9^2', '3^2', '4^3'], expText: '3 × 3 × 3 = 27, donc 27 = 3³.' },
    ];
    const item = pick(pairs);
    return {
      subKind: 'ecrire-puissance',
      targetNumber: item.n,
      correctChoiceId: 'pw-ok',
      explanation: item.expText,
      choices: shuffle<ChoiceOption>([
        { id: 'pw-ok', content: { kind: 'latex', value: item.ok } },
        ...item.decoys.map((ltx, i) => ({
          id: `pw-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  if (difficulty === 2) {
    const r = Math.random();
    if (r < 0.45) {
      const base = pick([6, 7, 8, 9, 11, 12, 2, 3, 4, 5, 10]);
      const exp: 2 | 3 = base <= 5 || base === 10 ? pick([2, 3] as const) : 2;
      return {
        subKind: 'flash-carre-cube',
        base,
        exp,
        expectedValue: Math.pow(base, exp),
        promptLatex: `${base}^{${exp}}`,
      };
    }
    if (r < 0.7) {
      const pairs: Array<{ n: number; ok: string; decoys: [string, string, string]; expText: string }> = [
        { n: 121, ok: '11^2', decoys: ['11^3', '12^2', '9^2'], expText: '11 × 11 = 121.' },
        { n: 144, ok: '12^2', decoys: ['11^2', '12^3', '72^2'], expText: '12 × 12 = 144.' },
        { n: 125, ok: '5^3', decoys: ['5^2', '25^2', '15^2'], expText: '5 × 5 × 5 = 125.' },
        { n: 1000, ok: '10^3', decoys: ['10^2', '100^2', '3^{10}'], expText: '10 × 10 × 10 = 1 000.' },
      ];
      const item = pick(pairs);
      return {
        subKind: 'ecrire-puissance',
        targetNumber: item.n,
        correctChoiceId: 'pw-ok',
        explanation: item.expText,
        choices: shuffle<ChoiceOption>([
          { id: 'pw-ok', content: { kind: 'latex', value: item.ok } },
          ...item.decoys.map((ltx, i) => ({
            id: `pw-d-${i}`,
            content: { kind: 'latex' as const, value: ltx },
          })),
        ]),
      };
    }

    // Priorités avec puissances : a + b^2 ou k × b^2
    const b = randInt(2, 7);
    const sq = b * b;
    if (Math.random() < 0.5) {
      const a = randInt(3, 20);
      const val = a + sq;
      return {
        subKind: 'priorites-puissances',
        exprLatex: `${a} + ${b}^2`,
        expectedValue: val,
        summary: `On calcule d’abord la puissance (${b}² = ${sq}), puis l’addition (${a} + ${sq} = ${val}).`,
        steps: [
          {
            badge: 'x²',
            title: 'Calculer la puissance en premier',
            description: `${b}² signifie ${b} × ${b}.`,
            mathLatex: `${b}^2 = ${sq}`,
          },
          {
            badge: '+',
            title: 'Effectuer l’addition',
            description: `On ajoute ${a} et ${sq}.`,
            mathLatex: `${a} + ${sq} = ${val}`,
          },
        ],
      };
    }

    const k = randInt(2, 5);
    const val = k * sq;
    return {
      subKind: 'priorites-puissances',
      exprLatex: `${k} \\times ${b}^2`,
      expectedValue: val,
      summary: `La puissance est prioritaire sur la multiplication : ${b}² = ${sq}, puis ${k} × ${sq} = ${val}.`,
      steps: [
        {
          badge: 'x²',
          title: 'Calculer la puissance avant la multiplication',
          description: `Attention à ne pas multiplier ${k} × ${b} avant de mettre au carré !`,
          mathLatex: `${b}^2 = ${sq}`,
        },
        {
          badge: '×',
          title: 'Multiplier ensuite par ' + k,
          description: `On calcule ${k} × ${sq}.`,
          mathLatex: `${k} \\times ${sq} = ${val}`,
        },
      ],
    };
  }

  // Niveau 3 : expressions combinées avec carrés et cube de 10
  if (Math.random() < 0.5) {
    const k = randInt(2, 4);
    const b = randInt(3, 6);
    const c = randInt(2, 15);
    const sq = b * b;
    const prod = k * sq;
    const val = prod - c;
    return {
      subKind: 'priorites-puissances',
      exprLatex: `${k} \\times ${b}^2 - ${c}`,
      expectedValue: val,
      summary: `Ordre de priorité : puissance (${b}² = ${sq}) → multiplication (${k} × ${sq} = ${prod}) → soustraction (${val}).`,
      steps: [
        {
          badge: 'x²',
          title: '1. Calculer la puissance',
          description: `${b}² = ${b} × ${b} = ${sq}.`,
          mathLatex: `${k} \\times ${sq} - ${c}`,
        },
        {
          badge: '×',
          title: '2. Multiplication prioritaire',
          description: `${k} × ${sq} = ${prod}.`,
          mathLatex: `${prod} - ${c} = ${val}`,
        },
      ],
    };
  }

  // 10^3 - k × b^2 ou a^2 + b^2
  if (Math.random() < 0.5) {
    const a = randInt(6, 12);
    const b = randInt(3, 9);
    const sqA = a * a;
    const sqB = b * b;
    const val = sqA + sqB;
    return {
      subKind: 'priorites-puissances',
      exprLatex: `${a}^2 + ${b}^2`,
      expectedValue: val,
      summary: `${a}² + ${b}² = ${sqA} + ${sqB} = ${val} (ce n’est pas (${a} + ${b})² !).`,
      steps: [
        {
          badge: 'x²',
          title: 'Calculer chaque carré séparément',
          description: `On calcule ${a}² = ${sqA} et ${b}² = ${sqB}.`,
          mathLatex: `${sqA} + ${sqB} = ${val}`,
        },
      ],
    };
  }

  const b = randInt(2, 5);
  const k = randInt(2, 6);
  const sq = b * b;
  const prod = k * sq;
  const val = 1000 - prod;
  return {
    subKind: 'priorites-puissances',
    exprLatex: `10^3 - ${k} \\times ${b}^2`,
    expectedValue: val,
    summary: `10³ = 1 000, ${b}² = ${sq}, puis ${k} × ${sq} = ${prod}, donc 1 000 − ${prod} = ${val}.`,
    steps: [
      {
        badge: 'x³',
        title: 'Calculer les puissances',
        description: `10³ = 1 000 et ${b}² = ${sq}.`,
        mathLatex: `1000 - ${k} \\times ${sq}`,
      },
      {
        badge: '×',
        title: 'Multiplier puis soustraire',
        description: `${k} × ${sq} = ${prod}, puis 1 000 − ${prod} = ${val}.`,
        mathLatex: `1000 - ${prod} = ${val}`,
      },
    ],
  };
}

export function validatePuissances(
  payload: PuissancesPayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'ecrire-puissance') {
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
            badge: 'xⁿ',
            title: 'Décomposer en produit de facteurs égaux',
            description: payload.explanation,
            mathLatex: `${payload.targetNumber} = ${expected.content.value}`,
          },
        ],
      },
    };
  }

  const parsed = parseNumInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);

  if (payload.subKind === 'flash-carre-cube') {
    const productTerms = Array.from({ length: payload.exp }, () => String(payload.base)).join(
      ' \\times ',
    );
    const decomp = {
      summary: `${payload.base} puissance ${payload.exp} signifie ${productTerms} = ${payload.expectedValue}.`,
      steps: [
        {
          badge: payload.exp === 2 ? 'x²' : 'x³',
          title: payload.exp === 2 ? 'Multiplier le nombre par lui-même' : 'Multiplier le nombre 3 fois par lui-même',
          description: `Attention à ne pas confondre ${payload.base} puissance ${payload.exp} avec ${payload.base} × ${payload.exp} !`,
          mathLatex: `${payload.promptLatex} = ${productTerms} = ${payload.expectedValue}`,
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
        feedback: `Exact ! ${payload.base}^${payload.exp} = ${payload.expectedValue}.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      };
    }

    const multTrap = payload.base * payload.exp;
    const feedback =
      payload.base > 2 && Math.abs(parsed.value - multTrap) < 1e-6
        ? `Attention au piège ! ${payload.base} puissance ${payload.exp} n’est PAS ${payload.base} × ${payload.exp} (= ${multTrap}), mais ${productTerms.replace(/\\times/g, '×')} !`
        : `Ce n’est pas ${formatFr(parsed.value)}.`;

    return {
      isCorrect: false,
      feedback,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      decomposition: decomp,
    };
  }

  // priorites-puissances
  const decomp = {
    summary: payload.summary,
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
      feedback: `Bravo ! Le résultat est bien ${formatFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Calcule d’abord la puissance avant les autres opérations.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
