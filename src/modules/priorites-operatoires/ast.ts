import type { DecompositionStep, TreeNodeDisplay } from '../../core/types';

export type Op = '+' | '-' | '×' | '÷';

export interface OpNode {
  id: string;
  op: Op;
  left: ExprNode;
  right: ExprNode;
  asFraction?: boolean;
}

export type ExprNode = number | OpNode;

export interface PriorityStep {
  opNodeId: string;
  op: Op;
  subExprLatex: string;
  resultValue: number;
  expressionAfterLatex: string;
  ruleTitle: string;
  ruleDescription: string;
  badge: string;
}

export function isOpNode(node: ExprNode): node is OpNode {
  return typeof node !== 'number';
}

export function countOps(node: ExprNode): number {
  if (!isOpNode(node)) return 0;
  return 1 + countOps(node.left) + countOps(node.right);
}

export function opPrecedence(op: Op): number {
  return op === '+' || op === '-' ? 1 : 2;
}

export function formatFrenchNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

export function formatLatexNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', '{,}');
}

export function evaluateNode(node: ExprNode): number {
  if (!isOpNode(node)) return node;
  const l = evaluateNode(node.left);
  const r = evaluateNode(node.right);
  if (!Number.isFinite(l) || !Number.isFinite(r)) return NaN;
  switch (node.op) {
    case '+':
      return Math.round((l + r) * 1e9) / 1e9;
    case '-':
      return Math.round((l - r) * 1e9) / 1e9;
    case '×':
      return Math.round(l * r * 1e9) / 1e9;
    case '÷':
      return r === 0 ? NaN : Math.round((l / r) * 1e9) / 1e9;
  }
}

export function needsParens(child: ExprNode, parentOp: Op, side: 'left' | 'right'): boolean {
  if (!isOpNode(child)) return false;
  if (child.asFraction) return false;
  const childPrec = opPrecedence(child.op);
  const parentPrec = opPrecedence(parentOp);

  if (childPrec < parentPrec) return true;
  if (childPrec > parentPrec) return false;

  if (side === 'right' && (parentOp === '-' || parentOp === '÷')) {
    return true;
  }
  return false;
}

export function containsRenderedParens(node: ExprNode): boolean {
  if (!isOpNode(node)) return false;
  if (node.op === '÷' && node.asFraction) {
    return containsRenderedParens(node.left) || containsRenderedParens(node.right);
  }
  if (needsParens(node.left, node.op, 'left') || needsParens(node.right, node.op, 'right')) {
    return true;
  }
  return containsRenderedParens(node.left) || containsRenderedParens(node.right);
}

export function exprToLatex(node: ExprNode): string {
  if (!isOpNode(node)) {
    return formatLatexNumber(node);
  }
  if (node.op === '÷' && node.asFraction) {
    return `\\frac{${exprToLatex(node.left)}}{${exprToLatex(node.right)}}`;
  }
  const leftRaw = exprToLatex(node.left);
  const rightRaw = exprToLatex(node.right);

  const wrapLeft = needsParens(node.left, node.op, 'left');
  const wrapRight = needsParens(node.right, node.op, 'right');

  const leftStr = wrapLeft
    ? containsRenderedParens(node.left)
      ? `[${leftRaw}]`
      : `(${leftRaw})`
    : leftRaw;

  const rightStr = wrapRight
    ? containsRenderedParens(node.right)
      ? `[${rightRaw}]`
      : `(${rightRaw})`
    : rightRaw;

  const opLatex = node.op === '×' ? '\\times' : node.op === '÷' ? '\\div' : node.op;
  return `${leftStr} ${opLatex} ${rightStr}`;
}

export function exprToPlainText(node: ExprNode): string {
  if (!isOpNode(node)) {
    return formatFrenchNumber(node);
  }
  if (node.op === '÷' && node.asFraction) {
    const lRaw = exprToPlainText(node.left);
    const rRaw = exprToPlainText(node.right);
    const lStr = isOpNode(node.left) ? `(${lRaw})` : lRaw;
    const rStr = isOpNode(node.right) ? `(${rRaw})` : rRaw;
    return `${lStr} ÷ ${rStr}`;
  }
  const leftRaw = exprToPlainText(node.left);
  const rightRaw = exprToPlainText(node.right);

  const wrapLeft = needsParens(node.left, node.op, 'left');
  const wrapRight = needsParens(node.right, node.op, 'right');

  const leftStr = wrapLeft
    ? containsRenderedParens(node.left)
      ? `[${leftRaw}]`
      : `(${leftRaw})`
    : leftRaw;
  const rightStr = wrapRight
    ? containsRenderedParens(node.right)
      ? `[${rightRaw}]`
      : `(${rightRaw})`
    : rightRaw;

  return `${leftStr} ${node.op} ${rightStr}`;
}

interface AtomicCandidate {
  node: OpNode;
  groupDepth: number;
  parenDepth: number;
  insideFractionOnly: boolean;
  hasSiblingLowerPrecInGroup: boolean;
  hasSiblingSamePrecInGroup: boolean;
  orderIndex: number;
}

function collectAtomicCandidates(
  root: ExprNode,
): AtomicCandidate[] {
  const result: AtomicCandidate[] = [];
  let orderCounter = 0;

  // Map de chaque groupId -> opérateurs présents à ce niveau de groupement
  const groupOps = new Map<string, Array<{ id: string; op: Op }>>();

  function scanGroups(cur: ExprNode, groupId: string): void {
    if (!isOpNode(cur)) return;
    const list = groupOps.get(groupId) ?? [];
    list.push({ id: cur.id, op: cur.op });
    groupOps.set(groupId, list);

    if (cur.op === '÷' && cur.asFraction) {
      scanGroups(cur.left, `${cur.id}-num`);
      scanGroups(cur.right, `${cur.id}-den`);
      return;
    }

    const leftGroup = needsParens(cur.left, cur.op, 'left') ? `${cur.id}-L` : groupId;
    const rightGroup = needsParens(cur.right, cur.op, 'right') ? `${cur.id}-R` : groupId;
    scanGroups(cur.left, leftGroup);
    scanGroups(cur.right, rightGroup);
  }

  scanGroups(root, 'root');

  function visit(
    cur: ExprNode,
    groupDepth: number,
    parenDepth: number,
    inFraction: boolean,
    groupId: string,
  ): void {
    if (!isOpNode(cur)) return;

    const isFrac = Boolean(cur.op === '÷' && cur.asFraction);
    const leftGroupDepth = isFrac
      ? groupDepth + 1
      : needsParens(cur.left, cur.op, 'left')
        ? groupDepth + 1
        : groupDepth;
    const leftParenDepth =
      !isFrac && needsParens(cur.left, cur.op, 'left') ? parenDepth + 1 : parenDepth;
    const leftGroupId = isFrac
      ? `${cur.id}-num`
      : needsParens(cur.left, cur.op, 'left')
        ? `${cur.id}-L`
        : groupId;

    visit(
      cur.left,
      leftGroupDepth,
      leftParenDepth,
      isFrac ? true : inFraction && !needsParens(cur.left, cur.op, 'left'),
      leftGroupId,
    );

    const idx = orderCounter++;
    if (!isOpNode(cur.left) && !isOpNode(cur.right)) {
      const siblings = groupOps.get(groupId) ?? [];
      const myPrec = opPrecedence(cur.op);
      const hasSiblingLowerPrecInGroup = siblings.some(
        (s) => s.id !== cur.id && opPrecedence(s.op) < myPrec,
      );
      const hasSiblingSamePrecInGroup = siblings.some(
        (s) => s.id !== cur.id && opPrecedence(s.op) === myPrec,
      );
      result.push({
        node: cur,
        groupDepth,
        parenDepth,
        insideFractionOnly: inFraction && parenDepth === 0,
        hasSiblingLowerPrecInGroup,
        hasSiblingSamePrecInGroup,
        orderIndex: idx,
      });
    }

    const rightGroupDepth = isFrac
      ? groupDepth + 1
      : needsParens(cur.right, cur.op, 'right')
        ? groupDepth + 1
        : groupDepth;
    const rightParenDepth =
      !isFrac && needsParens(cur.right, cur.op, 'right') ? parenDepth + 1 : parenDepth;
    const rightGroupId = isFrac
      ? `${cur.id}-den`
      : needsParens(cur.right, cur.op, 'right')
        ? `${cur.id}-R`
        : groupId;

    visit(
      cur.right,
      rightGroupDepth,
      rightParenDepth,
      isFrac ? true : inFraction && !needsParens(cur.right, cur.op, 'right'),
      rightGroupId,
    );
  }

  visit(root, 0, 0, false, 'root');
  return result;
}

export function findAllValidFirstAtomicNodes(root: ExprNode): OpNode[] {
  const candidates = collectAtomicCandidates(root);
  if (candidates.length === 0) return [];

  let maxDepth = -1;
  for (const c of candidates) {
    if (c.groupDepth > maxDepth) maxDepth = c.groupDepth;
  }
  const atMaxDepth = candidates.filter((c) => c.groupDepth === maxDepth);

  let maxPrec = -1;
  for (const c of atMaxDepth) {
    const p = opPrecedence(c.node.op);
    if (p > maxPrec) maxPrec = p;
  }
  return atMaxDepth
    .filter((c) => opPrecedence(c.node.op) === maxPrec)
    .map((c) => c.node);
}

export function replaceOpNodeByNumber(root: ExprNode, targetId: string, value: number): ExprNode {
  if (!isOpNode(root)) return root;
  if (root.id === targetId) return value;
  return {
    ...root,
    left: replaceOpNodeByNumber(root.left, targetId, value),
    right: replaceOpNodeByNumber(root.right, targetId, value),
  };
}

export function hasUniqueCascade(root: ExprNode): boolean {
  let current: ExprNode = root;
  let guard = 0;
  while (isOpNode(current) && countOps(current) >= 2 && guard < 12) {
    guard += 1;
    const valid = findAllValidFirstAtomicNodes(current);
    if (valid.length !== 1) return false;
    const target = valid[0]!;
    const val = evaluateNode(target);
    if (!Number.isFinite(val)) return false;
    current = replaceOpNodeByNumber(current, target.id, val);
  }
  return true;
}

function describeStepRule(candidate: AtomicCandidate): { title: string; description: string } {
  const { node, parenDepth, insideFractionOnly, hasSiblingLowerPrecInGroup, hasSiblingSamePrecInGroup } =
    candidate;
  const opName =
    node.op === '×'
      ? 'multiplication'
      : node.op === '÷'
        ? 'division'
        : node.op === '+'
          ? 'addition'
          : 'soustraction';

  if (parenDepth >= 2) {
    return {
      title: 'Parenthèses les plus intérieures',
      description: `On commence par les parenthèses situées le plus à l’intérieur : on calcule cette ${opName}.`,
    };
  }
  if (parenDepth === 1) {
    if (opPrecedence(node.op) === 2 && hasSiblingLowerPrecInGroup) {
      return {
        title: `Priorité (× / ÷) dans les parenthèses`,
        description: `Dans les parenthèses, la ${opName} est prioritaire sur les additions et soustractions.`,
      };
    }
    return {
      title: 'Calcul entre parenthèses',
      description: `Les parenthèses sont prioritaires : on calcule d’abord cette ${opName}.`,
    };
  }
  if (insideFractionOnly) {
    if (opPrecedence(node.op) === 2 && hasSiblingLowerPrecInGroup) {
      return {
        title: 'Priorité dans la fraction',
        description: `La barre de fraction joue le rôle de parenthèses, et la ${opName} y est prioritaire.`,
      };
    }
    return {
      title: 'Calcul au numérateur ou dénominateur',
      description: `La barre de fraction regroupe les termes : on calcule d’abord cette ${opName}.`,
    };
  }

  if (node.op === '÷' && node.asFraction) {
    return {
      title: 'Quotient fractionnaire',
      description: 'On effectue le quotient représenté par la fraction.',
    };
  }

  if (opPrecedence(node.op) === 2 && hasSiblingLowerPrecInGroup) {
    return {
      title: `${node.op === '×' ? 'Multiplication' : 'Division'} prioritaire`,
      description: `En l’absence de parenthèses, on effectue les multiplications et divisions avant les additions et soustractions.`,
    };
  }

  if (hasSiblingSamePrecInGroup) {
    return {
      title: 'Calcul de gauche à droite',
      description: `À priorité égale, on effectue les opérations de la gauche vers la droite.`,
    };
  }

  return {
    title: `Dernière opération (${opName})`,
    description: `On termine le calcul en effectuant cette ${opName}.`,
  };
}

export function findPrioritySteps(root: ExprNode): PriorityStep[] {
  const steps: PriorityStep[] = [];
  let current: ExprNode = root;

  while (isOpNode(current)) {
    const candidates = collectAtomicCandidates(current);
    if (candidates.length === 0) break;

    candidates.sort((a, b) => {
      if (b.groupDepth !== a.groupDepth) return b.groupDepth - a.groupDepth;
      const pDiff = opPrecedence(b.node.op) - opPrecedence(a.node.op);
      if (pDiff !== 0) return pDiff;
      return a.orderIndex - b.orderIndex;
    });

    const chosen = candidates[0]!;
    const subExprLatex = exprToLatex(chosen.node);
    const resultValue = evaluateNode(chosen.node);
    const nextExpr = replaceOpNodeByNumber(current, chosen.node.id, resultValue);
    const rule = describeStepRule(chosen);

    steps.push({
      opNodeId: chosen.node.id,
      op: chosen.node.op,
      subExprLatex,
      resultValue,
      expressionAfterLatex: exprToLatex(nextExpr),
      ruleTitle: rule.title,
      ruleDescription: rule.description,
      badge: chosen.node.asFraction ? 'a/b' : chosen.node.op,
    });

    current = nextExpr;
  }

  return steps;
}

export function priorityStepsToDecomposition(
  root: ExprNode,
  steps: PriorityStep[],
): {
  summary: string;
  steps: DecompositionStep[];
  tree: TreeNodeDisplay;
} {
  const finalValue = evaluateNode(root);
  const decompSteps: DecompositionStep[] = steps.map((s, idx) => ({
    badge: s.badge,
    title: `Étape ${idx + 1} — ${s.ruleTitle}`,
    description: s.ruleDescription,
    mathLatex: `${s.subExprLatex} = ${formatLatexNumber(s.resultValue)} \\quad\\Longrightarrow\\quad ${s.expressionAfterLatex}`,
  }));

  return {
    summary: `En respectant les priorités opératoires, on obtient ${formatFrenchNumber(finalValue)}.`,
    steps: decompSteps,
    tree: buildPriorityTreeDisplay(root),
  };
}

export function buildPriorityTreeDisplay(node: ExprNode): TreeNodeDisplay {
  if (!isOpNode(node)) {
    return {
      id: `leaf-${Math.random().toString(36).slice(2, 7)}`,
      label: formatFrenchNumber(node),
      latex: formatLatexNumber(node),
    };
  }

  const label =
    node.op === '+'
      ? 'Addition'
      : node.op === '-'
        ? 'Soustraction'
        : node.op === '×'
          ? 'Multiplication'
          : node.asFraction
            ? 'Fraction'
            : 'Division';

  const val = evaluateNode(node);
  return {
    id: node.id,
    opSymbol: node.asFraction ? 'a/b' : node.op,
    label: `${label} (= ${formatFrenchNumber(val)})`,
    latex: exprToLatex(node),
    children: [buildPriorityTreeDisplay(node.left), buildPriorityTreeDisplay(node.right)],
  };
}

/**
 * Simule l'erreur classique : évaluer de gauche à droite en ignorant la priorité de ×/÷ sur +/-.
 */
export function computeNaiveLeftToRightTrap(node: ExprNode): number {
  interface TermOrOp {
    kind: 'val' | 'op';
    val?: number;
    op?: Op;
  }

  function flatten(cur: ExprNode): TermOrOp[] {
    if (!isOpNode(cur)) return [{ kind: 'val', val: cur }];
    if (cur.op === '÷' && cur.asFraction) {
      return [{ kind: 'val', val: computeNaiveLeftToRightTrap(cur.left) / computeNaiveLeftToRightTrap(cur.right) }];
    }
    const leftItems = needsParens(cur.left, cur.op, 'left')
      ? [{ kind: 'val' as const, val: computeNaiveLeftToRightTrap(cur.left) }]
      : flatten(cur.left);
    const rightItems = needsParens(cur.right, cur.op, 'right')
      ? [{ kind: 'val' as const, val: computeNaiveLeftToRightTrap(cur.right) }]
      : flatten(cur.right);
    return [...leftItems, { kind: 'op', op: cur.op }, ...rightItems];
  }

  const seq = flatten(node);
  if (seq.length === 0 || seq[0]?.kind !== 'val' || seq[0].val === undefined) return NaN;
  let acc = seq[0].val;
  for (let i = 1; i + 1 < seq.length; i += 2) {
    const op = seq[i]?.op;
    const rhs = seq[i + 1]?.val;
    if (!op || rhs === undefined) return NaN;
    if (op === '+') acc += rhs;
    else if (op === '-') acc -= rhs;
    else if (op === '×') acc *= rhs;
    else if (op === '÷') {
      if (rhs === 0) return NaN;
      acc /= rhs;
    }
  }
  return Math.round(acc * 1e9) / 1e9;
}

/**
 * Simule l'erreur classique sur `a - b + c` ou `a ÷ b × c` : regrouper par la droite au lieu de gauche à droite.
 */
export function computeRightToLeftSamePrecTrap(node: ExprNode): number | null {
  if (!isOpNode(node)) return null;
  if (
    (node.op === '+' || node.op === '-') &&
    isOpNode(node.left) &&
    node.left.op === '-' &&
    !needsParens(node.left, node.op, 'left')
  ) {
    const a = evaluateNode(node.left.left);
    const b = evaluateNode(node.left.right);
    const c = evaluateNode(node.right);
    const groupedRight = node.op === '+' ? b + c : b - c;
    return Math.round((a - groupedRight) * 1e9) / 1e9;
  }
  if (
    node.op === '×' &&
    isOpNode(node.left) &&
    node.left.op === '÷' &&
    !node.left.asFraction &&
    !needsParens(node.left, node.op, 'left')
  ) {
    const a = evaluateNode(node.left.left);
    const b = evaluateNode(node.left.right);
    const c = evaluateNode(node.right);
    if (b * c === 0) return null;
    return Math.round((a / (b * c)) * 1e9) / 1e9;
  }
  return null;
}
