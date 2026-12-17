import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import type { AnglesPayload } from '../angles';
import { anglesParallelismeModule } from '../index';

function toCharTokens(raw: string): MathToken[] {
  return raw.split('').map((c) => ({ type: 'char', value: c }));
}

describe('anglesParallelismeModule — validateAnswer', () => {
  it('valide les calculs d’angles (opposés, alignés, parallèles) et les MathToken[]', () => {
    for (const level of [1, 2, 3] as const) {
      for (let i = 0; i < 15; i++) {
        const ex = anglesParallelismeModule.generateExercise(level, { mode: 'calcul-angle' });
        const payload = ex.payload as AnglesPayload;
        expect(payload.kind).toBe('numeric');
        if (payload.kind === 'numeric') {
          expect(payload.expected).toBeGreaterThan(0);
          expect(payload.expected).toBeLessThan(180);

          const okStr = anglesParallelismeModule.validateAnswer(ex, ` ${payload.expected} `);
          expect(okStr.isCorrect).toBe(true);
          expect(okStr.hint).toBeTruthy();
          expect(okStr.decomposition?.steps.length).toBeGreaterThan(0);

          expect(
            anglesParallelismeModule.validateAnswer(ex, toCharTokens(String(payload.expected)))
              .isCorrect,
          ).toBe(true);

          expect(
            anglesParallelismeModule.validateAnswer(ex, String(payload.expected + 11)).isCorrect,
          ).toBe(false);
        }
      }
    }
  });

  it('valide les QCM de vocabulaire, paires d’angles et preuve de parallélisme', () => {
    for (const mode of ['vocabulaire-angles', 'angles-droites', 'prouver-parallelisme']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 10; i++) {
          const ex = anglesParallelismeModule.generateExercise(level, { mode });
          const payload = ex.payload as AnglesPayload;
          if (payload.kind === 'choice') {
            const ok = anglesParallelismeModule.validateAnswer(ex, payload.expectedChoiceId);
            expect(ok.isCorrect).toBe(true);
            expect(ok.decomposition?.steps.length).toBeGreaterThan(0);

            const wrong = payload.choices.find((c) => c.id !== payload.expectedChoiceId);
            expect(wrong).toBeDefined();
            expect(anglesParallelismeModule.validateAnswer(ex, wrong!.id).isCorrect).toBe(false);
            expect(anglesParallelismeModule.validateAnswer(ex, 'invalide').isCorrect).toBe(false);
          } else {
            expect(
              anglesParallelismeModule.validateAnswer(ex, String(payload.expected)).isCorrect,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('rejette les saisies invalides et déclenche les messages pièges sur les angles', () => {
    let checkedTrap = false;

    for (let i = 0; i < 30; i++) {
      const ex = anglesParallelismeModule.generateExercise(i % 2 === 0 ? 1 : 2, {
        mode: 'calcul-angle',
      });
      const payload = ex.payload as AnglesPayload;
      if (payload.kind !== 'numeric') continue;

      for (const bad of ['', '   ', 'abc', '45,5', '-30', null, []]) {
        const res = anglesParallelismeModule.validateAnswer(ex, bad);
        expect(res.isCorrect).toBe(false);
        expect(res.feedback.length).toBeGreaterThan(0);
      }

      if (payload.trapValues && payload.trapValues.length > 0) {
        const trap = payload.trapValues.find((t) => t.value !== payload.expected);
        if (trap) {
          checkedTrap = true;
          const trapRes = anglesParallelismeModule.validateAnswer(ex, String(trap.value));
          expect(trapRes.isCorrect).toBe(false);
          expect(trapRes.feedback).toBe(trap.message);
        }
      }
    }

    expect(checkedTrap).toBe(true);
  });
});
