import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { pickRandom } from './helpers';
import { generateAnglesTriangle, generateDroitesRemarquables } from './triangles';
import {
  generateAiresConversions,
  generateNatureCodages,
  validateTrianglesParallelogrammes,
} from './parallelogrammesAires';

const MODE_LABELS: Record<string, string> = {
  mixed: 'Tout mélanger',
  'angles-triangle': 'Angles & Inégalité triangulaire',
  'droites-remarquables': 'Hauteurs, médianes & médiatrices',
  'nature-codages': 'Parallélogrammes & Codages',
  'aires-conversions': 'Aires & Conversions',
};

export const trianglesParallelogrammesModule: MathModule = {
  id: 'triangles-parallelogrammes',
  title: 'Triangles, Parallélogrammes & Aires',
  shortDescription:
    'Somme des angles (180°), droites remarquables, quadrilatères codés, aires et conversions.',
  level: 'Collège',
  domain: 'espace-geometrie',
  modeSectionLabel: 'Thème travaillé',
  modes: Object.entries(MODE_LABELS).map(([id, label]) => ({
    id,
    label,
    description:
      id === 'mixed'
        ? 'Alterne angles du triangle, droites remarquables, quadrilatères et aires.'
        : label,
  })),
  defaultMode: 'mixed',
  difficultyDescriptions: {
    1: 'Angles du triangle, nature des quadrilatères codés et aires simples.',
    2: 'Triangles isocèles, angles consécutifs, côtés obliques pièges et conversions par 100.',
    3: 'Inégalité triangulaire, aire et médiane, déduction sur diagonales et doubles conversions.',
  },

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const requested = options?.mode ?? 'mixed';
    const mode =
      requested === 'mixed'
        ? pickRandom([
            'angles-triangle',
            'droites-remarquables',
            'nature-codages',
            'aires-conversions',
          ])
        : requested;

    if (mode === 'angles-triangle') {
      return generateAnglesTriangle(difficulty);
    }
    if (mode === 'droites-remarquables') {
      return generateDroitesRemarquables(difficulty);
    }
    if (mode === 'nature-codages') {
      return generateNatureCodages(difficulty);
    }
    return generateAiresConversions(difficulty);
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    return validateTrianglesParallelogrammes(exercise, userAnswer);
  },
};
