import type { ChoiceOption, Difficulty, ValidationResult, WordBrick } from '../../core/types';
import { formatRelFr, formatRelLtx, pick, randInt, shuffle } from './helpers';

const COMPARE_CHOICES: ChoiceOption[] = [
  { id: '<', content: { kind: 'text', value: '<' }, subtitle: 'Plus petit' },
  { id: '=', content: { kind: 'text', value: '=' }, subtitle: 'Égal' },
  { id: '>', content: { kind: 'text', value: '>' }, subtitle: 'Plus grand' },
];

export type ComparerRangerPayload =
  | {
      subKind: 'comparer';
      left: number;
      right: number;
      expectedSymbol: '<' | '=' | '>';
      choices: ChoiceOption[];
    }
  | {
      subKind: 'ranger';
      order: 'asc' | 'desc';
      values: number[];
      expectedOrderTexts: string[];
      bricks: WordBrick[];
    };

export function generateComparerRanger(difficulty: Difficulty): ComparerRangerPayload {
  const isCompare = Math.random() < 0.55;

  if (isCompare) {
    let left = -3;
    let right = -5;

    if (difficulty === 1) {
      const mode = randInt(0, 2);
      if (mode === 0) {
        // Deux négatifs entiers
        left = -randInt(1, 15);
        right = -randInt(1, 15);
        if (left === right) right -= 2;
      } else if (mode === 1) {
        // Positif vs négatif
        const pos = randInt(1, 12);
        const neg = -randInt(1, 15);
        if (Math.random() < 0.5) {
          left = pos;
          right = neg;
        } else {
          left = neg;
          right = pos;
        }
      } else {
        // Zéro vs négatif
        const neg = -randInt(1, 10);
        if (Math.random() < 0.5) {
          left = 0;
          right = neg;
        } else {
          left = neg;
          right = 0;
        }
      }
    } else {
      // N2 / N3 : décimaux proches (piège -4,2 vs -4,5 ou -0,8 vs -0,75)
      if (Math.random() < 0.15) {
        const val = Number((-randInt(15, 90) / 10).toFixed(1));
        left = val;
        right = val;
      } else if (difficulty === 2) {
        const base = -randInt(1, 9);
        const d1 = randInt(1, 9);
        let d2 = randInt(1, 9);
        if (d1 === d2) d2 = (d1 % 9) + 1;
        left = Number((base - d1 / 10).toFixed(1));
        right = Number((base - d2 / 10).toFixed(1));
      } else {
        const base = -randInt(0, 6);
        const c1 = pick([1, 2, 25, 3, 45, 5, 75, 8]);
        const c2 = pick([15, 2, 35, 4, 55, 6, 85, 9]);
        const v1 = c1 < 10 ? c1 / 10 : c1 / 100;
        const v2 = c2 < 10 ? c2 / 10 : c2 / 100;
        left = Number((base - v1).toFixed(2));
        right = Number((base - v2).toFixed(2));
        if (left === right) right = Number((right - 0.15).toFixed(2));
      }
    }

    const expectedSymbol: '<' | '=' | '>' = left < right ? '<' : left > right ? '>' : '=';
    return {
      subKind: 'comparer',
      left,
      right,
      expectedSymbol,
      choices: COMPARE_CHOICES,
    };
  }

  // ranger (4 ou 5 nombres)
  const count = difficulty === 3 ? 5 : 4;
  const order: 'asc' | 'desc' = Math.random() < 0.5 ? 'asc' : 'desc';
  const set = new Set<number>();

  while (set.size < count) {
    if (difficulty === 1) {
      set.add(randInt(-12, 10));
    } else if (difficulty === 2) {
      const val = Number((randInt(-70, 50) / 10).toFixed(1));
      set.add(Object.is(val, -0) ? 0 : val);
    } else {
      const val =
        Math.random() < 0.7
          ? Number((-randInt(5, 85) / 10).toFixed(1))
          : Number((randInt(-35, 35) / 10).toFixed(1));
      set.add(Object.is(val, -0) ? 0 : val);
    }
  }

  const values = Array.from(set);
  const sorted = [...values].sort((a, b) => (order === 'asc' ? a - b : b - a));
  const expectedOrderTexts = sorted.map(formatRelFr);
  const shuffledTexts = shuffle([...expectedOrderTexts]);

  return {
    subKind: 'ranger',
    order,
    values,
    expectedOrderTexts,
    bricks: shuffledTexts.map((txt, idx) => ({ id: `rel-b-${idx}`, text: txt })),
  };
}

export function validateComparerRanger(
  payload: ComparerRangerPayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'comparer') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expectedLatex = `${formatRelLtx(payload.left)} \\; ${payload.expectedSymbol} \\; ${formatRelLtx(payload.right)}`;
    const userDisplay = selected
      ? { kind: 'text' as const, value: selected.content.value }
      : { kind: 'text' as const, value: 'Aucun choix' };

    if (selectedId === payload.expectedSymbol) {
      return {
        isCorrect: true,
        feedback: 'Bravo ! La comparaison des deux nombres relatifs est exacte.',
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay,
      };
    }

    const bothNeg = payload.left < 0 && payload.right < 0;
    const feedback = bothNeg
      ? 'Attention entre deux nombres négatifs ! Le plus grand est celui qui est le plus proche de 0 (sa distance à zéro est plus petite).'
      : 'Un nombre positif (ou 0) est toujours plus grand qu’un nombre négatif.';

    return {
      isCorrect: false,
      feedback,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay,
      decomposition: {
        summary: feedback,
        steps: [
          {
            badge: payload.expectedSymbol,
            title: 'Situer sur la droite graduée',
            description:
              'Sur une droite graduée orientée vers la droite, le nombre le plus à gauche est le plus petit.',
            mathLatex: expectedLatex,
          },
        ],
      },
    };
  }

  // ranger
  const selectedTexts: string[] = Array.isArray(userAnswer)
    ? userAnswer.map((item) =>
        typeof item === 'string'
          ? item
          : item && typeof item === 'object' && 'text' in item
            ? String((item as { text: unknown }).text)
            : '',
      )
    : [];
  const cleaned = selectedTexts.filter(Boolean);
  const sep = payload.order === 'asc' ? ' < ' : ' > ';
  const expectedText = payload.expectedOrderTexts.join(sep);
  const userText = cleaned.length > 0 ? cleaned.join(sep) : '(aucun tri)';

  const isExact =
    cleaned.length === payload.expectedOrderTexts.length &&
    cleaned.every((val, i) => val === payload.expectedOrderTexts[i]);

  if (isExact) {
    return {
      isCorrect: true,
      feedback: `Parfait ! L’ordre ${
        payload.order === 'asc' ? 'croissant (du plus petit au plus grand)' : 'décroissant (du plus grand au plus petit)'
      } est exact.`,
      expectedDisplay: { kind: 'text', value: expectedText },
      userDisplay: { kind: 'text', value: userText },
    };
  }

  return {
    isCorrect: false,
    feedback:
      cleaned.length !== payload.expectedOrderTexts.length
        ? `Tu dois ranger tous les nombres (${payload.expectedOrderTexts.length} étiquettes).`
        : `Ce n’est pas encore le bon ordre ${
            payload.order === 'asc' ? 'croissant' : 'décroissant'
          }. Pense à la droite graduée : chez les négatifs, −10 < −2 !`,
    expectedDisplay: { kind: 'text', value: expectedText },
    userDisplay: { kind: 'text', value: userText },
    decomposition: {
      summary: `Dans l’ordre ${payload.order === 'asc' ? 'croissant' : 'décroissant'} : ${expectedText}.`,
      steps: [
        {
          badge: payload.order === 'asc' ? '↗' : '↘',
          title: 'Placer mentalement sur la droite graduée',
          description:
            payload.order === 'asc'
              ? 'On part du nombre négatif le plus éloigné de 0 jusqu’au plus grand nombre positif.'
              : 'On part du plus grand nombre positif jusqu’au nombre négatif le plus éloigné de 0.',
          mathLatex: payload.expectedOrderTexts
            .map((t) => t.replace(',', '{,}'))
            .join(payload.order === 'asc' ? ' < ' : ' > '),
        },
      ],
    },
  };
}
