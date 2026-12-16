import type { CascadeStepSpec, ChoiceOption, Difficulty } from '../../core/types';
import {
  type ExprNode,
  type Op,
  type OpNode,
  countOps,
  evaluateNode,
  exprToLatex,
  findAllValidFirstAtomicNodes,
  findPrioritySteps,
  formatFrenchNumber,
  formatLatexNumber,
  hasUniqueCascade,
  isOpNode,
  replaceOpNodeByNumber,
} from './ast';

let nodeSeq = 0;
function nextNodeId(): string {
  nodeSeq += 1;
  return `po-${nodeSeq}-${Math.random().toString(36).slice(2, 6)}`;
}

function opNode(op: Op, left: ExprNode, right: ExprNode, asFraction = false): OpNode {
  return { id: nextNodeId(), op, left, right, asFraction };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function isCleanHalfOrInt(value: number): boolean {
  if (!Number.isFinite(value) || value < 0) return false;
  const doubled = Math.round(value * 2);
  return Math.abs(value * 2 - doubled) < 1e-6;
}

function hasZeroOrOneDivisor(node: ExprNode): boolean {
  if (!isOpNode(node)) return false;
  if (node.op === '÷') {
    const d = evaluateNode(node.right);
    if (!Number.isFinite(d) || d < 2) return true;
  }
  return hasZeroOrOneDivisor(node.left) || hasZeroOrOneDivisor(node.right);
}

function allSubNodesValid(node: ExprNode): boolean {
  if (!isOpNode(node)) {
    return Number.isFinite(node) && node >= 0 && isCleanHalfOrInt(node);
  }
  if (!allSubNodesValid(node.left) || !allSubNodesValid(node.right)) return false;
  const val = evaluateNode(node);
  return Number.isFinite(val) && val >= 0 && isCleanHalfOrInt(val);
}

export function isValidPriorityAst(
  root: ExprNode,
  requireUniqueFirstStep = false,
  requireUniqueCascade = false,
): boolean {
  if (!isOpNode(root)) return false;
  if (hasZeroOrOneDivisor(root)) return false;
  if (!allSubNodesValid(root)) return false;

  const total = evaluateNode(root);
  if (!Number.isFinite(total) || total < 1 || total > 250 || !isCleanHalfOrInt(total)) {
    return false;
  }

  if (requireUniqueFirstStep && findAllValidFirstAtomicNodes(root).length !== 1) {
    return false;
  }

  if (requireUniqueCascade && !hasUniqueCascade(root)) {
    return false;
  }

  return true;
}

function generateLevel1(requireUniqueFirstStep: boolean): ExprNode {
  const variant = randInt(0, 6);
  switch (variant) {
    case 0: {
      // a + b × c
      const b = randInt(2, 9);
      const c = randInt(2, 9);
      const a = randInt(3, 25);
      return opNode('+', a, opNode('×', b, c));
    }
    case 1: {
      // a - b × c
      const b = randInt(2, 8);
      const c = randInt(2, 8);
      const prod = b * c;
      const a = prod + randInt(2, 24);
      return opNode('-', a, opNode('×', b, c));
    }
    case 2: {
      // a + b ÷ c
      const c = randInt(2, 9);
      const q = randInt(2, 12);
      const b = c * q;
      const a = randInt(3, 25);
      return opNode('+', a, opNode('÷', b, c));
    }
    case 3: {
      // a - b ÷ c
      const c = randInt(2, 9);
      const q = randInt(2, 10);
      const b = c * q;
      const a = q + randInt(3, 25);
      return opNode('-', a, opNode('÷', b, c));
    }
    case 4: {
      // (a + b) × c  ou  c × (a + b)
      const a = randInt(2, 14);
      const b = randInt(2, 14);
      const c = randInt(2, 9);
      if (Math.random() < 0.5) {
        return opNode('×', opNode('+', a, b), c);
      }
      return opNode('×', c, opNode('+', a, b));
    }
    case 5: {
      // (a - b) × c
      const b = randInt(2, 12);
      const diff = randInt(2, 12);
      const a = b + diff;
      const c = randInt(2, 9);
      return opNode('×', opNode('-', a, b), c);
    }
    default: {
      // Chaîne même priorité : a - b + c ou a ÷ b × c
      if (Math.random() < 0.5) {
        const b = randInt(3, 14);
        const a = b + randInt(2, 20);
        const c = randInt(2, 15);
        return opNode('+', opNode('-', a, b), c);
      }
      const b = randInt(2, 8);
      const q = randInt(2, 9);
      const a = b * q;
      const c = randInt(2, 7);
      const cand = opNode('×', opNode('÷', a, b), c);
      if (requireUniqueFirstStep && findAllValidFirstAtomicNodes(cand).length !== 1) {
        return opNode('+', randInt(4, 20), opNode('×', randInt(2, 8), randInt(2, 8)));
      }
      return cand;
    }
  }
}

function generateLevel2(requireUniqueFirstStep: boolean): ExprNode {
  const maxCase = requireUniqueFirstStep ? 5 : 6;
  const variant = randInt(0, maxCase);
  switch (variant) {
    case 0: {
      // a + b × c - d
      const b = randInt(2, 8);
      const c = randInt(2, 8);
      const a = randInt(4, 20);
      const d = randInt(2, Math.min(18, a + b * c - 2));
      return opNode('-', opNode('+', a, opNode('×', b, c)), d);
    }
    case 1: {
      // a - b × c + d
      const b = randInt(2, 7);
      const c = randInt(2, 7);
      const a = b * c + randInt(3, 18);
      const d = randInt(2, 16);
      return opNode('+', opNode('-', a, opNode('×', b, c)), d);
    }
    case 2: {
      // a + b × (c + d)  ou  a - b × (c - d)
      if (Math.random() < 0.5) {
        const c = randInt(2, 9);
        const d = randInt(2, 9);
        const b = randInt(2, 6);
        const a = randInt(3, 20);
        return opNode('+', a, opNode('×', b, opNode('+', c, d)));
      }
      const d = randInt(2, 7);
      const diff = randInt(2, 7);
      const c = d + diff;
      const b = randInt(2, 6);
      const a = b * diff + randInt(3, 25);
      return opNode('-', a, opNode('×', b, opNode('-', c, d)));
    }
    case 3: {
      // (a + b × c) ÷ d
      const d = randInt(2, 7);
      const b = randInt(2, 6);
      const c = randInt(2, 7);
      const mult = d * randInt(Math.ceil((b * c + 2) / d), Math.ceil((b * c + 2) / d) + 5);
      const a = mult - b * c;
      if (a >= 2) {
        return opNode('÷', opNode('+', a, opNode('×', b, c)), d);
      }
      return opNode('×', opNode('+', randInt(3, 12), opNode('×', 2, 4)), 3);
    }
    case 4: {
      // (a - b × c) × d
      const b = randInt(2, 6);
      const c = randInt(2, 6);
      const a = b * c + randInt(2, 12);
      const d = randInt(2, 6);
      return opNode('×', opNode('-', a, opNode('×', b, c)), d);
    }
    case 5: {
      // a ÷ (b + c) + d  ou  a - b ÷ (c - d)
      if (Math.random() < 0.5) {
        const b = randInt(2, 6);
        const c = randInt(2, 6);
        const s = b + c;
        const a = s * randInt(2, 8);
        const d = randInt(2, 18);
        return opNode('+', opNode('÷', a, opNode('+', b, c)), d);
      }
      const d = randInt(2, 6);
      const diff = randInt(2, 6);
      const c = d + diff;
      const q = randInt(2, 8);
      const b = diff * q;
      const a = q + randInt(3, 25);
      return opNode('-', a, opNode('÷', b, opNode('-', c, d)));
    }
    default: {
      // a × b + c ÷ d (uniquement pour calculer)
      const a = randInt(2, 9);
      const b = randInt(2, 9);
      const d = randInt(2, 8);
      const c = d * randInt(2, 9);
      return opNode('+', opNode('×', a, b), opNode('÷', c, d));
    }
  }
}

function generateLevel3(requireUniqueFirstStep: boolean): ExprNode {
  const variant = randInt(0, 5);
  switch (variant) {
    case 0: {
      // a × [b - (c + d)]
      const c = randInt(2, 8);
      const d = randInt(2, 8);
      const b = c + d + randInt(2, 12);
      const a = randInt(2, 8);
      return opNode('×', a, opNode('-', b, opNode('+', c, d)));
    }
    case 1: {
      // a + [b - (c × d)] × e
      const c = randInt(2, 5);
      const d = randInt(2, 6);
      const b = c * d + randInt(2, 10);
      const e = randInt(2, 6);
      const a = randInt(3, 25);
      return opNode('+', a, opNode('×', opNode('-', b, opNode('×', c, d)), e));
    }
    case 2: {
      // a × [b + c × (d - e)]
      const e = randInt(2, 6);
      const d = e + randInt(2, 6);
      const c = randInt(2, 5);
      const b = randInt(2, 9);
      const a = randInt(2, 5);
      return opNode('×', a, opNode('+', b, opNode('×', c, opNode('-', d, e))));
    }
    case 3: {
      // Quotient fractionnaire : (a + b × c) / d  ou  (a - b × c) / d
      const d = randInt(2, 8);
      const b = randInt(2, 6);
      const c = randInt(2, 6);
      if (Math.random() < 0.5) {
        const k = Math.ceil((b * c + 2) / d) + randInt(0, 3);
        const a = k * d - b * c;
        if (a >= 2) {
          return opNode('÷', opNode('+', a, opNode('×', b, c)), d, true);
        }
      }
      const res = randInt(2, 8);
      const a = b * c + res * d;
      return opNode('÷', opNode('-', a, opNode('×', b, c)), d, true);
    }
    case 4: {
      // k + (a + b) / (c - d) en mode calculer, ou a × (b + c × d) / e en mode premiere-etape
      if (!requireUniqueFirstStep) {
        const d = randInt(2, 6);
        const denom = randInt(2, 7);
        const c = d + denom;
        const q = randInt(2, 8);
        const sum = q * denom;
        const a = randInt(2, sum - 2);
        const b = sum - a;
        const k = randInt(3, 18);
        return opNode('+', k, opNode('÷', opNode('+', a, b), opNode('-', c, d), true));
      }
      const e = randInt(2, 6);
      const c = randInt(2, 5);
      const d = randInt(2, 5);
      const q = Math.ceil((c * d + 2) / e) + randInt(0, 3);
      const b = q * e - c * d;
      const a = randInt(2, 6);
      if (b >= 2) {
        return opNode('×', a, opNode('÷', opNode('+', b, opNode('×', c, d)), e, true));
      }
      return opNode('×', randInt(2, 6), opNode('-', randInt(14, 22), opNode('+', 3, 5)));
    }
    default: {
      // Chaîne avec division et multiplication : a - b ÷ c × d + e
      const c = randInt(2, 6);
      const q = randInt(2, 7);
      const b = c * q;
      const d = randInt(2, 5);
      const a = q * d + randInt(4, 20);
      const e = randInt(2, 15);
      return opNode('+', opNode('-', a, opNode('×', opNode('÷', b, c), d)), e);
    }
  }
}

export function generatePriorityAst(
  difficulty: Difficulty,
  requireUniqueFirstStep = false,
  requireUniqueCascade = false,
): ExprNode {
  for (let attempt = 0; attempt < 80; attempt++) {
    const candidate =
      difficulty === 1
        ? generateLevel1(requireUniqueFirstStep)
        : difficulty === 2
          ? generateLevel2(requireUniqueFirstStep)
          : generateLevel3(requireUniqueFirstStep);

    if (isValidPriorityAst(candidate, requireUniqueFirstStep, requireUniqueCascade)) {
      return candidate;
    }
  }
  // Fallback sûr
  return difficulty === 1
    ? opNode('+', 8, opNode('×', 3, 4))
    : difficulty === 2
      ? opNode('+', 5, opNode('×', 3, opNode('+', 4, 2)))
      : opNode('×', 3, opNode('-', 18, opNode('+', 4, 5)));
}

function leftmostLeaf(node: ExprNode): number {
  let cur = node;
  while (isOpNode(cur)) cur = cur.left;
  return cur;
}

function rightmostLeaf(node: ExprNode): number {
  let cur = node;
  while (isOpNode(cur)) cur = cur.right;
  return cur;
}

function collectAllLeaves(node: ExprNode): number[] {
  if (!isOpNode(node)) return [node];
  return [...collectAllLeaves(node.left), ...collectAllLeaves(node.right)];
}

export function generateFirstStepChoices(root: ExprNode): {
  choices: ChoiceOption[];
  correctChoiceId: string;
} {
  const validFirsts = findAllValidFirstAtomicNodes(root);
  const correctNode = validFirsts[0]!;
  const correctLatex = exprToLatex(correctNode);

  const decoyLatexSet = new Set<string>();

  function collectAdjacentPairs(cur: ExprNode): void {
    if (!isOpNode(cur)) return;
    collectAdjacentPairs(cur.left);
    collectAdjacentPairs(cur.right);

    if (isOpNode(cur.left) || isOpNode(cur.right)) {
      const l = rightmostLeaf(cur.left);
      const r = leftmostLeaf(cur.right);
      const opSymbol = cur.op === '×' ? '\\times' : cur.op === '÷' ? '\\div' : cur.op;
      const pair = `${formatLatexNumber(l)} ${opSymbol} ${formatLatexNumber(r)}`;
      if (pair !== correctLatex) {
        decoyLatexSet.add(pair);
      }

      if (cur.op === '÷' && cur.asFraction) {
        const lFirst = leftmostLeaf(cur.left);
        const rFirst = leftmostLeaf(cur.right);
        const fracDecoy = `${formatLatexNumber(lFirst)} \\div ${formatLatexNumber(rFirst)}`;
        if (fracDecoy !== correctLatex) {
          decoyLatexSet.add(fracDecoy);
        }
      }
    }
  }

  collectAdjacentPairs(root);

  // Ajouter éventuellement un autre calcul atomique non prioritaire de l'arbre
  function collectNonPriorityAtomic(cur: ExprNode): void {
    if (!isOpNode(cur)) return;
    if (!isOpNode(cur.left) && !isOpNode(cur.right)) {
      const ltx = exprToLatex(cur);
      if (ltx !== correctLatex) decoyLatexSet.add(ltx);
      return;
    }
    collectNonPriorityAtomic(cur.left);
    collectNonPriorityAtomic(cur.right);
  }
  collectNonPriorityAtomic(root);

  // Compléter si besoin jusqu'à au moins 2 leurres (donc 3 cartes minimum)
  const leaves = collectAllLeaves(root);
  const opsInRoot: Op[] = ['+', '-', '×', '÷'];
  let guard = 0;
  while (decoyLatexSet.size < 3 && guard < 25) {
    guard += 1;
    const a = pick(leaves);
    const b = pick(leaves);
    if (a === b && guard < 15) continue;
    const op = pick(opsInRoot);
    if (op === '-' && a < b) continue;
    if (op === '÷' && (b < 2 || a % b !== 0)) continue;
    const opLatex = op === '×' ? '\\times' : op === '÷' ? '\\div' : op;
    const cand = `${formatLatexNumber(a)} ${opLatex} ${formatLatexNumber(b)}`;
    if (cand !== correctLatex) {
      decoyLatexSet.add(cand);
    }
  }

  const decoys = shuffle(Array.from(decoyLatexSet)).slice(0, 3);
  const correctId = 'choice-correct';
  const rawOptions: ChoiceOption[] = [
    {
      id: correctId,
      content: { kind: 'latex', value: correctLatex },
    },
    ...decoys.map((ltx, idx) => ({
      id: `choice-decoy-${idx}`,
      content: { kind: 'latex' as const, value: ltx },
    })),
  ];

  return {
    choices: shuffle(rawOptions),
    correctChoiceId: correctId,
  };
}

export function buildCascadeStepSpecs(root: ExprNode): CascadeStepSpec[] {
  const specs: CascadeStepSpec[] = [];
  let current: ExprNode = root;

  while (isOpNode(current)) {
    const step = findPrioritySteps(current)[0];
    if (!step) break;

    const hasMultipleOps = countOps(current) >= 2;
    const choiceData = hasMultipleOps
      ? generateFirstStepChoices(current)
      : { choices: [], correctChoiceId: '' };

    specs.push({
      expressionLatex: exprToLatex(current),
      choices: choiceData.choices,
      correctChoiceId: choiceData.correctChoiceId,
      subExprLatex: step.subExprLatex,
      expectedValue: step.resultValue,
      expectedValueDisplay: formatFrenchNumber(step.resultValue),
      ruleHint: `${step.ruleTitle} : ${step.ruleDescription}`,
      expressionAfterLatex: step.expressionAfterLatex,
    });

    current = replaceOpNodeByNumber(current, step.opNodeId, step.resultValue);
  }

  return specs;
}
