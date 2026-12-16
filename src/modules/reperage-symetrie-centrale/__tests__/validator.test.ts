import { describe, expect, it } from 'vitest';
import { reperageSymetrieCentraleModule } from '../index';
import type { ReperagePayload } from '../reperagePlan';
import type { SymetriePayload } from '../symetrieCentrale';

describe('reperageSymetrieCentraleModule — validateAnswer', () => {
  it('valide le placement de point et détecte l’inversion abscisse/ordonnée', () => {
    for (let i = 0; i < 10; i++) {
      const ex = reperageSymetrieCentraleModule.generateExercise(1, {
        mode: 'placer-coordonnees',
      });
      const payload = ex.payload as ReperagePayload;
      const ok = reperageSymetrieCentraleModule.validateAnswer(ex, {
        x: payload.targetX,
        y: payload.targetY,
      });
      expect(ok.isCorrect).toBe(true);

      const swapped = reperageSymetrieCentraleModule.validateAnswer(ex, {
        x: payload.targetY,
        y: payload.targetX,
      });
      expect(swapped.isCorrect).toBe(false);
      expect(swapped.feedback).toContain('inversé');
    }
  });

  it('valide la symétrie centrale (image ou recherche de centre)', () => {
    for (let i = 0; i < 15; i++) {
      const ex = reperageSymetrieCentraleModule.generateExercise(3, {
        mode: 'symetrie-centrale',
      });
      const payload = ex.payload as SymetriePayload;
      if (payload.kind === 'symetrie-grid') {
        const ok = reperageSymetrieCentraleModule.validateAnswer(ex, {
          x: payload.targetX,
          y: payload.targetY,
        });
        expect(ok.isCorrect).toBe(true);

        const wrong = reperageSymetrieCentraleModule.validateAnswer(ex, {
          x: payload.targetX === 0 ? 1 : 0,
          y: payload.targetY,
        });
        expect(wrong.isCorrect).toBe(false);
      }
    }
  });

  it('valide la lecture de coordonnées et les propriétés de conservation', () => {
    const exRead = reperageSymetrieCentraleModule.generateExercise(2, {
      mode: 'lire-coordonnees',
    });
    const pRead = exRead.payload as ReperagePayload;
    if (pRead.kind === 'lire-paire') {
      expect(
        reperageSymetrieCentraleModule.validateAnswer(exRead, pRead.expectedChoiceId).isCorrect,
      ).toBe(true);
    } else {
      const expected = pRead.component === 'abscisse' ? pRead.targetX : pRead.targetY;
      expect(
        reperageSymetrieCentraleModule.validateAnswer(exRead, String(expected)).isCorrect,
      ).toBe(true);
    }

    const exProp = reperageSymetrieCentraleModule.generateExercise(2, {
      mode: 'proprietes-conservation',
    });
    const pProp = exProp.payload as SymetriePayload;
    if (pProp.kind === 'conservation-value') {
      expect(
        reperageSymetrieCentraleModule.validateAnswer(exProp, String(pProp.expected)).isCorrect,
      ).toBe(true);
    } else if (pProp.kind === 'conservation-choice') {
      expect(
        reperageSymetrieCentraleModule.validateAnswer(exProp, pProp.expectedChoiceId).isCorrect,
      ).toBe(true);
    }
  });
});
