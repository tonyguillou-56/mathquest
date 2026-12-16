import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumericInput, pick, randInt } from './helpers';

export const DIVISOR_CANDIDATES = [2, 3, 5, 9, 10] as const;

export const DIVISOR_OPTIONS: ChoiceOption[] = DIVISOR_CANDIDATES.map((d) => ({
  id: String(d),
  content: { kind: 'text', value: String(d) },
}));

export type DivisibilitePayload =
  | {
      subKind: 'tri-diviseurs';
      targetNumber: number;
      expectedDivisors: string[];
      digitSum: number;
      digits: number[];
    }
  | {
      subKind: 'division-euclidienne';
      dividend: number;
      divisor: number;
      quotient: number;
      remainder: number;
      askFor: 'quotient' | 'remainder';
    };

export function getDivisorsFor(n: number): string[] {
  return DIVISOR_CANDIDATES.filter((d) => n % d === 0).map(String);
}

function buildDivisibilityDecomposition(n: number): {
  summary: string;
  steps: DecompositionStep[];
} {
  const digits = String(n)
    .split('')
    .map((d) => Number(d));
  const lastDigit = digits[digits.length - 1]!;
  const digitSum = digits.reduce((acc, d) => acc + d, 0);
  const expected = getDivisorsFor(n);

  const unitNotes: string[] = [];
  unitNotes.push(
    n % 2 === 0
      ? `Chiffre des unités = ${lastDigit} (pair) → divisible par 2`
      : `Chiffre des unités = ${lastDigit} (impair) → non divisible par 2`,
  );
  unitNotes.push(
    n % 5 === 0
      ? `se termine par ${lastDigit} → divisible par 5`
      : `ne finit ni par 0 ni par 5 → non divisible par 5`,
  );
  unitNotes.push(
    n % 10 === 0
      ? `se termine par 0 → divisible par 10`
      : `ne finit pas par 0 → non divisible par 10`,
  );

  const steps: DecompositionStep[] = [
    {
      badge: '2/5',
      title: 'Observer le chiffre des unités (pour 2, 5 et 10)',
      description: unitNotes.join(' ; ') + '.',
    },
    {
      badge: '3/9',
      title: 'Additionner les chiffres (pour 3 et 9)',
      description: `${
        n % 3 === 0
          ? `${digitSum} est dans la table de 3 (divisible par 3)`
          : `${digitSum} n’est pas divisible par 3`
      }, et ${
        n % 9 === 0
          ? `${digitSum} est dans la table de 9 (divisible par 9)`
          : `${digitSum} n’est pas divisible par 9`
      }.`,
      mathLatex: `${digits.join(' + ')} = ${digitSum}`,
    },
  ];

  const summary =
    expected.length > 0
      ? `Les diviseurs de ${n} parmi la liste sont : ${expected.join(', ')}.`
      : `${n} n’est divisible par aucun des nombres 2, 3, 5, 9 ou 10.`;

  return { summary, steps };
}

export function generateDivisibilite(difficulty: Difficulty): DivisibilitePayload {
  const useEuclid = Math.random() < 0.3;

  if (!useEuclid) {
    let n = 24;
    if (difficulty === 1) {
      n = randInt(24, 240);
      while (getDivisorsFor(n).length === 0) {
        n += 1;
      }
    } else if (difficulty === 2) {
      n = randInt(315, 2970);
    } else {
      // Niveau 3 : grands nombres à 4-5 chiffres, avec ~18% de cas "aucun diviseur"
      if (Math.random() < 0.18) {
        n = randInt(1001, 9989);
        while (getDivisorsFor(n).length > 0) {
          n += 1;
        }
      } else {
        n = randInt(1110, 29970);
      }
    }

    const digits = String(n)
      .split('')
      .map((d) => Number(d));
    return {
      subKind: 'tri-diviseurs',
      targetNumber: n,
      expectedDivisors: getDivisorsFor(n),
      digitSum: digits.reduce((a, b) => a + b, 0),
      digits,
    };
  }

  const divisor = difficulty === 1 ? randInt(3, 9) : difficulty === 2 ? randInt(5, 12) : randInt(7, 19);
  const quotient = difficulty === 1 ? randInt(3, 9) : difficulty === 2 ? randInt(6, 16) : randInt(8, 25);
  const remainder = randInt(1, divisor - 1);
  const dividend = divisor * quotient + remainder;
  const askFor = pick(['quotient', 'remainder'] as const);

  return {
    subKind: 'division-euclidienne',
    dividend,
    divisor,
    quotient,
    remainder,
    askFor,
  };
}

export function validateDivisibilite(
  payload: DivisibilitePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'tri-diviseurs') {
    const selected = Array.isArray(userAnswer)
      ? userAnswer
          .map(String)
          .filter((id) => (DIVISOR_CANDIDATES as readonly number[]).map(String).includes(id))
      : [];
    const selectedSorted = Array.from(new Set(selected)).sort((a, b) => Number(a) - Number(b));
    const expectedSorted = [...payload.expectedDivisors].sort((a, b) => Number(a) - Number(b));

    const isExact =
      selectedSorted.length === expectedSorted.length &&
      selectedSorted.every((val, i) => val === expectedSorted[i]);

    const expectedText =
      expectedSorted.length > 0 ? expectedSorted.join(', ') : 'Aucun diviseur';
    const userText =
      selectedSorted.length > 0 ? selectedSorted.join(', ') : 'Aucun sélectionné';

    if (isExact) {
      return {
        isCorrect: true,
        feedback:
          expectedSorted.length > 0
            ? `Parfait ! ${payload.targetNumber} est bien divisible exactement par ${expectedText}.`
            : `Bien vu ! ${payload.targetNumber} n’est divisible par aucun de ces nombres.`,
        expectedDisplay: { kind: 'text', value: expectedText },
        userDisplay: { kind: 'text', value: userText },
      };
    }

    const missing = expectedSorted.filter((d) => !selectedSorted.includes(d));
    const extra = selectedSorted.filter((d) => !expectedSorted.includes(d));
    const parts: string[] = [];
    if (missing.length > 0) parts.push(`Il manque : ${missing.join(', ')}`);
    if (extra.length > 0) parts.push(`À retirer : ${extra.join(', ')}`);

    return {
      isCorrect: false,
      feedback: `${parts.join(' • ')}. Vérifie la somme des chiffres (${payload.digits.join(
        ' + ',
      )} = ${payload.digitSum}) et le chiffre des unités.`,
      expectedDisplay: { kind: 'text', value: expectedText },
      userDisplay: { kind: 'text', value: userText },
      decomposition: buildDivisibilityDecomposition(payload.targetNumber),
    };
  }

  const expectedVal =
    payload.askFor === 'quotient' ? payload.quotient : payload.remainder;
  const parsed = parseNumericInput(userAnswer);
  const decomp = {
    summary: `Dans la division euclidienne de ${payload.dividend} par ${payload.divisor} : ${payload.dividend} = ${payload.divisor} × ${payload.quotient} + ${payload.remainder}.`,
    steps: [
      {
        badge: '×',
        title: `Chercher le plus grand multiple de ${payload.divisor} ≤ ${payload.dividend}`,
        description: `${payload.divisor} × ${payload.quotient} = ${payload.divisor * payload.quotient}, qui est bien plus petit que ${payload.dividend}.`,
        mathLatex: `${payload.divisor} \\times ${payload.quotient} = ${payload.divisor * payload.quotient}`,
      },
      {
        badge: '+',
        title: 'Calculer le reste (toujours < au diviseur)',
        description: `On complète jusqu’à ${payload.dividend} : il reste ${payload.remainder}, et ${payload.remainder} < ${payload.divisor}.`,
        mathLatex: `${payload.dividend} = ${payload.divisor} \\times ${payload.quotient} + ${payload.remainder}`,
      },
    ],
  };

  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: String(expectedVal) },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition: decomp,
    };
  }

  if (Math.abs(parsed.value - expectedVal) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Bravo ! ${payload.dividend} = ${payload.divisor} × ${payload.quotient} + ${payload.remainder}.`,
      expectedDisplay: { kind: 'latex', value: String(expectedVal) },
      userDisplay: { kind: 'latex', value: String(parsed.value) },
    };
  }

  let feedback = `Ce n’est pas ${formatFr(parsed.value)}.`;
  if (payload.askFor === 'remainder' && parsed.value >= payload.divisor) {
    feedback = `Attention ! Le reste d’une division euclidienne doit toujours être strictement plus petit que le diviseur (${payload.divisor}).`;
  }

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'latex', value: String(expectedVal) },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
