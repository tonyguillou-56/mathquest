import { isLevelUnlocked, isModuleAccessible } from './adventure';
import { generateUniqueExerciseForModule } from './exerciseSession';
import { ACTIVE_MODULES, getModuleById } from './registry';
import { getLevelMastery, sanitizeDailyQuest } from './storage';
import type {
  AppState,
  DailyQuestOutcome,
  Difficulty,
  Exercise,
  SessionAttempt,
} from './types';

export const DAILY_QUEST_REWARDS: Record<5 | 10, { bamboos: number; xp: number }> = {
  5: { bamboos: 4, xp: 20 },
  10: { bamboos: 6, xp: 35 },
};

const DAY_INITIALS = ['D', 'L', 'M', 'M', 'J', 'V', 'S'] as const;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export interface RecentDayItem {
  dateKey: string;
  dayLabel: string;
  completed: boolean;
  isToday: boolean;
}

export function getRecentDaysMask(
  completedDates: readonly string[],
  now: Date = new Date(),
): RecentDayItem[] {
  const completedSet = new Set(completedDates);
  const items: RecentDayItem[] = [];

  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    const dateKey = getLocalDateKey(d);
    items.push({
      dateKey,
      dayLabel: DAY_INITIALS[d.getDay()] ?? '?',
      completed: completedSet.has(dateKey),
      isToday: offset === 0,
    });
  }

  return items;
}

export function countDaysInLast7(
  completedDates: readonly string[],
  now: Date = new Date(),
): number {
  return getRecentDaysMask(completedDates, now).filter((d) => d.completed).length;
}

export type AdaptiveFocusSignal = 'recent-mistakes' | 'near-star' | 'spaced-review';

export interface AdaptiveQuestFocus {
  moduleId: string;
  moduleTitle: string;
  difficulty: Difficulty;
  signal: AdaptiveFocusSignal;
  reasonLabel: string;
  score: number;
}

function isTargetPlayable(state: AppState, moduleId: string, difficulty: Difficulty): boolean {
  if (!getModuleById(moduleId)) return false;
  if (!isModuleAccessible(state, moduleId)) return false;
  return isLevelUnlocked(state, moduleId, difficulty).unlocked;
}

export function getAdaptiveQuestTargets(state: AppState): AdaptiveQuestFocus[] {
  const mistakeScores = new Map<string, { moduleId: string; difficulty: Difficulty; score: number }>();
  const recentHistory = (state.sessionHistory ?? []).slice(0, 15);

  // Signal 1 : erreurs récentes et scores fragiles issus de sessionHistory
  recentHistory.forEach((entry, idx) => {
    if (!isTargetPlayable(state, entry.moduleId, entry.difficulty)) return;
    const rate = entry.totalCount > 0 ? (entry.correctCount / entry.totalCount) * 100 : 100;
    const hasFragility = entry.mistakes.length > 0 || rate < 80;
    if (!hasFragility) return;

    const weight = (entry.mistakes.length * 1.4 + (rate < 80 ? (80 - rate) / 20 : 0)) / (1 + idx * 0.25);
    const key = `${entry.moduleId}:${entry.difficulty}`;
    const prev = mistakeScores.get(key);
    mistakeScores.set(key, {
      moduleId: entry.moduleId,
      difficulty: entry.difficulty,
      score: (prev?.score ?? 0) + weight,
    });
  });

  const mistakeTargets: AdaptiveQuestFocus[] = Array.from(mistakeScores.values())
    .sort((a, b) => b.score - a.score)
    .map((item) => ({
      moduleId: item.moduleId,
      moduleTitle: getModuleById(item.moduleId)?.title ?? item.moduleId,
      difficulty: item.difficulty,
      signal: 'recent-mistakes',
      reasonLabel: 'Erreurs récentes à consolider',
      score: item.score,
    }));

  // Signal 2 : niveaux débloqués proches d'une nouvelle étoile ⭐
  const nearStarTargets: AdaptiveQuestFocus[] = [];
  const spacedTargets: AdaptiveQuestFocus[] = [];

  for (const mod of ACTIVE_MODULES) {
    if (!isModuleAccessible(state, mod.id)) continue;

    for (const diff of [1, 2, 3] as Difficulty[]) {
      if (!isLevelUnlocked(state, mod.id, diff).unlocked) continue;
      const mastery = getLevelMastery(state, mod.id, diff);

      if (mastery.stars < mastery.maxStars) {
        if (mastery.stars === 0 && mastery.count > 0) {
          const score = 30 + Math.min(20, mastery.totalCorrect * 4);
          nearStarTargets.push({
            moduleId: mod.id,
            moduleTitle: mod.title,
            difficulty: diff,
            signal: 'near-star',
            reasonLabel: 'Proche de ⭐',
            score,
          });
          continue;
        }
        if (mastery.stars === 1 && mastery.maxStars >= 2 && mastery.count >= 5) {
          const score = 20 + Math.min(18, mastery.count);
          nearStarTargets.push({
            moduleId: mod.id,
            moduleTitle: mod.title,
            difficulty: diff,
            signal: 'near-star',
            reasonLabel: 'Proche de ⭐⭐',
            score,
          });
          continue;
        }
        if (mastery.stars === 2 && mastery.maxStars >= 3 && mastery.count >= 10) {
          const score = 15 + Math.min(15, mastery.count - 8);
          nearStarTargets.push({
            moduleId: mod.id,
            moduleTitle: mod.title,
            difficulty: diff,
            signal: 'near-star',
            reasonLabel: 'Proche de ⭐⭐⭐',
            score,
          });
          continue;
        }
      }

      // Signal 3 : découverte douce ou entretien espacé des acquis
      const lastIdx = recentHistory.findIndex(
        (h) => h.moduleId === mod.id && h.difficulty === diff,
      );
      const recencyBonus = lastIdx === -1 ? 12 : lastIdx;
      const levelBias = mastery.count === 0 && diff === 1 ? 6 : 0;
      spacedTargets.push({
        moduleId: mod.id,
        moduleTitle: mod.title,
        difficulty: diff,
        signal: 'spaced-review',
        reasonLabel:
          mastery.count === 0
            ? 'Découverte du chapitre'
            : 'Entretien des acquis',
        score: recencyBonus + levelBias,
      });
    }
  }

  nearStarTargets.sort((a, b) => b.score - a.score);
  spacedTargets.sort((a, b) => b.score - a.score);

  const combined: AdaptiveQuestFocus[] = [];
  const seenKeys = new Set<string>();

  for (const item of [...mistakeTargets, ...nearStarTargets, ...spacedTargets]) {
    const key = `${item.moduleId}:${item.difficulty}`;
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    combined.push(item);
  }

  return combined;
}

export interface DailyQuestPreview {
  completedToday: boolean;
  todayKey: string;
  daysLast7: number;
  totalCompleted: number;
  recentDaysMask: RecentDayItem[];
  focuses: AdaptiveQuestFocus[];
  subtitle: string;
}

export function getDailyQuestPreview(
  state: AppState,
  now: Date = new Date(),
): DailyQuestPreview {
  const dq = sanitizeDailyQuest(state.dailyQuest);
  const todayKey = getLocalDateKey(now);
  const completedToday = dq.completedDates.includes(todayKey);
  const recentDaysMask = getRecentDaysMask(dq.completedDates, now);
  const daysLast7 = recentDaysMask.filter((d) => d.completed).length;
  const focuses = getAdaptiveQuestTargets(state).slice(0, 3);

  const hasMistakes = focuses.some((f) => f.signal === 'recent-mistakes');
  const hasNearStar = focuses.some((f) => f.signal === 'near-star');

  const subtitle = completedToday
    ? 'Bonus du jour déjà validé ! Tu peux refaire une révision ciblée quand tu veux.'
    : hasMistakes
      ? 'Révision ciblée sur tes dernières erreurs et tes objectifs d’étoiles proches.'
      : hasNearStar
        ? 'Entraînement court axé sur tes niveaux tout proches d’une nouvelle étoile.'
        : 'Parcours malin de révision sur les chapitres ouverts de ton Archipel.';

  return {
    completedToday,
    todayKey,
    daysLast7,
    totalCompleted: dq.totalCompleted,
    recentDaysMask,
    focuses,
    subtitle,
  };
}

export function buildDailyQuestExercises(
  state: AppState,
  length: 5 | 10,
): { exercises: Exercise[]; focuses: AdaptiveQuestFocus[] } {
  const allTargets = getAdaptiveQuestTargets(state);
  if (allTargets.length === 0) {
    return { exercises: [], focuses: [] };
  }

  const mistakesPool = allTargets.filter((t) => t.signal === 'recent-mistakes');
  const nearStarPool = allTargets.filter((t) => t.signal === 'near-star');
  const spacedPool = allTargets.filter((t) => t.signal === 'spaced-review');

  const pickedTargets: AdaptiveQuestFocus[] = [];
  const mistakeQuota = mistakesPool.length > 0 ? Math.ceil(length * 0.45) : 0;
  const nearStarQuota = nearStarPool.length > 0 ? Math.ceil(length * 0.35) : 0;

  let mIdx = 0;
  let nIdx = 0;
  let sIdx = 0;

  for (let slot = 0; slot < length; slot += 1) {
    let chosen: AdaptiveQuestFocus | undefined;

    if (slot < mistakeQuota && mistakesPool.length > 0) {
      chosen = mistakesPool[mIdx % mistakesPool.length];
      mIdx += 1;
    } else if (slot < mistakeQuota + nearStarQuota && nearStarPool.length > 0) {
      chosen = nearStarPool[nIdx % nearStarPool.length];
      nIdx += 1;
    } else if (spacedPool.length > 0) {
      chosen = spacedPool[sIdx % spacedPool.length];
      sIdx += 1;
    } else {
      chosen = allTargets[slot % allTargets.length];
    }

    if (chosen) {
      pickedTargets.push(chosen);
    }
  }

  const seenFingerprints = new Set<string>();
  const exercises: Exercise[] = [];
  let lastSkillTag: string | undefined;

  for (const target of pickedTargets) {
    const mod = getModuleById(target.moduleId);
    if (!mod) continue;
    const hasMixed = mod.modes.some((m) => m.id === 'mixed');
    const mode = hasMixed ? 'mixed' : mod.defaultMode;
    const ex = generateUniqueExerciseForModule(
      mod,
      target.difficulty,
      mode,
      seenFingerprints,
      { lastSkillTag },
    );
    lastSkillTag = ex.skillTag;
    exercises.push(ex);
  }

  const uniqueFocusMap = new Map<string, AdaptiveQuestFocus>();
  for (const t of pickedTargets) {
    const key = `${t.moduleId}:${t.difficulty}`;
    if (!uniqueFocusMap.has(key)) {
      uniqueFocusMap.set(key, t);
    }
  }

  return {
    exercises,
    focuses: Array.from(uniqueFocusMap.values()).slice(0, 4),
  };
}

export function applyDailyQuestCompletion(
  state: AppState,
  attempts: SessionAttempt[],
  questionCount: 5 | 10,
  now: Date = new Date(),
): { state: AppState; outcome: DailyQuestOutcome } {
  const dq = sanitizeDailyQuest(state.dailyQuest);
  const dateKey = getLocalDateKey(now);
  const correctCount = attempts.filter((a) => a.result.isCorrect).length;
  const completedEnough = attempts.length >= questionCount;
  const alreadyCompletedToday = dq.completedDates.includes(dateKey);
  const newlyCompletedToday = completedEnough && !alreadyCompletedToday;

  const reward = DAILY_QUEST_REWARDS[questionCount];
  const bamboosBonus = newlyCompletedToday ? reward.bamboos : 0;
  const xpBonus = newlyCompletedToday ? reward.xp : 0;

  const nextDates = newlyCompletedToday
    ? Array.from(new Set([...dq.completedDates, dateKey])).sort().slice(-90)
    : dq.completedDates;
  const nextTotal = newlyCompletedToday ? dq.totalCompleted + 1 : dq.totalCompleted;
  const nextLastDate =
    nextDates.length > 0 ? nextDates[nextDates.length - 1] : dq.lastCompletedDate;

  const nextState: AppState = {
    ...state,
    progression: {
      ...state.progression,
      xp: state.progression.xp + xpBonus,
      bamboos: state.progression.bamboos + bamboosBonus,
    },
    dailyQuest: {
      completedDates: nextDates,
      ...(nextLastDate ? { lastCompletedDate: nextLastDate } : {}),
      totalCompleted: nextTotal,
    },
  };

  return {
    state: nextState,
    outcome: {
      dateKey,
      questionCount,
      correctCount,
      newlyCompletedToday,
      bamboosBonus,
      xpBonus,
      totalDaysCompleted: nextTotal,
      daysLast7: countDaysInLast7(nextDates, now),
    },
  };
}
