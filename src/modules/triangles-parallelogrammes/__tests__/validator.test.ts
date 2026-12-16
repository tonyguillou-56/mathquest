import { describe, expect, it } from 'vitest';
import { trianglesParallelogrammesModule } from '../index';
import type { TrianglePayload } from '../triangles';

describe('trianglesParallelogrammesModule — validateAnswer', () => {
  it('valide les calculs d’angles et d’aires avec virgule française', () => {
    for (const mode of ['angles-triangle', 'aires-conversions']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 10; i++) {
          const ex = trianglesParallelogrammesModule.generateExercise(level, { mode });
          const payload = ex.payload as TrianglePayload;
          if (payload.kind === 'numeric') {
            const input = String(payload.expected).replace('.', ',');
            expect(trianglesParallelogrammesModule.validateAnswer(ex, input).isCorrect).toBe(true);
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

  it('valide les droites remarquables et les quadrilatères codés', () => {
    for (const mode of ['droites-remarquables', 'nature-codages']) {
      for (let i = 0; i < 12; i++) {
        const ex = trianglesParallelogrammesModule.generateExercise(2, { mode });
        const payload = ex.payload as TrianglePayload;
        if (payload.kind === 'choice') {
          expect(
            trianglesParallelogrammesModule.validateAnswer(ex, payload.expectedChoiceId).isCorrect,
          ).toBe(true);
          const wrong = payload.choices.find((c) => c.id !== payload.expectedChoiceId);
          expect(wrong).toBeDefined();
          expect(trianglesParallelogrammesModule.validateAnswer(ex, wrong!.id).isCorrect).toBe(
            false,
          );
        } else {
          expect(
            trianglesParallelogrammesModule.validateAnswer(ex, String(payload.expected)).isCorrect,
          ).toBe(true);
        }
      }
    }
  });
});
