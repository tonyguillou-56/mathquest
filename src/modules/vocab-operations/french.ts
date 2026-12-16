import type { Difficulty, WordBrick } from '../../core/types';
import { type ExprNode, type Operator, type OpNode, formatFrenchNumber, isOpNode } from './ast';

const OP_HEAD_NOMINATIVE: Record<Operator, string> = {
  '+': 'La somme',
  '-': 'La différence',
  '×': 'Le produit',
  '÷': 'Le quotient',
};

const OP_HEAD_DEFINITE_MASC_OR_FEM: Record<Operator, string> = {
  '+': 'la somme',
  '-': 'la différence',
  '×': 'le produit',
  '÷': 'le quotient',
};

/** Contraction "de + le" = "du", "de + la" = "de la" */
function deSubOp(op: Operator): string {
  switch (op) {
    case '+':
      return 'de la somme';
    case '-':
      return 'de la différence';
    case '×':
      return 'du produit';
    case '÷':
      return 'du quotient';
  }
}

function etDeSubOp(op: Operator): string {
  return `et ${deSubOp(op)}`;
}

function parSubOp(op: Operator): string {
  return `par ${OP_HEAD_DEFINITE_MASC_OR_FEM[op]}`;
}

function appendChildBricks(
  child: ExprNode,
  role: 'first' | 'second-add-sub' | 'second-mul-div',
  out: string[],
): void {
  if (!isOpNode(child)) {
    const numStr = formatFrenchNumber(child);
    if (role === 'first') {
      out.push(`de ${numStr}`);
    } else if (role === 'second-add-sub') {
      out.push(`et de ${numStr}`);
    } else {
      out.push(`par ${numStr}`);
    }
    return;
  }

  if (role === 'first') {
    out.push(deSubOp(child.op));
  } else if (role === 'second-add-sub') {
    out.push(etDeSubOp(child.op));
  } else {
    out.push(parSubOp(child.op));
  }

  appendChildBricks(child.left, 'first', out);
  const childRightRole =
    child.op === '+' || child.op === '-' ? 'second-add-sub' : 'second-mul-div';
  appendChildBricks(child.right, childRightRole, out);
}

export function astToBricks(node: OpNode): string[] {
  const bricks: string[] = [OP_HEAD_NOMINATIVE[node.op]];
  appendChildBricks(node.left, 'first', bricks);
  const rightRole =
    node.op === '+' || node.op === '-' ? 'second-add-sub' : 'second-mul-div';
  appendChildBricks(node.right, rightRole, bricks);
  return bricks;
}

export function astToFrench(node: OpNode): string {
  return astToBricks(node).join(' ');
}

export function operatorNoun(op: Operator): string {
  return OP_HEAD_DEFINITE_MASC_OR_FEM[op];
}

function shuffleArray<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

const CONFUSION_MAP: Record<Operator, Operator[]> = {
  '+': ['-', '×'],
  '-': ['+', '÷'],
  '×': ['+', '÷'],
  '÷': ['-', '×'],
};

export function generateWordBricks(node: OpNode, difficulty: Difficulty): WordBrick[] {
  const realBricks = astToBricks(node);
  const realSet = new Set(realBricks);
  const candidates: string[] = [];

  // 1. Leurre sur l'opération principale
  for (const altOp of CONFUSION_MAP[node.op]) {
    candidates.push(OP_HEAD_NOMINATIVE[altOp]);
  }

  // 2. Leurres sur la préposition d'un nombre feuille ("de 31" -> "par 31", "par 4" -> "et de 4")
  for (const brick of realBricks) {
    if (brick.startsWith('de ') && !brick.startsWith('de la ')) {
      const val = brick.slice(3);
      candidates.push(`par ${val}`);
      candidates.push(`et de ${val}`);
    } else if (brick.startsWith('et de ')) {
      const val = brick.slice(6);
      if (!val.startsWith('la ')) {
        candidates.push(`par ${val}`);
      }
    } else if (brick.startsWith('par ') && !brick.startsWith('par la ') && !brick.startsWith('par le ')) {
      const val = brick.slice(4);
      candidates.push(`et de ${val}`);
      candidates.push(`de ${val}`);
    }
  }

  // 3. Leurres sur une sous-opération imbriquée
  for (const brick of realBricks) {
    if (brick.startsWith('de la ') || brick.startsWith('du ')) {
      for (const altOp of Object.keys(OP_HEAD_NOMINATIVE) as Operator[]) {
        candidates.push(deSubOp(altOp));
      }
    }
    if (brick.startsWith('et de la ') || brick.startsWith('et du ')) {
      for (const altOp of Object.keys(OP_HEAD_NOMINATIVE) as Operator[]) {
        candidates.push(etDeSubOp(altOp));
      }
    }
    if (brick.startsWith('par la ') || brick.startsWith('par le ')) {
      for (const altOp of Object.keys(OP_HEAD_NOMINATIVE) as Operator[]) {
        candidates.push(parSubOp(altOp));
      }
    }
  }

  const uniqueDecoys = Array.from(new Set(candidates)).filter((c) => !realSet.has(c));
  const decoyCount = difficulty === 1 ? 2 : 3;
  const chosenDecoys = shuffleArray(uniqueDecoys).slice(0, decoyCount);

  const allTexts = shuffleArray([...realBricks, ...chosenDecoys]);
  return allTexts.map((text, idx) => ({
    id: `brick-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    text,
  }));
}
