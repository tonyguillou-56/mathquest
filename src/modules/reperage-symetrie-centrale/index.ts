import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { pickRandom } from './helpers';
import {
  generateLireCoordonnees,
  generatePlacerCoordonnees,
  validateReperage,
} from './reperagePlan';
import {
  generateProprietesConservation,
  generateSymetrieCentrale,
  validateSymetrie,
} from './symetrieCentrale';

const MODE_LABELS: Record<string, string> = {
  mixed: 'Tout mélanger',
  'lire-coordonnees': 'Lire des coordonnées',
  'placer-coordonnees': 'Placer un point',
  'symetrie-centrale': 'Construire un symétrique',
  'proprietes-conservation': 'Propriétés & Conservation',
};

export const reperageSymetrieCentraleModule: MathModule = {
  id: 'reperage-symetrie-centrale',
  title: 'Repérage & Symétrie centrale',
  shortDescription:
    'Lire et placer des coordonnées dans le plan, symétrique par demi-tour et propriétés de conservation.',
  level: 'Collège',
  domain: 'espace-geometrie',
  modeSectionLabel: 'Thème travaillé',
  modes: Object.entries(MODE_LABELS).map(([id, label]) => ({
    id,
    label,
    description:
      id === 'mixed'
        ? 'Alterne lecture/placement de coordonnées, symétrie centrale et propriétés.'
        : label,
  })),
  defaultMode: 'mixed',
  difficultyDescriptions: {
    1: 'Coordonnées positives, centre à l’origine O(0 ; 0) et propriétés directes.',
    2: 'Les 4 quadrants avec nombres négatifs et centre décalé I.',
    3: 'Points sur les axes, retrouver le centre I de symétrie et conservation des aires/angles.',
  },

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const requested = options?.mode ?? 'mixed';
    const mode =
      requested === 'mixed'
        ? pickRandom([
            'lire-coordonnees',
            'placer-coordonnees',
            'symetrie-centrale',
            'proprietes-conservation',
          ])
        : requested;

    if (mode === 'lire-coordonnees') {
      return generateLireCoordonnees(difficulty);
    }
    if (mode === 'placer-coordonnees') {
      return generatePlacerCoordonnees(difficulty);
    }
    if (mode === 'symetrie-centrale') {
      return generateSymetrieCentrale(difficulty);
    }
    return generateProprietesConservation(difficulty);
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as { kind?: string };
    if (
      payload.kind === 'lire-paire' ||
      payload.kind === 'lire-composante' ||
      payload.kind === 'placer-point'
    ) {
      return validateReperage(exercise, userAnswer);
    }
    return validateSymetrie(exercise, userAnswer);
  },
};
