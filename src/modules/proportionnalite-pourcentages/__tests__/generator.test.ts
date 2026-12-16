import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { formatFr } from '../helpers';
import { type PropPourcentPayload, proportionnalitePourcentagesModule } from '../index';

describe('proportionnalite-pourcentages generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = ['reconnaitre', 'tableaux', 'pourcentages', 'echelles-vitesses'] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = proportionnalitePourcentagesModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('proportionnalite-pourcentages');
          const payload = ex.payload as PropPourcentPayload;

          if (payload.family === 'reconnaitre') {
            const ans = payload.data.isProportional ? 'yes' : 'no';
            expect(proportionnalitePourcentagesModule.validateAnswer(ex, ans).isCorrect).toBe(true);
          } else {
            expect(
              proportionnalitePourcentagesModule.validateAnswer(
                ex,
                formatFr(payload.data.expectedValue),
              ).isCorrect,
            ).toBe(true);
          }
        }
      });
    }
  }
});
