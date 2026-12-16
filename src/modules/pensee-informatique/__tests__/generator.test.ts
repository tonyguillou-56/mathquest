import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { formatFr } from '../helpers';
import { penseeInformatiqueModule } from '../index';
import type { AlgoPayload } from '../scripts';

describe('pensee-informatique generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = [
    'entrees-sorties',
    'formules-blocs',
    'boucle-repeter',
    'modifier-parametre',
  ] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des scripts valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = penseeInformatiqueModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('pensee-informatique');
          expect(ex.prompt.visual?.kind).toBe('scratch-blocks');

          const payload = ex.payload as AlgoPayload;
          if (payload.subKind === 'formules-blocs') {
            expect(
              penseeInformatiqueModule.validateAnswer(ex, payload.correctChoiceId).isCorrect,
            ).toBe(true);
          } else {
            expect(
              penseeInformatiqueModule.validateAnswer(ex, formatFr(payload.expectedValue))
                .isCorrect,
            ).toBe(true);
          }
        }
      });
    }
  }
});
