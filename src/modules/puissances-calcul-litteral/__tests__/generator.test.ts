import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { formatFr } from '../helpers';
import { type PuissancesLitteralPayload, puissancesCalculLitteralModule } from '../index';

describe('puissances-calcul-litteral generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = [
    'puissances',
    'substitution-egalite',
    'distributivite-litterale',
    'motifs-equations',
  ] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = puissancesCalculLitteralModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('puissances-calcul-litteral');
          const payload = ex.payload as PuissancesLitteralPayload;

          if (payload.family === 'puissances') {
            if (payload.data.subKind === 'ecrire-puissance') {
              expect(ex.inputKind).toBe('math-editor');
              expect(ex.inputConfig?.allowPowers).toBe(true);
              expect(
                puissancesCalculLitteralModule.validateAnswer(ex, payload.data.expectedExpr)
                  .isCorrect,
              ).toBe(true);
            } else {
              expect(
                puissancesCalculLitteralModule.validateAnswer(
                  ex,
                  formatFr(payload.data.expectedValue),
                ).isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'substitution-egalite') {
            if (payload.data.subKind === 'substituer') {
              expect(
                puissancesCalculLitteralModule.validateAnswer(
                  ex,
                  formatFr(payload.data.expectedValue),
                ).isCorrect,
              ).toBe(true);
            } else if (payload.data.subKind === 'tester-egalite') {
              const expectedId = payload.data.isTrue ? 'true' : 'false';
              expect(puissancesCalculLitteralModule.validateAnswer(ex, expectedId).isCorrect).toBe(
                true,
              );
            } else {
              expect(
                puissancesCalculLitteralModule.validateAnswer(ex, payload.data.correctChoiceId)
                  .isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'distributivite-litterale') {
            expect(ex.inputKind).toBe('math-editor');
            expect(ex.inputConfig?.allowVariables).toEqual(['x']);
            expect(
              puissancesCalculLitteralModule.validateAnswer(ex, payload.data.expectedExpr)
                .isCorrect,
            ).toBe(true);
          } else if (payload.family === 'motifs-equations') {
            if (
              payload.data.subKind === 'motif-formule' ||
              payload.data.subKind === 'produire-formule'
            ) {
              expect(ex.inputKind).toBe('math-editor');
              expect(ex.inputConfig?.allowVariables).toEqual([payload.data.variable]);
              expect(
                puissancesCalculLitteralModule.validateAnswer(ex, payload.data.expectedExpr)
                  .isCorrect,
              ).toBe(true);
            } else {
              expect(
                puissancesCalculLitteralModule.validateAnswer(
                  ex,
                  formatFr(payload.data.expectedValue),
                ).isCorrect,
              ).toBe(true);
            }
          }
        }
      });
    }
  }
});
