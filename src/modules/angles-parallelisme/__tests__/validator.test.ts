import { describe, expect, it } from 'vitest';
import type { AnglesPayload } from '../angles';
import { anglesParallelismeModule } from '../index';

describe('anglesParallelismeModule — validateAnswer', () => {
  it('valide les calculs d’angles (opposés, alignés, parallèles)', () => {
    for (let level of [1, 2, 3] as const) {
      for (let i = 0; i < 10; i++) {
        const ex = anglesParallelismeModule.generateExercise(level, { mode: 'calcul-angle' });
        const payload = ex.payload as AnglesPayload;
        if (payload.kind === 'numeric') {
          expect(
            anglesParallelismeModule.validateAnswer(ex, String(payload.expected)).isCorrect,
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
      for (let i = 0; i < 10; i++) {
        const ex = anglesParallelismeModule.generateExercise(3, { mode });
        const payload = ex.payload as AnglesPayload;
        if (payload.kind === 'choice') {
          expect(
            anglesParallelismeModule.validateAnswer(ex, payload.expectedChoiceId).isCorrect,
          ).toBe(true);
          const wrong = payload.choices.find((c) => c.id !== payload.expectedChoiceId);
          expect(wrong).toBeDefined();
          expect(anglesParallelismeModule.validateAnswer(ex, wrong!.id).isCorrect).toBe(false);
        } else {
          expect(
            anglesParallelismeModule.validateAnswer(ex, String(payload.expected)).isCorrect,
          ).toBe(true);
        }
      }
    }
  });
});
