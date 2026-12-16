import type { ChoiceOption, Difficulty } from '../../core/types';
import {
  type Fraction,
  addFractions,
  areEqual,
  compareFractions,
  gcd,
  lcm,
  simplify,
  subFractions,
} from './rational';

export type FractionsPayload =
  | {
      kind: 'simplifier';
      initial: Fraction;
      expected: Fraction;
    }
  | {
      kind: 'comparer';
      left: Fraction;
      right: Fraction;
      expectedSymbol: '<' | '=' | '>';
      choices: ChoiceOption[];
    }
  | {
      kind: 'operations';
      left: Fraction;
      right: Fraction;
      op: '+' | '-';
      expected: Fraction;
    }
  | {
      kind: 'egalite-manquante';
      left: Fraction;
      rightNum: number | null;
      rightDen: number | null;
      expectedValue: number;
    }
  | {
      kind: 'proportion-simplifiee';
      sentence: string;
      initial: Fraction;
      expected: Fraction;
    }
  | {
      kind: 'fraction-quantite';
      frac: Fraction;
      quantity: number;
      expectedValue: number;
    };

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function pickIrreduciblePair(
  minNum: number,
  maxNum: number,
  minDen: number,
  maxDen: number,
  strictLessThanOne = false,
): Fraction {
  for (let i = 0; i < 60; i++) {
    const den = randInt(minDen, maxDen);
    const numUpper = strictLessThanOne ? Math.min(maxNum, den - 1) : maxNum;
    if (numUpper < minNum) continue;
    const num = randInt(minNum, numUpper);
    if (num === den) continue;
    if (gcd(num, den) === 1) {
      return { num, den };
    }
  }
  return { num: 3, den: 4 };
}

export function generateSimplifier(difficulty: Difficulty): Extract<
  FractionsPayload,
  { kind: 'simplifier' }
> {
  const factors =
    difficulty === 1
      ? [2, 3, 4, 5, 10]
      : difficulty === 2
        ? [4, 6, 8, 9, 12, 15]
        : [6, 8, 9, 12, 14, 15, 18, 20, 25];

  for (let attempt = 0; attempt < 50; attempt++) {
    const base = pickIrreduciblePair(
      difficulty === 3 ? 2 : 1,
      difficulty === 1 ? 7 : difficulty === 2 ? 9 : 13,
      2,
      difficulty === 1 ? 9 : difficulty === 2 ? 11 : 13,
    );
    const k = pick(factors);
    const num = base.num * k;
    const den = base.den * k;
    if (num <= 250 && den <= 250) {
      return {
        kind: 'simplifier',
        initial: { num, den },
        expected: base,
      };
    }
  }

  return {
    kind: 'simplifier',
    initial: { num: 12, den: 18 },
    expected: { num: 2, den: 3 },
  };
}

const COMPARE_CHOICES: ChoiceOption[] = [
  { id: '<', content: { kind: 'text', value: '<' }, subtitle: 'Plus petite' },
  { id: '=', content: { kind: 'text', value: '=' }, subtitle: 'Égale' },
  { id: '>', content: { kind: 'text', value: '>' }, subtitle: 'Plus grande' },
];

export function generateComparer(difficulty: Difficulty): Extract<
  FractionsPayload,
  { kind: 'comparer' }
> {
  let left: Fraction = { num: 3, den: 5 };
  let right: Fraction = { num: 4, den: 5 };

  if (difficulty === 1) {
    const variant = randInt(0, 3);
    if (variant === 0) {
      // Même dénominateur
      const den = randInt(4, 12);
      const n1 = randInt(1, den + 2);
      let n2 = randInt(1, den + 2);
      while (n2 === n1) n2 = randInt(1, den + 2);
      left = { num: n1, den };
      right = { num: n2, den };
    } else if (variant === 1) {
      // Même numérateur
      const num = randInt(2, 9);
      const d1 = randInt(2, 11);
      let d2 = randInt(2, 11);
      while (d2 === d1) d2 = randInt(2, 11);
      left = { num, den: d1 };
      right = { num, den: d2 };
    } else if (variant === 2) {
      // Comparaison à 1
      const d1 = randInt(3, 9);
      const d2 = randInt(3, 9);
      const lessOne: Fraction = { num: randInt(1, d1 - 1), den: d1 };
      const greaterOne: Fraction = { num: d2 + randInt(1, 4), den: d2 };
      if (Math.random() < 0.5) {
        left = lessOne;
        right = greaterOne;
      } else {
        left = greaterOne;
        right = lessOne;
      }
    } else {
      // Égalité simple
      const base = pickIrreduciblePair(1, 5, 2, 6, true);
      const k = pick([2, 3, 4]);
      const scaled = { num: base.num * k, den: base.den * k };
      if (Math.random() < 0.5) {
        left = base;
        right = scaled;
      } else {
        left = scaled;
        right = base;
      }
    }
  } else if (difficulty === 2) {
    const isEqualCase = Math.random() < 0.2;
    const base = pickIrreduciblePair(1, 7, 2, 9);
    const k = pick([2, 3, 4, 5]);
    if (isEqualCase) {
      const scaled = { num: base.num * k, den: base.den * k };
      if (Math.random() < 0.5) {
        left = base;
        right = scaled;
      } else {
        left = scaled;
        right = base;
      }
    } else {
      const targetDen = base.den * k;
      const eqNum = base.num * k;
      const offset = pick([-2, -1, 1, 2]);
      const altNum = Math.max(1, eqNum + offset);
      const other: Fraction = {
        num: altNum === eqNum ? eqNum + 1 : altNum,
        den: targetDen,
      };
      if (Math.random() < 0.5) {
        left = base;
        right = other;
      } else {
        left = other;
        right = base;
      }
    }
  } else {
    // Niveau 3 : dénominateurs distincts non multiples (lcm <= 60)
    const isEqualCase = Math.random() < 0.2;
    if (isEqualCase) {
      const base = pickIrreduciblePair(1, 6, 2, 7, true);
      const validPairs = (
        [
          [2, 3],
          [3, 4],
          [2, 5],
          [3, 5],
          [4, 5],
        ] as const
      ).filter(([a, b]) => base.den * lcm(a, b) <= 60);
      const [k1, k2] = validPairs.length > 0 ? pick(validPairs) : ([2, 3] as const);
      left = { num: base.num * k1, den: base.den * k1 };
      right = { num: base.num * k2, den: base.den * k2 };
    } else {
      let found = false;
      for (let i = 0; i < 60; i++) {
        const d1 = randInt(3, 12);
        const d2 = randInt(3, 12);
        if (d1 === d2 || d1 % d2 === 0 || d2 % d1 === 0) continue;
        if (lcm(d1, d2) > 60) continue;
        const n1 = randInt(1, d1 + 2);
        const n2 = randInt(1, d2 + 2);
        const f1 = { num: n1, den: d1 };
        const f2 = { num: n2, den: d2 };
        if (areEqual(f1, f2)) continue;
        // Éviter le cas trivial où les numérateurs sont égaux ou un côté < 1 et l'autre > 1
        if (n1 === n2) continue;
        if ((n1 < d1 && n2 > d2) || (n1 > d1 && n2 < d2)) continue;
        left = f1;
        right = f2;
        found = true;
        break;
      }
      if (!found) {
        left = { num: 5, den: 6 };
        right = { num: 7, den: 8 };
      }
    }
  }

  return {
    kind: 'comparer',
    left,
    right,
    expectedSymbol: compareFractions(left, right),
    choices: COMPARE_CHOICES,
  };
}

export function generateOperations(difficulty: Difficulty): Extract<
  FractionsPayload,
  { kind: 'operations' }
> {
  const op: '+' | '-' = Math.random() < 0.55 ? '+' : '-';
  let left: Fraction = { num: 2, den: 5 };
  let right: Fraction = { num: 1, den: 5 };

  if (difficulty === 1) {
    const den = randInt(3, 12);
    if (op === '+') {
      left = { num: randInt(1, den), den };
      right = { num: randInt(1, den), den };
    } else {
      const n2 = randInt(1, den - 1);
      const n1 = randInt(n2 + 1, den + 3);
      left = { num: n1, den };
      right = { num: n2, den };
    }
  } else if (difficulty === 2) {
    for (let i = 0; i < 60; i++) {
      const dBase = randInt(2, 9);
      const k = pick([2, 3, 4]);
      const dMult = dBase * k;
      if (dMult > 36) continue;
      const nBase = randInt(1, dBase + 1);
      const nMult = randInt(1, dMult - 1);
      const fA: Fraction = { num: nBase, den: dBase };
      const fB: Fraction = { num: nMult, den: dMult };
      const pair: [Fraction, Fraction] = Math.random() < 0.5 ? [fA, fB] : [fB, fA];
      if (op === '+') {
        left = pair[0];
        right = pair[1];
        break;
      }
      if (compareFractions(pair[0], pair[1]) === '>') {
        left = pair[0];
        right = pair[1];
        break;
      }
      if (compareFractions(pair[1], pair[0]) === '>') {
        left = pair[1];
        right = pair[0];
        break;
      }
    }
  } else {
    // Niveau 3 : dénominateurs distincts (lcm <= 36) OU entier ± fraction
    const useInteger = Math.random() < 0.3;
    if (useInteger) {
      const den = randInt(3, 9);
      const frac = pickIrreduciblePair(1, den - 1, den, den, true);
      if (op === '+') {
        const n = randInt(1, 3);
        if (Math.random() < 0.5) {
          left = { num: n, den: 1 };
          right = frac;
        } else {
          left = frac;
          right = { num: n, den: 1 };
        }
      } else {
        const n = randInt(1, 3);
        left = { num: n, den: 1 };
        right = frac;
      }
    } else {
      for (let i = 0; i < 60; i++) {
        const d1 = randInt(3, 9);
        const d2 = randInt(3, 9);
        if (d1 === d2 || d1 % d2 === 0 || d2 % d1 === 0) continue;
        if (lcm(d1, d2) > 36) continue;
        const f1 = pickIrreduciblePair(1, d1 - 1, d1, d1, true);
        const f2 = pickIrreduciblePair(1, d2 - 1, d2, d2, true);
        if (op === '+') {
          left = f1;
          right = f2;
          break;
        }
        if (compareFractions(f1, f2) === '>') {
          left = f1;
          right = f2;
          break;
        }
        if (compareFractions(f2, f1) === '>') {
          left = f2;
          right = f1;
          break;
        }
      }
    }
  }

  const expected = op === '+' ? addFractions(left, right) : subFractions(left, right);
  return {
    kind: 'operations',
    left,
    right,
    op,
    expected,
  };
}

const PROPORTION_TEMPLATES: Array<(part: number, total: number) => string> = [
  (p, t) =>
    `Dans une classe de ${t} élèves, ${p} élèves pratiquent un sport. Quelle proportion d’élèves fait du sport ?`,
  (p, t) =>
    `Une boîte contient ${t} billes, dont ${p} billes bleues. Quelle est la proportion de billes bleues ?`,
  (p, t) =>
    `Sur ${t} lancers francs au basket, Jodie réussit ${p} paniers. Quelle proportion de tirs a-t-elle réussie ?`,
  (p, t) =>
    `Un gâteau est découpé en ${t} parts égales et on en mange ${p}. Quelle proportion du gâteau a été mangée ?`,
  (p, t) =>
    `Sur les ${t} livres d’une étagère, ${p} sont des romans d’aventure. Quelle est la proportion de romans d’aventure ?`,
];

export function generateProportions(difficulty: Difficulty): Extract<
  FractionsPayload,
  { kind: 'egalite-manquante' | 'proportion-simplifiee' | 'fraction-quantite' }
> {
  const subtype =
    difficulty === 1
      ? pick(['egalite-manquante', 'proportion-simplifiee'] as const)
      : pick(['egalite-manquante', 'proportion-simplifiee', 'fraction-quantite'] as const);

  if (subtype === 'egalite-manquante') {
    const base = pickIrreduciblePair(1, 7, 2, difficulty === 1 ? 7 : 9);

    if (difficulty === 3 && Math.random() < 0.45) {
      // Fraction réductible à gauche : ex 6/9 = 8/?
      const [m, n] = pick([
        [2, 3],
        [3, 4],
        [2, 5],
        [3, 5],
      ]);
      const left = { num: base.num * m!, den: base.den * m! };
      const askNum = Math.random() < 0.5;
      if (askNum) {
        return {
          kind: 'egalite-manquante',
          left,
          rightNum: null,
          rightDen: base.den * n!,
          expectedValue: base.num * n!,
        };
      }
      return {
        kind: 'egalite-manquante',
        left,
        rightNum: base.num * n!,
        rightDen: null,
        expectedValue: base.den * n!,
      };
    }

    const k = difficulty === 1 ? randInt(2, 5) : randInt(2, 8);
    const askDen = difficulty >= 2 && Math.random() < 0.5;
    if (askDen) {
      return {
        kind: 'egalite-manquante',
        left: base,
        rightNum: base.num * k,
        rightDen: null,
        expectedValue: base.den * k,
      };
    }
    return {
      kind: 'egalite-manquante',
      left: base,
      rightNum: null,
      rightDen: base.den * k,
      expectedValue: base.num * k,
    };
  }

  if (subtype === 'proportion-simplifiee') {
    const base = pickIrreduciblePair(1, 7, 3, difficulty === 1 ? 6 : 9, true);
    const k =
      difficulty === 1
        ? pick([2, 3, 4, 5])
        : difficulty === 2
          ? pick([4, 5, 6, 8])
          : pick([6, 8, 9, 10, 12]);
    const initial = { num: base.num * k, den: base.den * k };
    const template = pick(PROPORTION_TEMPLATES);
    return {
      kind: 'proportion-simplifiee',
      sentence: template(initial.num, initial.den),
      initial,
      expected: simplify(initial),
    };
  }

  // fraction-quantite
  const frac = pickIrreduciblePair(1, 5, 3, difficulty === 2 ? 7 : 10, true);
  const mult = difficulty === 2 ? randInt(2, 8) : randInt(4, 15);
  const quantity = frac.den * mult;
  return {
    kind: 'fraction-quantite',
    frac,
    quantity,
    expectedValue: frac.num * mult,
  };
}
