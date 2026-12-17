import { describe, expect, it } from 'vitest';
import {
  ACCESSORY_CATALOG,
  applyAttemptWithRewards,
  applySessionCompletionRewards,
  BADGE_CATALOG,
  computeAttemptReward,
  getBadgeProgress,
  getLevelInfo,
  getSpeciesProgress,
  PALETTE_CATALOG,
  renameMascotSpecies,
  selectMascotSpecies,
  setFeaturedBadge,
  SPECIES_CATALOG,
  unlockOrEquipAccessory,
  unlockOrSelectPalette,
} from '../progression';
import {
  createDefaultState,
  getActiveMascotName,
  loadAppState,
  recordAttempt,
  sanitizeAppState,
} from '../storage';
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
  it('calcule correctement la courbe XP étalée et les rangs jusqu’au niveau 15+', () => {
    expect(getLevelInfo(0)).toMatchObject({
      level: 1,
      rankTitle: 'Apprentie Curieuse',
      currentLevelXp: 0,
      nextLevelXp: 80,
    });
    expect(getLevelInfo(80)).toMatchObject({
      level: 2,
      rankTitle: 'Exploratrice des Nombres',
      currentLevelXp: 0,
      nextLevelXp: 120,
    });
    expect(getLevelInfo(200)).toMatchObject({
      level: 3,
      rankTitle: 'Exploratrice des Nombres',
      currentLevelXp: 0,
      nextLevelXp: 160,
    });
    expect(getLevelInfo(360)).toMatchObject({
      level: 4,
      rankTitle: 'Stratège du Calcul',
    });
    expect(getLevelInfo(7620)).toMatchObject({
      level: 15,
      rankTitle: 'Légende des Maths',
      currentLevelXp: 0,
      nextLevelXp: 1420,
    });
  });

  it('calcule les nouveaux gains rééquilibrés en bambous et XP par tentative', () => {
    expect(computeAttemptReward(1, true, 1)).toEqual({ xpDelta: 10, bambooDelta: 1 });
    expect(computeAttemptReward(2, true, 3)).toEqual({ xpDelta: 20, bambooDelta: 1 });
    // Niveau 2 : +1 bambou bonus tous les 5 d'affilée
    expect(computeAttemptReward(2, true, 5)).toEqual({ xpDelta: 25, bambooDelta: 2 });
    expect(computeAttemptReward(2, true, 10)).toEqual({ xpDelta: 25, bambooDelta: 2 });
    // Niveau 3 : +2 bambous
    expect(computeAttemptReward(3, true, 5)).toEqual({ xpDelta: 30, bambooDelta: 2 });
    // Erreur : +2 XP d'effort, 0 bambou
    expect(computeAttemptReward(2, false, 0)).toEqual({ xpDelta: 2, bambooDelta: 0 });
  });

  it('ajuste doucement l’XP avec Coup de pouce 💡 sans toucher aux bambous, à la série ni aux étoiles', () => {
    // N1 sans série : 10 XP -> Indice 1 : 8 XP (-25 % arrondi), Indice 2 : 6 XP (-40 %)
    expect(computeAttemptReward(1, true, 1, { hintUsed: true, hintLevel: 1 })).toEqual({
      xpDelta: 8,
      bambooDelta: 1,
    });
    expect(computeAttemptReward(1, true, 1, { hintUsed: true, hintLevel: 2 })).toEqual({
      xpDelta: 6,
      bambooDelta: 1,
    });
    // N3 série >= 5 (30 XP brut) -> Indice 1 : 23 XP, 2 bambous conservés
    expect(computeAttemptReward(3, true, 5, { hintUsed: true, hintLevel: 1 })).toEqual({
      xpDelta: 23,
      bambooDelta: 2,
    });
    // Erreur malgré indice -> reste 2 XP
    expect(computeAttemptReward(2, false, 0, { hintUsed: true, hintLevel: 2 })).toEqual({
      xpDelta: 2,
      bambooDelta: 0,
    });

    const state = createDefaultState();
    const res = applyAttemptWithRewards(state, 'vocab-operations', 2, true, {
      mode: 'mixed',
      skillTag: 'vocab-n2-mixed',
      hintUsed: true,
      hintLevel: 1,
    });
    expect(res.state.stats.currentStreak).toBe(1);
    expect(res.bambooDelta).toBe(1 + 3); // 1 bambou N2 + 3 du badge Premier pas
    expect(res.xpDelta).toBe(11); // round(15 * 0.75) = 11
  });

  it('débloque les badges par rareté (Bronze +3, Argent +6, Or +12) sans doublon et expose la jauge', () => {
    let state = createDefaultState();

    expect(BADGE_CATALOG.length).toBe(36);
    expect(getBadgeProgress(state, 'first-step')).toEqual({
      current: 0,
      target: 1,
      percent: 0,
      unlocked: false,
    });

    // 1ère bonne réponse -> badge first-step (Bronze +3 🎋) + 1 🎋
    const r1 = applyAttemptWithRewards(state, 'vocab-operations', 1, true);
    state = r1.state;
    expect(r1.newBadges).toContain('first-step');
    expect(state.progression.bamboos).toBe(1 + 3);

    // 2ème bonne réponse
    const r2 = applyAttemptWithRewards(state, 'priorites-operatoires', 1, true);
    state = r2.state;
    expect(r2.newBadges).toEqual([]);

    // 3ème bonne réponse sur un 3ème module (N2) -> streak-3 (Bronze +3) + explorer-3 (Bronze +3) + 1 🎋
    const r3 = applyAttemptWithRewards(state, 'fractions-comparaisons', 2, true);
    state = r3.state;
    expect(r3.newBadges).toEqual(expect.arrayContaining(['streak-3', 'explorer-3']));
    expect(r3.bambooDelta).toBe(1 + 3 + 3);

    // Maîtrise ⭐⭐ -> master-level
    let unlockedMaster = false;
    for (let i = 0; i < 15; i += 1) {
      const r = applyAttemptWithRewards(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
      state = r.state;
      if (r.newBadges.includes('master-level')) {
        unlockedMaster = true;
      }
    }
    expect(unlockedMaster).toBe(true);
    expect(getBadgeProgress(state, 'master-level')).toMatchObject({
      current: 1,
      target: 1,
      percent: 100,
      unlocked: true,
    });
  });

  it('attribue les nouveaux bonus de fin de session (+2 / +3 sans faute / +2 révision)', () => {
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
    expect(done.newBadges).toContain('perfect-session'); // Bronze +3
    expect(done.bambooBonus).toBe(2 + 3 + 3);

    const retryDone = applySessionCompletionRewards(
      state,
      { ...summary, attempts: [makeDummyAttempt(true)] },
      true,
    );
    expect(retryDone.newBadges).toContain('retry-hero'); // Bronze +3
    expect(retryDone.bambooBonus).toBe(2 + 3);
  });

  it('permet d’acheter le Micro de chant (95 🎋), les palettes et débloque collector-6 dès le 6e objet', () => {
    expect(ACCESSORY_CATALOG.length).toBe(15);
    expect(PALETTE_CATALOG.length).toBe(7);

    let state = createDefaultState();
    // Solde 0 -> achat glasses (25) refusé
    const unchanged = unlockOrEquipAccessory(state, 'glasses');
    expect(unchanged.progression.equippedAccessory).toBe('none');

    state = {
      ...state,
      progression: { ...state.progression, bamboos: 500 },
    };

    // Achat du micro de chant (95 🎋)
    state = unlockOrEquipAccessory(state, 'singing-mic');
    expect(state.progression.bamboos).toBe(405);
    expect(state.progression.equippedAccessory).toBe('singing-mic');
    expect(state.progression.unlockedAccessories).toContain('singing-mic');

    // Achat de 4 autres accessoires + 1 nouvelle palette (cerisier-sakura) -> total 6 objets -> collector-6 (Argent +6 🎋)
    state = unlockOrEquipAccessory(state, 'glasses'); // 25
    state = unlockOrEquipAccessory(state, 'flower'); // 30
    state = unlockOrEquipAccessory(state, 'scarf'); // 35
    state = unlockOrEquipAccessory(state, 'bowtie'); // 70
    expect(state.progression.unlockedBadges['collector-6']).toBeUndefined();

    state = unlockOrSelectPalette(state, 'cerisier-sakura'); // 110 -> 6e objet !
    expect(state.settings.colorPalette).toBe('cerisier-sakura');
    expect(state.progression.unlockedBadges['collector-6']).toBeDefined();
    // 405 - 25 - 30 - 35 - 70 - 110 + 6 (collector-6 Argent) = 141
    expect(state.progression.bamboos).toBe(141);

    // Rééquiper un accessoire possédé est gratuit
    state = unlockOrEquipAccessory(state, 'none');
    expect(state.progression.bamboos).toBe(141);
  });

  it('débloque les 8 compagnons selon les îles/niveaux et gère sélection + renommage individuel', () => {
    expect(SPECIES_CATALOG.length).toBe(8);
    let state = createDefaultState();

    expect(state.progression.unlockedSpecies).toEqual(['red-panda']);
    expect(getActiveMascotName(state)).toBe('Mochi');

    // Tenter d'équiper le chaton verrouillé -> sans effet
    expect(selectMascotSpecies(state, 'kitten').progression.equippedSpecies).toBe('red-panda');

    // Niveau XP 3 (200 XP) -> débloque kitten
    state = {
      ...state,
      progression: { ...state.progression, xp: 195 },
    };
    const lvl3Attempt = applyAttemptWithRewards(state, 'vocab-operations', 1, true, {
      mode: 'mixed',
      skillTag: 'somme',
    });
    state = lvl3Attempt.state;
    expect(lvl3Attempt.newSpecies).toContain('kitten');
    expect(state.progression.unlockedSpecies).toContain('kitten');

    // Équiper et renommer individuellement sans écraser le nom du panda roux
    state = selectMascotSpecies(state, 'kitten');
    expect(getActiveMascotName(state)).toBe('Plume');
    expect(state.profile.mascotName).toBe('Plume');

    state = renameMascotSpecies(state, 'kitten', 'Brioche');
    expect(getActiveMascotName(state)).toBe('Brioche');
    expect(state.profile.mascotName).toBe('Brioche');
    expect(state.progression.mascotNames['red-panda']).toBe('Mochi');

    // Revenir sur panda roux -> retrouve son nom "Mochi"
    state = selectMascotSpecies(state, 'red-panda');
    expect(getActiveMascotName(state)).toBe('Mochi');

    // 8 ⭐ sur l'Île 1 (vocab-operations 6 ⭐ + priorites-operatoires 2 ⭐) -> giant-panda & wolf
    for (const diff of [1, 2] as const) {
      for (let i = 0; i < 20; i += 1) {
        const res = applyAttemptWithRewards(state, 'vocab-operations', diff, true, {
          mode: 'mixed',
          skillTag: i % 2 === 0 ? 'somme' : 'produit',
        });
        state = res.state;
      }
    }
    for (let i = 0; i < 15; i += 1) {
      const res = applyAttemptWithRewards(state, 'priorites-operatoires', 1, true, {
        mode: 'mixed',
        skillTag: i % 3 === 0 ? 'a' : i % 3 === 1 ? 'b' : 'c',
      });
      state = res.state;
    }
    expect(state.progression.unlockedSpecies).toEqual(
      expect.arrayContaining(['red-panda', 'kitten', 'giant-panda', 'wolf']),
    );

    // Vérifier progression des espèces restantes
    expect(getSpeciesProgress(state, 'dragon').unlocked).toBe(false);

    // Atteindre 65 ⭐ ou Niveau 15 -> dragon débloqué
    state = sanitizeAppState({
      ...state,
      progression: {
        ...state.progression,
        xp: 9200,
      },
    });
    expect(state.progression.unlockedSpecies).toContain('dragon');
  });

  it('migre proprement un ancien profil, copie mascotName et débloque rétroactivement les compagnons', () => {
    const legacy = {
      profile: { name: 'Jodie', mascotName: 'Rouxinette' },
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
    expect(loaded.profile.mascotName).toBe('Rouxinette');
    expect(loaded.progression.mascotNames['red-panda']).toBe('Rouxinette');
    expect(loaded.progression.equippedSpecies).toBe('red-panda');
    expect(loaded.progression.unlockedSpecies).toEqual(['red-panda']);
    expect(loaded.settings.colorPalette).toBe('peche-panda');
    expect(loaded.settings.timerEnabled).toBe(true);
    expect(loaded.progression.xp).toBe(96);
    expect(loaded.progression.bamboos).toBe(16);

    Reflect.deleteProperty(globalThis, 'window');

    // Migration avec déjà 8 ⭐ sur Île 1 -> giant-panda et wolf débloqués automatiquement
    let richState = createDefaultState();
    richState.profile.mascotName = 'Mochi';
    for (const modId of ['vocab-operations', 'priorites-operatoires', 'calcul-reflechi-divisibilite']) {
      for (let i = 0; i < 20; i += 1) {
        richState = recordAttempt(richState, modId, 1, true, {
          mode: 'mixed',
          skillTag: i % 3 === 0 ? 's1' : i % 3 === 1 ? 's2' : 's3',
        });
      }
    }
    const sanitized = sanitizeAppState(richState);
    expect(sanitized.progression.unlockedSpecies).toEqual(
      expect.arrayContaining(['red-panda', 'giant-panda', 'wolf']),
    );
  });

  it('gère le badge favori sur la carte de connexion et sa sanitisation', () => {
    let state = createDefaultState();
    // Badge non débloqué -> ignoré
    state = setFeaturedBadge(state, 'first-step');
    expect(state.profile.featuredBadgeId).toBeNull();

    // Débloquer first-step -> sélectionnable et conservé après sanitizeAppState
    state = applyAttemptWithRewards(state, 'vocab-operations', 1, true).state;
    state = setFeaturedBadge(state, 'first-step');
    expect(state.profile.featuredBadgeId).toBe('first-step');
    expect(sanitizeAppState(state).profile.featuredBadgeId).toBe('first-step');

    // Badge inexistant / non débloqué injecté dans un JSON -> purgé
    const tampered = sanitizeAppState({
      ...state,
      profile: { ...state.profile, featuredBadgeId: 'stars-100' },
    });
    expect(tampered.profile.featuredBadgeId).toBeNull();

    // Retrait explicite -> null
    state = setFeaturedBadge(state, null);
    expect(state.profile.featuredBadgeId).toBeNull();
  });
});
