import { type MathToken } from '../../core/mathTokens';
import type { DecompositionStep, Difficulty } from '../../core/types';
import {
  type ExprNode,
  type Op,
  type OpNode,
  evaluateNode,
  exprToLatex,
  formatFrenchNumber,
  formatLatexNumber,
  isOpNode,
} from './ast';

export interface ProgramSpec {
  subKind: 'eval' | 'expression';
  startValue: number;
  lines: string[];
  stepResults: number[];
  ast: OpNode;
  expectedValue: number;
}

let progSeq = 0;
function pNode(op: Op, left: ExprNode, right: ExprNode, asFraction = false): OpNode {
  progSeq += 1;
  return { id: `pg-${progSeq}`, op, left, right, asFraction };
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function generateProgramSpec(
  difficulty: Difficulty,
  subKind?: 'eval' | 'expression',
): ProgramSpec {
  const kind = subKind ?? (Math.random() < 0.5 ? 'eval' : 'expression');
  const start = randInt(3, 12);

  if (difficulty === 1) {
    const variant = randInt(0, 2);
    if (variant === 0) {
      // (N + a) × b
      const a = randInt(2, 9);
      const b = randInt(2, 7);
      const s1 = start + a;
      const s2 = s1 * b;
      return {
        subKind: kind,
        startValue: start,
        lines: [`Choisir le nombre ${start}`, `Lui ajouter ${a}`, `Multiplier le résultat par ${b}`],
        stepResults: [start, s1, s2],
        ast: pNode('×', pNode('+', start, a), b),
        expectedValue: s2,
      };
    }
    if (variant === 1) {
      // (N - a) × b
      const a = randInt(1, Math.min(6, start - 1));
      const b = randInt(2, 8);
      const s1 = start - a;
      const s2 = s1 * b;
      return {
        subKind: kind,
        startValue: start,
        lines: [`Choisir le nombre ${start}`, `Soustraire ${a}`, `Multiplier le résultat par ${b}`],
        stepResults: [start, s1, s2],
        ast: pNode('×', pNode('-', start, a), b),
        expectedValue: s2,
      };
    }
    // N × a + b
    const a = randInt(2, 6);
    const b = randInt(2, 15);
    const s1 = start * a;
    const s2 = s1 + b;
    return {
      subKind: kind,
      startValue: start,
      lines: [`Choisir le nombre ${start}`, `Le multiplier par ${a}`, `Ajouter ${b} au résultat`],
      stepResults: [start, s1, s2],
      ast: pNode('+', pNode('×', start, a), b),
      expectedValue: s2,
    };
  }

  if (difficulty === 2) {
    const variant = randInt(0, 1);
    if (variant === 0) {
      // (N + a) × b - c
      const a = randInt(2, 8);
      const b = randInt(2, 6);
      const s1 = start + a;
      const s2 = s1 * b;
      const c = randInt(2, Math.min(18, s2 - 2));
      const s3 = s2 - c;
      return {
        subKind: kind,
        startValue: start,
        lines: [
          `Choisir le nombre ${start}`,
          `Lui ajouter ${a}`,
          `Multiplier le résultat par ${b}`,
          `Soustraire ${c}`,
        ],
        stepResults: [start, s1, s2, s3],
        ast: pNode('-', pNode('×', pNode('+', start, a), b), c),
        expectedValue: s3,
      };
    }
    // (N × a + b) ÷ d
    const d = randInt(2, 6);
    const a = randInt(2, 5);
    const prod = start * a;
    const q = Math.ceil((prod + 2) / d) + randInt(1, 4);
    const b = q * d - prod;
    const s1 = prod;
    const s2 = prod + b;
    const s3 = q;
    return {
      subKind: kind,
      startValue: start,
      lines: [
        `Choisir le nombre ${start}`,
        `Le multiplier par ${a}`,
        `Ajouter ${b}`,
        `Diviser le résultat par ${d}`,
      ],
      stepResults: [start, s1, s2, s3],
      ast: pNode('÷', pNode('+', pNode('×', start, a), b), d),
      expectedValue: s3,
    };
  }

  // Niveau 3 : 3 opérations avec crochets ou soustraction inversée
  if (Math.random() < 0.5) {
    // k × [m - (N + a)]
    const a = randInt(2, 7);
    const s1 = start + a;
    const m = s1 + randInt(3, 12);
    const s2 = m - s1;
    const k = randInt(2, 6);
    const s3 = k * s2;
    return {
      subKind: kind,
      startValue: start,
      lines: [
        `Choisir le nombre ${start}`,
        `Lui ajouter ${a}`,
        `Soustraire le résultat obtenu à ${m}`,
        `Multiplier le tout par ${k}`,
      ],
      stepResults: [start, s1, s2, s3],
      ast: pNode('×', k, pNode('-', m, pNode('+', start, a))),
      expectedValue: s3,
    };
  }

  // ((N + a) × b - c) ÷ d (quotient entier)
  const a = randInt(2, 6);
  const b = randInt(2, 5);
  const d = randInt(2, 5);
  const s1 = start + a;
  const s2 = s1 * b;
  const q = Math.max(2, Math.floor((s2 - 2) / d));
  const c = s2 - q * d;
  if (c >= 2 && s2 - c >= 2) {
    return {
      subKind: kind,
      startValue: start,
      lines: [
        `Choisir le nombre ${start}`,
        `Lui ajouter ${a}`,
        `Multiplier le résultat par ${b}`,
        `Soustraire ${c}`,
        `Diviser le résultat par ${d}`,
      ],
      stepResults: [start, s1, s2, s2 - c, q],
      ast: pNode('÷', pNode('-', pNode('×', pNode('+', start, a), b), c), d, true),
      expectedValue: q,
    };
  }

  // Fallback N3
  return {
    subKind: kind,
    startValue: 5,
    lines: [
      'Choisir le nombre 5',
      'Lui ajouter 3',
      'Soustraire le résultat obtenu à 20',
      'Multiplier le tout par 4',
    ],
    stepResults: [5, 8, 12, 48],
    ast: pNode('×', 4, pNode('-', 20, pNode('+', 5, 3))),
    expectedValue: 48,
  };
}

export function buildProgramDecomposition(spec: ProgramSpec): {
  summary: string;
  steps: DecompositionStep[];
} {
  const steps: DecompositionStep[] = [];
  for (let i = 1; i < spec.lines.length; i++) {
    steps.push({
      badge: `${i}`,
      title: `Instruction ${i} : ${spec.lines[i]!}`,
      description: `On part de ${spec.stepResults[i - 1]} et on obtient ${spec.stepResults[i]}.`,
      mathLatex: `\\text{Résultat intermédiaire : } ${spec.stepResults[i]}`,
    });
  }
  steps.push({
    badge: '=',
    title: 'Expression globale',
    description:
      'On écrit toute la suite en une seule expression en plaçant des parenthèses quand une addition ou soustraction doit être faite avant une multiplication ou division.',
    mathLatex: `${exprToLatex(spec.ast)} = ${formatLatexNumber(spec.expectedValue)}`,
  });

  return {
    summary: `En suivant le programme étape par étape à partir de ${spec.startValue}, l’expression est ${exprToLatex(
      spec.ast,
    ).replace(/\\times/g, '×').replace(/\\div/g, '÷')} = ${formatFrenchNumber(
      spec.expectedValue,
    )}.`,
    steps,
  };
}

function tokensToParsableString(tokens: MathToken[]): string {
  return tokens
    .map((tok) => {
      if (tok.type === 'char') return tok.value;
      const numStr = tokensToParsableString(tok.num).trim();
      const denStr = tokensToParsableString(tok.den).trim();
      return `(${numStr || '?'})÷(${denStr || '?'})`;
    })
    .join('');
}

export function parseProgramExpression(
  input: MathToken[] | string,
): { ok: true; ast: ExprNode } | { ok: false; error: string } {
  const raw = typeof input === 'string' ? input : tokensToParsableString(input);
  const cleaned = raw
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .replace(/[*xX]/g, '×')
    .replace(/[/:]/g, '÷')
    .replace(/−/g, '-')
    .replace(/\[/g, '(')
    .replace(/\]/g, ')');

  if (!cleaned) {
    return { ok: false, error: 'Saisis une expression mathématique.' };
  }
  if (cleaned.includes('?')) {
    return { ok: false, error: 'Complète le numérateur et le dénominateur de ta fraction.' };
  }

  let pos = 0;

  function parseAddSub(): ExprNode | null {
    let left = parseMulDiv();
    if (left === null) return null;
    while (pos < cleaned.length && (cleaned[pos] === '+' || cleaned[pos] === '-')) {
      const op = cleaned[pos] as Op;
      pos += 1;
      const right = parseMulDiv();
      if (right === null) return null;
      left = pNode(op, left, right);
    }
    return left;
  }

  function parseMulDiv(): ExprNode | null {
    let left = parsePrimary();
    if (left === null) return null;
    while (pos < cleaned.length && (cleaned[pos] === '×' || cleaned[pos] === '÷')) {
      const op = cleaned[pos] as Op;
      pos += 1;
      const right = parsePrimary();
      if (right === null) return null;
      left = pNode(op, left, right);
    }
    return left;
  }

  function parsePrimary(): ExprNode | null {
    if (pos >= cleaned.length) return null;
    if (cleaned[pos] === '(') {
      pos += 1;
      const inner = parseAddSub();
      if (inner === null || cleaned[pos] !== ')') return null;
      pos += 1;
      return inner;
    }
    const match = cleaned.slice(pos).match(/^\d+(?:\.\d+)?/);
    if (!match) return null;
    pos += match[0].length;
    return Number(match[0]);
  }

  const ast = parseAddSub();
  if (ast === null || pos !== cleaned.length) {
    return { ok: false, error: 'Syntaxe invalide : vérifie les parenthèses et les opérateurs.' };
  }
  return { ok: true, ast };
}

export function programAstEquivalent(expected: ExprNode, actual: ExprNode): boolean {
  if (!isOpNode(expected) || !isOpNode(actual)) {
    return !isOpNode(expected) && !isOpNode(actual) && Math.abs(expected - actual) < 1e-6;
  }
  if (expected.op !== actual.op) return false;
  if (
    programAstEquivalent(expected.left, actual.left) &&
    programAstEquivalent(expected.right, actual.right)
  ) {
    return true;
  }
  if (expected.op === '+' || expected.op === '×') {
    return (
      programAstEquivalent(expected.left, actual.right) &&
      programAstEquivalent(expected.right, actual.left)
    );
  }
  return false;
}

export function programAstEvaluate(node: ExprNode): number {
  return evaluateNode(node);
}
