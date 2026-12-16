import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { formatRelFr } from '../helpers';
import { type RelatifsPayload, nombresRelatifsModule } from '../index';

describe('nombres-relatifs generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = ['reperage', 'oppose-absolue', 'comparer-ranger', 'add-sub'] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = nombresRelatifsModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('nombres-relatifs');
          const payload = ex.payload as RelatifsPayload;

          if (payload.family === 'reperage') {
            expect(payload.data.expectedValue).toBeGreaterThanOrEqual(payload.data.min);
            expect(payload.data.expectedValue).toBeLessThanOrEqual(payload.data.max);
            if (payload.data.subKind === 'lire-abscisse') {
              expect(ex.prompt.visual?.kind).toBe('number-line');
              expect(
                nombresRelatifsModule.validateAnswer(ex, formatRelFr(payload.data.expectedValue))
                  .isCorrect,
              ).toBe(true);
            } else {
              expect(ex.inputKind).toBe('number-line');
              expect(
                nombresRelatifsModule.validateAnswer(ex, payload.data.expectedValue).isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'oppose-absolue') {
            if (payload.data.subKind === 'contexte') {
              expect(
                nombresRelatifsModule.validateAnswer(ex, payload.data.correctChoiceId)
                  .isCorrect,
              ).toBe(true);
            } else {
              expect(
                nombresRelatifsModule.validateAnswer(ex, formatRelFr(payload.data.expectedValue))
                  .isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'comparer-ranger') {
            if (payload.data.subKind === 'comparer') {
              expect(
                nombresRelatifsModule.validateAnswer(ex, payload.data.expectedSymbol).isCorrect,
              ).toBe(true);
            } else {
              expect(ex.inputKind).toBe('word-bricks');
              expect(
                nombresRelatifsModule.validateAnswer(ex, payload.data.expectedOrderTexts)
                  .isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'add-sub') {
            if (payload.data.subKind === 'simplifier-ecriture') {
              expect(
                nombresRelatifsModule.validateAnswer(ex, payload.data.correctChoiceId)
                  .isCorrect,
              ).toBe(true);
            } else {
              expect(
                nombresRelatifsModule.validateAnswer(ex, formatRelFr(payload.data.expectedValue))
                  .isCorrect,
              ).toBe(true);
            }
          }
        }
      });
    }
  }
});
