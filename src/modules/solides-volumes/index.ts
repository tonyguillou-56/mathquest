import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { pickRandom } from './helpers';
import { generateSolidesPatrons } from './solidesPatrons';
import {
  generateAireDisque,
  generateConversionsVolumes,
  generateVolumes,
  validateSolidesVolumes,
} from './disqueVolumes';

const MODE_LABELS: Record<string, string> = {
  mixed: 'Tout mélanger',
  'solides-patrons': 'Cubes & Patrons',
  'aire-disque': 'Aire du disque',
  volumes: 'Volumes des solides',
  conversions: 'Volumes & Contenances (L)',
};

export const solidesVolumesModule: MathModule = {
  id: 'solides-volumes',
  title: 'Solides, Patrons, Disque & Volumes',
  shortDescription:
    'Empilements de cubes, patrons, aire du disque et volumes (cube, pavé, prisme, cylindre).',
  level: 'Collège',
  domain: 'espace-geometrie',
  modeSectionLabel: 'Thème travaillé',
  modes: Object.entries(MODE_LABELS).map(([id, label]) => ({
    id,
    label,
    description:
      id === 'mixed'
        ? 'Alterne empilements, patrons, aire du disque, volumes et conversions.'
        : label,
  })),
  defaultMode: 'mixed',
  difficultyDescriptions: {
    1: 'Cubes simples, pavé droit, aire du disque avec rayon et 1 dm³ = 1 L.',
    2: 'Patrons de cube/cylindre, prisme droit, piège du diamètre et conversions par 1 000.',
    3: 'Pavé à compléter, demi-disque, volume du cylindre et conversions m³ ↔ L.',
  },

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const requested = options?.mode ?? 'mixed';
    const mode =
      requested === 'mixed'
        ? pickRandom(['solides-patrons', 'aire-disque', 'volumes', 'conversions'])
        : requested;

    if (mode === 'solides-patrons') {
      return generateSolidesPatrons(difficulty);
    }
    if (mode === 'aire-disque') {
      return generateAireDisque(difficulty);
    }
    if (mode === 'volumes') {
      return generateVolumes(difficulty);
    }
    return generateConversionsVolumes(difficulty);
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    return validateSolidesVolumes(exercise, userAnswer);
  },
};
