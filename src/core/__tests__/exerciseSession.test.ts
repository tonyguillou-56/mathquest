import { describe, expect, it } from 'vitest';
import { buildLighthouseExercises } from '../adventure';
import {
  generateUniqueExercise,
  generateUniqueExerciseForModule,
  getExerciseFingerprint,
  recordSeenFingerprint,
} from '../exerciseSession';
import { getModuleById } from '../registry';
import type { Exercise } from '../types';

function makeExercise(
  id: string,
  value: string,
  options?: {
    skillTag?: string;
    instruction?: string;
    visual?: Exercise['prompt']['visual'];
  },
): Exercise {
  return {
    id,
    moduleId: 'vocab-operations',
    difficulty: 1,
    mode: 'mixed',
    skillTag: options?.skillTag ?? 'skill-a',
    skillLabel: 'Compétence A',
    prompt: {
      instruction: options?.instruction ?? 'Calcule :',
      content: { kind: 'text', value },
      ...(options?.visual ? { visual: options.visual } : {}),
    },
    inputKind: 'math-editor',
    payload: {},
  };
}

describe('exerciseSession anti-répétition', () => {
  it('produit une empreinte stable indépendante de exercise.id et sensible au contenu et au visuel', () => {
    const a1 = makeExercise('id-1', '12 + 5');
    const a2 = makeExercise('id-999', '12   +   5', { instruction: ' calcule : ' });
    const b = makeExercise('id-2', '12 + 6');
    const v1 = makeExercise('id-3', 'Lis l’angle', {
      visual: {
        kind: 'geometry-svg',
        width: 100,
        height: 100,
        ariaLabel: 'fig 1',
        primitives: [{ kind: 'dot', cx: 10, cy: 20 }],
      },
    });
    const v2 = makeExercise('id-4', 'Lis l’angle', {
      visual: {
        kind: 'geometry-svg',
        width: 100,
        height: 100,
        ariaLabel: 'fig 2',
        primitives: [{ kind: 'dot', cx: 50, cy: 20 }],
      },
    });

    expect(getExerciseFingerprint(a1)).toBe(getExerciseFingerprint(a2));
    expect(getExerciseFingerprint(a1)).not.toBe(getExerciseFingerprint(b));
    expect(getExerciseFingerprint(v1)).not.toBe(getExerciseFingerprint(v2));
  });

  it('évite les doublons tant que de nouveaux énoncés existent et privilégie la diversité de compétences', () => {
    const pool = [
      makeExercise('1', '3 + 4', { skillTag: 'skill-a' }),
      makeExercise('2', '3 + 4', { skillTag: 'skill-a' }), // doublon de '1'
      makeExercise('3', '8 - 2', { skillTag: 'skill-a' }), // même compétence que '1'
      makeExercise('4', '5 × 6', { skillTag: 'skill-b' }), // compétence différente
    ];
    let idx = 0;
    const seen = new Set<string>();

    const first = generateUniqueExercise(() => pool[idx++]!, seen);
    expect(first.id).toBe('1');
    expect(seen.size).toBe(1);

    const second = generateUniqueExercise(() => pool[idx++]!, seen, {
      avoidSameSkillTwiceInRow: true,
      lastSkillTag: first.skillTag,
      maxAttempts: 6,
    });
    expect(second.id).toBe('4');
    expect(seen.size).toBe(2);
  });

  it('termine toujours en <= maxAttempts même si le vivier est épuisé', () => {
    let calls = 0;
    const seen = new Set<string>();
    const constantEx = makeExercise('x', '7 + 8');
    recordSeenFingerprint(seen, getExerciseFingerprint(constantEx));

    const chosen = generateUniqueExercise(
      () => {
        calls += 1;
        return makeExercise(`x-${calls}`, '7 + 8');
      },
      seen,
      { maxAttempts: 5 },
    );

    expect(calls).toBe(5);
    expect(chosen.prompt.content.value).toBe('7 + 8');
  });

  it('plafonne la fenêtre seenFingerprints à maxHistory pour les longues sessions libres', () => {
    const seen = new Set<string>();
    recordSeenFingerprint(seen, 'fp-1', 2);
    recordSeenFingerprint(seen, 'fp-2', 2);
    recordSeenFingerprint(seen, 'fp-3', 2);

    expect(seen.size).toBe(2);
    expect(seen.has('fp-1')).toBe(false);
    expect(seen.has('fp-2')).toBe(true);
    expect(seen.has('fp-3')).toBe(true);
  });

  it('génère des questions variées pour un module et pour le Défi du Phare', () => {
    const mod = getModuleById('priorites-operatoires');
    expect(mod).toBeDefined();
    const seen = new Set<string>();
    const generated = Array.from({ length: 8 }, () =>
      generateUniqueExerciseForModule(mod!, 2, 'mixed', seen),
    );
    expect(new Set(generated.map(getExerciseFingerprint)).size).toBeGreaterThanOrEqual(6);

    const lighthouse = buildLighthouseExercises('island-1');
    expect(lighthouse).toHaveLength(10);
    expect(new Set(lighthouse.map(getExerciseFingerprint)).size).toBe(10);
  });
});
