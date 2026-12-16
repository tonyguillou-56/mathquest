import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import {
  evaluateNode,
  exprToLatex,
  findAllValidFirstAtomicNodes,
  findPrioritySteps,
} from '../ast';
import { isValidPriorityAst } from '../generator';
import { prioritesOperatoiresModule } from '../index';
import type { PriorityExercisePayload } from '../validator';

describe('priorites-operatoires generator', () => {
  const levels: Difficulty[] = [1, 2, 3];

  for (const level of levels) {
    it(`génère des exercices "calculer" valides au niveau ${level}`, () => {
      for (let i = 0; i < 60; i++) {
        const ex = prioritesOperatoiresModule.generateExercise(level, { mode: 'calculer' });
        expect(ex.moduleId).toBe('priorites-operatoires');
        expect(ex.inputKind).toBe('math-editor');

        const payload = ex.payload as PriorityExercisePayload;
        expect(isValidPriorityAst(payload.ast, false)).toBe(true);
        expect(payload.expectedValue).toBe(evaluateNode(payload.ast));
        expect(payload.expectedValue).toBeGreaterThanOrEqual(1);
        expect(payload.expectedValue).toBeLessThanOrEqual(250);

        const steps = findPrioritySteps(payload.ast);
        expect(steps.length).toBeGreaterThanOrEqual(2);
        const lastStep = steps[steps.length - 1]!;
        expect(lastStep.resultValue).toBe(payload.expectedValue);
      }
    });

    it(`génère des exercices "premiere-etape" non ambigus au niveau ${level}`, () => {
      for (let i = 0; i < 60; i++) {
        const ex = prioritesOperatoiresModule.generateExercise(level, {
          mode: 'premiere-etape',
        });
        expect(ex.inputKind).toBe('choice-cards');
        const payload = ex.payload as PriorityExercisePayload;
        expect(isValidPriorityAst(payload.ast, true)).toBe(true);
        expect(findAllValidFirstAtomicNodes(payload.ast)).toHaveLength(1);

        const choices = ex.inputConfig?.choices ?? [];
        expect(choices.length).toBeGreaterThanOrEqual(3);
        expect(choices.length).toBeLessThanOrEqual(4);
        expect(choices.some((c) => c.id === payload.correctChoiceId)).toBe(true);

        const latexValues = choices.map((c) => c.content.value);
        expect(new Set(latexValues).size).toBe(choices.length);
      }
    });
  }

  it('génère des crochets [...] et des fractions au niveau 3', () => {
    let sawBracket = false;
    let sawFraction = false;
    for (let i = 0; i < 120; i++) {
      const ex = prioritesOperatoiresModule.generateExercise(3, { mode: 'calculer' });
      const payload = ex.payload as PriorityExercisePayload;
      const ltx = exprToLatex(payload.ast);
      if (ltx.includes('[')) sawBracket = true;
      if (ltx.includes('\\frac')) sawFraction = true;
    }
    expect(sawBracket).toBe(true);
    expect(sawFraction).toBe(true);
  });

  for (const level of levels) {
    it(`génère des cascades guidées valides et non ambiguës au niveau ${level}`, () => {
      for (let i = 0; i < 40; i++) {
        const ex = prioritesOperatoiresModule.generateExercise(level, { mode: 'cascade' });
        expect(ex.inputKind).toBe('cascade-steps');
        const steps = ex.inputConfig?.cascadeSteps ?? [];
        expect(steps.length).toBeGreaterThanOrEqual(2);

        steps.forEach((step, idx) => {
          if (idx < steps.length - 1) {
            expect(step.choices.length).toBeGreaterThanOrEqual(3);
            expect(step.choices.some((c) => c.id === step.correctChoiceId)).toBe(true);
          } else {
            expect(step.choices).toHaveLength(0);
          }
        });

        const payload = ex.payload as PriorityExercisePayload;
        const lastStep = steps[steps.length - 1]!;
        expect(lastStep.expectedValue).toBe(payload.expectedValue);
      }
    });

    it(`génère des programmes de calcul valides au niveau ${level}`, () => {
      for (let i = 0; i < 40; i++) {
        const ex = prioritesOperatoiresModule.generateExercise(level, {
          mode: 'programme-calcul',
        });
        expect(ex.inputKind).toBe('math-editor');
        const payload = ex.payload as PriorityExercisePayload;
        expect(payload.program).toBeDefined();
        expect(payload.expectedValue).toBe(evaluateNode(payload.ast));
        expect(payload.expectedValue).toBeGreaterThanOrEqual(1);
      }
    });
  }
});
