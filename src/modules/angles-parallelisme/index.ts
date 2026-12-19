import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { pickRandom } from './helpers';
import {
  generateAnglesDroites,
  generateCalculAngle,
  generateProuverParallelisme,
  generateVocabulaireAngles,
  validateAngles,
} from './angles';

const MODE_LABELS: Record<string, string> = {
  mixed: 'Tout mélanger',
  'vocabulaire-angles': 'Vocabulaire des angles',
  'angles-droites': 'Angles et sécantes',
  'calcul-angle': 'Calculer un angle',
  'prouver-parallelisme': 'Prouver le parallélisme',
};

export const anglesParallelismeModule: MathModule = {
  id: 'angles-parallelisme',
  title: 'Angles & Parallélisme',
  shortDescription:
    'Angles aigus/obtus, alternes-internes, correspondants, calculs et preuve de parallélisme.',
  level: 'Collège',
  domain: 'espace-geometrie',
  modeSectionLabel: 'Thème travaillé',
  modes: Object.entries(MODE_LABELS).map(([id, label]) => ({
    id,
    label,
    description:
      id === 'mixed'
        ? 'Alterne vocabulaire, reconnaissance de paires, calculs et démonstrations.'
        : label,
  })),
  defaultMode: 'mixed',
  difficultyDescriptions: {
    1: 'Nature des angles, opposés par le sommet et angles sur une droite.',
    2: 'Bissectrice, complémentaires/supplémentaires, alternes-internes et correspondants.',
    3: 'Calculs d’angles en deux étapes et démonstration complète de parallélisme.',
  },

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const requested = options?.mode ?? 'mixed';
    const mode =
      requested === 'mixed'
        ? pickRandom([
            'vocabulaire-angles',
            'angles-droites',
            'calcul-angle',
            'prouver-parallelisme',
          ])
        : requested;

    if (mode === 'vocabulaire-angles') {
      return generateVocabulaireAngles(difficulty);
    }
    if (mode === 'angles-droites') {
      return generateAnglesDroites(difficulty);
    }
    if (mode === 'calcul-angle') {
      return generateCalculAngle(difficulty);
    }
    return generateProuverParallelisme(difficulty);
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    return validateAngles(exercise, userAnswer);
  },
};
