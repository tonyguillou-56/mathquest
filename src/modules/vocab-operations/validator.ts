import type { ChoiceOption, ValidationResult } from '../../core/types';
import { type MathToken, tokensToLatex } from '../../core/mathTokens';
import {
  type ExprNode,
  type Operator,
  type OpNode,
  astToLatex,
  evaluateAst,
  isOpNode,
} from './ast';
import { buildDecomposition } from './decomposition';
import { astToBricks, astToFrench, operatorNoun } from './french';
import { type ParsedExprNode, parseMathExpression } from './parser';

export interface VocabExercisePayload {
  ast: OpNode;
  frenchSentence: string;
  expectedBricks: string[];
  identification?: {
    subKind: 'nature' | 'operand';
    correctChoiceId: string;
    choices: ChoiceOption[];
    explanation: string;
  };
}

function numbersEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < 1e-6;
}

/** Vérifie l'équivalence structurelle stricte (ordre conservé, asFraction ignoré). */
export function astEqualsStrict(expected: ExprNode, actual: ExprNode): boolean {
  if (!isOpNode(expected) || !isOpNode(actual)) {
    return !isOpNode(expected) && !isOpNode(actual) && numbersEqual(expected, actual);
  }
  return (
    expected.op === actual.op &&
    astEqualsStrict(expected.left, actual.left) &&
    astEqualsStrict(expected.right, actual.right)
  );
}

/** Vérifie si les deux arbres ne diffèrent que par l'ordre d'un + ou ×. */
function astEqualsCommutative(expected: ExprNode, actual: ExprNode): boolean {
  if (!isOpNode(expected) || !isOpNode(actual)) {
    return !isOpNode(expected) && !isOpNode(actual) && numbersEqual(expected, actual);
  }
  if (expected.op !== actual.op) return false;
  if (
    astEqualsCommutative(expected.left, actual.left) &&
    astEqualsCommutative(expected.right, actual.right)
  ) {
    return true;
  }
  if (expected.op === '+' || expected.op === '×') {
    return (
      astEqualsCommutative(expected.left, actual.right) &&
      astEqualsCommutative(expected.right, actual.left)
    );
  }
  return false;
}

function opPrecedence(op: Operator): number {
  return op === '+' || op === '-' ? 1 : 2;
}

function findSuperfluousParenHint(
  node: ParsedExprNode,
  parentOp?: Operator,
  side?: 'left' | 'right',
  parentIsFraction?: boolean,
): string | undefined {
  if (typeof node === 'number') return undefined;

  if (node.hadParens) {
    if (!parentOp) {
      return 'Astuce : les parenthèses tout autour de l’expression entière ne sont pas indispensables.';
    }
    if (parentIsFraction) {
      return 'Astuce : la barre de fraction joue déjà le rôle de parenthèses, tu peux les enlever !';
    }
    const childPrec = opPrecedence(node.op);
    const parentPrec = opPrecedence(parentOp);
    if (childPrec > parentPrec) {
      return `Astuce : les parenthèses autour de ${astToLatex(node).replace(/\\times/g, '×').replace(/\\div/g, '÷')} ne sont pas obligatoires car la multiplication et la division sont prioritaires.`;
    }
    if (childPrec === parentPrec && !(side === 'right' && (parentOp === '-' || parentOp === '÷'))) {
      return 'Astuce : ces parenthèses ne sont pas obligatoires avec cet ordre de calcul.';
    }
  }

  return (
    findSuperfluousParenHint(node.left, node.op, 'left', Boolean(node.asFraction)) ??
    findSuperfluousParenHint(node.right, node.op, 'right', Boolean(node.asFraction))
  );
}

export function validateFrToMath(
  payload: VocabExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedLatex = astToLatex(payload.ast);
  const tokensOrStr: MathToken[] | string = Array.isArray(userAnswer)
    ? (userAnswer as MathToken[])
    : typeof userAnswer === 'string'
      ? userAnswer
      : '';

  const userLatexPreview = Array.isArray(tokensOrStr)
    ? tokensToLatex(tokensOrStr)
    : tokensOrStr;

  const parsed = parseMathExpression(tokensOrStr);

  if (!parsed.ok) {
    return {
      isCorrect: false,
      feedback: parsed.error,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: userLatexPreview
        ? { kind: 'latex', value: userLatexPreview }
        : { kind: 'text', value: '(vide)' },
      decomposition: buildDecomposition(payload.ast),
    };
  }

  const userAst = parsed.ast;
  const userLatex = astToLatex(userAst);

  if (astEqualsStrict(payload.ast, userAst)) {
    const hint = findSuperfluousParenHint(userAst);
    return {
      isCorrect: true,
      feedback: 'Bravo ! L’expression correspond exactement à l’énoncé.',
      ...(hint ? { hint } : {}),
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: userLatex },
    };
  }

  // Diagnostics pédagogiques précis
  let feedback = 'Ce n’est pas encore la bonne expression. Regarde la décomposition ci-dessous.';
  if (astEqualsCommutative(payload.ast, userAst)) {
    feedback =
      'Les nombres et l’opération sont bons, mais respecte bien l’ordre indiqué dans la phrase française.';
  } else if (isOpNode(userAst) && userAst.op !== payload.ast.op) {
    feedback = `Attention à l’opération principale : l’énoncé demande ${operatorNoun(
      payload.ast.op,
    )}, alors que dans ton écriture la dernière opération effectuée est ${operatorNoun(
      userAst.op,
    )} (pense aux priorités et aux parenthèses).`;
  } else if (numbersEqual(evaluateAst(payload.ast), evaluateAst(userAst))) {
    feedback =
      'Le résultat final est identique, mais la structure de ton calcul ne suit pas celle de la phrase.';
  }

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: userLatex },
    decomposition: buildDecomposition(payload.ast),
  };
}

export function validateMathToFr(
  payload: VocabExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedSentence = payload.frenchSentence || astToFrench(payload.ast);
  const expectedBricks = payload.expectedBricks ?? astToBricks(payload.ast);

  const selectedTexts: string[] = Array.isArray(userAnswer)
    ? userAnswer.map((item) =>
        typeof item === 'string'
          ? item
          : item && typeof item === 'object' && 'text' in item
            ? String((item as { text: unknown }).text)
            : '',
      )
    : typeof userAnswer === 'string'
      ? [userAnswer]
      : [];

  const cleaned = selectedTexts.filter((t) => t.trim().length > 0);
  const userSentence = cleaned.join(' ');

  if (cleaned.length === 0) {
    return {
      isCorrect: false,
      feedback: 'Clique sur les briques dans l’ordre pour former la phrase.',
      expectedDisplay: { kind: 'text', value: expectedSentence },
      userDisplay: { kind: 'text', value: '(aucune brique sélectionnée)' },
      decomposition: buildDecomposition(payload.ast),
    };
  }

  const isExact =
    cleaned.length === expectedBricks.length &&
    cleaned.every((b, idx) => b === expectedBricks[idx]);

  if (isExact) {
    return {
      isCorrect: true,
      feedback: 'Parfait ! Ta phrase traduit exactement l’expression mathématique.',
      expectedDisplay: { kind: 'text', value: expectedSentence },
      userDisplay: { kind: 'text', value: userSentence },
    };
  }

  let feedback = 'La phrase n’est pas tout à fait juste. Observe l’arbre de calcul pour retrouver le bon ordre.';
  if (cleaned[0] !== expectedBricks[0]) {
    feedback = `Vérifie d’abord le premier mot : l’opération principale est ${operatorNoun(
      payload.ast.op,
    )}, elle doit donc commencer par « ${expectedBricks[0]} ».`;
  } else if (cleaned.length !== expectedBricks.length) {
    feedback = `Il ${
      cleaned.length < expectedBricks.length ? 'manque des briques' : 'y a des briques en trop'
    } dans ta phrase.`;
  }

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'text', value: expectedSentence },
    userDisplay: { kind: 'text', value: userSentence },
    decomposition: buildDecomposition(payload.ast),
  };
}

export function validateIdentification(
  payload: VocabExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const info = payload.identification;
  if (!info) {
    return {
      isCorrect: false,
      feedback: 'Données d’identification manquantes.',
      expectedDisplay: { kind: 'latex', value: astToLatex(payload.ast) },
      userDisplay: { kind: 'text', value: 'Erreur' },
    };
  }

  const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
  const selected = info.choices.find((c) => c.id === selectedId);
  const expected = info.choices.find((c) => c.id === info.correctChoiceId)!;

  if (selectedId && selectedId === info.correctChoiceId) {
    return {
      isCorrect: true,
      feedback: `Bravo ! ${info.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? expected.content,
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas la bonne réponse. ${info.explanation}`,
    expectedDisplay: expected.content,
    userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
    decomposition: buildDecomposition(payload.ast),
  };
}
