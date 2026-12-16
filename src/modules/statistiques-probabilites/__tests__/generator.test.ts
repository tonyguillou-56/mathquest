import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { formatFr } from '../helpers';
import { type StatsProbasPayload, statistiquesProbabilitesModule } from '../index';

describe('statistiques-probabilites generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = ['effectifs-frequences', 'moyenne', 'vocabulaire-echelle', 'probabilites'] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = statistiquesProbabilitesModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('statistiques-probabilites');
          const payload = ex.payload as StatsProbasPayload;

          if (payload.family === 'stats') {
            expect(
              statistiquesProbabilitesModule.validateAnswer(
                ex,
                formatFr(payload.data.expectedValue),
              ).isCorrect,
            ).toBe(true);
          } else if (payload.data.subKind === 'vocabulaire-echelle') {
            expect(
              statistiquesProbabilitesModule.validateAnswer(ex, payload.data.correctChoiceId)
                .isCorrect,
            ).toBe(true);
          } else {
            expect(
              statistiquesProbabilitesModule.validateAnswer(
                ex,
                `${payload.data.expectedNum}/${payload.data.expectedDen}`,
              ).isCorrect,
            ).toBe(true);
          }
        }
      });
    }
  }
});
