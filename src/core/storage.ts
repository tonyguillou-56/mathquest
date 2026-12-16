import type {
  AppState,
  ColorPaletteId,
  Difficulty,
  MascotAccessoryId,
  ProgressionState,
  SessionHistoryEntry,
  SessionMistakeRecord,
} from './types';

export const LEGACY_STORAGE_KEY = 'mathquest-5eme-v1';
const STORAGE_KEY = LEGACY_STORAGE_KEY;
const MASTERY_WINDOW = 12;
const MAX_SESSION_HISTORY = 60;

const VALID_PALETTES = new Set<ColorPaletteId>([
  'peche-panda',
  'lavande-douce',
  'foret-bambou',
  'nuit-etoilee',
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
]);

export function createDefaultProgression(): ProgressionState {
  return {
    xp: 0,
    bamboos: 0,
    unlockedAccessories: ['none'],
    equippedAccessory: 'none',
    unlockedPalettes: ['peche-panda'],
    unlockedBadges: {},
    sessionsCompleted: 0,
    perfectSessions: 0,
    retryPerfectSessions: 0,
    level3CorrectCount: 0,
    modulesTried: [],
  };
}

export function createDefaultState(): AppState {
  return {
    profile: {
      name: 'Jodie',
      mascotName: 'Mochi',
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
  };
}

function sanitizeHistory(value: unknown): boolean[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is boolean => typeof item === 'boolean').slice(-MASTERY_WINDOW);
}

function sanitizeProgression(
  raw: Partial<ProgressionState> | undefined,
  migratedTotalCorrect: number,
  sanitizedMastery: Record<string, Record<Difficulty, boolean[]>>,
): ProgressionState {
  const def = createDefaultProgression();

  if (!raw || typeof raw !== 'object') {
    // Migration douce depuis un état v1 antérieur sans bloc progression
    const tried = Object.keys(sanitizedMastery).filter((m) => {
      const levels = sanitizedMastery[m];
      return levels && (levels[1].length > 0 || levels[2].length > 0 || levels[3].length > 0);
    });
    return {
      ...def,
      xp: migratedTotalCorrect * 12,
      bamboos: migratedTotalCorrect * 2,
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
  const sanitizedMastery: Record<string, Record<Difficulty, boolean[]>> = {};

  for (const [moduleId, levels] of Object.entries(rawMastery)) {
    if (levels && typeof levels === 'object') {
      const rec = levels as Partial<Record<Difficulty, unknown>>;
      sanitizedMastery[moduleId] = {
        1: sanitizeHistory(rec[1]),
        2: sanitizeHistory(rec[2]),
        3: sanitizeHistory(rec[3]),
      };
    }
  }

  const totalCorrect =
    typeof parsed.stats?.totalCorrect === 'number' && parsed.stats.totalCorrect >= 0
      ? parsed.stats.totalCorrect
      : 0;

  const progression = sanitizeProgression(parsed.progression, totalCorrect, sanitizedMastery);
  const palette =
    parsed.settings?.colorPalette &&
    VALID_PALETTES.has(parsed.settings.colorPalette) &&
    progression.unlockedPalettes.includes(parsed.settings.colorPalette)
      ? parsed.settings.colorPalette
      : defaults.settings.colorPalette;

  const sessionHistory = sanitizeSessionHistory(parsed.sessionHistory);

  return {
    profile: {
      name:
        typeof parsed.profile?.name === 'string' && parsed.profile.name.trim().length > 0
          ? parsed.profile.name.trim().slice(0, 30)
          : defaults.profile.name,
      mascotName:
        typeof parsed.profile?.mascotName === 'string' &&
        parsed.profile.mascotName.trim().length > 0
          ? parsed.profile.mascotName.trim().slice(0, 24)
          : defaults.profile.mascotName,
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
    ...(sessionHistory.length > 0 ? { sessionHistory } : {}),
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

export function recordAttempt(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
  isCorrect: boolean,
): AppState {
  const prevModule = state.stats.moduleMastery[moduleId] ?? { 1: [], 2: [], 3: [] };
  const prevHistory = prevModule[difficulty] ?? [];
  const nextHistory = [...prevHistory, isCorrect].slice(-MASTERY_WINDOW);

  const nextCurrentStreak = isCorrect ? state.stats.currentStreak + 1 : 0;
  const nextBestStreak = Math.max(state.stats.bestStreak, nextCurrentStreak);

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
          [difficulty]: nextHistory,
        },
      },
    },
  };
}

export interface LevelMasteryInfo {
  percent: number | null;
  count: number;
  status: 'nouveau' | 'en-progres' | 'maitrise';
}

export function getLevelMastery(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
): LevelMasteryInfo {
  const history = state.stats.moduleMastery[moduleId]?.[difficulty] ?? [];
  if (history.length === 0) {
    return { percent: null, count: 0, status: 'nouveau' };
  }
  const wins = history.filter(Boolean).length;
  const percent = Math.round((wins / history.length) * 100);
  const status = history.length >= 4 && percent >= 80 ? 'maitrise' : 'en-progres';
  return { percent, count: history.length, status };
}

export function getModuleOverallMastery(state: AppState, moduleId: string): number {
  const levels: Difficulty[] = [1, 2, 3];
  let sum = 0;
  for (const lvl of levels) {
    const info = getLevelMastery(state, moduleId, lvl);
    sum += info.percent ?? 0;
  }
  return Math.round(sum / levels.length);
}
