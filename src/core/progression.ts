import {
  applyLighthouseOutcome,
  getIslandStatus,
  ISLANDS_CATALOG,
} from './adventure';
import { applyDailyQuestCompletion } from './dailyQuest';
import { ACTIVE_MODULES } from './registry';
import {
  computeEligibleSpecies,
  getActiveMascotName,
  getLevelMastery,
  getStarReward,
  getTotalStars,
  isModuleMastered,
  isModuleValidated,
  recordAttempt,
  type RecordAttemptOptions,
} from './storage';
import type {
  AppState,
  BadgeId,
  BadgeTier,
  ColorPaletteId,
  CurriculumDomainId,
  DailyQuestOutcome,
  Difficulty,
  IslandId,
  LighthouseOutcome,
  MascotAccessoryId,
  MascotSpeciesId,
  SessionSummary,
  StarGainEvent,
} from './types';
import {
  DEFAULT_MASCOT_NAMES,
  getLevelInfo,
  type LevelInfo,
} from './xpCurve';

export { getLevelInfo, type LevelInfo };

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

export type BadgeFamily = 'streaks' | 'exploration' | 'mastery' | 'domains';

export interface BadgeItem {
  id: BadgeId;
  title: string;
  description: string;
  emoji: string;
  tier: BadgeTier;
  family: BadgeFamily;
}

export interface SpeciesItem {
  id: MascotSpeciesId;
  label: string;
  defaultName: string;
  description: string;
  unlockLabel: string;
}

export const BADGE_TIER_BAMBOOS: Record<BadgeTier, number> = {
  bronze: 3,
  silver: 6,
  gold: 12,
};

export const BADGE_TIER_LABELS: Record<BadgeTier, string> = {
  bronze: 'Bronze',
  silver: 'Argent',
  gold: 'Or',
};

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
    cost: 25,
  },
  {
    id: 'flower',
    label: 'Fleur sur l’oreille',
    description: 'Petite touche printanière toute douce.',
    cost: 30,
  },
  {
    id: 'scarf',
    label: 'Écharpe cosy',
    description: 'Douillette pour réviser au chaud.',
    cost: 35,
  },
  {
    id: 'bow',
    label: 'Petit nœud rose',
    description: 'Touche kawaii sur l’oreille.',
    cost: 40,
  },
  {
    id: 'sunglasses',
    label: 'Lunettes de soleil',
    description: 'Style cool pour calculer sans pression.',
    cost: 55,
  },
  {
    id: 'headphones',
    label: 'Casque audio',
    description: 'Pour calculer en musique.',
    cost: 65,
  },
  {
    id: 'bowtie',
    label: 'Nœud papillon',
    description: 'Élégance de mathématicienne.',
    cost: 70,
  },
  {
    id: 'beret',
    label: 'Béret d’artiste',
    description: 'Esprit géométrie et croquis.',
    cost: 85,
  },
  {
    id: 'singing-mic',
    label: 'Micro de chant',
    description: 'Pour chanter ses tables et briller sur scène.',
    cost: 95,
  },
  {
    id: 'beanie',
    label: 'Bonnet cosy',
    description: 'Chaud et confortable pour les longs défis.',
    cost: 110,
  },
  {
    id: 'wizard-hat',
    label: 'Chapeau étoilé',
    description: 'Magie des fractions et priorités.',
    cost: 130,
  },
  {
    id: 'flower-crown',
    label: 'Couronne de fleurs',
    description: 'Bouquet fleuri des beaux jours.',
    cost: 155,
  },
  {
    id: 'crown',
    label: 'Couronne dorée',
    description: 'Réservée aux championnes du collège.',
    cost: 220,
  },
  {
    id: 'star-cape',
    label: 'Cape étoilée',
    description: 'Tenue légendaire d’aventurière céleste.',
    cost: 250,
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
    cost: 50,
    previewColors: ['#7c3aed', '#6366f1', '#f5f3ff'],
  },
  {
    id: 'foret-bambou',
    label: 'Forêt de Bambous',
    description: 'Vert tendre, menthe et émeraude.',
    cost: 90,
    previewColors: ['#059669', '#14b8a6', '#ecfdf5'],
  },
  {
    id: 'cerisier-sakura',
    label: 'Cerisier Sakura',
    description: 'Rose pastel doux et pétales corail.',
    cost: 110,
    previewColors: ['#e11d48', '#fb7185', '#fff1f2'],
  },
  {
    id: 'nuit-etoilee',
    label: 'Nuit Étoilée',
    description: 'Bleu océan, saphir et reflets ciel.',
    cost: 140,
    previewColors: ['#0284c7', '#4f46e5', '#f0f9ff'],
  },
  {
    id: 'aurore-boreale',
    label: 'Aurore Boréale',
    description: 'Émeraude lumineuse et indigo profond.',
    cost: 175,
    previewColors: ['#0d9488', '#4338ca', '#ecfeff'],
  },
  {
    id: 'miel-soleil',
    label: 'Miel & Soleil',
    description: 'Ambre chaud, miel doré et lumière douce.',
    cost: 210,
    previewColors: ['#d97706', '#f59e0b', '#fffbeb'],
  },
];

export const SPECIES_CATALOG: SpeciesItem[] = [
  {
    id: 'red-panda',
    label: 'Panda roux',
    defaultName: DEFAULT_MASCOT_NAMES['red-panda'],
    description: 'Malicieux, doux et toujours prêt pour une série de calculs.',
    unlockLabel: 'Compagnon de départ',
  },
  {
    id: 'kitten',
    label: 'Chaton curieux',
    defaultName: DEFAULT_MASCOT_NAMES.kitten,
    description: 'Un petit chat joueur qui adore les défis quotidiens.',
    unlockLabel: 'Régularité : terminer 3 Quêtes du jour',
  },
  {
    id: 'giant-panda',
    label: 'Panda géant',
    defaultName: DEFAULT_MASCOT_NAMES['giant-panda'],
    description: 'Calme et gourmand, gardien de l’Atoll des Bambous.',
    unlockLabel: 'Allumer le Phare 1 — Atoll des Bambous',
  },
  {
    id: 'arctic-fox',
    label: 'Renard polaire',
    defaultName: DEFAULT_MASCOT_NAMES['arctic-fox'],
    description: 'Vif et observateur, gardien du Fjord des Glaces.',
    unlockLabel: 'Allumer le Phare 2N — Fjord des Glaces',
  },
  {
    id: 'wolf',
    label: 'Loup des étoiles',
    defaultName: DEFAULT_MASCOT_NAMES.wolf,
    description: 'Fidèle éclaireur, gardien du Cap de la Boussole.',
    unlockLabel: 'Allumer le Phare 2S — Cap de la Boussole',
  },
  {
    id: 'raccoon',
    label: 'Raton laveur codeur',
    defaultName: DEFAULT_MASCOT_NAMES.raccoon,
    description: 'Astucieux stratège des pourcentages et du hasard.',
    unlockLabel: 'Allumer le Phare 3N — Port des Marchands',
  },
  {
    id: 'owl',
    label: 'Hibou savant',
    defaultName: DEFAULT_MASCOT_NAMES.owl,
    description: 'Sage architecte des figures, aires et volumes.',
    unlockLabel: 'Allumer le Phare 3S — Cité des Bâtisseurs',
  },
  {
    id: 'dragon',
    label: 'Petit dragon céleste',
    defaultName: DEFAULT_MASCOT_NAMES.dragon,
    description: 'Gardien légendaire réveillé par la lumière des 6 Phares.',
    unlockLabel: 'Victoire : allumer les 6 Phares de l’Archipel',
  },
];

export const BADGE_CATALOG: BadgeItem[] = [
  // Famille 1 — Séries & Précision
  {
    id: 'first-step',
    title: 'Premier pas',
    description: 'Réussir un tout premier exercice.',
    emoji: '🌱',
    tier: 'bronze',
    family: 'streaks',
  },
  {
    id: 'streak-3',
    title: 'Bel élan',
    description: 'Réussir 3 exercices d’affilée.',
    emoji: '✨',
    tier: 'bronze',
    family: 'streaks',
  },
  {
    id: 'streak-5',
    title: 'Série dorée',
    description: 'Réussir 5 exercices d’affilée.',
    emoji: '🔥',
    tier: 'bronze',
    family: 'streaks',
  },
  {
    id: 'streak-10',
    title: 'Inarrêtable',
    description: 'Atteindre une série de 10 bonnes réponses.',
    emoji: '🚀',
    tier: 'silver',
    family: 'streaks',
  },
  {
    id: 'streak-20',
    title: 'Fusée mathématique',
    description: 'Atteindre une série de 20 bonnes réponses.',
    emoji: '☄️',
    tier: 'gold',
    family: 'streaks',
  },
  {
    id: 'perfect-session',
    title: 'Sans faute !',
    description: 'Terminer une série d’au moins 5 questions à 100 %.',
    emoji: '🏆',
    tier: 'bronze',
    family: 'streaks',
  },
  {
    id: 'perfect-5',
    title: 'Régularité d’acier',
    description: 'Terminer 5 séries d’au moins 5 questions à 100 %.',
    emoji: '🛡️',
    tier: 'silver',
    family: 'streaks',
  },
  {
    id: 'perfect-15',
    title: 'Perfectionniste',
    description: 'Terminer 15 séries d’au moins 5 questions à 100 %.',
    emoji: '💎',
    tier: 'gold',
    family: 'streaks',
  },
  {
    id: 'retry-hero',
    title: 'Persévérante',
    description: 'Corriger toutes ses erreurs lors d’une révision.',
    emoji: '💪',
    tier: 'bronze',
    family: 'streaks',
  },
  {
    id: 'retry-5',
    title: 'Jamais lâcher',
    description: 'Corriger toutes ses erreurs lors de 5 révisions.',
    emoji: '🦾',
    tier: 'silver',
    family: 'streaks',
  },

  // Famille 2 — Exploration du programme Collège
  {
    id: 'explorer-3',
    title: 'Exploratrice',
    description: 'S’entraîner dans 3 chapitres différents.',
    emoji: '🧭',
    tier: 'bronze',
    family: 'exploration',
  },
  {
    id: 'explorer-7',
    title: 'Grande voyageuse',
    description: 'S’entraîner dans 7 chapitres différents.',
    emoji: '🗺️',
    tier: 'silver',
    family: 'exploration',
  },
  {
    id: 'explorer-all',
    title: 'Tour complet Collège',
    description: 'S’entraîner dans les 14 chapitres du programme.',
    emoji: '🌍',
    tier: 'gold',
    family: 'exploration',
  },
  {
    id: 'lighthouse-1',
    title: 'Gardienne du Phare',
    description: 'Allumer un premier Phare d’île (≥ 8/10 au Défi du Phare).',
    emoji: '🔦',
    tier: 'bronze',
    family: 'exploration',
  },
  {
    id: 'lighthouse-all',
    title: 'Maîtresse de l’Archipel',
    description: 'Allumer les 6 Phares de l’Archipel MathQuest.',
    emoji: '🏝️',
    tier: 'gold',
    family: 'exploration',
  },

  // Famille 3 — Maîtrise, Étoiles & Niveau 3
  {
    id: 'master-level',
    title: 'Premier niveau maîtrisé',
    description: 'Valider un niveau (⭐ en N1, ou ⭐⭐ en N2 / N3).',
    emoji: '🎓',
    tier: 'bronze',
    family: 'mastery',
  },
  {
    id: 'master-5',
    title: '5 niveaux maîtrisés',
    description: 'Valider 5 niveaux différents (⭐ en N1, ⭐⭐ en N2 / N3).',
    emoji: '📘',
    tier: 'silver',
    family: 'mastery',
  },
  {
    id: 'master-15',
    title: '15 niveaux maîtrisés',
    description: 'Valider 15 niveaux différents (⭐ en N1, ⭐⭐ en N2 / N3).',
    emoji: '🏛️',
    tier: 'gold',
    family: 'mastery',
  },
  {
    id: 'master-chapter',
    title: 'Chapitre 100 %',
    description: 'Valider les 3 niveaux (N1 ⭐ + N2 ⭐⭐ + N3 ⭐⭐) d’un chapitre.',
    emoji: '🎖️',
    tier: 'gold',
    family: 'mastery',
  },
  {
    id: 'stars-20',
    title: 'Chasseuse d’étoiles',
    description: 'Cumuler 15 étoiles sur le programme.',
    emoji: '⭐',
    tier: 'bronze',
    family: 'mastery',
  },
  {
    id: 'stars-60',
    title: 'Constellations Collège',
    description: 'Cumuler 45 étoiles sur le programme.',
    emoji: '🌟',
    tier: 'silver',
    family: 'mastery',
  },
  {
    id: 'stars-100',
    title: 'Ciel d’étoiles',
    description: 'Cumuler 70 étoiles sur 84.',
    emoji: '🌠',
    tier: 'gold',
    family: 'mastery',
  },
  {
    id: 'level3-win',
    title: 'Reine du défi',
    description: 'Réussir 5 exercices de Niveau 3.',
    emoji: '👑',
    tier: 'bronze',
    family: 'mastery',
  },
  {
    id: 'level3-25',
    title: 'Experte Niveau 3',
    description: 'Réussir 25 exercices de Niveau 3.',
    emoji: '⚔️',
    tier: 'silver',
    family: 'mastery',
  },
  {
    id: 'level3-75',
    title: 'Légende Niveau 3',
    description: 'Réussir 75 exercices de Niveau 3.',
    emoji: '🏅',
    tier: 'gold',
    family: 'mastery',
  },

  // Famille 4 — Spécialistes par domaine & Volume
  {
    id: 'domain-calcul',
    title: 'As des Calculs',
    description: 'Valider 3 chapitres de Nombres & Calculs.',
    emoji: '🔢',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'domain-prop',
    title: 'Pro des Proportions',
    description: 'Valider 1 chapitre de Proportionnalité & Fonctions.',
    emoji: '⚖️',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'domain-data',
    title: 'Maîtresse Données & Hasard',
    description: 'Valider le chapitre Statistiques & Probabilités.',
    emoji: '📊',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'domain-geo',
    title: 'Architecte Géométrie',
    description: 'Valider 3 chapitres d’Espace & Géométrie.',
    emoji: '📐',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'domain-code',
    title: 'Génie du Code',
    description: 'Valider le chapitre Pensée informatique.',
    emoji: '🤖',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'fifty-correct',
    title: '50 réussites',
    description: 'Cumuler 50 bonnes réponses au total.',
    emoji: '🎯',
    tier: 'bronze',
    family: 'domains',
  },
  {
    id: 'correct-150',
    title: '150 réussites',
    description: 'Cumuler 150 bonnes réponses au total.',
    emoji: '🏹',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'correct-350',
    title: '350 réussites',
    description: 'Cumuler 350 bonnes réponses au total.',
    emoji: '🎇',
    tier: 'gold',
    family: 'domains',
  },
  {
    id: 'sessions-10',
    title: 'Belle régularité',
    description: 'Terminer 10 sessions d’entraînement.',
    emoji: '📅',
    tier: 'bronze',
    family: 'domains',
  },
  {
    id: 'sessions-30',
    title: 'Grande assiduité',
    description: 'Terminer 30 sessions d’entraînement.',
    emoji: '🗓️',
    tier: 'silver',
    family: 'domains',
  },
  {
    id: 'collector-6',
    title: 'Collectionneuse',
    description: 'Débloquer 6 récompenses (accessoires ou thèmes).',
    emoji: '🛍️',
    tier: 'silver',
    family: 'domains',
  },
];

const BADGE_BY_ID = new Map<BadgeId, BadgeItem>(BADGE_CATALOG.map((b) => [b.id, b]));

export function getBadgeById(id: BadgeId | string | null | undefined): BadgeItem | undefined {
  if (!id) return undefined;
  return BADGE_BY_ID.get(id as BadgeId);
}

export interface AttemptRewardOptions {
  hintUsed?: boolean;
  hintLevel?: number;
}

export function computeAttemptReward(
  difficulty: Difficulty,
  isCorrect: boolean,
  nextGlobalStreak: number,
  options?: AttemptRewardOptions,
): { xpDelta: number; bambooDelta: number } {
  if (!isCorrect) {
    return { xpDelta: 2, bambooDelta: 0 };
  }
  const baseXp = difficulty === 1 ? 10 : difficulty === 2 ? 15 : 20;
  const streakBonus = nextGlobalStreak >= 5 ? 10 : nextGlobalStreak >= 3 ? 5 : 0;
  const rawXp = baseXp + streakBonus;

  let xpDelta = rawXp;
  if (options?.hintUsed) {
    const level = options.hintLevel ?? 1;
    const factor = level >= 2 ? 0.6 : 0.75;
    xpDelta = Math.max(4, Math.round(rawXp * factor));
  }

  // Barème bambous calibré sur le programme Collège :
  // N1 -> 1, N2 -> 1 (+1 bonus tous les 5 d'affilée), N3 -> 2
  const bambooDelta =
    difficulty === 3
      ? 2
      : difficulty === 2 && nextGlobalStreak > 0 && nextGlobalStreak % 5 === 0
        ? 2
        : 1;

  return {
    xpDelta,
    bambooDelta,
  };
}

function countMasteredLevels(state: AppState): number {
  let count = 0;
  for (const mod of ACTIVE_MODULES) {
    for (const lvl of [1, 2, 3] as Difficulty[]) {
      const targetStars = lvl === 1 ? 1 : 2;
      if (getLevelMastery(state, mod.id, lvl).stars >= targetStars) {
        count += 1;
      }
    }
  }
  return count;
}

function countMasteredChapters(state: AppState): number {
  let count = 0;
  for (const mod of ACTIVE_MODULES) {
    if (isModuleMastered(state, mod.id)) {
      count += 1;
    }
  }
  return count;
}

function countValidatedInDomain(state: AppState, domain: CurriculumDomainId): number {
  let count = 0;
  for (const mod of ACTIVE_MODULES) {
    if ((mod.domain ?? 'nombres-calculs') === domain && isModuleValidated(state, mod.id)) {
      count += 1;
    }
  }
  return count;
}

function countPurchasedRewards(state: AppState): number {
  const accessories = state.progression.unlockedAccessories.filter((a) => a !== 'none').length;
  const palettes = state.progression.unlockedPalettes.filter((p) => p !== 'peche-panda').length;
  return accessories + palettes;
}

export interface BadgeProgressInfo {
  current: number;
  target: number;
  percent: number;
  unlocked: boolean;
}

export function getBadgeProgress(state: AppState, badgeId: BadgeId): BadgeProgressInfo {
  const unlocked = Boolean(state.progression.unlockedBadges[badgeId]);

  const rawMetric = ((): { current: number; target: number } => {
    switch (badgeId) {
      case 'first-step':
        return { current: state.stats.totalCorrect, target: 1 };
      case 'streak-3':
        return { current: state.stats.bestStreak, target: 3 };
      case 'streak-5':
        return { current: state.stats.bestStreak, target: 5 };
      case 'streak-10':
        return { current: state.stats.bestStreak, target: 10 };
      case 'streak-20':
        return { current: state.stats.bestStreak, target: 20 };
      case 'perfect-session':
        return { current: state.progression.perfectSessions, target: 1 };
      case 'perfect-5':
        return { current: state.progression.perfectSessions, target: 5 };
      case 'perfect-15':
        return { current: state.progression.perfectSessions, target: 15 };
      case 'retry-hero':
        return { current: state.progression.retryPerfectSessions, target: 1 };
      case 'retry-5':
        return { current: state.progression.retryPerfectSessions, target: 5 };
      case 'explorer-3':
        return { current: state.progression.modulesTried.length, target: 3 };
      case 'explorer-7':
        return { current: state.progression.modulesTried.length, target: 7 };
      case 'explorer-all':
        return { current: state.progression.modulesTried.length, target: ACTIVE_MODULES.length };
      case 'master-level':
        return { current: countMasteredLevels(state), target: 1 };
      case 'master-5':
        return { current: countMasteredLevels(state), target: 5 };
      case 'master-15':
        return { current: countMasteredLevels(state), target: 15 };
      case 'master-chapter':
        return { current: countMasteredChapters(state), target: 1 };
      case 'stars-20':
        return { current: getTotalStars(state).earned, target: 15 };
      case 'stars-60':
        return { current: getTotalStars(state).earned, target: 45 };
      case 'stars-100':
        return { current: getTotalStars(state).earned, target: 70 };
      case 'level3-win':
        return { current: state.progression.level3CorrectCount, target: 5 };
      case 'level3-25':
        return { current: state.progression.level3CorrectCount, target: 25 };
      case 'level3-75':
        return { current: state.progression.level3CorrectCount, target: 75 };
      case 'domain-calcul':
        return { current: countValidatedInDomain(state, 'nombres-calculs'), target: 3 };
      case 'domain-prop':
        return {
          current: countValidatedInDomain(state, 'proportionnalite-fonctions'),
          target: 1,
        };
      case 'domain-data':
        return { current: countValidatedInDomain(state, 'donnees-probas'), target: 1 };
      case 'domain-geo':
        return { current: countValidatedInDomain(state, 'espace-geometrie'), target: 3 };
      case 'domain-code':
        return { current: countValidatedInDomain(state, 'pensee-informatique'), target: 1 };
      case 'fifty-correct':
        return { current: state.stats.totalCorrect, target: 50 };
      case 'correct-150':
        return { current: state.stats.totalCorrect, target: 150 };
      case 'correct-350':
        return { current: state.stats.totalCorrect, target: 350 };
      case 'sessions-10':
        return { current: state.progression.sessionsCompleted, target: 10 };
      case 'sessions-30':
        return { current: state.progression.sessionsCompleted, target: 30 };
      case 'collector-6':
        return { current: countPurchasedRewards(state), target: 6 };
      case 'lighthouse-1':
        return { current: state.adventure.litLighthouses.length, target: 1 };
      case 'lighthouse-all':
        return { current: state.adventure.litLighthouses.length, target: 6 };
    }
  })();

  const capped = unlocked ? rawMetric.target : Math.min(rawMetric.current, rawMetric.target);
  const percent =
    rawMetric.target > 0 ? Math.min(100, Math.round((capped / rawMetric.target) * 100)) : 100;

  return {
    current: capped,
    target: rawMetric.target,
    percent,
    unlocked,
  };
}

export function evaluateNewBadges(state: AppState): BadgeId[] {
  const unlocked = state.progression.unlockedBadges;
  const candidates: BadgeId[] = [];

  for (const badge of BADGE_CATALOG) {
    if (unlocked[badge.id]) continue;
    const progress = getBadgeProgress(state, badge.id);
    if (progress.current >= progress.target) {
      candidates.push(badge.id);
    }
  }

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
  let badgeBambooBonus = 0;

  for (const id of newBadges) {
    nextUnlocked[id] = nowIso;
    const item = BADGE_BY_ID.get(id);
    const tier: BadgeTier = item?.tier ?? 'bronze';
    badgeBambooBonus += BADGE_TIER_BAMBOOS[tier];
  }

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

export function evaluateNewSpecies(state: AppState): MascotSpeciesId[] {
  const eligible = computeEligibleSpecies(state);
  const current = new Set(state.progression.unlockedSpecies);
  return eligible.filter((sp) => !current.has(sp));
}

function grantSpecies(
  state: AppState,
  newSpecies: MascotSpeciesId[],
): AppState {
  if (newSpecies.length === 0) return state;
  const merged = Array.from(
    new Set([...state.progression.unlockedSpecies, ...newSpecies]),
  );
  return {
    ...state,
    progression: {
      ...state.progression,
      unlockedSpecies: merged,
    },
  };
}

export interface SpeciesProgressInfo {
  unlocked: boolean;
  percent: number;
  hint: string;
}

const SPECIES_LIGHTHOUSE_ISLAND: Partial<Record<MascotSpeciesId, IslandId>> = {
  'giant-panda': 'island-1',
  'arctic-fox': 'island-2n',
  wolf: 'island-2s',
  raccoon: 'island-3n',
  owl: 'island-3s',
};

export function getSpeciesProgress(
  state: AppState,
  speciesId: MascotSpeciesId,
): SpeciesProgressInfo {
  const unlocked = state.progression.unlockedSpecies.includes(speciesId);
  if (unlocked) {
    return { unlocked: true, percent: 100, hint: 'Compagnon débloqué !' };
  }

  if (speciesId === 'red-panda') {
    return { unlocked: true, percent: 100, hint: 'Compagnon de départ' };
  }

  if (speciesId === 'kitten') {
    const dailyTotal = state.dailyQuest?.totalCompleted ?? 0;
    const percent = Math.min(99, Math.round((dailyTotal / 3) * 100));
    return {
      unlocked: false,
      percent,
      hint: `Quêtes du jour : ${dailyTotal}/3 terminées`,
    };
  }

  if (speciesId === 'dragon') {
    const litCount = state.adventure.litLighthouses.length;
    const percent = Math.min(99, Math.round((litCount / ISLANDS_CATALOG.length) * 100));
    return {
      unlocked: false,
      percent,
      hint: `Phares allumés : ${litCount}/${ISLANDS_CATALOG.length}`,
    };
  }

  const lighthouseIslandId = SPECIES_LIGHTHOUSE_ISLAND[speciesId];
  if (lighthouseIslandId) {
    const st = getIslandStatus(state, lighthouseIslandId);
    if (!st.isAccessible) {
      return {
        unlocked: false,
        percent: 0,
        hint: st.missingReasons[0] ?? `Débloque ${st.island.name}`,
      };
    }
    if (st.lighthouseUnlocked) {
      return {
        unlocked: false,
        percent: 85,
        hint: `Défi du Phare prêt sur ${st.island.shortName} !`,
      };
    }
    const percent = Math.min(
      80,
      Math.round((st.chaptersReadyForLighthouse / st.island.moduleIds.length) * 80),
    );
    return {
      unlocked: false,
      percent,
      hint: `Phare ${st.island.shortName} : ${st.chaptersReadyForLighthouse}/${st.island.moduleIds.length} chap. au Niv. 2 (⭐⭐)`,
    };
  }

  return { unlocked: false, percent: 0, hint: 'Conditions en cours' };
}

export function applyAttemptWithRewards(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
  isCorrect: boolean,
  options?: RecordAttemptOptions & AttemptRewardOptions,
): {
  state: AppState;
  xpDelta: number;
  bambooDelta: number;
  newBadges: BadgeId[];
  starGain: StarGainEvent | null;
  newSpecies: MascotSpeciesId[];
} {
  const prevStars = getLevelMastery(state, moduleId, difficulty).stars;
  const afterStats = recordAttempt(state, moduleId, difficulty, isCorrect, options);
  const nextStars = getLevelMastery(afterStats, moduleId, difficulty).stars;

  let starXpBonus = 0;
  let starBambooBonus = 0;
  let starGain: StarGainEvent | null = null;

  if (nextStars > prevStars) {
    for (let s = prevStars + 1; s <= nextStars; s += 1) {
      const reward = getStarReward(difficulty, s as 1 | 2 | 3);
      starXpBonus += reward.xp;
      starBambooBonus += reward.bamboos;
    }
    starGain = {
      moduleId,
      difficulty,
      previousStars: prevStars,
      newStars: nextStars,
      xpBonus: starXpBonus,
      bambooBonus: starBambooBonus,
    };
  }

  const { xpDelta, bambooDelta } = computeAttemptReward(
    difficulty,
    isCorrect,
    afterStats.stats.currentStreak,
    {
      hintUsed: options?.hintUsed,
      hintLevel: options?.hintLevel,
    },
  );

  const triedSet = new Set(afterStats.progression.modulesTried);
  triedSet.add(moduleId);

  const updatedState: AppState = {
    ...afterStats,
    progression: {
      ...afterStats.progression,
      xp: afterStats.progression.xp + xpDelta + starXpBonus,
      bamboos: afterStats.progression.bamboos + bambooDelta + starBambooBonus,
      level3CorrectCount:
        afterStats.progression.level3CorrectCount + (isCorrect && difficulty === 3 ? 1 : 0),
      modulesTried: Array.from(triedSet),
    },
  };

  const newBadges = evaluateNewBadges(updatedState);
  const { state: badgedState, badgeBambooBonus } = grantBadges(updatedState, newBadges);
  const newSpecies = evaluateNewSpecies(badgedState);
  const finalState = grantSpecies(badgedState, newSpecies);

  return {
    state: finalState,
    xpDelta: xpDelta + starXpBonus,
    bambooDelta: bambooDelta + starBambooBonus + badgeBambooBonus,
    newBadges,
    starGain,
    newSpecies,
  };
}

export function applySessionCompletionRewards(
  state: AppState,
  summary: SessionSummary,
  isRetrySession: boolean,
  options?: { lighthouseIslandId?: IslandId; dailyQuestLength?: 5 | 10 },
): {
  state: AppState;
  xpBonus: number;
  bambooBonus: number;
  newBadges: BadgeId[];
  newSpecies: MascotSpeciesId[];
  lighthouseOutcome?: LighthouseOutcome;
  dailyQuestOutcome?: DailyQuestOutcome;
} {
  const total = summary.attempts.length;
  const correctCount = summary.attempts.filter((a) => a.result.isCorrect).length;
  const isPerfect = total > 0 && correctCount === total;

  let xpBonus = 0;
  let bambooBonus = 0;

  if (isRetrySession) {
    if (isPerfect && total > 0) {
      xpBonus += 15;
      bambooBonus += 2;
    }
  } else if (total >= 5) {
    xpBonus += 15;
    bambooBonus += 2;
    if (isPerfect) {
      xpBonus += 25;
      bambooBonus += 3;
    }
  }

  let updatedState: AppState = {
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

  let lighthouseOutcome: LighthouseOutcome | undefined;
  if (options?.lighthouseIslandId) {
    const lhRes = applyLighthouseOutcome(
      updatedState,
      options.lighthouseIslandId,
      summary.attempts,
    );
    updatedState = lhRes.state;
    lighthouseOutcome = lhRes.outcome;
    xpBonus += lhRes.outcome.xpBonus;
    bambooBonus += lhRes.outcome.bamboosBonus;
  }

  let dailyQuestOutcome: DailyQuestOutcome | undefined;
  if (options?.dailyQuestLength) {
    const dqRes = applyDailyQuestCompletion(
      updatedState,
      summary.attempts,
      options.dailyQuestLength,
    );
    updatedState = dqRes.state;
    dailyQuestOutcome = dqRes.outcome;
    xpBonus += dqRes.outcome.xpBonus;
    bambooBonus += dqRes.outcome.bamboosBonus;
  }

  const newBadges = evaluateNewBadges(updatedState);
  const { state: badgedState, badgeBambooBonus } = grantBadges(updatedState, newBadges);
  const newSpecies = evaluateNewSpecies(badgedState);
  const finalState = grantSpecies(badgedState, newSpecies);

  return {
    state: finalState,
    xpBonus,
    bambooBonus: bambooBonus + badgeBambooBonus,
    newBadges,
    newSpecies,
    ...(lighthouseOutcome ? { lighthouseOutcome } : {}),
    ...(dailyQuestOutcome ? { dailyQuestOutcome } : {}),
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

  const purchasedState: AppState = {
    ...state,
    progression: {
      ...state.progression,
      bamboos: state.progression.bamboos - item.cost,
      unlockedAccessories: [...state.progression.unlockedAccessories, accessoryId],
      equippedAccessory: accessoryId,
    },
  };

  const newBadges = evaluateNewBadges(purchasedState);
  return grantBadges(purchasedState, newBadges).state;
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

  const purchasedState: AppState = {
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

  const newBadges = evaluateNewBadges(purchasedState);
  return grantBadges(purchasedState, newBadges).state;
}

export function selectMascotSpecies(
  state: AppState,
  speciesId: MascotSpeciesId,
): AppState {
  if (!state.progression.unlockedSpecies.includes(speciesId)) {
    return state;
  }
  const nextDraft: AppState = {
    ...state,
    progression: {
      ...state.progression,
      equippedSpecies: speciesId,
    },
  };
  return {
    ...nextDraft,
    profile: {
      ...nextDraft.profile,
      mascotName: getActiveMascotName(nextDraft),
    },
  };
}

export function renameMascotSpecies(
  state: AppState,
  speciesId: MascotSpeciesId,
  newName: string,
): AppState {
  const cleanName = newName.trim().slice(0, 24) || DEFAULT_MASCOT_NAMES[speciesId];
  const nextDraft: AppState = {
    ...state,
    progression: {
      ...state.progression,
      mascotNames: {
        ...state.progression.mascotNames,
        [speciesId]: cleanName,
      },
    },
  };
  return {
    ...nextDraft,
    profile: {
      ...nextDraft.profile,
      mascotName: getActiveMascotName(nextDraft),
    },
  };
}

export function setFeaturedBadge(state: AppState, badgeId: BadgeId | null): AppState {
  if (badgeId === null) {
    return {
      ...state,
      profile: {
        ...state.profile,
        featuredBadgeId: null,
      },
    };
  }
  if (typeof state.progression.unlockedBadges[badgeId] !== 'string') {
    return state;
  }
  return {
    ...state,
    profile: {
      ...state.profile,
      featuredBadgeId: badgeId,
    },
  };
}
