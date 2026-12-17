import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { formatFr } from '../helpers';
import { type PremieresFonctionsPayload, premieresFonctionsModule } from '../index';

describe('premieres-fonctions generator', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = ['en-fonction-de', 'tableau-valeurs', 'lire-graphique', 'placer-point'] as const;

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides en mode "${mode}" niveau ${level}`, () => {
        for (let i = 0; i < 40; i++) {
          const ex = premieresFonctionsModule.generateExercise(level, { mode });
          expect(ex.moduleId).toBe('premieres-fonctions');
          const payload = ex.payload as PremieresFonctionsPayload;

          if (payload.family === 'en-fonction') {
            if (payload.data.subKind === 'produire-formule') {
              expect(ex.inputKind).toBe('math-editor');
              expect(ex.inputConfig?.allowVariables).toEqual([payload.data.variable]);
              expect(
                premieresFonctionsModule.validateAnswer(ex, payload.data.expectedExpr)
                  .isCorrect,
              ).toBe(true);
            } else {
              expect(
                premieresFonctionsModule.validateAnswer(ex, formatFr(payload.data.expectedValue))
                  .isCorrect,
              ).toBe(true);
            }
          } else if (payload.data.subKind === 'lire-graphique') {
            expect(
              premieresFonctionsModule.validateAnswer(ex, formatFr(payload.data.expectedValue))
                .isCorrect,
            ).toBe(true);
          } else {
            expect(ex.inputKind).toBe('cartesian-grid');
            expect(
              premieresFonctionsModule.validateAnswer(ex, {
                x: payload.data.targetX,
                y: payload.data.targetY,
              }).isCorrect,
            ).toBe(true);
          }
        }
      });
    }
  }
});
