import {
  ACTIVE_MODULES,
  getModuleSubModeCount,
  MAX_STARS_PER_MODULE,
  MAX_TOTAL_STARS,
} from './registry';
import type {
  AdventureState,
  AppState,
  BadgeId,
  ColorPaletteId,
  DailyQuestState,
  Difficulty,
  IslandId,
  LevelMasteryRecord,
  MascotAccessoryId,
  MascotSpeciesId,
  ProgressionState,
  SessionHistoryEntry,
  SessionMistakeRecord,
  StarCount,
} from './types';
import {
  DEFAULT_MASCOT_NAMES,
  ISLAND_IDS,
} from './xpCurve';

export const LEGACY_STORAGE_KEY = 'mathquest-5eme-v1';
const STORAGE_KEY = LEGACY_STORAGE_KEY;
export const MASTERY_WINDOW = 15;
export const MASTERY_TARGET_COUNT = 15;
export const LEVEL_TARGET_COUNTS: Record<Difficulty, number> = {
  1: 5,
  2: 10,
  3: 15,
};
const MAX_SESSION_HISTORY = 60;

export function getMaxStarsForDifficulty(difficulty: Difficulty): 1 | 2 | 3 {
  return difficulty;
}

export const STAR_REWARDS: Record<1 | 2 | 3, { xp: number; bamboos: number }> = {
  1: { xp: 15, bamboos: 2 },
  2: { xp: 30, bamboos: 4 },
  3: { xp: 50, bamboos: 6 },
};

export const STAR_REWARDS_BY_DIFFICULTY: Record<
  Difficulty,
  Partial<Record<1 | 2 | 3, { xp: number; bamboos: number }>>
> = {
  1: {
    1: { xp: 15, bamboos: 2 },
  },
  2: {
    1: { xp: 20, bamboos: 3 },
    2: { xp: 35, bamboos: 4 },
  },
  3: {
    1: { xp: 25, bamboos: 3 },
    2: { xp: 40, bamboos: 5 },
    3: { xp: 60, bamboos: 8 },
  },
};

export function getStarReward(
  difficulty: Difficulty,
  starTier: 1 | 2 | 3,
): { xp: number; bamboos: number } {
  return STAR_REWARDS_BY_DIFFICULTY[difficulty][starTier] ?? STAR_REWARDS[starTier];
}

const VALID_PALETTES = new Set<ColorPaletteId>([
  'peche-panda',
  'lavande-douce',
  'foret-bambou',
  'nuit-etoilee',
  'cerisier-sakura',
  'aurore-boreale',
  'miel-soleil',
]);

const VALID_ACCESSORIES = new Set<MascotAccessoryId>([
  'none',
  'glasses',
  'scarf',
  'bow',
  'headphones',
  'beret',
  'wizard-hat',
  'crown',
  'flower',
  'sunglasses',
  'bowtie',
  'singing-mic',
  'beanie',
  'flower-crown',
  'star-cape',
]);

const VALID_SPECIES = new Set<MascotSpeciesId>([
  'red-panda',
  'kitten',
  'giant-panda',
  'wolf',
  'arctic-fox',
  'owl',
  'raccoon',
  'dragon',
]);

const VALID_ISLANDS = new Set<IslandId>(ISLAND_IDS);

export function createDefaultAdventure(): AdventureState {
  return {
    litLighthouses: [],
    openedChests: [],
    overrideUnlockedIslands: [],
    freeAccessMode: false,
  };
}

export function createDefaultDailyQuest(): DailyQuestState {
  return {
    completedDates: [],
    totalCompleted: 0,
  };
}

export function sanitizeDailyQuest(raw: Partial<DailyQuestState> | undefined): DailyQuestState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultDailyQuest();
  }
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const seen = new Set<string>();
  if (Array.isArray(raw.completedDates)) {
    for (const d of raw.completedDates) {
      if (typeof d === 'string' && datePattern.test(d.trim())) {
        seen.add(d.trim());
      }
    }
  }
  const completedDates = Array.from(seen).sort().slice(-90);
  const lastCompletedDate =
    completedDates.length > 0 ? completedDates[completedDates.length - 1] : undefined;
  const rawTotal =
    typeof raw.totalCompleted === 'number' && Number.isFinite(raw.totalCompleted) && raw.totalCompleted >= 0
      ? Math.floor(raw.totalCompleted)
      : 0;
  const totalCompleted = Math.max(completedDates.length, rawTotal);

  return {
    completedDates,
    ...(lastCompletedDate ? { lastCompletedDate } : {}),
    totalCompleted,
  };
}

function sanitizeIslandIdList(value: unknown): IslandId[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<IslandId>();
  for (const item of value) {
    if (typeof item === 'string' && VALID_ISLANDS.has(item as IslandId)) {
      seen.add(item as IslandId);
    }
  }
  return Array.from(seen);
}

export function sanitizeAdventure(raw: Partial<AdventureState> | undefined): AdventureState {
  if (!raw || typeof raw !== 'object') {
    return createDefaultAdventure();
  }
  const litLighthouses = sanitizeIslandIdList(raw.litLighthouses);
  const openedChests = sanitizeIslandIdList(raw.openedChests);
  const overrideUnlockedIslands = sanitizeIslandIdList(raw.overrideUnlockedIslands).filter(
    (id) => id !== 'island-1',
  );
  const freeAccessMode = Boolean(raw.freeAccessMode);
  const parentPin =
    typeof raw.parentPin === 'string' && /^\d{4}$/.test(raw.parentPin)
      ? raw.parentPin
      : undefined;
  const lastVisitedIsland =
    typeof raw.lastVisitedIsland === 'string' && VALID_ISLANDS.has(raw.lastVisitedIsland)
      ? raw.lastVisitedIsland
      : undefined;

  return {
    litLighthouses,
    openedChests,
    overrideUnlockedIslands,
    freeAccessMode,
    ...(parentPin ? { parentPin } : {}),
    ...(lastVisitedIsland ? { lastVisitedIsland } : {}),
  };
}

export function createDefaultProgression(): ProgressionState {
  return {
    xp: 0,
    bamboos: 0,
    unlockedAccessories: ['none'],
    equippedAccessory: 'none',
    unlockedPalettes: ['peche-panda'],
    unlockedSpecies: ['red-panda'],
    equippedSpecies: 'red-panda',
    mascotNames: { 'red-panda': DEFAULT_MASCOT_NAMES['red-panda'] },
    unlockedBadges: {},
    sessionsCompleted: 0,
    perfectSessions: 0,
    retryPerfectSessions: 0,
    level3CorrectCount: 0,
    modulesTried: [],
  };
}

export function getActiveMascotName(state: AppState): string {
  const species = state.progression.equippedSpecies ?? 'red-panda';
  const custom = state.progression.mascotNames?.[species]?.trim();
  if (custom) return custom;
  if (species === 'red-panda') {
    const legacy = state.profile.mascotName.trim();
    if (legacy) return legacy;
  }
  return DEFAULT_MASCOT_NAMES[species] ?? 'Mochi';
}

export function createDefaultState(): AppState {
  return {
    profile: {
      name: 'Jodie',
      mascotName: 'Mochi',
      featuredBadgeId: null,
    },
    settings: {
      theme: 'light',
      colorPalette: 'peche-panda',
      soundEnabled: true,
      timerEnabled: true,
    },
    stats: {
      currentStreak: 0,
      bestStreak: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      moduleMastery: {},
    },
    progression: createDefaultProgression(),
    adventure: createDefaultAdventure(),
    dailyQuest: createDefaultDailyQuest(),
  };
}

export function createEmptyLevelMastery(): LevelMasteryRecord {
  return {
    recentWindow: [],
    totalAnswered: 0,
    totalCorrect: 0,
    mixedAnswered: 0,
    starsEarned: 0,
    skillsMastered: [],
    modesPracticed: [],
  };
}

export function getMinSkillsForThreeStars(moduleId: string): number {
  return getModuleSubModeCount(moduleId) >= 4 ? 3 : 2;
}

export function computeEarnedStars(
  record: LevelMasteryRecord,
  moduleId: string,
  difficulty: Difficulty = 3,
): StarCount {
  const maxStars = getMaxStarsForDifficulty(difficulty);
  const windowSize = LEVEL_TARGET_COUNTS[difficulty];
  const recent = record.recentWindow.slice(-windowSize);
  const recentLen = recent.length;
  const recentWins = recent.filter(Boolean).length;
  const minSkills3 = getMinSkillsForThreeStars(moduleId);

  let computed: StarCount = 0;

  if (difficulty === 1) {
    if (record.totalCorrect >= 5 && recentLen > 0 && recentWins * 100 >= 75 * recentLen) {
      computed = 1;
    }
  } else if (difficulty === 2) {
    if (
      record.totalAnswered >= 10 &&
      recentLen >= 10 &&
      recentWins * 100 >= 80 * recentLen &&
      (record.mixedAnswered >= 4 || record.skillsMastered.length >= 2)
    ) {
      computed = 2;
    } else if (
      record.totalCorrect >= 5 &&
      recentLen > 0 &&
      recentWins * 100 >= 70 * recentLen
    ) {
      computed = 1;
    }
  } else {
    if (
      record.totalAnswered >= 15 &&
      recentLen >= 15 &&
      recentWins * 100 >= 90 * recentLen &&
      record.mixedAnswered >= 8 &&
      record.skillsMastered.length >= minSkills3
    ) {
      computed = 3;
    } else if (
      record.totalAnswered >= 10 &&
      recentLen >= 10 &&
      recentWins * 100 >= 80 * recentLen &&
      (record.mixedAnswered >= 4 || record.skillsMastered.length >= 2)
    ) {
      computed = 2;
    } else if (
      record.totalCorrect >= 5 &&
      recentLen > 0 &&
      recentWins * 100 >= 70 * recentLen
    ) {
      computed = 1;
    }
  }

  return Math.min(maxStars, Math.max(record.starsEarned, computed)) as StarCount;
}

function sanitizeStringList(value: unknown, maxLen = 64): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item === 'string') {
      const trimmed = item.trim().slice(0, maxLen);
      if (trimmed.length > 0) seen.add(trimmed);
    }
  }
  return Array.from(seen);
}

function sanitizeLevelMastery(
  value: unknown,
  moduleId: string,
  difficulty: Difficulty,
): LevelMasteryRecord {
  // Migration douce depuis l'ancien format boolean[]
  if (Array.isArray(value)) {
    const allBools = value.filter((item): item is boolean => typeof item === 'boolean');
    const totalAnswered = allBools.length;
    const totalCorrect = allBools.filter(Boolean).length;
    const recentWindow = allBools.slice(-MASTERY_WINDOW);
    const migrated: LevelMasteryRecord = {
      recentWindow,
      totalAnswered,
      totalCorrect,
      mixedAnswered: 0,
      starsEarned: 0,
      skillsMastered: [],
      modesPracticed: [],
    };
    return {
      ...migrated,
      starsEarned: computeEarnedStars(migrated, moduleId, difficulty),
    };
  }

  if (!value || typeof value !== 'object') {
    return createEmptyLevelMastery();
  }

  const raw = value as Partial<LevelMasteryRecord>;
  const recentWindow = Array.isArray(raw.recentWindow)
    ? raw.recentWindow
        .filter((item): item is boolean => typeof item === 'boolean')
        .slice(-MASTERY_WINDOW)
    : [];
  const recentWins = recentWindow.filter(Boolean).length;

  const rawTotalAnswered =
    typeof raw.totalAnswered === 'number' && Number.isFinite(raw.totalAnswered) && raw.totalAnswered >= 0
      ? Math.floor(raw.totalAnswered)
      : recentWindow.length;
  const totalAnswered = Math.max(recentWindow.length, rawTotalAnswered);

  const rawTotalCorrect =
    typeof raw.totalCorrect === 'number' && Number.isFinite(raw.totalCorrect) && raw.totalCorrect >= 0
      ? Math.floor(raw.totalCorrect)
      : recentWins;
  const totalCorrect = Math.min(totalAnswered, Math.max(recentWins, rawTotalCorrect));

  const rawMixed =
    typeof raw.mixedAnswered === 'number' && Number.isFinite(raw.mixedAnswered) && raw.mixedAnswered >= 0
      ? Math.floor(raw.mixedAnswered)
      : 0;
  const mixedAnswered = Math.min(totalAnswered, rawMixed);

  const rawStars: StarCount =
    raw.starsEarned === 3
      ? 3
      : raw.starsEarned === 2
        ? 2
        : raw.starsEarned === 1
          ? 1
          : 0;

  const skillsMastered = sanitizeStringList(raw.skillsMastered);
  const modesPracticed = sanitizeStringList(raw.modesPracticed);

  const sanitized: LevelMasteryRecord = {
    recentWindow,
    totalAnswered,
    totalCorrect,
    mixedAnswered,
    starsEarned: rawStars,
    skillsMastered,
    modesPracticed,
  };

  return {
    ...sanitized,
    starsEarned: computeEarnedStars(sanitized, moduleId, difficulty),
  };
}

function sanitizeProgression(
  raw: Partial<ProgressionState> | undefined,
  migratedTotalCorrect: number,
  sanitizedMastery: Record<string, Record<Difficulty, LevelMasteryRecord>>,
  legacyMascotName?: string,
): ProgressionState {
  const def = createDefaultProgression();
  const cleanLegacyMascot = legacyMascotName?.trim().slice(0, 24);

  if (!raw || typeof raw !== 'object') {
    // Migration douce depuis un état v1 antérieur sans bloc progression
    const tried = Object.keys(sanitizedMastery).filter((m) => {
      const levels = sanitizedMastery[m];
      return (
        levels &&
        (levels[1].totalAnswered > 0 ||
          levels[2].totalAnswered > 0 ||
          levels[3].totalAnswered > 0)
      );
    });
    return {
      ...def,
      xp: migratedTotalCorrect * 12,
      bamboos: migratedTotalCorrect * 2,
      mascotNames: {
        'red-panda': cleanLegacyMascot || DEFAULT_MASCOT_NAMES['red-panda'],
      },
      modulesTried: tried,
    };
  }

  const accessories = Array.isArray(raw.unlockedAccessories)
    ? raw.unlockedAccessories.filter((a): a is MascotAccessoryId => VALID_ACCESSORIES.has(a))
    : [];
  if (!accessories.includes('none')) accessories.unshift('none');

  const equipped =
    raw.equippedAccessory && VALID_ACCESSORIES.has(raw.equippedAccessory) && accessories.includes(raw.equippedAccessory)
      ? raw.equippedAccessory
      : 'none';

  const palettes = Array.isArray(raw.unlockedPalettes)
    ? raw.unlockedPalettes.filter((p): p is ColorPaletteId => VALID_PALETTES.has(p))
    : [];
  if (!palettes.includes('peche-panda')) palettes.unshift('peche-panda');

  const speciesList = Array.isArray(raw.unlockedSpecies)
    ? raw.unlockedSpecies.filter((s): s is MascotSpeciesId => VALID_SPECIES.has(s))
    : [];
  if (!speciesList.includes('red-panda')) speciesList.unshift('red-panda');

  const equippedSpecies: MascotSpeciesId =
    raw.equippedSpecies &&
    VALID_SPECIES.has(raw.equippedSpecies) &&
    speciesList.includes(raw.equippedSpecies)
      ? raw.equippedSpecies
      : 'red-panda';

  const mascotNames: Partial<Record<MascotSpeciesId, string>> = {};
  if (raw.mascotNames && typeof raw.mascotNames === 'object') {
    for (const [key, val] of Object.entries(raw.mascotNames)) {
      if (VALID_SPECIES.has(key as MascotSpeciesId) && typeof val === 'string') {
        const trimmed = val.trim().slice(0, 24);
        if (trimmed.length > 0) {
          mascotNames[key as MascotSpeciesId] = trimmed;
        }
      }
    }
  }
  if (!mascotNames['red-panda']) {
    mascotNames['red-panda'] = cleanLegacyMascot || DEFAULT_MASCOT_NAMES['red-panda'];
  }

  const unlockedBadges: Record<string, string> = {};
  if (raw.unlockedBadges && typeof raw.unlockedBadges === 'object') {
    for (const [k, v] of Object.entries(raw.unlockedBadges)) {
      if (typeof v === 'string') {
        unlockedBadges[k] = v;
      }
    }
  }

  const modulesTried = Array.isArray(raw.modulesTried)
    ? raw.modulesTried.filter((m): m is string => typeof m === 'string')
    : [];

  return {
    xp: typeof raw.xp === 'number' && raw.xp >= 0 ? raw.xp : 0,
    bamboos: typeof raw.bamboos === 'number' && raw.bamboos >= 0 ? raw.bamboos : 0,
    unlockedAccessories: Array.from(new Set(accessories)),
    equippedAccessory: equipped,
    unlockedPalettes: Array.from(new Set(palettes)),
    unlockedSpecies: Array.from(new Set(speciesList)),
    equippedSpecies,
    mascotNames,
    unlockedBadges,
    sessionsCompleted:
      typeof raw.sessionsCompleted === 'number' && raw.sessionsCompleted >= 0
        ? raw.sessionsCompleted
        : 0,
    perfectSessions:
      typeof raw.perfectSessions === 'number' && raw.perfectSessions >= 0
        ? raw.perfectSessions
        : 0,
    retryPerfectSessions:
      typeof raw.retryPerfectSessions === 'number' && raw.retryPerfectSessions >= 0
        ? raw.retryPerfectSessions
        : 0,
    level3CorrectCount:
      typeof raw.level3CorrectCount === 'number' && raw.level3CorrectCount >= 0
        ? raw.level3CorrectCount
        : 0,
    modulesTried: Array.from(new Set(modulesTried)),
  };
}

function sanitizeMistake(raw: unknown): SessionMistakeRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.skillLabel !== 'string' || typeof r.prompt !== 'string') return null;
  return {
    skillLabel: r.skillLabel.slice(0, 120),
    prompt: r.prompt.slice(0, 500),
    userAnswer: typeof r.userAnswer === 'string' ? r.userAnswer.slice(0, 200) : '',
    expectedAnswer: typeof r.expectedAnswer === 'string' ? r.expectedAnswer.slice(0, 200) : '',
    feedback: typeof r.feedback === 'string' ? r.feedback.slice(0, 300) : '',
    methodSummary:
      typeof r.methodSummary === 'string' && r.methodSummary.trim().length > 0
        ? r.methodSummary.slice(0, 300)
        : undefined,
  };
}

function sanitizeSessionHistory(raw: unknown): SessionHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: SessionHistoryEntry[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.moduleId !== 'string' || typeof rec.moduleTitle !== 'string') continue;
    const diff: Difficulty =
      rec.difficulty === 2 ? 2 : rec.difficulty === 3 ? 3 : 1;
    const rawMistakes = Array.isArray(rec.mistakes) ? rec.mistakes : [];
    const mistakes = rawMistakes
      .map(sanitizeMistake)
      .filter((m): m is SessionMistakeRecord => m !== null);

    entries.push({
      endedAt: typeof rec.endedAt === 'string' ? rec.endedAt : new Date().toISOString(),
      moduleId: rec.moduleId.slice(0, 80),
      moduleTitle: rec.moduleTitle.slice(0, 120),
      difficulty: diff,
      modeLabel: typeof rec.modeLabel === 'string' ? rec.modeLabel.slice(0, 80) : '',
      correctCount:
        typeof rec.correctCount === 'number' && rec.correctCount >= 0 ? rec.correctCount : 0,
      totalCount:
        typeof rec.totalCount === 'number' && rec.totalCount >= 0 ? rec.totalCount : 0,
      durationSeconds:
        typeof rec.durationSeconds === 'number' && rec.durationSeconds >= 0
          ? rec.durationSeconds
          : 0,
      bestStreakInSession:
        typeof rec.bestStreakInSession === 'number' && rec.bestStreakInSession >= 0
          ? rec.bestStreakInSession
          : 0,
      mistakes,
    });
    if (entries.length >= MAX_SESSION_HISTORY) break;
  }
  return entries;
}

export function sanitizeAppState(rawInput: unknown): AppState {
  const defaults = createDefaultState();
  if (!rawInput || typeof rawInput !== 'object') {
    return defaults;
  }
  const parsed = rawInput as Partial<AppState> & {
    profile?: Partial<AppState['profile']>;
    settings?: Partial<AppState['settings']>;
  };

  const rawMastery = parsed.stats?.moduleMastery ?? {};
  const sanitizedMastery: Record<string, Record<Difficulty, LevelMasteryRecord>> = {};

  for (const [moduleId, levels] of Object.entries(rawMastery)) {
    if (levels && typeof levels === 'object') {
      const rec = levels as Partial<Record<Difficulty, unknown>>;
      sanitizedMastery[moduleId] = {
        1: sanitizeLevelMastery(rec[1], moduleId, 1),
        2: sanitizeLevelMastery(rec[2], moduleId, 2),
        3: sanitizeLevelMastery(rec[3], moduleId, 3),
      };
    }
  }

  const totalCorrect =
    typeof parsed.stats?.totalCorrect === 'number' && parsed.stats.totalCorrect >= 0
      ? parsed.stats.totalCorrect
      : 0;

  const legacyMascotName =
    typeof parsed.profile?.mascotName === 'string' &&
    parsed.profile.mascotName.trim().length > 0
      ? parsed.profile.mascotName.trim().slice(0, 24)
      : defaults.profile.mascotName;

  const progression = sanitizeProgression(
    parsed.progression,
    totalCorrect,
    sanitizedMastery,
    legacyMascotName,
  );
  const palette =
    parsed.settings?.colorPalette &&
    VALID_PALETTES.has(parsed.settings.colorPalette) &&
    progression.unlockedPalettes.includes(parsed.settings.colorPalette)
      ? parsed.settings.colorPalette
      : defaults.settings.colorPalette;

  const sessionHistory = sanitizeSessionHistory(parsed.sessionHistory);

  const rawFeaturedBadge = parsed.profile?.featuredBadgeId;
  const featuredBadgeId: BadgeId | null =
    typeof rawFeaturedBadge === 'string' &&
    typeof progression.unlockedBadges[rawFeaturedBadge] === 'string'
      ? (rawFeaturedBadge as BadgeId)
      : null;

  const draftState: AppState = {
    profile: {
      name:
        typeof parsed.profile?.name === 'string' && parsed.profile.name.trim().length > 0
          ? parsed.profile.name.trim().slice(0, 30)
          : defaults.profile.name,
      mascotName: legacyMascotName,
      featuredBadgeId,
    },
    settings: {
      theme: parsed.settings?.theme === 'dark' ? 'dark' : 'light',
      colorPalette: palette,
      soundEnabled:
        typeof parsed.settings?.soundEnabled === 'boolean'
          ? parsed.settings.soundEnabled
          : defaults.settings.soundEnabled,
      timerEnabled:
        typeof parsed.settings?.timerEnabled === 'boolean'
          ? parsed.settings.timerEnabled
          : defaults.settings.timerEnabled,
    },
    stats: {
      currentStreak:
        typeof parsed.stats?.currentStreak === 'number' && parsed.stats.currentStreak >= 0
          ? parsed.stats.currentStreak
          : 0,
      bestStreak:
        typeof parsed.stats?.bestStreak === 'number' && parsed.stats.bestStreak >= 0
          ? parsed.stats.bestStreak
          : 0,
      totalAnswered:
        typeof parsed.stats?.totalAnswered === 'number' && parsed.stats.totalAnswered >= 0
          ? parsed.stats.totalAnswered
          : 0,
      totalCorrect,
      moduleMastery: sanitizedMastery,
    },
    progression,
    adventure: sanitizeAdventure(parsed.adventure),
    dailyQuest: sanitizeDailyQuest(parsed.dailyQuest),
    ...(sessionHistory.length > 0 ? { sessionHistory } : {}),
  };

  // Déblocage rétroactif des compagnons déjà mérités par l'historique & synchronisation du nom actif
  const eligibleSpecies = computeEligibleSpecies(draftState);
  const mergedSpecies = Array.from(
    new Set([...draftState.progression.unlockedSpecies, ...eligibleSpecies]),
  );

  const finalState: AppState = {
    ...draftState,
    progression: {
      ...draftState.progression,
      unlockedSpecies: mergedSpecies,
    },
  };

  return {
    ...finalState,
    profile: {
      ...finalState.profile,
      mascotName: getActiveMascotName(finalState),
    },
  };
}

export function loadAppState(): AppState {
  const defaults = createDefaultState();
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return sanitizeAppState(JSON.parse(raw));
  } catch {
    return defaults;
  }
}

export function saveAppState(state: AppState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota or private-browsing storage errors
  }
}

export interface RecordAttemptOptions {
  mode?: string;
  skillTag?: string;
  isRetrySession?: boolean;
}

export function recordAttempt(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
  isCorrect: boolean,
  options?: RecordAttemptOptions,
): AppState {
  const nextCurrentStreak = isCorrect ? state.stats.currentStreak + 1 : 0;
  const nextBestStreak = Math.max(state.stats.bestStreak, nextCurrentStreak);

  // Les révisions d'erreurs ne modifient jamais la fenêtre de maîtrise ni les étoiles
  if (options?.isRetrySession) {
    return {
      ...state,
      stats: {
        ...state.stats,
        currentStreak: nextCurrentStreak,
        bestStreak: nextBestStreak,
        totalAnswered: state.stats.totalAnswered + 1,
        totalCorrect: state.stats.totalCorrect + (isCorrect ? 1 : 0),
      },
    };
  }

  const prevModule = state.stats.moduleMastery[moduleId] ?? {
    1: createEmptyLevelMastery(),
    2: createEmptyLevelMastery(),
    3: createEmptyLevelMastery(),
  };
  const prevRecord = prevModule[difficulty] ?? createEmptyLevelMastery();
  const nextRecentWindow = [...prevRecord.recentWindow, isCorrect].slice(-MASTERY_WINDOW);

  const cleanMode = options?.mode?.trim();
  const nextModes =
    cleanMode && !prevRecord.modesPracticed.includes(cleanMode)
      ? [...prevRecord.modesPracticed, cleanMode]
      : prevRecord.modesPracticed;

  const cleanSkill = options?.skillTag?.trim();
  const nextSkills =
    isCorrect && cleanSkill && !prevRecord.skillsMastered.includes(cleanSkill)
      ? [...prevRecord.skillsMastered, cleanSkill]
      : prevRecord.skillsMastered;

  const draftRecord: LevelMasteryRecord = {
    recentWindow: nextRecentWindow,
    totalAnswered: prevRecord.totalAnswered + 1,
    totalCorrect: prevRecord.totalCorrect + (isCorrect ? 1 : 0),
    mixedAnswered: prevRecord.mixedAnswered + (cleanMode === 'mixed' ? 1 : 0),
    starsEarned: prevRecord.starsEarned,
    skillsMastered: nextSkills,
    modesPracticed: nextModes,
  };

  const nextRecord: LevelMasteryRecord = {
    ...draftRecord,
    starsEarned: computeEarnedStars(draftRecord, moduleId, difficulty),
  };

  return {
    ...state,
    stats: {
      currentStreak: nextCurrentStreak,
      bestStreak: nextBestStreak,
      totalAnswered: state.stats.totalAnswered + 1,
      totalCorrect: state.stats.totalCorrect + (isCorrect ? 1 : 0),
      moduleMastery: {
        ...state.stats.moduleMastery,
        [moduleId]: {
          ...prevModule,
          [difficulty]: nextRecord,
        },
      },
    },
  };
}

export interface LevelMasteryInfo {
  percent: number | null;
  recentAccuracy: number | null;
  count: number;
  recentWins: number;
  recentCount: number;
  targetCount: number;
  totalCorrect: number;
  mixedAnswered: number;
  skillsMasteredCount: number;
  minSkillsForThreeStars: number;
  stars: StarCount;
  maxStars: 1 | 2 | 3;
  status: 'nouveau' | 'en-progres' | 'maitrise';
  nextGoalHint: string;
}

function buildNextGoalHint(
  record: LevelMasteryRecord,
  difficulty: Difficulty,
  stars: StarCount,
  maxStars: 1 | 2 | 3,
  recentWins: number,
  recentLen: number,
  minSkills3: number,
): string {
  if (difficulty === 1) {
    if (stars >= 1) {
      return 'Niveau 1 complété ! Passe au Niveau 2.';
    }
    if (record.totalAnswered === 0) {
      return '5 bonnes réponses (≥ 75 %) pour ⭐ et ouvrir le Niveau 2';
    }
    const remCorrect = Math.max(0, 5 - record.totalCorrect);
    const accOk = recentLen > 0 && recentWins * 100 >= 75 * recentLen;
    if (remCorrect > 0 && !accOk) {
      return `Encore ${remCorrect} bonne${remCorrect > 1 ? 's' : ''} réponse${remCorrect > 1 ? 's' : ''} et ≥ 75 % pour ⭐`;
    }
    if (remCorrect > 0) {
      return `Encore ${remCorrect} bonne${remCorrect > 1 ? 's' : ''} réponse${remCorrect > 1 ? 's' : ''} pour ⭐`;
    }
    return 'Atteins 75 % de réussite récente pour ⭐';
  }

  if (stars === 0) {
    if (record.totalAnswered === 0) {
      return difficulty === 2
        ? '5 bonnes réponses (≥ 70 %) pour ⭐ et ouvrir le Niveau 3'
        : '5 bonnes réponses (≥ 70 %) pour ⭐';
    }
    const remCorrect = Math.max(0, 5 - record.totalCorrect);
    const accOk = recentLen > 0 && recentWins * 100 >= 70 * recentLen;
    if (remCorrect > 0 && !accOk) {
      return `Encore ${remCorrect} bonne${remCorrect > 1 ? 's' : ''} réponse${remCorrect > 1 ? 's' : ''} et ≥ 70 % pour ⭐`;
    }
    if (remCorrect > 0) {
      return `Encore ${remCorrect} bonne${remCorrect > 1 ? 's' : ''} réponse${remCorrect > 1 ? 's' : ''} pour ⭐`;
    }
    return 'Atteins 70 % de réussite récente pour ⭐';
  }

  if (stars === 1 && maxStars >= 2) {
    const missing: string[] = [];
    const remQ = Math.max(0, 10 - record.totalAnswered);
    if (remQ > 0) {
      missing.push(`${remQ} q. (${record.totalAnswered}/10)`);
    }
    const accOk = recentLen >= 10 && recentWins * 100 >= 80 * recentLen;
    if (!accOk) {
      missing.push('≥ 80 % sur 10 q.');
    }
    const diversityOk = record.mixedAnswered >= 4 || record.skillsMastered.length >= 2;
    if (!diversityOk) {
      missing.push('4 q. en Mixte (ou 2 notions)');
    }
    return missing.length > 0
      ? `Pour ⭐⭐ : ${missing.join(' + ')}`
      : 'Continue ainsi pour décrocher ⭐⭐ !';
  }

  if (stars === 2 && maxStars >= 3) {
    const missing: string[] = [];
    const remQ = Math.max(0, 15 - record.totalAnswered);
    if (remQ > 0) {
      missing.push(`${remQ} q. (${record.totalAnswered}/15)`);
    }
    const accOk = recentLen >= 15 && recentWins * 100 >= 90 * recentLen;
    if (!accOk) {
      missing.push('≥ 90 % sur 15 q.');
    }
    const remMixed = Math.max(0, 8 - record.mixedAnswered);
    if (remMixed > 0) {
      missing.push(`${remMixed} q. en Mixte`);
    }
    const remSkills = Math.max(0, minSkills3 - record.skillsMastered.length);
    if (remSkills > 0) {
      missing.push(
        `${remSkills} notion${remSkills > 1 ? 's' : ''} (${record.skillsMastered.length}/${minSkills3})`,
      );
    }
    return missing.length > 0
      ? `Pour ⭐⭐⭐ : ${missing.join(' + ')}`
      : 'Prêt pour ⭐⭐⭐ !';
  }

  return difficulty === 2
    ? 'Niveau 2 validé (⭐⭐) ! Requis pour le Phare.'
    : 'Maîtrise experte atteinte !';
}

export function getLevelMastery(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
): LevelMasteryInfo {
  const record =
    state.stats.moduleMastery[moduleId]?.[difficulty] ?? createEmptyLevelMastery();
  const minSkills3 = getMinSkillsForThreeStars(moduleId);
  const maxStars = getMaxStarsForDifficulty(difficulty);
  const targetCount = LEVEL_TARGET_COUNTS[difficulty];
  const recent = record.recentWindow.slice(-targetCount);
  const recentLen = recent.length;
  const recentWins = recent.filter(Boolean).length;
  const stars = computeEarnedStars(record, moduleId, difficulty);

  if (record.totalAnswered === 0) {
    return {
      percent: null,
      recentAccuracy: null,
      count: 0,
      recentWins: 0,
      recentCount: 0,
      targetCount,
      totalCorrect: 0,
      mixedAnswered: 0,
      skillsMasteredCount: 0,
      minSkillsForThreeStars: minSkills3,
      stars: 0,
      maxStars,
      status: 'nouveau',
      nextGoalHint: buildNextGoalHint(record, difficulty, 0, maxStars, 0, 0, minSkills3),
    };
  }

  const percent = Math.min(100, Math.round((recentWins / targetCount) * 100));
  const recentAccuracy =
    recentLen > 0 ? Math.round((recentWins / recentLen) * 100) : null;
  const status: LevelMasteryInfo['status'] =
    (difficulty === 1 && stars >= 1) || (difficulty >= 2 && stars >= 2)
      ? 'maitrise'
      : 'en-progres';

  return {
    percent,
    recentAccuracy,
    count: record.totalAnswered,
    recentWins,
    recentCount: recentLen,
    targetCount,
    totalCorrect: record.totalCorrect,
    mixedAnswered: record.mixedAnswered,
    skillsMasteredCount: record.skillsMastered.length,
    minSkillsForThreeStars: minSkills3,
    stars,
    maxStars,
    status,
    nextGoalHint: buildNextGoalHint(
      record,
      difficulty,
      stars,
      maxStars,
      recentWins,
      recentLen,
      minSkills3,
    ),
  };
}

export function getModuleStars(
  state: AppState,
  moduleId: string,
): { earned: number; max: number } {
  const l1 = getLevelMastery(state, moduleId, 1).stars;
  const l2 = getLevelMastery(state, moduleId, 2).stars;
  const l3 = getLevelMastery(state, moduleId, 3).stars;
  return {
    earned: l1 + l2 + l3,
    max: MAX_STARS_PER_MODULE,
  };
}

export function getTotalStars(state: AppState): { earned: number; max: number } {
  let earned = 0;
  for (const mod of ACTIVE_MODULES) {
    earned += getModuleStars(state, mod.id).earned;
  }
  return {
    earned,
    max: MAX_TOTAL_STARS,
  };
}

export function getIslandStars(state: AppState, moduleIds: readonly string[]): number {
  let total = 0;
  for (const id of moduleIds) {
    total += getModuleStars(state, id).earned;
  }
  return total;
}

export function computeEligibleSpecies(state: AppState): MascotSpeciesId[] {
  const lit = new Set(state.adventure.litLighthouses);
  const dailyTotal = state.dailyQuest?.totalCompleted ?? 0;

  const eligible: MascotSpeciesId[] = ['red-panda'];
  if (dailyTotal >= 3) eligible.push('kitten');
  if (lit.has('island-1')) eligible.push('giant-panda');
  if (lit.has('island-2n')) eligible.push('arctic-fox');
  if (lit.has('island-2s')) eligible.push('wolf');
  if (lit.has('island-3n')) eligible.push('raccoon');
  if (lit.has('island-3s')) eligible.push('owl');
  if (ISLAND_IDS.every((id) => lit.has(id))) eligible.push('dragon');

  return eligible;
}

export function isModuleValidated(state: AppState, moduleId: string): boolean {
  const l1 = getLevelMastery(state, moduleId, 1).stars;
  const l2 = getLevelMastery(state, moduleId, 2).stars;
  const { earned } = getModuleStars(state, moduleId);
  return (l1 >= 1 && l2 >= 2) || earned >= 4;
}

export function isModuleMastered(state: AppState, moduleId: string): boolean {
  const l1 = getLevelMastery(state, moduleId, 1).stars;
  const l2 = getLevelMastery(state, moduleId, 2).stars;
  const l3 = getLevelMastery(state, moduleId, 3).stars;
  return l1 >= 1 && l2 >= 2 && l3 >= 2;
}

export function getModuleOverallMastery(state: AppState, moduleId: string): number {
  const levels: Difficulty[] = [1, 2, 3];
  let sum = 0;
  for (const lvl of levels) {
    const info = getLevelMastery(state, moduleId, lvl);
    sum += Math.max(info.percent ?? 0, Math.round((info.stars / info.maxStars) * 100));
  }
  return Math.round(sum / levels.length);
}
