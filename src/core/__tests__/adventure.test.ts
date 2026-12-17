import { describe, expect, it } from 'vitest';
import {
  applyLighthouseOutcome,
  buildLighthouseExercises,
  getAdventureSummary,
  getIslandStatus,
  getMainQuestProgress,
  getMascotMilestoneMessage,
  ISLANDS_CATALOG,
  isLevelUnlocked,
  openEligibleChests,
  setFreeAccessMode,
  setParentPin,
  toggleIslandOverride,
  verifyParentPin,
} from '../adventure';
import { applyAttemptWithRewards, applySessionCompletionRewards } from '../progression';
import { createDefaultState, recordAttempt, sanitizeAppState } from '../storage';
import type { AppState, Difficulty, SessionAttempt, SessionSummary } from '../types';

function earnStars(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
  targetStars: 1 | 2 | 3,
): AppState {
  let next = state;
  const count = targetStars === 1 ? 8 : targetStars === 2 ? 15 : 20;
  for (let i = 0; i < count; i += 1) {
    next = recordAttempt(next, moduleId, difficulty, true, {
      mode: 'mixed',
      skillTag: `skill-${i % 3}`,
    });
  }
  return next;
}

describe('adventure engine', () => {
  it('gère le losange à 2 routes : accès précoce 2N/2S à 8 ⭐ et blocage de la Citadelle sans 12 ⭐ Nord + 12 ⭐ Sud', () => {
    let state = createDefaultState();
    expect(ISLANDS_CATALOG.length).toBe(6);

    expect(getIslandStatus(state, 'island-1').isAccessible).toBe(true);
    expect(getIslandStatus(state, 'island-2n').isAccessible).toBe(false);
    expect(getIslandStatus(state, 'island-2s').isAccessible).toBe(false);

    // 7 ⭐ sur l'Île 1 -> 2N et 2S toujours verrouillées
    state = earnStars(state, 'vocab-operations', 1, 3); // 3
    state = earnStars(state, 'priorites-operatoires', 1, 3); // 6
    state = earnStars(state, 'calcul-reflechi-divisibilite', 1, 1); // 7
    expect(getIslandStatus(state, 'island-1').starsEarned).toBe(7);
    expect(getIslandStatus(state, 'island-2s').isAccessible).toBe(false);

    // +1 ⭐ -> 8 ⭐ sur l'Île 1 -> 2N et 2S se débloquent simultanément (accès géométrie rapide)
    state = earnStars(state, 'calcul-reflechi-divisibilite', 2, 1);
    expect(getIslandStatus(state, 'island-1').starsEarned).toBe(8);
    expect(getIslandStatus(state, 'island-2n').naturallyUnlocked).toBe(true);
    expect(getIslandStatus(state, 'island-2s').naturallyUnlocked).toBe(true);

    // 3N nécessite 20 ⭐ total ET ≥ 6 ⭐ sur 2N ; 3S nécessite 20 ⭐ total ET ≥ 6 ⭐ sur 2S
    state = earnStars(state, 'nombres-relatifs', 1, 3);
    state = earnStars(state, 'fractions-comparaisons', 1, 3); // 2N = 6 ⭐, total = 14 ⭐
    expect(getIslandStatus(state, 'island-3n').naturallyUnlocked).toBe(false);

    state = earnStars(state, 'vocab-operations', 2, 3);
    state = earnStars(state, 'priorites-operatoires', 2, 3); // total = 20 ⭐
    expect(getIslandStatus(state, 'island-3n').naturallyUnlocked).toBe(true);
    expect(getIslandStatus(state, 'island-3s').naturallyUnlocked).toBe(false);

    // Citadelle (6) exige 45 ⭐ total + 12 ⭐ Nord (2N+3N) + 12 ⭐ Sud (2S+3S)
    state = earnStars(state, 'nombres-relatifs', 2, 3);
    state = earnStars(state, 'fractions-comparaisons', 2, 3); // Nord = 12 ⭐
    state = earnStars(state, 'vocab-operations', 3, 3);
    state = earnStars(state, 'priorites-operatoires', 3, 3);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 3, 3);
    state = earnStars(state, 'proportionnalite-pourcentages', 1, 3);
    state = earnStars(state, 'statistiques-probabilites', 1, 3); // >= 45 ⭐ mais Sud = 0 ⭐
    expect(getIslandStatus(state, 'island-6').naturallyUnlocked).toBe(false);
    expect(getIslandStatus(state, 'island-6').missingReasons).toEqual(
      expect.arrayContaining([expect.stringContaining('Voie Sud')]),
    );

    // Débloquer 12 ⭐ en Voie Sud -> Citadelle ouverte !
    state = earnStars(state, 'reperage-symetrie-centrale', 1, 3);
    state = earnStars(state, 'reperage-symetrie-centrale', 2, 3);
    state = earnStars(state, 'angles-parallelisme', 1, 3);
    state = earnStars(state, 'angles-parallelisme', 2, 3); // Sud = 12 ⭐
    expect(getIslandStatus(state, 'island-6').naturallyUnlocked).toBe(true);
  });

  it('verrouille N2 et N3 jusqu’à obtenir ⭐ au niveau précédent et respecte le mode Accès libre', () => {
    let state = createDefaultState();

    // Île 1 ouverte : N1 accessible, N2 et N3 verrouillés
    expect(isLevelUnlocked(state, 'vocab-operations', 1).unlocked).toBe(true);
    expect(isLevelUnlocked(state, 'vocab-operations', 2).unlocked).toBe(false);
    expect(isLevelUnlocked(state, 'vocab-operations', 3).unlocked).toBe(false);

    // Île 2S verrouillée : même N1 bloqué
    expect(isLevelUnlocked(state, 'angles-parallelisme', 1).unlocked).toBe(false);

    // Obtenir ⭐ en N1 sur vocab-operations -> N2 débloqué, N3 toujours bloqué
    state = earnStars(state, 'vocab-operations', 1, 1);
    expect(isLevelUnlocked(state, 'vocab-operations', 2).unlocked).toBe(true);
    expect(isLevelUnlocked(state, 'vocab-operations', 3).unlocked).toBe(false);

    // Obtenir ⭐ en N2 -> N3 débloqué
    state = earnStars(state, 'vocab-operations', 2, 1);
    expect(isLevelUnlocked(state, 'vocab-operations', 3).unlocked).toBe(true);

    // Mode Accès libre lève tous les cadenas
    const freeState = setFreeAccessMode(createDefaultState(), true);
    expect(isLevelUnlocked(freeState, 'angles-parallelisme', 3).unlocked).toBe(true);
    expect(isLevelUnlocked(freeState, 'pensee-informatique', 3).unlocked).toBe(true);
  });

  it('gère le Phare d’île (10 q. mixtes, validation ≥ 8/10, +10 🎋, +40 XP, badges lighthouse-1 et lighthouse-all)', () => {
    let state = createDefaultState();

    // Phare verrouillé tant que les 3 chapitres de l'Île 1 n'ont pas ⭐ chacun
    state = earnStars(state, 'vocab-operations', 1, 1);
    state = earnStars(state, 'priorites-operatoires', 1, 1);
    expect(getIslandStatus(state, 'island-1').lighthouseUnlocked).toBe(false);

    state = earnStars(state, 'calcul-reflechi-divisibilite', 1, 1);
    expect(getIslandStatus(state, 'island-1').lighthouseUnlocked).toBe(true);

    // buildLighthouseExercises produit 10 exercices répartis équitablement (île à 3 et 2 chapitres)
    const exIsland1 = buildLighthouseExercises('island-1');
    expect(exIsland1).toHaveLength(10);
    const modSet1 = new Set(exIsland1.map((e) => e.moduleId));
    expect(modSet1.size).toBe(3);

    const exIsland2s = buildLighthouseExercises('island-2s');
    expect(exIsland2s).toHaveLength(10);
    expect(exIsland2s.filter((e) => e.moduleId === 'reperage-symetrie-centrale')).toHaveLength(5);
    expect(exIsland2s.filter((e) => e.moduleId === 'angles-parallelisme')).toHaveLength(5);

    const toAttempts = (exercises: typeof exIsland1, wins: number): SessionAttempt[] =>
      exercises.map((ex, idx) => ({
        exercise: ex,
        timestamp: '2026-12-17T00:00:00.000Z',
        result: {
          isCorrect: idx < wins,
          feedback: idx < wins ? 'OK' : 'KO',
          expectedDisplay: { kind: 'text', value: '1' },
          userDisplay: { kind: 'text', value: idx < wins ? '1' : '0' },
        },
      }));

    // Score 7/10 -> échec, phare non allumé
    const failRes = applyLighthouseOutcome(state, 'island-1', toAttempts(exIsland1, 7));
    expect(failRes.outcome.passed).toBe(false);
    expect(failRes.state.adventure.litLighthouses).toEqual([]);

    // Score 8/10 via applySessionCompletionRewards -> phare allumé + +10 🎋 + +40 XP + badge lighthouse-1 (+3 🎋)
    const attemptsPass = toAttempts(exIsland1, 8);
    const summaryPass: SessionSummary = {
      moduleId: 'lighthouse-island-1',
      moduleTitle: 'Phare — Atoll des Bambous',
      difficulty: 2,
      modeLabel: 'Défi du Phare (10 q.)',
      startedAt: '2026-12-17T00:00:00.000Z',
      endedAt: '2026-12-17T00:03:00.000Z',
      durationSeconds: 180,
      bestStreakInSession: 8,
      attempts: attemptsPass,
    };

    // On isole uniquement l'obtention du badge Phare lors du bilan
    state = {
      ...state,
      progression: {
        ...state.progression,
        unlockedBadges: {
          'first-step': '2026-12-16T10:00:00.000Z',
          'streak-3': '2026-12-16T10:00:00.000Z',
          'streak-5': '2026-12-16T10:00:00.000Z',
          'streak-10': '2026-12-16T10:00:00.000Z',
          'streak-20': '2026-12-16T10:00:00.000Z',
        },
      },
    };

    const done1 = applySessionCompletionRewards(state, summaryPass, false, {
      lighthouseIslandId: 'island-1',
    });
    state = done1.state;
    expect(done1.lighthouseOutcome?.newlyLit).toBe(true);
    expect(done1.newBadges).toEqual(['lighthouse-1']);
    expect(state.adventure.litLighthouses).toEqual(['island-1']);
    // Bonus session (15 XP + 2 🎋) + Phare (40 XP + 10 🎋) + badge Bronze (+3 🎋)
    expect(done1.xpBonus).toBe(55);
    expect(done1.bambooBonus).toBe(15);

    // Rejouer le phare déjà allumé ne donne pas une seconde fois les +10 🎋
    const doneAgain = applySessionCompletionRewards(state, summaryPass, false, {
      lighthouseIslandId: 'island-1',
    });
    expect(doneAgain.lighthouseOutcome?.newlyLit).toBe(false);
    expect(doneAgain.bambooBonus).toBe(2);

    // Allumer le 6e phare -> badge Or lighthouse-all
    state = {
      ...state,
      adventure: {
        ...state.adventure,
        litLighthouses: ['island-1', 'island-2n', 'island-2s', 'island-3n', 'island-3s'],
      },
    };
    const done6 = applySessionCompletionRewards(state, summaryPass, false, {
      lighthouseIslandId: 'island-6',
    });
    expect(done6.newBadges).toContain('lighthouse-all');
  });

  it('ouvre les coffres à 75 % exactement une fois et jamais sous override parent seul', () => {
    let state = createDefaultState();

    // 20 ⭐ sur l'Île 1 (seuil 21 ⭐) -> coffre fermé
    state = earnStars(state, 'vocab-operations', 1, 3);
    state = earnStars(state, 'vocab-operations', 2, 3);
    state = earnStars(state, 'vocab-operations', 3, 3); // 9
    state = earnStars(state, 'priorites-operatoires', 1, 3);
    state = earnStars(state, 'priorites-operatoires', 2, 3);
    state = earnStars(state, 'priorites-operatoires', 3, 3); // 18
    state = earnStars(state, 'calcul-reflechi-divisibilite', 1, 2); // 20 ⭐
    expect(getIslandStatus(state, 'island-1').chestEligible).toBe(false);

    // Une bonne réponse de plus pour atteindre ⭐⭐⭐ en calcul-reflechi-divisibilite (20 q. pour 3 ⭐)
    // D'abord compléter à 19 q. puis déclencher le 21e ⭐ via applyAttemptWithRewards
    for (let i = 0; i < 4; i += 1) {
      state = recordAttempt(state, 'calcul-reflechi-divisibilite', 1, true, {
        mode: 'mixed',
        skillTag: `skill-${i % 3}`,
      });
    }
    const triggerChest = applyAttemptWithRewards(state, 'calcul-reflechi-divisibilite', 1, true, {
      mode: 'mixed',
      skillTag: 'skill-2',
    });
    state = triggerChest.state;
    expect(getIslandStatus(state, 'island-1').starsEarned).toBe(21);
    expect(triggerChest.chestsOpened).toEqual([
      { islandId: 'island-1', islandName: 'Atoll des Bambous', bamboos: 20 },
    ]);
    expect(state.adventure.openedChests).toEqual(['island-1']);

    // Deuxième appel -> aucun doublon
    const secondCheck = openEligibleChests(state);
    expect(secondCheck.chestsOpened).toEqual([]);
    expect(secondCheck.bambooBonus).toBe(0);

    // Override parental sur 3N avec 14 ⭐ sur 3N mais sans les 6 ⭐ sur 2N requis -> coffre reste fermé !
    let overridden = createDefaultState();
    overridden = toggleIslandOverride(overridden, 'island-3n');
    overridden = earnStars(overridden, 'proportionnalite-pourcentages', 1, 3);
    overridden = earnStars(overridden, 'proportionnalite-pourcentages', 2, 3);
    overridden = earnStars(overridden, 'statistiques-probabilites', 1, 3);
    overridden = earnStars(overridden, 'statistiques-probabilites', 2, 3);
    expect(getIslandStatus(overridden, 'island-3n').isRevisionAccess).toBe(true);
    expect(getIslandStatus(overridden, 'island-3n').chestEligible).toBe(false);
    expect(openEligibleChests(overridden).chestsOpened).toEqual([]);
  });

  it('gère l’override parent, le code PIN 4 chiffres et la migration rétrocompatible', () => {
    let state = createDefaultState();
    state = toggleIslandOverride(state, 'island-2s');
    state = setParentPin(state, '1234');
    expect(state.adventure.overrideUnlockedIslands).toEqual(['island-2s']);
    expect(verifyParentPin(state, '1234')).toBe(true);
    expect(verifyParentPin(state, '0000')).toBe(false);
    expect(getIslandStatus(state, 'island-2s').isAccessible).toBe(true);
    expect(getIslandStatus(state, 'island-2s').isRevisionAccess).toBe(true);
    // La mascotte Loup des étoiles n'est PAS débloquée par l'override
    expect(state.progression.unlockedSpecies).toEqual(['red-panda']);

    // Migration d'un ancien état sans champ adventure
    const legacyRaw = { ...state } as Record<string, unknown>;
    delete legacyRaw.adventure;
    const sanitized = sanitizeAppState(legacyRaw);
    expect(sanitized.adventure).toEqual({
      litLighthouses: [],
      openedChests: [],
      overrideUnlockedIslands: [],
      freeAccessMode: false,
    });
    expect(getAdventureSummary(sanitized).unlockedIslandsCount).toBe(1);
  });

  it('suit la Quête des 6 Phares, les intitulés des îles, le prochain cap et les messages d’étape', () => {
    for (const isl of ISLANDS_CATALOG) {
      expect(isl.name.length).toBeGreaterThan(0);
      expect(isl.shortName.length).toBeGreaterThan(0);
      expect(isl.mathSubtitle.length).toBeGreaterThan(0);
    }

    expect(ISLANDS_CATALOG.map((isl) => isl.name)).toEqual([
      'Atoll des Bambous',
      'Fjord des Glaces',
      'Cap de la Boussole',
      'Port des Marchands',
      'Cité des Bâtisseurs',
      'Citadelle des Étoiles',
    ]);

    let state = createDefaultState();
    const initialQuest = getMainQuestProgress(state);
    expect(initialQuest.phase).toBe('awakening');
    expect(initialQuest.isMainVictory).toBe(false);
    expect(initialQuest.isLegendVictory).toBe(false);
    expect(initialQuest.victoryTitle).toBeNull();
    expect(initialQuest.nextTargetIslandId).toBe('island-1');
    expect(initialQuest.nextStepLabel).toContain('Atoll des Bambous');

    // Débloquer les 3 chapitres de l'Île 1 rend son phare prêt
    state = earnStars(state, 'vocab-operations', 1, 1);
    state = earnStars(state, 'priorites-operatoires', 1, 1);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 1, 1);
    expect(getMainQuestProgress(state).nextStepLabel).toContain('Défi du Phare prêt');

    // 1 phare -> exploring ; 3 phares -> halfway ; 5 phares -> final-approach
    state.adventure.litLighthouses = ['island-1'];
    expect(getMainQuestProgress(state).phase).toBe('exploring');

    state.adventure.litLighthouses = ['island-1', 'island-2n', 'island-2s'];
    expect(getMainQuestProgress(state).phase).toBe('halfway');

    state.adventure.litLighthouses = [
      'island-1',
      'island-2n',
      'island-2s',
      'island-3n',
      'island-3s',
    ];
    expect(getMainQuestProgress(state).phase).toBe('final-approach');

    // 6 phares -> Victoire principale ("Maître des Phares")
    state.adventure.litLighthouses = [
      'island-1',
      'island-2n',
      'island-2s',
      'island-3n',
      'island-3s',
      'island-6',
    ];
    const victoryQuest = getMainQuestProgress(state);
    expect(victoryQuest.phase).toBe('victory');
    expect(victoryQuest.isMainVictory).toBe(true);
    expect(victoryQuest.isLegendVictory).toBe(false);
    expect(victoryQuest.victoryTitle).toBe('Maître des Phares');
    expect(victoryQuest.nextStepLabel).toContain('Fin Légende');

    // 6 phares + 6 coffres -> Fin Légende ("Légende de l’Archipel")
    state.adventure.openedChests = [
      'island-1',
      'island-2n',
      'island-2s',
      'island-3n',
      'island-3s',
      'island-6',
    ];
    const legendQuest = getMainQuestProgress(state);
    expect(legendQuest.phase).toBe('legend');
    expect(legendQuest.isLegendVictory).toBe(true);
    expect(legendQuest.victoryTitle).toBe('Légende de l’Archipel');

    // Messages d'étape de la mascotte
    expect(getMascotMilestoneMessage({ litCount: 1, openedChestsCount: 0 })).toBeNull();
    expect(
      getMascotMilestoneMessage({
        litCount: 3,
        openedChestsCount: 0,
        newlyLitIslandName: 'Cap de la Boussole',
      }),
    ).toContain('3/6 phares');
    expect(
      getMascotMilestoneMessage({
        litCount: 0,
        openedChestsCount: 0,
        newlyUnlockedIslandNames: ['Fjord des Glaces', 'Cap de la Boussole'],
      }),
    ).toContain('Fjord des Glaces');
    expect(
      getMascotMilestoneMessage({
        litCount: 6,
        openedChestsCount: 6,
        newlyOpenedChestNames: ['Citadelle des Étoiles'],
      }),
    ).toContain('Légende');
  });
});
