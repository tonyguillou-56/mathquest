import { describe, expect, it } from 'vitest';
import { getProgressiveHints } from '../exerciseHints';
import { ACTIVE_MODULES } from '../registry';
import type { Difficulty, Exercise } from '../types';

describe('exerciseHints (Indices progressifs Coup de pouce)', () => {
  it('fournit 1 ou 2 indices non vides et distincts pour chaque module et chaque niveau', () => {
    const difficulties: Difficulty[] = [1, 2, 3];

    for (const mod of ACTIVE_MODULES) {
      for (const diff of difficulties) {
        for (let sample = 0; sample < 3; sample += 1) {
          const ex = mod.generateExercise(diff, { mode: mod.defaultMode });
          const hints = getProgressiveHints(ex);

          expect(hints.length).toBeGreaterThanOrEqual(1);
          expect(hints.length).toBeLessThanOrEqual(2);
          for (const h of hints) {
            expect(h.trim().length).toBeGreaterThan(10);
          }
          if (hints.length === 2) {
            expect(hints[0]).not.toBe(hints[1]);
          }
        }
      }
    }
  });

  it('respecte l’ordre de priorité (exercise.hints > payload.hint > règle > mémo)', () => {
    const customHintsEx: Exercise = {
      id: 'ex-custom',
      moduleId: 'vocab-operations',
      difficulty: 1,
      mode: 'mixed',
      skillTag: 'vocab-n1-mixed',
      skillLabel: 'Vocab',
      prompt: { instruction: 'Test', content: { kind: 'text', value: '2 + 3' } },
      hints: ['Indice spécifique 1', 'Indice spécifique 1', 'Indice spécifique 2'],
      inputKind: 'math-editor',
      payload: { hint: 'Ne doit pas écraser exercise.hints' },
    };
    expect(getProgressiveHints(customHintsEx)).toEqual([
      'Indice spécifique 1',
      'Indice spécifique 2',
    ]);

    const payloadHintEx: Exercise = {
      id: 'ex-payload',
      moduleId: 'angles-parallelisme',
      difficulty: 2,
      mode: 'mixed',
      skillTag: 'angles-calcul-opposes',
      skillLabel: 'Angles',
      prompt: { instruction: 'Test', content: { kind: 'text', value: 'Angle ?' } },
      inputKind: 'math-editor',
      payload: { hint: 'Indice ciblé du payload' },
    };
    const fromPayload = getProgressiveHints(payloadHintEx);
    expect(fromPayload).toHaveLength(2);
    expect(fromPayload).toContain('Indice ciblé du payload');

    const unknownSkillEx: Exercise = {
      id: 'ex-unknown',
      moduleId: 'statistiques-probabilites',
      difficulty: 1,
      mode: 'mixed',
      skillTag: 'nouvelle-competence-inconnue',
      skillLabel: 'Inconnu',
      prompt: { instruction: 'Test', content: { kind: 'text', value: '?' } },
      inputKind: 'math-editor',
      payload: {},
    };
    const fallbackHints = getProgressiveHints(unknownSkillEx);
    expect(fallbackHints.length).toBeGreaterThanOrEqual(1);
    expect(fallbackHints.length).toBeLessThanOrEqual(2);
  });
});
