import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { trianglesParallelogrammesModule } from '../index';
import type { TrianglePayload } from '../triangles';

function toCharTokens(raw: string): MathToken[] {
  return raw.split('').map((c) => ({ type: 'char', value: c }));
}

describe('trianglesParallelogrammesModule — validateAnswer', () => {
  it('valide les calculs d’angles et d’aires avec virgule FR, point EN et MathToken[]', () => {
    for (const mode of ['angles-triangle', 'aires-conversions']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 12; i++) {
          const ex = trianglesParallelogrammesModule.generateExercise(level, { mode });
          const payload = ex.payload as TrianglePayload;
          if (payload.kind === 'numeric') {
            const fr = String(payload.expected).replace('.', ',');
            const ok = trianglesParallelogrammesModule.validateAnswer(ex, fr);
            expect(ok.isCorrect).toBe(true);
            expect(ok.hint).toBeTruthy();
            expect(ok.decomposition?.steps.length).toBeGreaterThan(0);

            expect(
              trianglesParallelogrammesModule.validateAnswer(
                ex,
                ` ${String(payload.expected)} `,
              ).isCorrect,
            ).toBe(true);
            expect(
              trianglesParallelogrammesModule.validateAnswer(ex, toCharTokens(fr)).isCorrect,
            ).toBe(true);

            expect(
              trianglesParallelogrammesModule.validateAnswer(ex, String(payload.expected + 13))
                .isCorrect,
            ).toBe(false);
          } else {
            expect(
              trianglesParallelogrammesModule.validateAnswer(ex, payload.expectedChoiceId)
                .isCorrect,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('valide les droites remarquables et les quadrilatères codés sur tous les niveaux', () => {
    for (const mode of ['droites-remarquables', 'nature-codages']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 10; i++) {
          const ex = trianglesParallelogrammesModule.generateExercise(level, { mode });
          const payload = ex.payload as TrianglePayload;
          if (payload.kind === 'choice') {
            const ok = trianglesParallelogrammesModule.validateAnswer(
              ex,
              payload.expectedChoiceId,
            );
            expect(ok.isCorrect).toBe(true);
            expect(ok.decomposition?.steps.length).toBeGreaterThan(0);

            const wrong = payload.choices.find((c) => c.id !== payload.expectedChoiceId);
            expect(wrong).toBeDefined();
            expect(trianglesParallelogrammesModule.validateAnswer(ex, wrong!.id).isCorrect).toBe(
              false,
            );
            expect(
              trianglesParallelogrammesModule.validateAnswer(ex, 'choix-inconnu').isCorrect,
            ).toBe(false);
          } else {
            expect(
              trianglesParallelogrammesModule.validateAnswer(ex, String(payload.expected))
                .isCorrect,
            ).toBe(true);
          }
        }
      }
    }
  });

  it('rejette les saisies invalides et déclenche les pièges (oubli de ÷ 2, somme ≠ 180°)', () => {
    let checkedTrap = false;

    for (const mode of ['angles-triangle', 'aires-conversions']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 20; i++) {
          const ex = trianglesParallelogrammesModule.generateExercise(level, { mode });
          const payload = ex.payload as TrianglePayload;
          if (payload.kind !== 'numeric') continue;

          for (const bad of ['', '   ', 'xyz', '-10', null, undefined, []]) {
            const res = trianglesParallelogrammesModule.validateAnswer(ex, bad);
            expect(res.isCorrect).toBe(false);
            expect(res.feedback.length).toBeGreaterThan(0);
          }

          if (payload.trapValues && payload.trapValues.length > 0) {
            const trap = payload.trapValues.find(
              (t) => Math.abs(t.value - payload.expected) > 1e-4,
            );
            if (trap) {
              checkedTrap = true;
              const trapRes = trianglesParallelogrammesModule.validateAnswer(
                ex,
                String(trap.value).replace('.', ','),
              );
              expect(trapRes.isCorrect).toBe(false);
              expect(trapRes.feedback).toBe(trap.message);
            }
          }
        }
      }
    }

    expect(checkedTrap).toBe(true);
  });
});
