import { describe, expect, it } from 'vitest';
import { mergeAppStates, mergeUserRecords } from '../stateMerge';
import { createDefaultState, recordAttempt } from '../storage';
import type { SessionHistoryEntry, UserProfileRecord } from '../types';

function makeSession(
  endedAt: string,
  moduleId: string,
  correctCount = 5,
  totalCount = 5,
): SessionHistoryEntry {
  return {
    endedAt,
    moduleId,
    moduleTitle: `Module ${moduleId}`,
    difficulty: 1,
    modeLabel: 'Mixte',
    correctCount,
    totalCount,
    durationSeconds: 90,
    bestStreakInSession: correctCount,
    mistakes: [],
  };
}

describe('stateMerge', () => {
  it('fusionne de manière monotone les étoiles, XP, séries, badges, compagnons et îles', () => {
    let local = createDefaultState();
    local.profile.name = 'Jodie';
    local.progression.xp = 420;
    local.progression.bamboos = 35;
    local.progression.sessionsCompleted = 4;
    local.progression.unlockedBadges = {
      'first-step': '2026-12-10T10:00:00.000Z',
      'streak-3': '2026-12-15T10:00:00.000Z',
    };
    local.progression.unlockedAccessories = ['none', 'glasses'];
    local.progression.unlockedSpecies = ['red-panda', 'kitten'];
    local.adventure.litLighthouses = ['island-1'];
    // 5 réussites sur vocab-operations niveau 1 -> 1 étoile max en local
    for (let i = 0; i < 5; i += 1) {
      local = recordAttempt(local, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'a' : 'b',
      });
    }
    local.stats.bestStreak = 18;

    let remote = createDefaultState();
    remote.profile.name = 'Jodie';
    remote.progression.xp = 510;
    remote.progression.bamboos = 42;
    remote.progression.sessionsCompleted = 6;
    remote.progression.unlockedBadges = {
      'first-step': '2026-12-12T10:00:00.000Z', // plus récent -> doit garder le 10 déc
      'explorer-3': '2026-12-16T10:00:00.000Z',
    };
    remote.progression.unlockedPalettes = ['peche-panda', 'lavande-douce'];
    remote.progression.unlockedSpecies = ['red-panda', 'giant-panda'];
    remote.adventure.openedChests = ['island-1'];

    // 10 réussites sur angles-parallelisme niveau 2 -> 2 étoiles côté distant
    for (let i = 0; i < 10; i += 1) {
      remote = recordAttempt(remote, 'angles-parallelisme', 2, true, {
        mode: 'mixed',
        skillTag: 'angles',
      });
    }
    remote.stats.bestStreak = 12;

    const merged = mergeAppStates(local, remote, { preferRemoteMetadata: false });

    expect(merged.progression.xp).toBe(510);
    expect(merged.stats.bestStreak).toBe(18);
    expect(merged.progression.sessionsCompleted).toBe(6);
    expect(merged.stats.totalAnswered).toBe(10);
    expect(merged.stats.totalCorrect).toBe(10);

    // Étoiles conservées et bornées selon la pyramide 1+2+3
    expect(merged.stats.moduleMastery['vocab-operations']?.[1].starsEarned).toBe(1);
    expect(merged.stats.moduleMastery['angles-parallelisme']?.[2].starsEarned).toBe(2);

    // Unions sans doublons + date la plus ancienne pour les badges
    expect(merged.progression.unlockedBadges).toEqual({
      'first-step': '2026-12-10T10:00:00.000Z',
      'streak-3': '2026-12-15T10:00:00.000Z',
      'explorer-3': '2026-12-16T10:00:00.000Z',
    });
    expect(merged.progression.unlockedAccessories).toEqual(
      expect.arrayContaining(['none', 'glasses']),
    );
    expect(merged.progression.unlockedPalettes).toEqual(
      expect.arrayContaining(['peche-panda', 'lavande-douce']),
    );
    expect(merged.progression.unlockedSpecies).toEqual(
      expect.arrayContaining(['red-panda', 'kitten', 'giant-panda']),
    );
    expect(merged.adventure.litLighthouses).toEqual(['island-1']);
    expect(merged.adventure.openedChests).toEqual(['island-1']);
  });

  it('fusionne de manière monotone dailyQuest (dates complétées et compteur)', () => {
    const local = createDefaultState();
    local.dailyQuest = {
      completedDates: ['2026-12-14', '2026-12-16'],
      lastCompletedDate: '2026-12-16',
      totalCompleted: 2,
    };

    const remote = createDefaultState();
    remote.dailyQuest = {
      completedDates: ['2026-12-15', '2026-12-16'],
      lastCompletedDate: '2026-12-16',
      totalCompleted: 3,
    };

    const merged = mergeAppStates(local, remote);
    expect(merged.dailyQuest?.completedDates).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
    ]);
    expect(merged.dailyQuest?.lastCompletedDate).toBe('2026-12-16');
    expect(merged.dailyQuest?.totalCompleted).toBe(3);
  });

  it('déduplique et trie sessionHistory et protège la politique aventure serveur', () => {
    const local = createDefaultState();
    local.adventure.freeAccessMode = true;
    local.adventure.overrideUnlockedIslands = ['island-2n', 'island-6'];
    local.sessionHistory = [
      makeSession('2026-12-17T11:00:00.000Z', 'vocab-operations'),
      makeSession('2026-12-17T09:00:00.000Z', 'nombres-relatifs'),
    ];

    const remote = createDefaultState();
    remote.adventure.freeAccessMode = false;
    remote.adventure.overrideUnlockedIslands = ['island-2s'];
    remote.sessionHistory = [
      makeSession('2026-12-17T11:00:00.000Z', 'vocab-operations'), // doublon
      makeSession('2026-12-17T12:00:00.000Z', 'fractions-comparaisons'),
    ];

    const merged = mergeAppStates(local, remote, {
      preferRemoteMetadata: false,
      trustRemoteAdventurePolicy: true,
    });

    // La politique serveur fait foi en mode classe
    expect(merged.adventure.freeAccessMode).toBe(false);
    expect(merged.adventure.overrideUnlockedIslands).toEqual(['island-2s']);

    // 3 sessions uniques triées de la plus récente à la plus ancienne
    expect(merged.sessionHistory).toHaveLength(3);
    expect(merged.sessionHistory?.map((s) => s.moduleId)).toEqual([
      'fractions-comparaisons',
      'vocab-operations',
      'nombres-relatifs',
    ]);
  });

  it('mergeUserRecords combine un progrès local hors-ligne plus récent avec un progrès distant antérieur', () => {
    const sLocal = recordAttempt(createDefaultState(), 'solides-volumes', 1, true, {
      mode: 'mixed',
      skillTag: 'volumes',
    });
    sLocal.progression.xp = 90;

    const sRemote = recordAttempt(createDefaultState(), 'pensee-informatique', 1, true, {
      mode: 'mixed',
      skillTag: 'algo',
    });
    sRemote.progression.xp = 60;

    const localRec: UserProfileRecord = {
      id: 'jodie',
      updatedAt: '2026-12-17T15:00:00.000Z',
      state: sLocal,
    };
    const remoteRec: UserProfileRecord = {
      id: 'jodie',
      updatedAt: '2026-12-17T14:00:00.000Z',
      state: sRemote,
    };

    const merged = mergeUserRecords(localRec, remoteRec);
    expect(merged.updatedAt).toBe('2026-12-17T15:00:00.000Z');
    expect(merged.state.stats.moduleMastery['solides-volumes']?.[1].totalAnswered).toBe(1);
    expect(merged.state.stats.moduleMastery['pensee-informatique']?.[1].totalAnswered).toBe(1);
    expect(merged.state.progression.xp).toBe(90);
  });
});
