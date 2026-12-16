import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { reperageSymetrieCentraleModule } from '../index';

describe('reperageSymetrieCentraleModule — generateExercise', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = [
    'lire-coordonnees',
    'placer-coordonnees',
    'symetrie-centrale',
    'proprietes-conservation',
  ];

  it('respecte la règle id === nom-du-dossier et domain espace-geometrie', () => {
    expect(reperageSymetrieCentraleModule.id).toBe('reperage-symetrie-centrale');
    expect(reperageSymetrieCentraleModule.domain).toBe('espace-geometrie');
  });

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides au niveau ${level} pour le mode ${mode}`, () => {
        for (let i = 0; i < 15; i++) {
          const ex = reperageSymetrieCentraleModule.generateExercise(level, { mode });
          expect(ex.id).toBeTruthy();
          expect(ex.prompt.instruction).toBeTruthy();
          expect(ex.prompt.content.value).toBeTruthy();
          if (ex.inputKind === 'cartesian-grid') {
            const cfg = ex.inputConfig?.cartesianGrid;
            expect(cfg).toBeDefined();
            const payload = ex.payload as { targetX: number; targetY: number };
            expect(payload.targetX).toBeGreaterThanOrEqual(cfg!.xMin);
            expect(payload.targetX).toBeLessThanOrEqual(cfg!.xMax);
            expect(payload.targetY).toBeGreaterThanOrEqual(cfg!.yMin);
            expect(payload.targetY).toBeLessThanOrEqual(cfg!.yMax);
          }
        }
      });
    }
  }
});
