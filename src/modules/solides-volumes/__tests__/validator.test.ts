import { describe, expect, it } from 'vitest';
import { solidesVolumesModule } from '../index';
import type { SolidesPayload } from '../solidesPatrons';

describe('solidesVolumesModule — validateAnswer', () => {
  it('valide les calculs numériques (aire du disque, volumes, conversions, cubes)', () => {
    for (const mode of ['solides-patrons', 'aire-disque', 'volumes', 'conversions']) {
      for (const level of [1, 2, 3] as const) {
        for (let i = 0; i < 10; i++) {
          const ex = solidesVolumesModule.generateExercise(level, { mode });
          const payload = ex.payload as SolidesPayload;
          if (payload.kind === 'numeric') {
            const fr = String(payload.expected).replace('.', ',');
            expect(solidesVolumesModule.validateAnswer(ex, fr).isCorrect).toBe(true);
            expect(
              solidesVolumesModule.validateAnswer(ex, String(payload.expected + 5)).isCorrect,
            ).toBe(false);
          } else {
            expect(
              solidesVolumesModule.validateAnswer(ex, payload.expectedChoiceId).isCorrect,
            ).toBe(true);
            const wrong = payload.choices.find((c) => c.id !== payload.expectedChoiceId);
            expect(wrong).toBeDefined();
            expect(solidesVolumesModule.validateAnswer(ex, wrong!.id).isCorrect).toBe(false);
          }
        }
      }
    }
  });
});
