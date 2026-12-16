export type Operator = '+' | '-' | '×' | '÷';

export interface OpNode {
  op: Operator;
  left: ExprNode;
  right: ExprNode;
  asFraction?: boolean;
}

export type ExprNode = number | OpNode;

export function isOpNode(node: ExprNode): node is OpNode {
  return typeof node !== 'number';
}

export function roundDecimal1(value: number): number {
  return Math.round(value * 10) / 10;
}

export function evaluateAst(node: ExprNode): number {
  if (!isOpNode(node)) return node;
  const leftVal = evaluateAst(node.left);
  const rightVal = evaluateAst(node.right);
  switch (node.op) {
    case '+':
      return Math.round((leftVal + rightVal) * 1e9) / 1e9;
    case '-':
      return Math.round((leftVal - rightVal) * 1e9) / 1e9;
    case '×':
      return Math.round(leftVal * rightVal * 1e9) / 1e9;
    case '÷':
      return rightVal === 0 ? NaN : Math.round((leftVal / rightVal) * 1e9) / 1e9;
  }
}

export function countOps(node: ExprNode): number {
  if (!isOpNode(node)) return 0;
  return 1 + countOps(node.left) + countOps(node.right);
}

export function collectLeaves(node: ExprNode): number[] {
  if (!isOpNode(node)) return [node];
  return [...collectLeaves(node.left), ...collectLeaves(node.right)];
}

export function hasFractionNode(node: ExprNode): boolean {
  if (!isOpNode(node)) return false;
  return Boolean(node.asFraction) || hasFractionNode(node.left) || hasFractionNode(node.right);
}

export function formatFrenchNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

export function formatLatexNumber(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', '{,}');
}

function opPrecedence(op: Operator): number {
  return op === '+' || op === '-' ? 1 : 2;
}

function needsParens(child: ExprNode, parentOp: Operator, side: 'left' | 'right'): boolean {
  if (!isOpNode(child)) return false;
  if (child.asFraction) return false;
  const childPrec = opPrecedence(child.op);
  const parentPrec = opPrecedence(parentOp);

  if (childPrec < parentPrec) return true;
  if (childPrec > parentPrec) return false;

  // Même priorité : parenthèses nécessaires à droite de '-' ou '÷'
  if (side === 'right' && (parentOp === '-' || parentOp === '÷')) {
    return true;
  }
  return false;
}

export function astToLatex(node: ExprNode): string {
  if (!isOpNode(node)) {
    return formatLatexNumber(node);
  }
  if (node.op === '÷' && node.asFraction) {
    return `\\frac{${astToLatex(node.left)}}{${astToLatex(node.right)}}`;
  }
  const leftRaw = astToLatex(node.left);
  const rightRaw = astToLatex(node.right);
  const leftStr = needsParens(node.left, node.op, 'left') ? `(${leftRaw})` : leftRaw;
  const rightStr = needsParens(node.right, node.op, 'right') ? `(${rightRaw})` : rightRaw;
  const opLatex =
    node.op === '×' ? '\\times' : node.op === '÷' ? '\\div' : node.op;
  return `${leftStr} ${opLatex} ${rightStr}`;
}

export function astToPlainText(node: ExprNode): string {
  if (!isOpNode(node)) {
    return formatFrenchNumber(node);
  }
  if (node.op === '÷' && node.asFraction) {
    const leftRaw = astToPlainText(node.left);
    const rightRaw = astToPlainText(node.right);
    const leftWrapped = isOpNode(node.left) ? `(${leftRaw})` : leftRaw;
    const rightWrapped = isOpNode(node.right) ? `(${rightRaw})` : rightRaw;
    return `${leftWrapped} ÷ ${rightWrapped}`;
  }
  const leftRaw = astToPlainText(node.left);
  const rightRaw = astToPlainText(node.right);
  const leftStr = needsParens(node.left, node.op, 'left') ? `(${leftRaw})` : leftRaw;
  const rightStr = needsParens(node.right, node.op, 'right') ? `(${rightRaw})` : rightRaw;
  return `${leftStr} ${node.op} ${rightStr}`;
}
