import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import {
  formatRelFr,
  formatRelLtx,
  formatSignedParenLtx,
  parseRelNumeric,
  pick,
  randInt,
  shuffle,
} from './helpers';

export type AddSubPayload =
  | {
      subKind: 'calcul';
      exprLatex: string;
      terms: number[];
      ops: Array<'+' | '-'>;
      expectedValue: number;
      steps: DecompositionStep[];
      summary: string;
    }
  | {
      subKind: 'simplifier-ecriture';
      exprLatex: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    };

function buildPairSteps(a: number, op: '+' | '-', b: number): {
  res: number;
  steps: DecompositionStep[];
  summary: string;
} {
  const res = Number((op === '+' ? a + b : a - b).toFixed(2));
  const cleanRes = Object.is(res, -0) ? 0 : res;
  const steps: DecompositionStep[] = [];

  if (op === '-') {
    const opp = Object.is(-b, -0) ? 0 : -b;
    steps.push({
      badge: '+',
      title: 'Transformer la soustraction en addition de l’opposé',
      description: `Soustraire ${formatRelFr(b)}, c’est ajouter son opposé (${formatRelFr(opp)}).`,
      mathLatex: `${formatSignedParenLtx(a)} - ${formatSignedParenLtx(b)} = ${formatSignedParenLtx(
        a,
      )} + ${formatSignedParenLtx(opp)}`,
    });
    const finalB = opp;
    steps.push({
      badge: '=',
      title: 'Calculer la somme des deux relatifs',
      description:
        a * finalB >= 0
          ? 'Même signe : on garde le signe commun et on additionne les distances à zéro.'
          : 'Signes contraires : on garde le signe de la plus grande distance à zéro et on soustrait les distances.',
      mathLatex: `${formatSignedParenLtx(a)} + ${formatSignedParenLtx(finalB)} = ${formatRelLtx(cleanRes)}`,
    });
  } else {
    steps.push({
      badge: '+',
      title: a * b >= 0 ? 'Addition de deux nombres de même signe' : 'Addition de deux nombres de signes contraires',
      description:
        a * b >= 0
          ? 'On garde le signe commun et on additionne les distances à zéro.'
          : 'On garde le signe de celui qui a la plus grande distance à zéro, puis on soustrait les deux distances.',
      mathLatex: `${formatSignedParenLtx(a)} + ${formatSignedParenLtx(b)} = ${formatRelLtx(cleanRes)}`,
    });
  }

  return {
    res: cleanRes,
    steps,
    summary: `Le résultat vaut ${formatRelFr(cleanRes)}.`,
  };
}

export function generateAddSub(difficulty: Difficulty): AddSubPayload {
  if (difficulty === 1) {
    const op: '+' | '-' = Math.random() < 0.65 ? '+' : '-';
    const a = pick([-9, -8, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 6, 8]);
    let b = pick([-9, -7, -6, -5, -4, -3, -2, 2, 3, 4, 5, 7, 9]);
    if (op === '+' && a > 0 && b > 0) b = -b;
    const { res, steps, summary } = buildPairSteps(a, op, b);

    return {
      subKind: 'calcul',
      exprLatex: `${formatSignedParenLtx(a)} ${op} ${formatSignedParenLtx(b)}`,
      terms: [a, b],
      ops: [op],
      expectedValue: res,
      steps,
      summary,
    };
  }

  if (difficulty === 2) {
    // 35% : simplifier l'écriture avec parenthèses
    if (Math.random() < 0.35) {
      const a = -randInt(2, 9);
      const b = randInt(2, 9);
      const c = randInt(2, 9);
      const op1 = pick(['+', '-'] as const);
      const bVal = pick([-b, b]);
      const op2 = pick(['+', '-'] as const);
      const cVal = -c;

      const promptLatex = `${formatSignedParenLtx(a)} ${op1} ${formatSignedParenLtx(bVal)} ${op2} ${formatSignedParenLtx(cVal)}`;
      const eff1 = (op1 === '+' && bVal >= 0) || (op1 === '-' && bVal < 0) ? '+' : '-';
      const eff2 = op2 === '-' ? '+' : '-';
      const opp1 = eff1 === '+' ? '-' : '+';
      const opp2 = eff2 === '+' ? '-' : '+';

      const correct = `${a} ${eff1} ${b} ${eff2} ${c}`;
      const decoys = [
        `${a} ${opp1} ${b} ${eff2} ${c}`,
        `${a} ${eff1} ${b} ${opp2} ${c}`,
        `${Math.abs(a)} ${eff1} ${b} ${opp2} ${c}`,
      ];
      const choices = shuffle<ChoiceOption>([
        { id: 'sim-ok', content: { kind: 'latex', value: correct } },
        ...decoys.map((ltx, i) => ({
          id: `sim-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]);

      return {
        subKind: 'simplifier-ecriture',
        exprLatex: promptLatex,
        choices,
        correctChoiceId: 'sim-ok',
        explanation:
          'Règle des signes consécutifs : +(−) ou −(+) devient « − » ; −(−) ou +(+) devient « + ».',
      };
    }

    // Décimaux relatifs
    const op: '+' | '-' = Math.random() < 0.5 ? '+' : '-';
    const a = Number((pick([-1, 1]) * (randInt(15, 85) / 10)).toFixed(1));
    let b = Number((pick([-1, 1]) * (randInt(15, 85) / 10)).toFixed(1));
    if (a > 0 && b > 0 && op === '+') b = -b;
    const { res, steps, summary } = buildPairSteps(a, op, b);

    return {
      subKind: 'calcul',
      exprLatex: `${formatSignedParenLtx(a)} ${op} ${formatSignedParenLtx(b)}`,
      terms: [a, b],
      ops: [op],
      expectedValue: res,
      steps,
      summary,
    };
  }

  // Niveau 3 : somme algébrique simplifiée de 3 à 4 termes (ex: -7,5 + 4 - 2,5 + 9)
  const useFour = Math.random() < 0.6;
  const t1 = Number((-randInt(2, 9) - pick([0, 0.5])).toFixed(1));
  const t2 = Number((pick([1, -1]) * randInt(2, 10)).toFixed(1));
  const t3 = Number((pick([1, -1]) * (randInt(1, 7) + pick([0, 0.5]))).toFixed(1));
  const vals = useFour ? [t1, t2, t3, randInt(1, 8) * pick([-1, 1])] : [t1, t2, t3];

  const exprParts = vals.map((v, idx) => {
    if (idx === 0) return formatRelLtx(v);
    return v >= 0 ? `+ ${formatRelLtx(v)}` : `- ${formatRelLtx(Math.abs(v))}`;
  });
  const total = Number(vals.reduce((acc, x) => acc + x, 0).toFixed(1));
  const cleanTotal = Object.is(total, -0) ? 0 : total;

  const posTerms = vals.filter((v) => v > 0);
  const negTerms = vals.filter((v) => v < 0);
  const posSum = Number(posTerms.reduce((a, b) => a + b, 0).toFixed(1));
  const negSum = Number(negTerms.reduce((a, b) => a + b, 0).toFixed(1));

  const steps: DecompositionStep[] = [
    {
      badge: '±',
      title: 'Regrouper les positifs et les négatifs',
      description: 'On peut regrouper les termes positifs ensemble et les termes négatifs ensemble.',
      mathLatex: `\\text{Positifs : } ${formatRelLtx(posSum)} \\quad\\text{et}\\quad \\text{Négatifs : } ${formatRelLtx(negSum)}`,
    },
    {
      badge: '=',
      title: 'Calculer la somme finale',
      description: `On combine ${formatRelFr(posSum)} et ${formatRelFr(negSum)}.`,
      mathLatex: `${formatRelLtx(posSum)} ${negSum < 0 ? `- ${formatRelLtx(Math.abs(negSum))}` : `+ ${formatRelLtx(negSum)}`} = ${formatRelLtx(cleanTotal)}`,
    },
  ];

  return {
    subKind: 'calcul',
    exprLatex: exprParts.join(' '),
    terms: vals,
    ops: [],
    expectedValue: cleanTotal,
    steps,
    summary: `En regroupant positifs (${formatRelFr(posSum)}) et négatifs (${formatRelFr(
      negSum,
    )}), on obtient ${formatRelFr(cleanTotal)}.`,
  };
}

export function validateAddSub(payload: AddSubPayload, userAnswer: unknown): ValidationResult {
  if (payload.subKind === 'simplifier-ecriture') {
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
      feedback: `Attention aux signes ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: '=',
            title: 'Supprimer les parenthèses inutiles',
            description: payload.explanation,
            mathLatex: `${payload.exprLatex} = ${expected.content.value}`,
          },
        ],
      },
    };
  }

  const parsed = parseRelNumeric(userAnswer);
  const expectedLatex = formatRelLtx(payload.expectedValue);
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
      feedback: `Bravo ! Le résultat est bien ${formatRelFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
    };
  }

  let feedback = `Ce n’est pas ${formatRelFr(parsed.value)}.`;
  if (
    payload.expectedValue !== 0 &&
    Math.abs(parsed.value + payload.expectedValue) < 1e-6
  ) {
    feedback =
      'Attention au signe du résultat ! Tu as trouvé la bonne distance à zéro, mais pas le bon signe (+ ou −).';
  } else if (payload.ops[0] === '-') {
    feedback =
      'Pense à la règle : soustraire un nombre relatif revient à ajouter son opposé !';
  }

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
    decomposition: decomp,
  };
}
