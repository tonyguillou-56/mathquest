import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { trianglesParallelogrammesModule } from '../index';

describe('trianglesParallelogrammesModule — generateExercise', () => {
  const levels: Difficulty[] = [1, 2, 3];
  const modes = [
    'angles-triangle',
    'droites-remarquables',
    'nature-codages',
    'aires-conversions',
  ];

  it('respecte la règle id === nom-du-dossier et domain espace-geometrie', () => {
    expect(trianglesParallelogrammesModule.id).toBe('triangles-parallelogrammes');
    expect(trianglesParallelogrammesModule.domain).toBe('espace-geometrie');
  });

  for (const level of levels) {
    for (const mode of modes) {
      it(`génère des exercices valides au niveau ${level} pour ${mode}`, () => {
        for (let i = 0; i < 12; i++) {
          const ex = trianglesParallelogrammesModule.generateExercise(level, { mode });
          expect(ex.id).toBeTruthy();
          expect(ex.prompt.instruction).toBeTruthy();
          expect(ex.prompt.content.value).toBeTruthy();
        }
      });
    }
  }
});
