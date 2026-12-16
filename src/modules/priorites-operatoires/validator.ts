import { type MathToken, tokensToLatex, tokensToPlainDisplay } from '../../core/mathTokens';
import type { CascadeAnswer, ChoiceOption, ValidationResult } from '../../core/types';
import {
  type ExprNode,
  computeNaiveLeftToRightTrap,
  computeRightToLeftSamePrecTrap,
  evaluateNode,
  exprToLatex,
  findPrioritySteps,
  formatFrenchNumber,
  formatLatexNumber,
  priorityStepsToDecomposition,
} from './ast';
import {
  type ProgramSpec,
  buildProgramDecomposition,
  parseProgramExpression,
  programAstEquivalent,
  programAstEvaluate,
} from './program';

export interface PriorityExercisePayload {
  kind: 'calculer' | 'premiere-etape' | 'cascade' | 'programme-eval' | 'programme-expr';
  ast: ExprNode;
  expectedValue: number;
  correctChoiceId?: string;
  choices?: ChoiceOption[];
  program?: ProgramSpec;
}

export function parseNumericAnswer(userAnswer: unknown): {
  ok: boolean;
  value?: number;
  displayText: string;
  error?: string;
} {
  let raw = '';
  if (typeof userAnswer === 'string') {
    raw = userAnswer.trim();
  } else if (Array.isArray(userAnswer)) {
    const tokens = userAnswer as MathToken[];
    raw = tokensToPlainDisplay(tokens).trim();
  }

  if (!raw) {
    return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
  }

  const normalized = raw.replace(/\s+/g, '').replace(/,/g, '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(normalized)) {
    return {
      ok: false,
      displayText: raw,
      error: 'Saisis uniquement le nombre résultat (ex. 24 ou 7,5).',
    };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    return { ok: false, displayText: raw, error: 'Nombre invalide.' };
  }

  return {
    ok: true,
    value: Math.round(value * 1e9) / 1e9,
    displayText: formatFrenchNumber(value),
  };
}

export function validateCalculer(
  payload: PriorityExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedLatex = formatLatexNumber(payload.expectedValue);
  const steps = findPrioritySteps(payload.ast);
  const decomposition = priorityStepsToDecomposition(payload.ast, steps);

  const parsed = parseNumericAnswer(userAnswer);
  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition,
    };
  }

  if (Math.abs(parsed.value - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Bravo ! Le résultat est bien ${formatFrenchNumber(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLatexNumber(parsed.value) },
    };
  }

  const leftToRightTrap = computeNaiveLeftToRightTrap(payload.ast);
  const rtlTrap = computeRightToLeftSamePrecTrap(payload.ast);

  let feedback = `Ce n’est pas ${formatFrenchNumber(parsed.value)}. Vérifie l’ordre des opérations.`;
  let hint: string | undefined;

  if (
    Number.isFinite(leftToRightTrap) &&
    Math.abs(leftToRightTrap - payload.expectedValue) > 1e-6 &&
    Math.abs(parsed.value - leftToRightTrap) < 1e-6
  ) {
    feedback =
      'Attention aux priorités opératoires ! Tu as calculé simplement de gauche à droite sans respecter les priorités.';
    if (steps[0]) {
      hint = `Rappel : commence d’abord par ${steps[0].ruleTitle.toLowerCase()}.`;
    }
  } else if (
    rtlTrap !== null &&
    Math.abs(rtlTrap - payload.expectedValue) > 1e-6 &&
    Math.abs(parsed.value - rtlTrap) < 1e-6
  ) {
    feedback =
      'Attention : à priorité égale (entre + et −, ou entre × et ÷), il faut calculer de gauche à droite, sans regrouper la fin.';
    hint = 'Commence tout à gauche de la chaîne d’opérations.';
  } else if (steps[0]) {
    hint = `Première étape attendue : ${steps[0].ruleTitle}.`;
  }

  return {
    isCorrect: false,
    feedback,
    hint,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLatexNumber(parsed.value) },
    decomposition,
  };
}

export function validatePremiereEtape(
  payload: PriorityExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const steps = findPrioritySteps(payload.ast);
  const decomposition = priorityStepsToDecomposition(payload.ast, steps);
  const choices = payload.choices ?? [];
  const correctChoice = choices.find((c) => c.id === payload.correctChoiceId);
  const expectedDisplay = correctChoice?.content ?? {
    kind: 'latex' as const,
    value: steps[0]?.subExprLatex ?? formatLatexNumber(evaluateNode(payload.ast)),
  };

  const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
  const selectedChoice = choices.find((c) => c.id === selectedId);
  const userDisplay = selectedChoice?.content ?? {
    kind: 'text' as const,
    value: 'Aucun choix',
  };

  if (selectedId && selectedId === payload.correctChoiceId) {
    return {
      isCorrect: true,
      feedback: steps[0]
        ? `Exact ! ${steps[0].ruleTitle} : c’est bien cette opération qu’on effectue en premier.`
        : 'Bravo ! C’est bien la première opération prioritaire.',
      expectedDisplay,
      userDisplay,
    };
  }

  const firstRule = steps[0];
  return {
    isCorrect: false,
    feedback: firstRule
      ? `Pas celle-ci ! ${firstRule.ruleTitle} : ${firstRule.ruleDescription}`
      : 'Ce n’est pas l’opération prioritaire par laquelle commencer.',
    expectedDisplay,
    userDisplay,
    decomposition,
  };
}

export function validateCascade(
  payload: PriorityExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedLatex = formatLatexNumber(payload.expectedValue);
  const steps = findPrioritySteps(payload.ast);
  const decomposition = priorityStepsToDecomposition(payload.ast, steps);

  const ans = userAnswer as Partial<CascadeAnswer> | undefined;
  const mistakes = typeof ans?.mistakeCount === 'number' ? ans.mistakeCount : 1;

  if (mistakes === 0 && ans?.completedSteps === ans?.totalSteps) {
    return {
      isCorrect: true,
      feedback: `Sans faute sur toute la cascade ! Le résultat final est bien ${formatFrenchNumber(
        payload.expectedValue,
      )}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: expectedLatex },
    };
  }

  return {
    isCorrect: false,
    feedback:
      ans?.firstMistakeNote ??
      'Tu es arrivée au bout de la cascade avec quelques coups de pouce. Revois les étapes ci-dessous pour la réussir sans aide !',
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: {
      kind: 'text',
      value: `${mistakes} erreur${mistakes > 1 ? 's' : ''} en cours de route`,
    },
    decomposition,
  };
}

export function validateProgramEval(
  payload: PriorityExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedLatex = formatLatexNumber(payload.expectedValue);
  const decomposition = payload.program
    ? buildProgramDecomposition(payload.program)
    : priorityStepsToDecomposition(payload.ast, findPrioritySteps(payload.ast));

  const parsed = parseNumericAnswer(userAnswer);
  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition,
    };
  }

  if (Math.abs(parsed.value - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Bravo ! En suivant le programme de calcul, on obtient bien ${formatFrenchNumber(
        payload.expectedValue,
      )}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLatexNumber(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFrenchNumber(
      parsed.value,
    )}. Reprends chaque instruction ligne par ligne dans l’ordre.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLatexNumber(parsed.value) },
    decomposition,
  };
}

export function validateProgramExpr(
  payload: PriorityExercisePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedLatex = exprToLatex(payload.ast);
  const decomposition = payload.program
    ? buildProgramDecomposition(payload.program)
    : priorityStepsToDecomposition(payload.ast, findPrioritySteps(payload.ast));

  const tokensOrStr: MathToken[] | string = Array.isArray(userAnswer)
    ? (userAnswer as MathToken[])
    : typeof userAnswer === 'string'
      ? userAnswer
      : '';

  const previewLatex = Array.isArray(tokensOrStr) ? tokensToLatex(tokensOrStr) : tokensOrStr;
  const parsed = parseProgramExpression(tokensOrStr);

  if (!parsed.ok) {
    return {
      isCorrect: false,
      feedback: parsed.error,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: previewLatex
        ? { kind: 'latex', value: previewLatex }
        : { kind: 'text', value: '(vide)' },
      decomposition,
    };
  }

  const userLatex = exprToLatex(parsed.ast);
  if (programAstEquivalent(payload.ast, parsed.ast)) {
    return {
      isCorrect: true,
      feedback: 'Parfait ! Ton expression traduit exactement le programme de calcul.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: userLatex },
    };
  }

  const userVal = programAstEvaluate(parsed.ast);
  let feedback =
    'Ce n’est pas la bonne expression pour ce programme de calcul. Regarde bien l’ordre et les parenthèses.';
  if (Math.abs(userVal - payload.expectedValue) > 1e-6) {
    feedback =
      'Attention aux parenthèses et aux priorités ! Sans parenthèses autour d’une addition ou soustraction, la multiplication ou division passe avant.';
  }

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: userLatex },
    decomposition,
  };
}
