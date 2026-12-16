import type { Difficulty } from '../../core/types';
import {
  type ExprNode,
  type Operator,
  type OpNode,
  collectLeaves,
  evaluateAst,
  isOpNode,
  roundDecimal1,
} from './ast';

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function randDecimal1(minInt = 1, maxInt = 15): number {
  const intPart = randInt(minInt, maxInt);
  const tenths = pick([2, 3, 4, 5, 6, 7, 8]);
  return roundDecimal1(intPart + tenths / 10);
}

function isAddSub(op: Operator): boolean {
  return op === '+' || op === '-';
}

/**
 * Vérifie tous les garde-fous mathématiques et linguistiques sur l'arbre :
 * - aucune division par 0 ou par 1
 * - aucun résultat négatif ou nul sur une soustraction
 * - toutes les feuilles numériques strictement distinctes (évite les briques ambiguës)
 * - jamais deux opérations de même famille à gauche ("et de ... et de ..." / "par ... par ...")
 */
export function isValidGeneratedAst(node: ExprNode): boolean {
  const leaves = collectLeaves(node);
  if (leaves.some((v) => v <= 0 || !Number.isFinite(v))) return false;
  if (new Set(leaves).size !== leaves.length) return false;

  function checkNode(n: ExprNode): boolean {
    if (!isOpNode(n)) return n > 0;
    const leftVal = evaluateAst(n.left);
    const rightVal = evaluateAst(n.right);
    if (!Number.isFinite(leftVal) || !Number.isFinite(rightVal)) return false;

    if (n.op === '-' && leftVal - rightVal < 1) return false;
    if (n.op === '÷' && (rightVal < 2 || leftVal < 1)) return false;
    if (n.op === '×' && (leftVal === 1 || rightVal === 1)) return false;

    // Évite les ambiguïtés linguistiques sur le fils gauche ("La somme de la somme de 3 et de 4 et de 5")
    if (isOpNode(n.left) && isAddSub(n.left.op) === isAddSub(n.op)) {
      return false;
    }

    return checkNode(n.left) && checkNode(n.right);
  }

  return checkNode(node);
}

function generateLevel1(): OpNode {
  const op = pick<Operator>(['+', '-', '×', '÷']);
  const useDecimal = Math.random() < 0.45;

  if (op === '+') {
    const a = useDecimal ? randDecimal1(2, 18) : randInt(4, 35);
    const b = !useDecimal && Math.random() < 0.4 ? randDecimal1(1, 12) : randInt(3, 25);
    return { op: '+', left: a, right: b };
  }

  if (op === '-') {
    const b = useDecimal ? randDecimal1(1, 12) : randInt(3, 24);
    const diff = randInt(2, 22);
    const a = roundDecimal1(b + diff);
    return { op: '-', left: a, right: b };
  }

  if (op === '×') {
    const a = randInt(2, 12);
    const b = useDecimal ? randDecimal1(1, 9) : randInt(2, 14);
    return { op: '×', left: a, right: b };
  }

  // ÷ : résultat exact (entier ou décimal simple à 1 décimale)
  const divisor = randInt(2, 9);
  const quotient = useDecimal ? randDecimal1(2, 9) : randInt(2, 14);
  const dividend = roundDecimal1(divisor * quotient);
  return { op: '÷', left: dividend, right: divisor };
}

function generateLevel2(): OpNode {
  const variant = randInt(1, 6);

  switch (variant) {
    case 1: {
      // (a ± b) × c
      const innerOp = pick<'+' | '-'>(['+', '-']);
      const c = randInt(2, 9);
      const b = Math.random() < 0.4 ? randDecimal1(1, 9) : randInt(2, 15);
      const a = innerOp === '+' ? randInt(3, 18) : roundDecimal1(b + randInt(2, 16));
      return { op: '×', left: { op: innerOp, left: a, right: b }, right: c };
    }
    case 2: {
      // (a ± b) ÷ c avec quotient exact
      const innerOp = pick<'+' | '-'>(['+', '-']);
      const c = randInt(2, 8);
      const target = randInt(2, 12) * c;
      if (innerOp === '+') {
        const a = randInt(2, target - 2);
        const b = target - a;
        return { op: '÷', left: { op: '+', left: a, right: b }, right: c };
      }
      const b = Math.random() < 0.35 ? randDecimal1(1, 8) : randInt(2, 12);
      const a = roundDecimal1(target + b);
      return { op: '÷', left: { op: '-', left: a, right: b }, right: c };
    }
    case 3: {
      // a × (b ± c)
      const innerOp = pick<'+' | '-'>(['+', '-']);
      const a = randInt(2, 11);
      const c = Math.random() < 0.35 ? randDecimal1(1, 8) : randInt(2, 12);
      const b = innerOp === '+' ? randInt(3, 16) : randInt(Math.ceil(c) + 2, Math.ceil(c) + 15);
      return { op: '×', left: a, right: { op: innerOp, left: b, right: c } };
    }
    case 4: {
      // Piège de priorité sans parenthèses : a + b × c ou a - b × c
      const outerOp = pick<'+' | '-'>(['+', '-']);
      const b = randInt(2, 9);
      const c = Math.random() < 0.35 ? randDecimal1(1, 7) : randInt(2, 9);
      const prod = roundDecimal1(b * c);
      const a =
        outerOp === '+'
          ? randInt(4, 25)
          : roundDecimal1(Math.ceil(prod) + randInt(3, 18));
      return { op: outerOp, left: a, right: { op: '×', left: b, right: c } };
    }
    case 5: {
      // a - (b + c)
      const b = randInt(2, 12);
      const c = Math.random() < 0.35 ? randDecimal1(1, 8) : randInt(2, 11);
      const a = roundDecimal1(b + c + randInt(3, 18));
      return { op: '-', left: a, right: { op: '+', left: b, right: c } };
    }
    default: {
      // a ± b ÷ c (piège de priorité)
      const outerOp = pick<'+' | '-'>(['+', '-']);
      const c = randInt(2, 8);
      const q = randInt(2, 11);
      const b = c * q;
      const a = outerOp === '+' ? randInt(4, 28) : q + randInt(3, 20);
      return { op: outerOp, left: a, right: { op: '÷', left: b, right: c } };
    }
  }
}

function generateLevel3(): OpNode {
  const variant = randInt(1, 6);

  switch (variant) {
    case 1: {
      // Fraction : (a + b) / (c - d)
      const c = randInt(7, 16);
      const d = randInt(2, c - 2);
      const denVal = c - d;
      const numVal = denVal * randInt(2, 9);
      const a = randInt(3, numVal - 2);
      const b = numVal - a;
      return {
        op: '÷',
        asFraction: true,
        left: { op: '+', left: a, right: b },
        right: { op: '-', left: c, right: d },
      };
    }
    case 2: {
      // Fraction : (a × b - c) / d ou (a × b + c) / d (3 opérations garanties)
      const d = randInt(2, 8);
      const a = randInt(3, 9);
      const b = randInt(3, 9);
      const realProd = a * b;
      const realQ = Math.floor((realProd - 2) / d);
      const realC = realProd - realQ * d;
      if (realQ >= 2 && realC >= 2) {
        return {
          op: '÷',
          asFraction: true,
          left: { op: '-', left: { op: '×', left: a, right: b }, right: realC },
          right: d,
        };
      }
      const rem = realProd % d;
      const addC = rem === 0 ? d : d - rem;
      return {
        op: '÷',
        asFraction: true,
        left: { op: '+', left: { op: '×', left: a, right: b }, right: addC },
        right: d,
      };
    }
    case 3: {
      // Fraction additionnée : a + (b + c) / d
      const d = randInt(2, 7);
      const target = d * randInt(2, 8);
      const b = randInt(2, target - 2);
      const c = target - b;
      const a = randInt(3, 20);
      return {
        op: '+',
        left: a,
        right: {
          op: '÷',
          asFraction: true,
          left: { op: '+', left: b, right: c },
          right: d,
        },
      };
    }
    case 4: {
      // Piège priorité sans parenthèses : (a × b) ± (c × d)
      const outerOp = pick<'+' | '-'>(['+', '-']);
      const c = randInt(2, 7);
      const d = randInt(2, 8);
      const rightProd = c * d;
      const a = randInt(outerOp === '-' ? Math.max(4, Math.ceil(rightProd / 5) + 2) : 3, 12);
      const b = randInt(outerOp === '-' ? 6 : 3, 12);
      return {
        op: outerOp,
        left: { op: '×', left: a, right: b },
        right: { op: '×', left: c, right: d },
      };
    }
    case 5: {
      // Piège priorité : a + b × (c - d) ou a - b × (c - d)
      const outerOp = pick<'+' | '-'>(['+', '-']);
      const d = randInt(2, 8);
      const c = d + randInt(2, 9);
      const b = randInt(2, 7);
      const prod = b * (c - d);
      const a = outerOp === '+' ? randInt(4, 25) : prod + randInt(3, 20);
      return {
        op: outerOp,
        left: a,
        right: { op: '×', left: b, right: { op: '-', left: c, right: d } },
      };
    }
    default: {
      // Fraction avec priorité au numérateur : (a + b × c) / d
      const d = randInt(2, 7);
      const b = randInt(2, 8);
      const c = randInt(2, 8);
      const prod = b * c;
      const minMult = Math.ceil((prod + 3) / d);
      const target = (minMult + randInt(0, 3)) * d;
      const a = target - prod;
      return {
        op: '÷',
        asFraction: true,
        left: { op: '+', left: a, right: { op: '×', left: b, right: c } },
        right: d,
      };
    }
  }
}

export function generateAst(difficulty: Difficulty): OpNode {
  for (let attempt = 0; attempt < 40; attempt++) {
    const candidate =
      difficulty === 1
        ? generateLevel1()
        : difficulty === 2
          ? generateLevel2()
          : generateLevel3();
    if (isValidGeneratedAst(candidate)) {
      return candidate;
    }
  }
  // Replis sûrs garantis valides
  if (difficulty === 1) return { op: '-', left: 12, right: 4.5 };
  if (difficulty === 2) return { op: '÷', left: { op: '-', left: 31, right: 4.6 }, right: 4 };
  return {
    op: '÷',
    asFraction: true,
    left: { op: '+', left: 18, right: 6 },
    right: { op: '-', left: 8, right: 2 },
  };
}
