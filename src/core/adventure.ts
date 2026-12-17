import { generateUniqueExerciseForModule } from './exerciseSession';
import { getModuleById } from './registry';
import {
  getIslandStars,
  getLevelMastery,
  getModuleStars,
  getTotalStars,
} from './storage';
import type {
  AppState,
  ChestOpenedEvent,
  Difficulty,
  Exercise,
  IslandId,
  IslandRoute,
  LighthouseOutcome,
  MascotSpeciesId,
  SessionAttempt,
} from './types';
import { ISLAND_MODULE_GROUPS } from './xpCurve';

export const LIGHTHOUSE_QUESTION_COUNT = 10;
export const LIGHTHOUSE_PASS_SCORE = 8;
export const LIGHTHOUSE_BAMBOO_BONUS = 10;
export const LIGHTHOUSE_XP_BONUS = 40;

export interface IslandDefinition {
  id: IslandId;
  code: string;
  name: string;
  shortName: string;
  mathSubtitle: string;
  route: IslandRoute;
  routeLabel: string;
  description: string;
  moduleIds: readonly string[];
  maxStars: number;
  chestThreshold: number;
  chestBamboos: number;
  mascotSpeciesId: MascotSpeciesId;
  bonusSpeciesNote?: string;
  unlockConditionLabel: string;
  landscapePos: { x: number; y: number };
  portraitPos: { x: number; y: number };
}

export const ISLANDS_CATALOG: readonly IslandDefinition[] = [
  {
    id: 'island-1',
    code: '1',
    name: 'Atoll des Bambous',
    shortName: 'Bambous',
    mathSubtitle: 'Bases du calcul',
    route: 'start',
    routeLabel: 'Départ',
    description: 'Les bases du calcul, priorités opératoires et réflexes malins.',
    moduleIds: ISLAND_MODULE_GROUPS.island1,
    maxStars: 27,
    chestThreshold: 21,
    chestBamboos: 20,
    mascotSpeciesId: 'red-panda',
    bonusSpeciesNote: 'Chaton (Niv. XP 3)',
    unlockConditionLabel: 'Ouverte dès le départ',
    landscapePos: { x: 110, y: 185 },
    portraitPos: { x: 190, y: 68 },
  },
  {
    id: 'island-2n',
    code: '2N',
    name: 'Fjord des Glaces',
    shortName: 'Fjord Glaces',
    mathSubtitle: 'Relatifs & Fractions',
    route: 'north',
    routeLabel: 'Voie Nord • Calcul',
    description: 'Explorer les nombres négatifs et maîtriser les fractions.',
    moduleIds: ISLAND_MODULE_GROUPS.island2n,
    maxStars: 18,
    chestThreshold: 14,
    chestBamboos: 15,
    mascotSpeciesId: 'giant-panda',
    unlockConditionLabel: '8 ⭐ sur l’Atoll des Bambous',
    landscapePos: { x: 305, y: 92 },
    portraitPos: { x: 96, y: 205 },
  },
  {
    id: 'island-2s',
    code: '2S',
    name: 'Cap de la Boussole',
    shortName: 'Cap Boussole',
    mathSubtitle: 'Repérage & Angles',
    route: 'south',
    routeLabel: 'Voie Sud • Géométrie',
    description: 'Repérage, symétrie centrale, angles et parallélisme.',
    moduleIds: ISLAND_MODULE_GROUPS.island2s,
    maxStars: 18,
    chestThreshold: 14,
    chestBamboos: 15,
    mascotSpeciesId: 'wolf',
    unlockConditionLabel: '8 ⭐ sur l’Atoll des Bambous',
    landscapePos: { x: 305, y: 278 },
    portraitPos: { x: 284, y: 205 },
  },
  {
    id: 'island-3n',
    code: '3N',
    name: 'Port des Marchands',
    shortName: 'Port Marchands',
    mathSubtitle: 'Pourcentages & Probas',
    route: 'north',
    routeLabel: 'Voie Nord • Données',
    description: 'Proportionnalité, pourcentages, statistiques et probabilités.',
    moduleIds: ISLAND_MODULE_GROUPS.island3n,
    maxStars: 18,
    chestThreshold: 14,
    chestBamboos: 15,
    mascotSpeciesId: 'arctic-fox',
    unlockConditionLabel: '20 ⭐ au total et ≥ 6 ⭐ sur le Fjord des Glaces',
    landscapePos: { x: 510, y: 92 },
    portraitPos: { x: 96, y: 355 },
  },
  {
    id: 'island-3s',
    code: '3S',
    name: 'Cité des Bâtisseurs',
    shortName: 'Bâtisseurs',
    mathSubtitle: 'Figures & Volumes',
    route: 'south',
    routeLabel: 'Voie Sud • Espace',
    description: 'Triangles, parallélogrammes, solides et volumes.',
    moduleIds: ISLAND_MODULE_GROUPS.island3s,
    maxStars: 18,
    chestThreshold: 14,
    chestBamboos: 15,
    mascotSpeciesId: 'owl',
    unlockConditionLabel: '20 ⭐ au total et ≥ 6 ⭐ sur le Cap de la Boussole',
    landscapePos: { x: 510, y: 278 },
    portraitPos: { x: 284, y: 355 },
  },
  {
    id: 'island-6',
    code: '6',
    name: 'Citadelle des Étoiles',
    shortName: 'Citadelle',
    mathSubtitle: 'Algèbre, Fonctions & Code',
    route: 'final',
    routeLabel: 'Citadelle Finale',
    description: 'Calcul littéral, premières fonctions et pensée informatique.',
    moduleIds: ISLAND_MODULE_GROUPS.island6,
    maxStars: 27,
    chestThreshold: 21,
    chestBamboos: 30,
    mascotSpeciesId: 'raccoon',
    bonusSpeciesNote: 'Petit Dragon (Niv. 15 ou 65 ⭐)',
    unlockConditionLabel: '45 ⭐ au total, ≥ 12 ⭐ Voie Nord et ≥ 12 ⭐ Voie Sud',
    landscapePos: { x: 695, y: 185 },
    portraitPos: { x: 190, y: 492 },
  },
];

const ISLAND_BY_ID = new Map<IslandId, IslandDefinition>(
  ISLANDS_CATALOG.map((isl) => [isl.id, isl]),
);

export function getIslandById(islandId: IslandId): IslandDefinition {
  return ISLAND_BY_ID.get(islandId) ?? ISLANDS_CATALOG[0]!;
}

export function getIslandForModule(moduleId: string): IslandDefinition | undefined {
  return ISLANDS_CATALOG.find((isl) => isl.moduleIds.includes(moduleId));
}

export interface IslandStatus {
  island: IslandDefinition;
  starsEarned: number;
  maxStars: number;
  naturallyUnlocked: boolean;
  overrideUnlocked: boolean;
  freeAccessUnlocked: boolean;
  isAccessible: boolean;
  isRevisionAccess: boolean;
  missingReasons: string[];
  chaptersWithAtLeastOneStar: number;
  lighthouseLit: boolean;
  lighthouseUnlocked: boolean;
  chestOpened: boolean;
  chestEligible: boolean;
}

export function getIslandStatus(state: AppState, islandId: IslandId): IslandStatus {
  const island = getIslandById(islandId);
  const starsEarned = getIslandStars(state, island.moduleIds);
  const totalStars = getTotalStars(state).earned;

  const island1Stars = getIslandStars(state, ISLAND_MODULE_GROUPS.island1);
  const island2nStars = getIslandStars(state, ISLAND_MODULE_GROUPS.island2n);
  const island2sStars = getIslandStars(state, ISLAND_MODULE_GROUPS.island2s);
  const island3nStars = getIslandStars(state, ISLAND_MODULE_GROUPS.island3n);
  const island3sStars = getIslandStars(state, ISLAND_MODULE_GROUPS.island3s);

  const missingReasons: string[] = [];
  let naturallyUnlocked = true;

  switch (island.id) {
    case 'island-1':
      naturallyUnlocked = true;
      break;
    case 'island-2n':
    case 'island-2s':
      if (island1Stars < 8) {
        naturallyUnlocked = false;
        const rem = 8 - island1Stars;
        missingReasons.push(
          `Encore ${rem} ⭐ sur l’Atoll des Bambous (${island1Stars}/8 ⭐)`,
        );
      }
      break;
    case 'island-3n':
      if (totalStars < 20) {
        naturallyUnlocked = false;
        missingReasons.push(`Encore ${20 - totalStars} ⭐ au total (${totalStars}/20 ⭐)`);
      }
      if (island2nStars < 6) {
        naturallyUnlocked = false;
        missingReasons.push(
          `Encore ${6 - island2nStars} ⭐ sur le Fjord des Glaces (${island2nStars}/6 ⭐)`,
        );
      }
      break;
    case 'island-3s':
      if (totalStars < 20) {
        naturallyUnlocked = false;
        missingReasons.push(`Encore ${20 - totalStars} ⭐ au total (${totalStars}/20 ⭐)`);
      }
      if (island2sStars < 6) {
        naturallyUnlocked = false;
        missingReasons.push(
          `Encore ${6 - island2sStars} ⭐ sur le Cap de la Boussole (${island2sStars}/6 ⭐)`,
        );
      }
      break;
    case 'island-6': {
      const northStars = island2nStars + island3nStars;
      const southStars = island2sStars + island3sStars;
      if (totalStars < 45) {
        naturallyUnlocked = false;
        missingReasons.push(`Encore ${45 - totalStars} ⭐ au total (${totalStars}/45 ⭐)`);
      }
      if (northStars < 12) {
        naturallyUnlocked = false;
        missingReasons.push(
          `Encore ${12 - northStars} ⭐ en Voie Nord (${northStars}/12 ⭐)`,
        );
      }
      if (southStars < 12) {
        naturallyUnlocked = false;
        missingReasons.push(
          `Encore ${12 - southStars} ⭐ en Voie Sud (${southStars}/12 ⭐)`,
        );
      }
      break;
    }
  }

  const overrideUnlocked = state.adventure.overrideUnlockedIslands.includes(island.id);
  const freeAccessUnlocked = state.adventure.freeAccessMode;
  const isAccessible = naturallyUnlocked || overrideUnlocked || freeAccessUnlocked;
  const isRevisionAccess = !naturallyUnlocked && !freeAccessUnlocked && overrideUnlocked;

  let chaptersWithAtLeastOneStar = 0;
  for (const modId of island.moduleIds) {
    if (getModuleStars(state, modId).earned >= 1) {
      chaptersWithAtLeastOneStar += 1;
    }
  }

  const lighthouseLit = state.adventure.litLighthouses.includes(island.id);
  const lighthouseUnlocked =
    isAccessible &&
    (chaptersWithAtLeastOneStar >= island.moduleIds.length || freeAccessUnlocked);

  const chestOpened = state.adventure.openedChests.includes(island.id);
  // Respecte le verrouillage parent/révision : le coffre à 75 % ne s'ouvre que si l'île est
  // naturellement débloquée par les étoiles ET que le palier de 75 % est atteint.
  const chestEligible = naturallyUnlocked && starsEarned >= island.chestThreshold;

  return {
    island,
    starsEarned,
    maxStars: island.maxStars,
    naturallyUnlocked,
    overrideUnlocked,
    freeAccessUnlocked,
    isAccessible,
    isRevisionAccess,
    missingReasons,
    chaptersWithAtLeastOneStar,
    lighthouseLit,
    lighthouseUnlocked,
    chestOpened,
    chestEligible,
  };
}

export function getAllIslandStatuses(state: AppState): IslandStatus[] {
  return ISLANDS_CATALOG.map((isl) => getIslandStatus(state, isl.id));
}

export function getActiveCompanionIsland(state: AppState): IslandId {
  const visited = state.adventure.lastVisitedIsland;
  if (visited && getIslandStatus(state, visited).isAccessible) {
    return visited;
  }

  const statuses = getAllIslandStatuses(state);
  let bestWithStars: IslandId | null = null;
  for (const st of statuses) {
    if (st.isAccessible && st.starsEarned > 0) {
      bestWithStars = st.island.id;
    }
  }
  if (bestWithStars) return bestWithStars;

  let lastAccessible: IslandId = 'island-1';
  for (const st of statuses) {
    if (st.isAccessible) {
      lastAccessible = st.island.id;
    }
  }
  return lastAccessible;
}

export function getAdventureSummary(state: AppState): {
  unlockedIslandsCount: number;
  totalIslands: number;
  litLighthousesCount: number;
  openedChestsCount: number;
  activeCompanionIslandId: IslandId;
} {
  const statuses = getAllIslandStatuses(state);
  return {
    unlockedIslandsCount: statuses.filter((s) => s.isAccessible).length,
    totalIslands: ISLANDS_CATALOG.length,
    litLighthousesCount: state.adventure.litLighthouses.length,
    openedChestsCount: state.adventure.openedChests.length,
    activeCompanionIslandId: getActiveCompanionIsland(state),
  };
}

export function isModuleAccessible(state: AppState, moduleId: string): boolean {
  if (state.adventure.freeAccessMode) return true;
  const island = getIslandForModule(moduleId);
  if (!island) return true;
  return getIslandStatus(state, island.id).isAccessible;
}

export function isLevelUnlocked(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
): { unlocked: boolean; reason?: string } {
  if (state.adventure.freeAccessMode) {
    return { unlocked: true };
  }

  const island = getIslandForModule(moduleId);
  if (island) {
    const islandStatus = getIslandStatus(state, island.id);
    if (!islandStatus.isAccessible) {
      return {
        unlocked: false,
        reason:
          islandStatus.missingReasons[0] ??
          `Débloque d’abord ${island.name} pour accéder à ce chapitre.`,
      };
    }
  }

  if (difficulty === 1) {
    return { unlocked: true };
  }

  if (difficulty === 2) {
    const l1Stars = getLevelMastery(state, moduleId, 1).stars;
    if (l1Stars >= 1) {
      return { unlocked: true };
    }
    return {
      unlocked: false,
      reason: 'Obtiens ⭐ au Niveau 1 (8 bonnes réponses, ≥ 60 %) pour débloquer le Niveau 2.',
    };
  }

  const l2Stars = getLevelMastery(state, moduleId, 2).stars;
  if (l2Stars >= 1) {
    return { unlocked: true };
  }
  return {
    unlocked: false,
    reason: 'Obtiens ⭐ au Niveau 2 (8 bonnes réponses, ≥ 60 %) pour débloquer le Niveau 3.',
  };
}

export function openEligibleChests(state: AppState): {
  state: AppState;
  chestsOpened: ChestOpenedEvent[];
  bambooBonus: number;
} {
  const statuses = getAllIslandStatuses(state);
  const newlyOpened: ChestOpenedEvent[] = [];
  let bambooBonus = 0;

  for (const st of statuses) {
    if (st.chestEligible && !st.chestOpened) {
      newlyOpened.push({
        islandId: st.island.id,
        islandName: st.island.name,
        bamboos: st.island.chestBamboos,
      });
      bambooBonus += st.island.chestBamboos;
    }
  }

  if (newlyOpened.length === 0) {
    return { state, chestsOpened: [], bambooBonus: 0 };
  }

  const nextChests = Array.from(
    new Set([
      ...state.adventure.openedChests,
      ...newlyOpened.map((c) => c.islandId),
    ]),
  );

  return {
    chestsOpened: newlyOpened,
    bambooBonus,
    state: {
      ...state,
      progression: {
        ...state.progression,
        bamboos: state.progression.bamboos + bambooBonus,
      },
      adventure: {
        ...state.adventure,
        openedChests: nextChests,
      },
    },
  };
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

export function buildLighthouseExercises(islandId: IslandId): Exercise[] {
  const island = getIslandById(islandId);
  const modules = island.moduleIds
    .map((id) => getModuleById(id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m));

  if (modules.length === 0) return [];

  const total = LIGHTHOUSE_QUESTION_COUNT;
  const baseCount = Math.floor(total / modules.length);
  const remainder = total % modules.length;

  const difficulties: Difficulty[] = shuffleArray([1, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
  const generated: Exercise[] = [];
  const seenFingerprints = new Set<string>();
  let diffCursor = 0;

  modules.forEach((mod, idx) => {
    const count = baseCount + (idx < remainder ? 1 : 0);
    const hasMixed = mod.modes.some((m) => m.id === 'mixed');
    const mode = hasMixed ? 'mixed' : mod.defaultMode;
    let lastSkillTag: string | undefined;
    for (let k = 0; k < count; k += 1) {
      const difficulty = difficulties[diffCursor % difficulties.length]!;
      diffCursor += 1;
      const nextEx = generateUniqueExerciseForModule(mod, difficulty, mode, seenFingerprints, {
        lastSkillTag,
      });
      lastSkillTag = nextEx.skillTag;
      generated.push(nextEx);
    }
  });

  return shuffleArray(generated);
}

export function applyLighthouseOutcome(
  state: AppState,
  islandId: IslandId,
  attempts: SessionAttempt[],
): { state: AppState; outcome: LighthouseOutcome } {
  const island = getIslandById(islandId);
  const totalCount = attempts.length;
  const correctCount = attempts.filter((a) => a.result.isCorrect).length;
  const passed = totalCount >= LIGHTHOUSE_QUESTION_COUNT && correctCount >= LIGHTHOUSE_PASS_SCORE;
  const alreadyLit = state.adventure.litLighthouses.includes(islandId);
  const newlyLit = passed && !alreadyLit;

  if (!newlyLit) {
    return {
      state,
      outcome: {
        islandId,
        islandName: island.name,
        passed,
        newlyLit: false,
        correctCount,
        totalCount,
        bamboosBonus: 0,
        xpBonus: 0,
      },
    };
  }

  return {
    outcome: {
      islandId,
      islandName: island.name,
      passed: true,
      newlyLit: true,
      correctCount,
      totalCount,
      bamboosBonus: LIGHTHOUSE_BAMBOO_BONUS,
      xpBonus: LIGHTHOUSE_XP_BONUS,
    },
    state: {
      ...state,
      progression: {
        ...state.progression,
        xp: state.progression.xp + LIGHTHOUSE_XP_BONUS,
        bamboos: state.progression.bamboos + LIGHTHOUSE_BAMBOO_BONUS,
      },
      adventure: {
        ...state.adventure,
        litLighthouses: [...state.adventure.litLighthouses, islandId],
      },
    },
  };
}

export function toggleIslandOverride(state: AppState, islandId: IslandId): AppState {
  if (islandId === 'island-1') return state;
  const current = new Set(state.adventure.overrideUnlockedIslands);
  if (current.has(islandId)) {
    current.delete(islandId);
  } else {
    current.add(islandId);
  }
  return {
    ...state,
    adventure: {
      ...state.adventure,
      overrideUnlockedIslands: Array.from(current),
    },
  };
}

export function setFreeAccessMode(state: AppState, enabled: boolean): AppState {
  return {
    ...state,
    adventure: {
      ...state.adventure,
      freeAccessMode: enabled,
    },
  };
}

export function setParentPin(state: AppState, pin?: string): AppState {
  const clean = pin?.trim();
  const validPin = clean && /^\d{4}$/.test(clean) ? clean : undefined;
  const nextAdventure = { ...state.adventure };
  if (validPin) {
    nextAdventure.parentPin = validPin;
  } else {
    delete nextAdventure.parentPin;
  }
  return {
    ...state,
    adventure: nextAdventure,
  };
}

export function verifyParentPin(state: AppState, candidate: string): boolean {
  if (!state.adventure.parentPin) return true;
  return state.adventure.parentPin === candidate.trim();
}

export function setLastVisitedIsland(state: AppState, islandId: IslandId): AppState {
  if (state.adventure.lastVisitedIsland === islandId) return state;
  return {
    ...state,
    adventure: {
      ...state.adventure,
      lastVisitedIsland: islandId,
    },
  };
}

export type QuestPhase =
  | 'awakening'
  | 'exploring'
  | 'halfway'
  | 'final-approach'
  | 'victory'
  | 'legend';

export interface QuestBeaconStatus {
  islandId: IslandId;
  code: string;
  shortName: string;
  name: string;
  mathSubtitle: string;
  accessible: boolean;
  lighthouseUnlocked: boolean;
  lighthouseLit: boolean;
  chestOpened: boolean;
}

export interface MainQuestProgress {
  questTitle: string;
  questPremise: string;
  phase: QuestPhase;
  litCount: number;
  totalLighthouses: number;
  openedChestsCount: number;
  totalChests: number;
  isMainVictory: boolean;
  isLegendVictory: boolean;
  victoryTitle: string | null;
  nextStepLabel: string;
  nextTargetIslandId: IslandId;
  mascotStoryLine: string;
  beacons: QuestBeaconStatus[];
}

export function getMainQuestProgress(state: AppState): MainQuestProgress {
  const statuses = getAllIslandStatuses(state);
  const beacons: QuestBeaconStatus[] = statuses.map((st) => ({
    islandId: st.island.id,
    code: st.island.code,
    shortName: st.island.shortName,
    name: st.island.name,
    mathSubtitle: st.island.mathSubtitle,
    accessible: st.isAccessible,
    lighthouseUnlocked: st.lighthouseUnlocked,
    lighthouseLit: st.lighthouseLit,
    chestOpened: st.chestOpened,
  }));

  const litCount = statuses.filter((s) => s.lighthouseLit).length;
  const openedChestsCount = statuses.filter((s) => s.chestOpened).length;
  const totalLighthouses = ISLANDS_CATALOG.length;
  const totalChests = ISLANDS_CATALOG.length;
  const isMainVictory = litCount >= totalLighthouses;
  const isLegendVictory = isMainVictory && openedChestsCount >= totalChests;

  const phase: QuestPhase = isLegendVictory
    ? 'legend'
    : isMainVictory
      ? 'victory'
      : litCount === totalLighthouses - 1
        ? 'final-approach'
        : litCount >= 3
          ? 'halfway'
          : litCount >= 1
            ? 'exploring'
            : 'awakening';

  const victoryTitle = isLegendVictory
    ? 'Légende de l’Archipel'
    : isMainVictory
      ? 'Maître des Phares'
      : null;

  let nextTargetIslandId: IslandId = 'island-1';
  let nextStepLabel = '';

  if (isLegendVictory) {
    nextTargetIslandId = 'island-6';
    nextStepLabel =
      'Archipel 100 % accompli : les 6 phares brillent et les 6 coffres sont ouverts !';
  } else if (isMainVictory) {
    const readyChest = statuses.find((s) => !s.chestOpened && s.chestEligible);
    const pendingChest =
      statuses.find((s) => !s.chestOpened && s.isAccessible) ??
      statuses.find((s) => !s.chestOpened);
    if (readyChest) {
      nextTargetIslandId = readyChest.island.id;
      nextStepLabel = `Coffre prêt à ouvrir sur ${readyChest.island.name} pour viser la Fin Légende !`;
    } else if (pendingChest) {
      nextTargetIslandId = pendingChest.island.id;
      nextStepLabel = `Fin Légende : atteins ${pendingChest.starsEarned}/${pendingChest.island.chestThreshold} ⭐ sur ${pendingChest.island.name} pour ouvrir son coffre.`;
    }
  } else {
    const readyBeacon = statuses.find(
      (s) => s.isAccessible && s.lighthouseUnlocked && !s.lighthouseLit,
    );
    const accessibleUnlit = statuses.find((s) => s.isAccessible && !s.lighthouseLit);
    const lockedUnlit = statuses.find((s) => !s.lighthouseLit);

    if (readyBeacon) {
      nextTargetIslandId = readyBeacon.island.id;
      nextStepLabel = `Défi du Phare prêt sur ${readyBeacon.island.name} (${readyBeacon.island.mathSubtitle}) !`;
    } else if (accessibleUnlit) {
      nextTargetIslandId = accessibleUnlit.island.id;
      nextStepLabel = `Obtiens ⭐ dans chaque chapitre de ${accessibleUnlit.island.name} (${accessibleUnlit.chaptersWithAtLeastOneStar}/${accessibleUnlit.island.moduleIds.length}) pour tenter son phare.`;
    } else if (lockedUnlit) {
      nextTargetIslandId = lockedUnlit.island.id;
      nextStepLabel =
        lockedUnlit.missingReasons[0] ??
        `Débloque ${lockedUnlit.island.name} pour poursuivre la quête.`;
    }
  }

  let mascotStoryLine: string;
  switch (phase) {
    case 'legend':
      mascotStoryLine =
        'Légende accomplie ! Les 6 phares illuminent l’Archipel et tous les coffres sont ouverts !';
      break;
    case 'victory':
      mascotStoryLine =
        'Victoire ! La brume est dissipée, la Citadelle des Étoiles brille et le Petit Dragon Céleste est réveillé !';
      break;
    case 'final-approach':
      mascotStoryLine =
        'Plus qu’un seul phare à rallumer avant la grande victoire sur l’Archipel !';
      break;
    case 'halfway':
      mascotStoryLine = `${litCount}/6 phares rallumés : la brume recule jusqu’à la Citadelle des Étoiles !`;
      break;
    case 'exploring':
      mascotStoryLine = `Beau départ ! ${litCount}/6 phare${litCount > 1 ? 's' : ''} allumé${litCount > 1 ? 's' : ''} — continue de guider notre équipage.`;
      break;
    case 'awakening':
    default:
      mascotStoryLine =
        'La brume a éteint les 6 phares ! Allume-les un par un pour réveiller la Citadelle des Étoiles.';
      break;
  }

  return {
    questTitle: 'La Quête des 6 Phares',
    questPremise:
      'Dissipe la brume en rallumant les 6 phares pour réveiller la Citadelle des Étoiles et le Petit Dragon Céleste.',
    phase,
    litCount,
    totalLighthouses,
    openedChestsCount,
    totalChests,
    isMainVictory,
    isLegendVictory,
    victoryTitle,
    nextStepLabel,
    nextTargetIslandId,
    mascotStoryLine,
    beacons,
  };
}

export function getMascotMilestoneMessage(params: {
  litCount: number;
  openedChestsCount: number;
  newlyLitIslandName?: string;
  newlyUnlockedIslandNames?: string[];
  newlyOpenedChestNames?: string[];
}): string | null {
  if (
    params.litCount >= ISLANDS_CATALOG.length &&
    params.openedChestsCount >= ISLANDS_CATALOG.length &&
    (params.newlyLitIslandName ||
      (params.newlyOpenedChestNames && params.newlyOpenedChestNames.length > 0))
  ) {
    return 'Légende de l’Archipel ! Tous les phares brillent et les 6 coffres sont ouverts — quel exploit !';
  }

  if (params.newlyLitIslandName && params.litCount >= ISLANDS_CATALOG.length) {
    return 'Victoire ! Les 6 phares illuminent enfin l’Archipel et la Citadelle des Étoiles est réveillée !';
  }

  if (params.newlyLitIslandName && params.litCount === ISLANDS_CATALOG.length - 1) {
    return `Phare de ${params.newlyLitIslandName} allumé (${params.litCount}/6) ! Plus qu’un seul phare avant la victoire !`;
  }

  if (params.newlyLitIslandName) {
    return `${params.litCount}/6 phares rallumés grâce à ${params.newlyLitIslandName} ! La brume recule !`;
  }

  if (params.newlyUnlockedIslandNames && params.newlyUnlockedIslandNames.length > 0) {
    return `Nouvel horizon ! Tu viens d’ouvrir l’accès à ${params.newlyUnlockedIslandNames.join(' et ')} !`;
  }

  if (params.newlyOpenedChestNames && params.newlyOpenedChestNames.length > 0) {
    return `Trésor trouvé sur ${params.newlyOpenedChestNames.join(' et ')} ! Un pas précieux vers la Fin Légende.`;
  }

  return null;
}
