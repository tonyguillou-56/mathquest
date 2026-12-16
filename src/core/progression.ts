import { getLevelMastery, recordAttempt } from './storage';
import type {
  AppState,
  BadgeId,
  ColorPaletteId,
  Difficulty,
  MascotAccessoryId,
  SessionSummary,
} from './types';

export interface AccessoryItem {
  id: MascotAccessoryId;
  label: string;
  description: string;
  cost: number;
}

export interface PaletteItem {
  id: ColorPaletteId;
  label: string;
  description: string;
  cost: number;
  previewColors: [string, string, string];
}

export interface BadgeItem {
  id: BadgeId;
  title: string;
  description: string;
  emoji: string;
}

export const ACCESSORY_CATALOG: AccessoryItem[] = [
  {
    id: 'none',
    label: 'Naturel',
    description: 'Sans accessoire, tout mignon.',
    cost: 0,
  },
  {
    id: 'glasses',
    label: 'Lunettes rondes',
    description: 'Look studieux de stratège.',
    cost: 15,
  },
  {
    id: 'scarf',
    label: 'Écharpe cosy',
    description: 'Douillette pour réviser au chaud.',
    cost: 20,
  },
  {
    id: 'bow',
    label: 'Petit nœud rose',
    description: 'Touche kawaii sur l’oreille.',
    cost: 25,
  },
  {
    id: 'headphones',
    label: 'Casque audio',
    description: 'Pour calculer en musique.',
    cost: 35,
  },
  {
    id: 'beret',
    label: 'Béret d’artiste',
    description: 'Esprit géométrie et croquis.',
    cost: 45,
  },
  {
    id: 'wizard-hat',
    label: 'Chapeau étoilé',
    description: 'Magie des fractions et priorités.',
    cost: 60,
  },
  {
    id: 'crown',
    label: 'Couronne dorée',
    description: 'Réservée aux championnes de 5ème.',
    cost: 80,
  },
];

export const PALETTE_CATALOG: PaletteItem[] = [
  {
    id: 'peche-panda',
    label: 'Pêche & Panda',
    description: 'Ambiance douce corail, abricot et crème.',
    cost: 0,
    previewColors: ['#ea580c', '#f43f5e', '#fff7ed'],
  },
  {
    id: 'lavande-douce',
    label: 'Lavande Douce',
    description: 'Violet pastel apaisant et indigo.',
    cost: 20,
    previewColors: ['#7c3aed', '#6366f1', '#f5f3ff'],
  },
  {
    id: 'foret-bambou',
    label: 'Forêt de Bambous',
    description: 'Vert tendre, menthe et émeraude.',
    cost: 35,
    previewColors: ['#059669', '#14b8a6', '#ecfdf5'],
  },
  {
    id: 'nuit-etoilee',
    label: 'Nuit Étoilée',
    description: 'Bleu océan, saphir et reflets ciel.',
    cost: 50,
    previewColors: ['#0284c7', '#4f46e5', '#f0f9ff'],
  },
];

export const BADGE_CATALOG: BadgeItem[] = [
  {
    id: 'first-step',
    title: 'Premier pas',
    description: 'Réussir un tout premier exercice.',
    emoji: '🌱',
  },
  {
    id: 'streak-3',
    title: 'Bel élan',
    description: 'Réussir 3 exercices d’affilée.',
    emoji: '✨',
  },
  {
    id: 'streak-5',
    title: 'Série dorée',
    description: 'Réussir 5 exercices d’affilée.',
    emoji: '🔥',
  },
  {
    id: 'streak-10',
    title: 'Inarrêtable',
    description: 'Atteindre une série de 10 bonnes réponses.',
    emoji: '🚀',
  },
  {
    id: 'perfect-session',
    title: 'Sans faute !',
    description: 'Terminer une série d’au moins 5 questions à 100 %.',
    emoji: '🏆',
  },
  {
    id: 'retry-hero',
    title: 'Persévérante',
    description: 'Corriger toutes ses erreurs lors d’une révision.',
    emoji: '💪',
  },
  {
    id: 'level3-win',
    title: 'Reine du défi',
    description: 'Réussir 5 exercices de Niveau 3.',
    emoji: '👑',
  },
  {
    id: 'explorer-3',
    title: 'Exploratrice 5ème',
    description: 'S’entraîner dans 3 chapitres différents.',
    emoji: '🧭',
  },
  {
    id: 'master-level',
    title: 'Niveau maîtrisé',
    description: 'Atteindre 80 % de maîtrise sur un niveau (min. 4 questions).',
    emoji: '🎓',
  },
  {
    id: 'fifty-correct',
    title: '50 étoiles',
    description: 'Cumuler 50 bonnes réponses au total.',
    emoji: '⭐',
  },
];

export interface LevelInfo {
  level: number;
  rankTitle: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPercent: number;
}

const LEVEL_XP_STEPS = [60, 80, 100, 120, 140];

function xpNeededForStep(level: number): number {
  const idx = level - 1;
  return LEVEL_XP_STEPS[idx] ?? 160;
}

function rankTitleForLevel(level: number): string {
  if (level <= 1) return 'Apprentie Curieuse';
  if (level <= 3) return 'Exploratrice des Nombres';
  if (level <= 5) return 'Stratège du Calcul';
  if (level <= 8) return 'Maîtresse 5ème';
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

export function computeAttemptReward(
  difficulty: Difficulty,
  isCorrect: boolean,
  nextGlobalStreak: number,
): { xpDelta: number; bambooDelta: number } {
  if (!isCorrect) {
    return { xpDelta: 2, bambooDelta: 0 };
  }
  const baseXp = difficulty === 1 ? 10 : difficulty === 2 ? 15 : 20;
  const streakBonus = nextGlobalStreak >= 5 ? 10 : nextGlobalStreak >= 3 ? 5 : 0;
  const bambooDelta = difficulty === 3 ? 3 : 2;
  return {
    xpDelta: baseXp + streakBonus,
    bambooDelta,
  };
}

export function evaluateNewBadges(state: AppState): BadgeId[] {
  const unlocked = state.progression.unlockedBadges;
  const candidates: BadgeId[] = [];

  const check = (id: BadgeId, condition: boolean) => {
    if (!unlocked[id] && condition) {
      candidates.push(id);
    }
  };

  check('first-step', state.stats.totalCorrect >= 1);
  check('streak-3', state.stats.bestStreak >= 3);
  check('streak-5', state.stats.bestStreak >= 5);
  check('streak-10', state.stats.bestStreak >= 10);
  check('perfect-session', state.progression.perfectSessions >= 1);
  check('retry-hero', state.progression.retryPerfectSessions >= 1);
  check('level3-win', state.progression.level3CorrectCount >= 5);
  check('explorer-3', state.progression.modulesTried.length >= 3);
  check('fifty-correct', state.stats.totalCorrect >= 50);

  let hasMasteredAny = false;
  for (const moduleId of Object.keys(state.stats.moduleMastery)) {
    for (const lvl of [1, 2, 3] as Difficulty[]) {
      if (getLevelMastery(state, moduleId, lvl).status === 'maitrise') {
        hasMasteredAny = true;
        break;
      }
    }
    if (hasMasteredAny) break;
  }
  check('master-level', hasMasteredAny);

  return candidates;
}

function grantBadges(
  state: AppState,
  newBadges: BadgeId[],
): { state: AppState; badgeBambooBonus: number } {
  if (newBadges.length === 0) {
    return { state, badgeBambooBonus: 0 };
  }
  const nowIso = new Date().toISOString();
  const nextUnlocked = { ...state.progression.unlockedBadges };
  for (const id of newBadges) {
    nextUnlocked[id] = nowIso;
  }
  const badgeBambooBonus = newBadges.length * 10;
  return {
    badgeBambooBonus,
    state: {
      ...state,
      progression: {
        ...state.progression,
        bamboos: state.progression.bamboos + badgeBambooBonus,
        unlockedBadges: nextUnlocked,
      },
    },
  };
}

export function applyAttemptWithRewards(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
  isCorrect: boolean,
): {
  state: AppState;
  xpDelta: number;
  bambooDelta: number;
  newBadges: BadgeId[];
} {
  const afterStats = recordAttempt(state, moduleId, difficulty, isCorrect);
  const { xpDelta, bambooDelta } = computeAttemptReward(
    difficulty,
    isCorrect,
    afterStats.stats.currentStreak,
  );

  const triedSet = new Set(afterStats.progression.modulesTried);
  triedSet.add(moduleId);

  const updatedState: AppState = {
    ...afterStats,
    progression: {
      ...afterStats.progression,
      xp: afterStats.progression.xp + xpDelta,
      bamboos: afterStats.progression.bamboos + bambooDelta,
      level3CorrectCount:
        afterStats.progression.level3CorrectCount + (isCorrect && difficulty === 3 ? 1 : 0),
      modulesTried: Array.from(triedSet),
    },
  };

  const newBadges = evaluateNewBadges(updatedState);
  const { state: finalState, badgeBambooBonus } = grantBadges(updatedState, newBadges);

  return {
    state: finalState,
    xpDelta,
    bambooDelta: bambooDelta + badgeBambooBonus,
    newBadges,
  };
}

export function applySessionCompletionRewards(
  state: AppState,
  summary: SessionSummary,
  isRetrySession: boolean,
): {
  state: AppState;
  xpBonus: number;
  bambooBonus: number;
  newBadges: BadgeId[];
} {
  const total = summary.attempts.length;
  const correctCount = summary.attempts.filter((a) => a.result.isCorrect).length;
  const isPerfect = total > 0 && correctCount === total;

  let xpBonus = 0;
  let bambooBonus = 0;

  if (total >= 5) {
    xpBonus += 15;
    bambooBonus += 5;
    if (isPerfect) {
      xpBonus += 25;
      bambooBonus += 8;
    }
  } else if (isRetrySession && isPerfect && total > 0) {
    xpBonus += 15;
    bambooBonus += 5;
  }

  const updatedState: AppState = {
    ...state,
    progression: {
      ...state.progression,
      xp: state.progression.xp + xpBonus,
      bamboos: state.progression.bamboos + bambooBonus,
      sessionsCompleted: state.progression.sessionsCompleted + 1,
      perfectSessions:
        state.progression.perfectSessions + (total >= 5 && isPerfect && !isRetrySession ? 1 : 0),
      retryPerfectSessions:
        state.progression.retryPerfectSessions + (isRetrySession && isPerfect && total > 0 ? 1 : 0),
    },
  };

  const newBadges = evaluateNewBadges(updatedState);
  const { state: finalState, badgeBambooBonus } = grantBadges(updatedState, newBadges);

  return {
    state: finalState,
    xpBonus,
    bambooBonus: bambooBonus + badgeBambooBonus,
    newBadges,
  };
}

export function unlockOrEquipAccessory(
  state: AppState,
  accessoryId: MascotAccessoryId,
): AppState {
  const item = ACCESSORY_CATALOG.find((a) => a.id === accessoryId);
  if (!item) return state;

  const alreadyUnlocked = state.progression.unlockedAccessories.includes(accessoryId);
  if (alreadyUnlocked) {
    return {
      ...state,
      progression: {
        ...state.progression,
        equippedAccessory: accessoryId,
      },
    };
  }

  if (state.progression.bamboos < item.cost) {
    return state;
  }

  return {
    ...state,
    progression: {
      ...state.progression,
      bamboos: state.progression.bamboos - item.cost,
      unlockedAccessories: [...state.progression.unlockedAccessories, accessoryId],
      equippedAccessory: accessoryId,
    },
  };
}

export function unlockOrSelectPalette(
  state: AppState,
  paletteId: ColorPaletteId,
): AppState {
  const item = PALETTE_CATALOG.find((p) => p.id === paletteId);
  if (!item) return state;

  const alreadyUnlocked = state.progression.unlockedPalettes.includes(paletteId);
  if (alreadyUnlocked) {
    return {
      ...state,
      settings: {
        ...state.settings,
        colorPalette: paletteId,
      },
    };
  }

  if (state.progression.bamboos < item.cost) {
    return state;
  }

  return {
    ...state,
    settings: {
      ...state.settings,
      colorPalette: paletteId,
    },
    progression: {
      ...state.progression,
      bamboos: state.progression.bamboos - item.cost,
      unlockedPalettes: [...state.progression.unlockedPalettes, paletteId],
    },
  };
}
