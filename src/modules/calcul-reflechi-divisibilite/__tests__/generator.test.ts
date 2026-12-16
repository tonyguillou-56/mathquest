import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { type CalculReflechiPayload, calculReflechiDivisibiliteModule } from '../index';

describe('calcul-reflechi-divisibilite generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = ['distributivite', 'division-decimale', 'vraisemblance', 'divisibilite'] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = calculReflechiDivisibiliteModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('calcul-reflechi-divisibilite');
          const payload = ex.payload as CalculReflechiPayload;

          if (payload.family === 'distributivite') {
            if (payload.data.subKind === 'distributivite-choix') {
              expect(ex.inputKind).toBe('choice-cards');
              expect(payload.data.choices.length).toBe(4);
              expect(
                calculReflechiDivisibiliteModule.validateAnswer(
                  ex,
                  payload.data.correctChoiceId,
                ).isCorrect,
              ).toBe(true);
            } else {
              expect(ex.inputKind).toBe('math-editor');
              expect(ex.inputConfig?.softTimerSeconds).toBe(10);
              expect(
                calculReflechiDivisibiliteModule.validateAnswer(
                  ex,
                  String(payload.data.expectedValue),
                ).isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'division-decimale') {
            if (payload.data.subKind === 'transformer-quotient') {
              expect(ex.inputKind).toBe('math-editor');
              expect(ex.inputConfig?.allowFraction).toBe(true);
              const d = payload.data;
              expect(
                calculReflechiDivisibiliteModule.validateAnswer(
                  ex,
                  `${d.scaledNumInt}/${d.scaledDenInt}`,
                ).isCorrect,
              ).toBe(true);
            } else {
              expect(ex.inputKind).toBe('math-editor');
              expect(
                calculReflechiDivisibiliteModule.validateAnswer(
                  ex,
                  String(payload.data.expectedValue),
                ).isCorrect,
              ).toBe(true);
            }
          } else if (payload.family === 'vraisemblance') {
            expect(ex.inputKind).toBe('choice-cards');
            expect(payload.data.choices).toHaveLength(4);
            expect(
              calculReflechiDivisibiliteModule.validateAnswer(
                ex,
                payload.data.correctChoiceId,
              ).isCorrect,
            ).toBe(true);
          } else if (payload.family === 'divisibilite') {
            if (payload.data.subKind === 'tri-diviseurs') {
              expect(ex.inputKind).toBe('multi-select');
              expect(
                calculReflechiDivisibiliteModule.validateAnswer(
                  ex,
                  payload.data.expectedDivisors,
                ).isCorrect,
              ).toBe(true);
            } else {
              expect(ex.inputKind).toBe('math-editor');
              const ans =
                payload.data.askFor === 'quotient'
                  ? payload.data.quotient
                  : payload.data.remainder;
              expect(
                calculReflechiDivisibiliteModule.validateAnswer(ex, String(ans)).isCorrect,
              ).toBe(true);
            }
          }
        }
      });
    }
  }
});
