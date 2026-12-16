import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { solidesVolumesModule } from '../index';

describe('solidesVolumesModule — generateExercise', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = ['solides-patrons', 'aire-disque', 'volumes', 'conversions'];

  it('respecte la règle id === nom-du-dossier et domain espace-geometrie', () => {
    expect(solidesVolumesModule.id).toBe('solides-volumes');
    expect(solidesVolumesModule.domain).toBe('espace-geometrie');
  });

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides au niveau ${level} pour ${mode}`, () => {
        for (let i = 0; i < 12; i++) {
          const ex = solidesVolumesModule.generateExercise(level, { mode });
          expect(ex.id).toBeTruthy();
          expect(ex.prompt.instruction).toBeTruthy();
          expect(ex.prompt.content.value).toBeTruthy();
        }
      });
    }
  }
});
