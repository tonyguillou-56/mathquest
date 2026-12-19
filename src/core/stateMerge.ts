import {
  MASTERY_WINDOW,
  computeEarnedStars,
  createEmptyLevelMastery,
  sanitizeAppState,
  sanitizeDailyQuest,
} from './storage';
import type {
  AppState,
  DailyQuestState,
  Difficulty,
  LevelMasteryRecord,
  SessionHistoryEntry,
  StarCount,
  UserProfileRecord,
} from './types';

const MAX_SESSION_HISTORY = 60;

export interface MergeAppStatesOptions {
  preferRemoteMetadata?: boolean;
  trustRemoteAdventurePolicy?: boolean;
}

function unionStrings<T extends string>(a: readonly T[], b: readonly T[]): T[] {
  return Array.from(new Set([...a, ...b]));
}

function mergeLevelMastery(
  localRec: LevelMasteryRecord | undefined,
  remoteRec: LevelMasteryRecord | undefined,
  moduleId: string,
  difficulty: Difficulty,
  preferRemote: boolean,
): LevelMasteryRecord {
  const loc = localRec ?? createEmptyLevelMastery();
  const rem = remoteRec ?? createEmptyLevelMastery();

  const totalAnswered = Math.max(loc.totalAnswered, rem.totalAnswered);
  const totalCorrect = Math.min(
    totalAnswered,
    Math.max(loc.totalCorrect, rem.totalCorrect),
  );
  const mixedAnswered = Math.min(
    totalAnswered,
    Math.max(loc.mixedAnswered, rem.mixedAnswered),
  );

  const recentWindow = (
    loc.totalAnswered > rem.totalAnswered
      ? loc.recentWindow
      : rem.totalAnswered > loc.totalAnswered
        ? rem.recentWindow
        : preferRemote
          ? rem.recentWindow
          : loc.recentWindow
  ).slice(-MASTERY_WINDOW);

  const skillsMastered = unionStrings(loc.skillsMastered, rem.skillsMastered);
  const modesPracticed = unionStrings(loc.modesPracticed, rem.modesPracticed);
  const baseStars = Math.max(loc.starsEarned, rem.starsEarned) as StarCount;

  const draft: LevelMasteryRecord = {
    recentWindow,
    totalAnswered,
    totalCorrect,
    mixedAnswered,
    starsEarned: baseStars,
    skillsMastered,
    modesPracticed,
  };

  return {
    ...draft,
    starsEarned: computeEarnedStars(draft, moduleId, difficulty),
  };
}

function mergeUnlockedBadges(
  localBadges: Record<string, string>,
  remoteBadges: Record<string, string>,
): Record<string, string> {
  const merged: Record<string, string> = {};
  const keys = new Set([...Object.keys(localBadges), ...Object.keys(remoteBadges)]);

  for (const key of keys) {
    const locDate = localBadges[key];
    const remDate = remoteBadges[key];
    if (typeof locDate === 'string' && typeof remDate === 'string') {
      const locTs = Date.parse(locDate);
      const remTs = Date.parse(remDate);
      if (Number.isFinite(locTs) && Number.isFinite(remTs)) {
        merged[key] = locTs <= remTs ? locDate : remDate;
      } else {
        merged[key] = locDate;
      }
    } else if (typeof locDate === 'string') {
      merged[key] = locDate;
    } else if (typeof remDate === 'string') {
      merged[key] = remDate;
    }
  }

  return merged;
}

function mergeSessionHistory(
  localHistory: SessionHistoryEntry[] | undefined,
  remoteHistory: SessionHistoryEntry[] | undefined,
): SessionHistoryEntry[] {
  const map = new Map<string, SessionHistoryEntry>();
  for (const entry of [...(remoteHistory ?? []), ...(localHistory ?? [])]) {
    const key = `${entry.endedAt}|${entry.moduleId}|${entry.difficulty}|${entry.totalCount}`;
    if (!map.has(key)) {
      map.set(key, entry);
    }
  }

  return Array.from(map.values())
    .sort((a, b) => (Date.parse(b.endedAt) || 0) - (Date.parse(a.endedAt) || 0))
    .slice(0, MAX_SESSION_HISTORY);
}

function mergeDailyQuest(
  localDq: DailyQuestState | undefined,
  remoteDq: DailyQuestState | undefined,
): DailyQuestState {
  const loc = sanitizeDailyQuest(localDq);
  const rem = sanitizeDailyQuest(remoteDq);
  const mergedDates = Array.from(new Set([...loc.completedDates, ...rem.completedDates]))
    .sort()
    .slice(-90);
  const lastCompletedDate =
    mergedDates.length > 0 ? mergedDates[mergedDates.length - 1] : undefined;
  const totalCompleted = Math.max(loc.totalCompleted, rem.totalCompleted, mergedDates.length);

  return {
    completedDates: mergedDates,
    ...(lastCompletedDate ? { lastCompletedDate } : {}),
    totalCompleted,
  };
}

/**
 * Fusionne deux états d'application sans jamais perdre de progrès acquis
 * (étoiles, XP, badges, compagnons, phares, coffres, quêtes quotidiennes, historique de sessions).
 */
export function mergeAppStates(
  local: AppState,
  remote: AppState,
  options?: MergeAppStatesOptions,
): AppState {
  const preferRemote = Boolean(options?.preferRemoteMetadata);
  const trustRemoteAdventurePolicy = options?.trustRemoteAdventurePolicy ?? true;
  const primary = preferRemote ? remote : local;
  const secondary = preferRemote ? local : remote;

  const moduleIds = new Set([
    ...Object.keys(local.stats.moduleMastery),
    ...Object.keys(remote.stats.moduleMastery),
  ]);
  const mergedMastery: Record<string, Record<Difficulty, LevelMasteryRecord>> = {};

  for (const moduleId of moduleIds) {
    const locMod = local.stats.moduleMastery[moduleId];
    const remMod = remote.stats.moduleMastery[moduleId];
    mergedMastery[moduleId] = {
      1: mergeLevelMastery(locMod?.[1], remMod?.[1], moduleId, 1, preferRemote),
      2: mergeLevelMastery(locMod?.[2], remMod?.[2], moduleId, 2, preferRemote),
      3: mergeLevelMastery(locMod?.[3], remMod?.[3], moduleId, 3, preferRemote),
    };
  }

  const totalAnswered = Math.max(local.stats.totalAnswered, remote.stats.totalAnswered);
  const totalCorrect = Math.min(
    totalAnswered,
    Math.max(local.stats.totalCorrect, remote.stats.totalCorrect),
  );

  const unlockedAccessories = unionStrings(
    local.progression.unlockedAccessories,
    remote.progression.unlockedAccessories,
  );
  const unlockedPalettes = unionStrings(
    local.progression.unlockedPalettes,
    remote.progression.unlockedPalettes,
  );
  const unlockedSpecies = unionStrings(
    local.progression.unlockedSpecies,
    remote.progression.unlockedSpecies,
  );
  const modulesTried = unionStrings(
    local.progression.modulesTried,
    remote.progression.modulesTried,
  );

  const localPurchases =
    local.progression.unlockedAccessories.length + local.progression.unlockedPalettes.length;
  const remotePurchases =
    remote.progression.unlockedAccessories.length + remote.progression.unlockedPalettes.length;
  const bamboos =
    localPurchases === remotePurchases
      ? Math.max(local.progression.bamboos, remote.progression.bamboos)
      : primary.progression.bamboos;

  const mergedHistory = mergeSessionHistory(local.sessionHistory, remote.sessionHistory);
  const policySource = trustRemoteAdventurePolicy ? remote : primary;
  const lastVisitedIsland =
    primary.adventure.lastVisitedIsland ?? secondary.adventure.lastVisitedIsland;
  const parentPin = primary.adventure.parentPin ?? secondary.adventure.parentPin;

  const merged: AppState = {
    profile: { ...primary.profile },
    settings: { ...primary.settings },
    stats: {
      currentStreak: primary.stats.currentStreak,
      bestStreak: Math.max(local.stats.bestStreak, remote.stats.bestStreak),
      totalAnswered,
      totalCorrect,
      moduleMastery: mergedMastery,
    },
    progression: {
      xp: Math.max(local.progression.xp, remote.progression.xp),
      bamboos,
      unlockedAccessories,
      equippedAccessory: primary.progression.equippedAccessory,
      unlockedPalettes,
      unlockedSpecies,
      equippedSpecies: primary.progression.equippedSpecies,
      mascotNames: {
        ...secondary.progression.mascotNames,
        ...primary.progression.mascotNames,
      },
      unlockedBadges: mergeUnlockedBadges(
        local.progression.unlockedBadges,
        remote.progression.unlockedBadges,
      ),
      sessionsCompleted: Math.max(
        local.progression.sessionsCompleted,
        remote.progression.sessionsCompleted,
      ),
      perfectSessions: Math.max(
        local.progression.perfectSessions,
        remote.progression.perfectSessions,
      ),
      retryPerfectSessions: Math.max(
        local.progression.retryPerfectSessions,
        remote.progression.retryPerfectSessions,
      ),
      level3CorrectCount: Math.max(
        local.progression.level3CorrectCount,
        remote.progression.level3CorrectCount,
      ),
      modulesTried,
    },
    adventure: {
      litLighthouses: unionStrings(
        local.adventure.litLighthouses,
        remote.adventure.litLighthouses,
      ),
      openedChests: unionStrings(local.adventure.openedChests, remote.adventure.openedChests),
      freeAccessMode: policySource.adventure.freeAccessMode,
      overrideUnlockedIslands: [...policySource.adventure.overrideUnlockedIslands],
      ...(parentPin ? { parentPin } : {}),
      ...(lastVisitedIsland ? { lastVisitedIsland } : {}),
    },
    dailyQuest: mergeDailyQuest(local.dailyQuest, remote.dailyQuest),
    ...(mergedHistory.length > 0 ? { sessionHistory: mergedHistory } : {}),
  };

  return sanitizeAppState(merged);
}

/**
 * Fusionne deux enregistrements de profil élève (local et Google Drive).
 */
export function mergeUserRecords(
  local: UserProfileRecord,
  remote: UserProfileRecord,
  options?: { trustRemoteAdventurePolicy?: boolean },
): UserProfileRecord {
  const localTs = Date.parse(local.updatedAt) || 0;
  const remoteTs = Date.parse(remote.updatedAt) || 0;

  const mergedState = mergeAppStates(local.state, remote.state, {
    preferRemoteMetadata: remoteTs > localTs,
    trustRemoteAdventurePolicy: options?.trustRemoteAdventurePolicy ?? true,
  });

  const maxTs = Math.max(localTs, remoteTs);
  return {
    id: local.id || remote.id,
    updatedAt: maxTs > 0 ? new Date(maxTs).toISOString() : new Date().toISOString(),
    state: mergedState,
  };
}
