import type { DecompositionStep, TreeNodeDisplay } from '../../core/types';
import {
  type ExprNode,
  type Operator,
  type OpNode,
  astToLatex,
  evaluateAst,
  formatLatexNumber,
  isOpNode,
} from './ast';
import { operatorNoun } from './french';

const OP_ROLE_LABELS: Record<Operator, string> = {
  '+': 'Somme',
  '-': 'Différence',
  '×': 'Produit',
  '÷': 'Quotient',
};

let treeIdSeq = 0;

function buildTreeNode(node: ExprNode, role?: string): TreeNodeDisplay {
  treeIdSeq += 1;
  if (!isOpNode(node)) {
    return {
      id: `node-${treeIdSeq}`,
      label: formatLatexNumber(node).replace('{,}', ','),
      latex: formatLatexNumber(node),
      role,
    };
  }
  const opLabel = OP_ROLE_LABELS[node.op];
  const leftRole =
    node.op === '+' || node.op === '-' ? '1er terme' : '1er facteur / dividende';
  const rightRole =
    node.op === '+' || node.op === '-'
      ? '2e terme'
      : node.op === '×'
        ? '2e facteur'
        : 'diviseur';

  return {
    id: `node-${treeIdSeq}`,
    opSymbol: node.asFraction ? 'a/b' : node.op,
    label: opLabel,
    latex: astToLatex(node),
    role,
    children: [
      buildTreeNode(node.left, leftRole),
      buildTreeNode(node.right, rightRole),
    ],
  };
}

function describeNodeSteps(
  node: OpNode,
  isRoot: boolean,
  steps: DecompositionStep[],
): void {
  const opName = operatorNoun(node.op);
  const leftVal = evaluateAst(node.left);
  const rightVal = evaluateAst(node.right);
  const totalVal = evaluateAst(node);

  if (isRoot) {
    let reason = `L’expression complète est ${opName}.`;
    if (node.asFraction) {
      reason = `La barre de fraction principale représente une division (${opName}) entre tout le numérateur et tout le dénominateur.`;
    } else if (
      (node.op === '+' || node.op === '-') &&
      ((isOpNode(node.left) && (node.left.op === '×' || node.left.op === '÷')) ||
        (isOpNode(node.right) && (node.right.op === '×' || node.right.op === '÷')))
    ) {
      reason = `Par priorité opératoire, on effectue d’abord les multiplications/divisions. La dernière opération effectuée est donc ${opName}.`;
    } else if (isOpNode(node.left) || isOpNode(node.right)) {
      reason = `Les parenthèses (ou priorités) imposent de calculer d’abord les sous-groupes. La dernière opération est ${opName}.`;
    }

    steps.push({
      title: `1. Identifier l’opération principale : ${OP_ROLE_LABELS[node.op]}`,
      description: reason,
      mathLatex: astToLatex(node),
      badge: node.op,
    });
  }

  if (isOpNode(node.left)) {
    steps.push({
      title: `Calculer la partie gauche (${operatorNoun(node.left.op)})`,
      description: `On évalue d’abord le bloc de gauche :`,
      mathLatex: `${astToLatex(node.left)} = ${formatLatexNumber(leftVal)}`,
      badge: node.left.op,
    });
    if (isOpNode(node.left.left) || isOpNode(node.left.right)) {
      describeNodeSteps(node.left, false, steps);
    }
  }

  if (isOpNode(node.right)) {
    steps.push({
      title: `Calculer la partie droite (${operatorNoun(node.right.op)})`,
      description: `On évalue ensuite le bloc de droite :`,
      mathLatex: `${astToLatex(node.right)} = ${formatLatexNumber(rightVal)}`,
      badge: node.right.op,
    });
    if (isOpNode(node.right.left) || isOpNode(node.right.right)) {
      describeNodeSteps(node.right, false, steps);
    }
  }

  if (isRoot) {
    steps.push({
      title: `Assembler ${opName}`,
      description: `On combine les deux parties avec l’opération principale "${node.op}" :`,
      mathLatex: `${formatLatexNumber(leftVal)} ${
        node.op === '×' ? '\\times' : node.op === '÷' ? '\\div' : node.op
      } ${formatLatexNumber(rightVal)} = ${formatLatexNumber(totalVal)}`,
      badge: '=',
    });
  }
}

export function buildDecomposition(node: OpNode): {
  summary: string;
  steps: DecompositionStep[];
  tree: TreeNodeDisplay;
} {
  const steps: DecompositionStep[] = [];
  describeNodeSteps(node, true, steps);
  return {
    summary:
      'L’opération principale est toujours la dernière effectuée quand on respecte les priorités et les parenthèses.',
    steps,
    tree: buildTreeNode(node, 'Opération principale'),
  };
}
