import { describe, expect, it } from 'vitest';
import {
  applyAttemptWithRewards,
  applySessionCompletionRewards,
  computeAttemptReward,
  getLevelInfo,
  unlockOrEquipAccessory,
  unlockOrSelectPalette,
} from '../progression';
import { createDefaultState, loadAppState } from '../storage';
import type { Exercise, SessionAttempt, SessionSummary } from '../types';

function makeDummyAttempt(isCorrect: boolean): SessionAttempt {
  const ex: Exercise = {
    id: 'ex-1',
    moduleId: 'vocab-operations',
    difficulty: 1,
    mode: 'fr-to-math',
    skillTag: 'test',
    skillLabel: 'Test',
    prompt: { instruction: 'Test', content: { kind: 'text', value: '1 + 1' } },
    inputKind: 'math-editor',
    payload: {},
  };
  return {
    exercise: ex,
    timestamp: new Date().toISOString(),
    result: {
      isCorrect,
      feedback: isCorrect ? 'OK' : 'KO',
      expectedDisplay: { kind: 'text', value: '2' },
      userDisplay: { kind: 'text', value: isCorrect ? '2' : '3' },
    },
  };
}

describe('progression engine', () => {
  it('calcule correctement les niveaux et rangs XP', () => {
    expect(getLevelInfo(0)).toMatchObject({ level: 1, currentLevelXp: 0, nextLevelXp: 60 });
    expect(getLevelInfo(60)).toMatchObject({ level: 2, currentLevelXp: 0, nextLevelXp: 80 });
    expect(getLevelInfo(140)).toMatchObject({ level: 3, currentLevelXp: 0, nextLevelXp: 100 });
    expect(getLevelInfo(500).level).toBe(6);
  });

  it('calcule les récompenses par question avec bonus de série et d’effort', () => {
    expect(computeAttemptReward(1, true, 1)).toEqual({ xpDelta: 10, bambooDelta: 2 });
    expect(computeAttemptReward(2, true, 3)).toEqual({ xpDelta: 20, bambooDelta: 2 });
    expect(computeAttemptReward(3, true, 5)).toEqual({ xpDelta: 30, bambooDelta: 3 });
    expect(computeAttemptReward(2, false, 0)).toEqual({ xpDelta: 2, bambooDelta: 0 });
  });

  it('débloque les badges sans doublon et crédite les bambous associés', () => {
    let state = createDefaultState();

    // 1ère bonne réponse -> badge first-step (+10 bambous)
    const r1 = applyAttemptWithRewards(state, 'vocab-operations', 1, true);
    state = r1.state;
    expect(r1.newBadges).toContain('first-step');
    expect(state.progression.bamboos).toBe(2 + 10);

    // 2ème bonne réponse
    const r2 = applyAttemptWithRewards(state, 'priorites-operatoires', 1, true);
    state = r2.state;
    expect(r2.newBadges).toEqual([]);

    // 3ème bonne réponse sur un 3ème module -> streak-3 + explorer-3
    const r3 = applyAttemptWithRewards(state, 'fractions-comparaisons', 2, true);
    state = r3.state;
    expect(r3.newBadges).toEqual(expect.arrayContaining(['streak-3', 'explorer-3']));

    // 4ème, 5ème et 6ème bonnes réponses (pour atteindre 4 questions sur vocab-operations N1)
    const r4 = applyAttemptWithRewards(state, 'vocab-operations', 1, true);
    state = r4.state;
    expect(r4.newBadges).toEqual([]);

    const r5 = applyAttemptWithRewards(state, 'vocab-operations', 1, true);
    state = r5.state;
    expect(r5.newBadges).toContain('streak-5');

    const r6 = applyAttemptWithRewards(state, 'vocab-operations', 1, true);
    state = r6.state;
    expect(r6.newBadges).toContain('master-level');
    expect(r6.newBadges).not.toContain('first-step');
  });

  it('attribue les bonus de fin de session (sans-faute et révision)', () => {
    let state = createDefaultState();
    const attempts = Array.from({ length: 5 }, () => makeDummyAttempt(true));
    const summary: SessionSummary = {
      moduleId: 'vocab-operations',
      moduleTitle: 'Test',
      difficulty: 1,
      modeLabel: 'Mix',
      startedAt: '2026-12-16T10:00:00.000Z',
      endedAt: '2026-12-16T10:02:00.000Z',
      durationSeconds: 120,
      bestStreakInSession: 5,
      attempts,
    };

    const done = applySessionCompletionRewards(state, summary, false);
    state = done.state;
    expect(done.xpBonus).toBe(40); // 15 + 25
    expect(done.newBadges).toContain('perfect-session');
    expect(done.bambooBonus).toBe(13 + 10); // 5 + 8 + 10 (badge)

    const retryDone = applySessionCompletionRewards(
      state,
      { ...summary, attempts: [makeDummyAttempt(true)] },
      true,
    );
    expect(retryDone.newBadges).toContain('retry-hero');
  });

  it('gère le déblocage et l’équipement des accessoires et palettes selon le solde', () => {
    let state = createDefaultState();
    // Solde 0 -> achat glasses (15) refusé
    const unchanged = unlockOrEquipAccessory(state, 'glasses');
    expect(unchanged.progression.equippedAccessory).toBe('none');

    // Crédit 40 bambous
    state = {
      ...state,
      progression: { ...state.progression, bamboos: 40 },
    };

    state = unlockOrEquipAccessory(state, 'glasses'); // coût 15
    expect(state.progression.bamboos).toBe(25);
    expect(state.progression.equippedAccessory).toBe('glasses');
    expect(state.progression.unlockedAccessories).toContain('glasses');

    // Équiper 'none' puis rééquiper 'glasses' ne coûte plus rien
    state = unlockOrEquipAccessory(state, 'none');
    expect(state.progression.bamboos).toBe(25);
    state = unlockOrEquipAccessory(state, 'glasses');
    expect(state.progression.bamboos).toBe(25);
    expect(state.progression.equippedAccessory).toBe('glasses');

    // Acheter palette lavande-douce (20)
    state = unlockOrSelectPalette(state, 'lavande-douce');
    expect(state.progression.bamboos).toBe(5);
    expect(state.settings.colorPalette).toBe('lavande-douce');

    // Tenter foret-bambou (35) avec solde 5 -> refusé
    const deniedPalette = unlockOrSelectPalette(state, 'foret-bambou');
    expect(deniedPalette.settings.colorPalette).toBe('lavande-douce');
    expect(deniedPalette.progression.bamboos).toBe(5);
  });

  it('migre proprement un ancien localStorage v1 sans bloc progression', () => {
    const legacy = {
      profile: { name: 'Jodie' },
      settings: { theme: 'dark', soundEnabled: false },
      stats: {
        currentStreak: 2,
        bestStreak: 4,
        totalAnswered: 10,
        totalCorrect: 8,
        moduleMastery: {
          'vocab-operations': { 1: [true, true, false], 2: [], 3: [] },
        },
      },
    };
    const fakeStorage = new Map<string, string>([
      ['mathquest-5eme-v1', JSON.stringify(legacy)],
    ]);
    Object.defineProperty(globalThis, 'window', {
      value: {
        localStorage: {
          getItem: (k: string) => fakeStorage.get(k) ?? null,
          setItem: (k: string, v: string) => fakeStorage.set(k, v),
        },
      },
      configurable: true,
    });

    const loaded = loadAppState();
    expect(loaded.profile.mascotName).toBe('Mochi');
    expect(loaded.settings.colorPalette).toBe('peche-panda');
    expect(loaded.settings.timerEnabled).toBe(true);
    expect(loaded.progression.xp).toBe(96); // 8 * 12
    expect(loaded.progression.bamboos).toBe(16); // 8 * 2
    expect(loaded.progression.modulesTried).toEqual(['vocab-operations']);

    // Cleanup window mock
    Reflect.deleteProperty(globalThis, 'window');
  });
});
