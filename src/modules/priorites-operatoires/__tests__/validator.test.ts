import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { type ExprNode, evaluateNode, findPrioritySteps } from '../ast';
import { prioritesOperatoiresModule } from '../index';
import {
  type PriorityExercisePayload,
  validateCalculer,
  validateCascade,
  validatePremiereEtape,
  validateProgramEval,
  validateProgramExpr,
} from '../validator';

function charTokens(str: string): MathToken[] {
  return str.split('').map((ch) => ({ type: 'char' as const, value: ch }));
}

describe('priorites-operatoires validator', () => {
  it('valide une réponse numérique exacte (string et MathToken[])', () => {
    // 8 + 3 × 4 = 20
    const ast: ExprNode = {
      id: 'root',
      op: '+',
      left: 8,
      right: { id: 'r', op: '×', left: 3, right: 4 },
    };
    const payload: PriorityExercisePayload = {
      kind: 'calculer',
      ast,
      expectedValue: 20,
    };

    expect(validateCalculer(payload, '20').isCorrect).toBe(true);
    expect(validateCalculer(payload, charTokens('20')).isCorrect).toBe(true);
  });

  it('détecte le piège gauche-à-droite sur 8 + 3 × 4 = 44', () => {
    const ast: ExprNode = {
      id: 'root',
      op: '+',
      left: 8,
      right: { id: 'r', op: '×', left: 3, right: 4 },
    };
    const payload: PriorityExercisePayload = {
      kind: 'calculer',
      ast,
      expectedValue: 20,
    };

    const res = validateCalculer(payload, '44');
    expect(res.isCorrect).toBe(false);
    expect(res.feedback).toContain('gauche à droite');
    expect(res.decomposition?.steps.length).toBe(2);
    expect(res.decomposition?.tree).toBeDefined();
  });

  it('détecte le piège de regroupement à droite sur 15 - 6 + 4', () => {
    const ast: ExprNode = {
      id: 'root',
      op: '+',
      left: { id: 'l', op: '-', left: 15, right: 6 },
      right: 4,
    };
    const payload: PriorityExercisePayload = {
      kind: 'calculer',
      ast,
      expectedValue: evaluateNode(ast), // 13
    };

    const res = validateCalculer(payload, '5'); // 15 - (6 + 4) = 5
    expect(res.isCorrect).toBe(false);
    expect(res.feedback).toContain('priorité égale');
    expect(res.decomposition?.steps[0]?.mathLatex).toContain('15 - 6 = 9');
  });

  it('respecte l’ordre des étapes dans les crochets et quotients fractionnaires', () => {
    // 2 × [15 - (3 + 4)]
    const ast: ExprNode = {
      id: 'root',
      op: '×',
      left: 2,
      right: {
        id: 'sub',
        op: '-',
        left: 15,
        right: { id: 'inner', op: '+', left: 3, right: 4 },
      },
    };
    const steps = findPrioritySteps(ast);
    expect(steps[0]?.subExprLatex).toBe('3 + 4');
    expect(steps[1]?.subExprLatex).toBe('15 - 7');
    expect(steps[2]?.subExprLatex).toBe('2 \\times 8');
    expect(steps[2]?.resultValue).toBe(16);
  });

  it('valide le mode premiere-etape via MathModule.validateAnswer', () => {
    const ex = prioritesOperatoiresModule.generateExercise(2, { mode: 'premiere-etape' });
    const payload = ex.payload as PriorityExercisePayload;

    const okRes = prioritesOperatoiresModule.validateAnswer(ex, payload.correctChoiceId);
    expect(okRes.isCorrect).toBe(true);

    const wrongChoice = (payload.choices ?? []).find((c) => c.id !== payload.correctChoiceId)!;
    const koRes = prioritesOperatoiresModule.validateAnswer(ex, wrongChoice.id);
    expect(koRes.isCorrect).toBe(false);
    expect(koRes.decomposition).toBeDefined();

    // Also test direct validatePremiereEtape empty
    expect(validatePremiereEtape(payload, '').isCorrect).toBe(false);
  });

  it('valide le mode cascade (sans faute vs avec erreur intermédiaire)', () => {
    const ex = prioritesOperatoiresModule.generateExercise(2, { mode: 'cascade' });
    const payload = ex.payload as PriorityExercisePayload;
    const totalSteps = ex.inputConfig?.cascadeSteps?.length ?? 2;

    const ok = validateCascade(payload, {
      completedSteps: totalSteps,
      totalSteps,
      mistakeCount: 0,
      finalValueDisplay: String(payload.expectedValue),
    });
    expect(ok.isCorrect).toBe(true);

    const withHelp = validateCascade(payload, {
      completedSteps: totalSteps,
      totalSteps,
      mistakeCount: 1,
      firstMistakeNote: 'Étape 1 : erreur de priorité',
      finalValueDisplay: String(payload.expectedValue),
    });
    expect(withHelp.isCorrect).toBe(false);
    expect(withHelp.decomposition?.steps.length).toBe(totalSteps);
  });

  it('valide les programmes de calcul (évaluation et expression avec parenthèses)', () => {
    // Choisir 5, ajouter 4, multiplier par 3 -> (5 + 4) × 3 = 27
    const ast: ExprNode = {
      id: 'root',
      op: '×',
      left: { id: 'l', op: '+', left: 5, right: 4 },
      right: 3,
    };
    const evalPayload: PriorityExercisePayload = {
      kind: 'programme-eval',
      ast,
      expectedValue: 27,
    };
    expect(validateProgramEval(evalPayload, '27').isCorrect).toBe(true);
    expect(validateProgramEval(evalPayload, '17').isCorrect).toBe(false);

    const exprPayload: PriorityExercisePayload = {
      kind: 'programme-expr',
      ast,
      expectedValue: 27,
    };
    expect(validateProgramExpr(exprPayload, '(5 + 4) × 3').isCorrect).toBe(true);
    expect(validateProgramExpr(exprPayload, '3 × (5 + 4)').isCorrect).toBe(true);

    // Oubli des parenthèses : 5 + 4 × 3 = 17
    const missingParens = validateProgramExpr(exprPayload, '5 + 4 × 3');
    expect(missingParens.isCorrect).toBe(false);
    expect(missingParens.feedback).toContain('parenthèses');
  });
});
