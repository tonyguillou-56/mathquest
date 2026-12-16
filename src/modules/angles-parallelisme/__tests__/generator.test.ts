import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { anglesParallelismeModule } from '../index';

describe('anglesParallelismeModule — generateExercise', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = [
    'vocabulaire-angles',
    'angles-droites',
    'calcul-angle',
    'prouver-parallelisme',
  ];

  it('respecte la règle id === nom-du-dossier et domain espace-geometrie', () => {
    expect(anglesParallelismeModule.id).toBe('angles-parallelisme');
    expect(anglesParallelismeModule.domain).toBe('espace-geometrie');
  });

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides au niveau ${level} pour ${mode}`, () => {
        for (let i = 0; i < 12; i++) {
          const ex = anglesParallelismeModule.generateExercise(level, { mode });
          expect(ex.id).toBeTruthy();
          expect(ex.prompt.instruction).toBeTruthy();
          expect(ex.prompt.content.value).toBeTruthy();
          if (ex.prompt.visual) {
            expect(ex.prompt.visual.kind).toBe('geometry-svg');
          }
        }
      });
    }
  }
});
