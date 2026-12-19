import type { IslandId, MascotSpeciesId } from './types';

export interface LevelInfo {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

export const LEVEL_XP_STEPS: readonly number[] = [
  80, 120, 160, 210, 270, 340, 420, 510, 610, 720,
  840, 970, 1110, 1260, 1420, 1590, 1770, 1960, 2160, 2370,
];

function xpNeededForStep(level: number): number {
  const idx = level - 1;
  if (idx < LEVEL_XP_STEPS.length) {
    return LEVEL_XP_STEPS[idx]!;
  }
  return 2370 + (level - LEVEL_XP_STEPS.length) * 220;
}

export function rankTitleForLevel(level: number): string {
  if (level <= 1) return 'Apprentie Curieuse';
  if (level <= 3) return 'Exploratrice des Nombres';
  if (level <= 6) return 'Stratège du Calcul';
  if (level <= 10) return 'Maîtresse du Collège';
  if (level <= 14) return 'Gardienne du Savoir';
  return 'Légende des Maths';
}

export function getLevelInfo(totalXp: number): LevelInfo {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;

  while (remaining >= xpNeededForStep(level)) {
    remaining -= xpNeededForStep(level);
    level += 1;
  }

  const nextLevelXp = xpNeededForStep(level);
  const progressPercent = Math.min(100, Math.round((remaining / nextLevelXp) * 100));

  return {
    level,
    rankTitle: rankTitleForLevel(level),
    currentLevelXp: remaining,
    nextLevelXp,
    progressPercent,
  };
}

export const DEFAULT_MASCOT_NAMES: Record<MascotSpeciesId, string> = {
  'red-panda': 'Mochi',
  kitten: 'Plume',
  'giant-panda': 'Bambou',
  wolf: 'Lune',
  'arctic-fox': 'Neige',
  owl: 'Sora',
  raccoon: 'Pixel',
  dragon: 'Astre',
};

export const ISLAND_IDS: readonly IslandId[] = [
  'island-1',
  'island-2n',
  'island-2s',
  'island-3n',
  'island-3s',
  'island-6',
] as const;

export const ISLAND_MODULE_GROUPS = {
  island1: [
    'vocab-operations',
    'priorites-operatoires',
    'calcul-reflechi-divisibilite',
  ] as const,
  island2n: ['nombres-relatifs', 'fractions-comparaisons'] as const,
  island2s: ['reperage-symetrie-centrale', 'angles-parallelisme'] as const,
  island3n: ['proportionnalite-pourcentages', 'statistiques-probabilites'] as const,
  island3s: ['triangles-parallelogrammes', 'solides-volumes'] as const,
  island6: [
    'puissances-calcul-litteral',
    'premieres-fonctions',
    'pensee-informatique',
  ] as const,
};
