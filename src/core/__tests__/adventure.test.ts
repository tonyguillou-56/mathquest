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
  setFreeAccessMode,
  setParentPin,
  toggleIslandOverride,
  verifyParentPin,
} from '../adventure';
import { applySessionCompletionRewards } from '../progression';
import { createDefaultState, recordAttempt, sanitizeAppState } from '../storage';
import type { AppState, Difficulty, SessionAttempt, SessionSummary } from '../types';

function earnStars(
  state: AppState,
  moduleId: string,
  difficulty: Difficulty,
  targetStars: 1 | 2 | 3,
): AppState {
  let next = state;
  const count = targetStars === 1 ? 5 : targetStars === 2 ? 10 : 15;
  for (let i = 0; i < count; i += 1) {
    next = recordAttempt(next, moduleId, difficulty, true, {
      mode: 'mixed',
      skillTag: `skill-${i % 3}`,
    });
  }
  return next;
}

describe('adventure engine', () => {
  it('gère le losange à 2 routes : accès précoce 2N/2S à 6 ⭐ et blocage de la Citadelle sans 8 ⭐ Nord + 8 ⭐ Sud', () => {
    let state = createDefaultState();
    expect(ISLANDS_CATALOG.length).toBe(6);

    expect(getIslandStatus(state, 'island-1').isAccessible).toBe(true);
    expect(getIslandStatus(state, 'island-2n').isAccessible).toBe(false);
    expect(getIslandStatus(state, 'island-2s').isAccessible).toBe(false);

    // 5 ⭐ sur l'Île 1 -> 2N et 2S toujours verrouillées
    state = earnStars(state, 'vocab-operations', 1, 1); // 1
    state = earnStars(state, 'vocab-operations', 2, 2); // 3
    state = earnStars(state, 'priorites-operatoires', 1, 1); // 4
    state = earnStars(state, 'calcul-reflechi-divisibilite', 1, 1); // 5
    expect(getIslandStatus(state, 'island-1').starsEarned).toBe(5);
    expect(getIslandStatus(state, 'island-2s').isAccessible).toBe(false);

    // +1 ⭐ -> 6 ⭐ sur l'Île 1 -> 2N et 2S se débloquent simultanément (accès géométrie rapide)
    state = earnStars(state, 'priorites-operatoires', 2, 1); // +1 -> 6
    expect(getIslandStatus(state, 'island-1').starsEarned).toBe(6);
    expect(getIslandStatus(state, 'island-2n').naturallyUnlocked).toBe(true);
    expect(getIslandStatus(state, 'island-2s').naturallyUnlocked).toBe(true);

    // 3N nécessite 14 ⭐ total ET ≥ 4 ⭐ sur 2N ; 3S nécessite 14 ⭐ total ET ≥ 4 ⭐ sur 2S
    state = earnStars(state, 'nombres-relatifs', 1, 1);
    state = earnStars(state, 'nombres-relatifs', 2, 2); // 3
    state = earnStars(state, 'fractions-comparaisons', 1, 1); // 2N = 4 ⭐, total = 10 ⭐
    expect(getIslandStatus(state, 'island-3n').naturallyUnlocked).toBe(false);

    state = earnStars(state, 'priorites-operatoires', 2, 2); // +1 -> total = 11
    state = earnStars(state, 'vocab-operations', 3, 3); // +3 -> total = 14 ⭐
    expect(getIslandStatus(state, 'island-3n').naturallyUnlocked).toBe(true);
    expect(getIslandStatus(state, 'island-3s').naturallyUnlocked).toBe(false);

    // Citadelle (6) exige 30 ⭐ total + 8 ⭐ Nord (2N+3N) + 8 ⭐ Sud (2S+3S)
    state = earnStars(state, 'fractions-comparaisons', 2, 2); // +2
    state = earnStars(state, 'proportionnalite-pourcentages', 1, 1);
    state = earnStars(state, 'proportionnalite-pourcentages', 2, 2); // Nord >= 8 ⭐
    state = earnStars(state, 'priorites-operatoires', 3, 3);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 2, 2);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 3, 3);
    state = earnStars(state, 'statistiques-probabilites', 1, 1);
    state = earnStars(state, 'statistiques-probabilites', 2, 2); // >= 30 ⭐ mais Sud = 0 ⭐
    expect(getIslandStatus(state, 'island-6').naturallyUnlocked).toBe(false);
    expect(getIslandStatus(state, 'island-6').missingReasons).toEqual(
      expect.arrayContaining([expect.stringContaining('Voie Sud')]),
    );

    // Débloquer 8 ⭐ en Voie Sud -> Citadelle ouverte !
    state = earnStars(state, 'reperage-symetrie-centrale', 1, 1);
    state = earnStars(state, 'reperage-symetrie-centrale', 2, 2);
    state = earnStars(state, 'reperage-symetrie-centrale', 3, 2); // 5 ⭐
    state = earnStars(state, 'angles-parallelisme', 1, 1);
    state = earnStars(state, 'angles-parallelisme', 2, 2); // Sud = 8 ⭐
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

  it('verrouille le Phare jusqu’au Niveau 2 complet (2/2 ⭐) sur chaque chapitre et crédite +25 🎋 / +60 XP + compagnon gardien', () => {
    let state = createDefaultState();

    // Uniquement Niveau 1 sur les 3 chapitres de l'Île 1 -> Phare toujours verrouillé !
    state = earnStars(state, 'vocab-operations', 1, 1);
    state = earnStars(state, 'priorites-operatoires', 1, 1);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 1, 1);
    expect(getIslandStatus(state, 'island-1').lighthouseUnlocked).toBe(false);
    expect(getIslandStatus(state, 'island-1').chaptersReadyForLighthouse).toBe(0);

    // Niveau 2 complet (2/2 ⭐) sur 2 chapitres + 1/2 ⭐ sur le 3e -> encore verrouillé
    state = earnStars(state, 'vocab-operations', 2, 2);
    state = earnStars(state, 'priorites-operatoires', 2, 2);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 2, 1);
    expect(getIslandStatus(state, 'island-1').lighthouseUnlocked).toBe(false);
    expect(getIslandStatus(state, 'island-1').chaptersReadyForLighthouse).toBe(2);
    expect(getIslandStatus(state, 'island-1').missingLighthouseModuleIds).toEqual([
      'calcul-reflechi-divisibilite',
    ]);

    // Compléter le Niveau 2 sur calcul-reflechi-divisibilite -> Phare débloqué !
    state = earnStars(state, 'calcul-reflechi-divisibilite', 2, 2);
    expect(getIslandStatus(state, 'island-1').lighthouseUnlocked).toBe(true);
    expect(getIslandStatus(state, 'island-1').chaptersReadyForLighthouse).toBe(3);

    // buildLighthouseExercises produit 10 exercices orientés N2 (3 N1 + 7 N2, et 2 N1 + 6 N2 + 2 N3 sur la Citadelle)
    const exIsland1 = buildLighthouseExercises('island-1');
    expect(exIsland1).toHaveLength(10);
    expect(new Set(exIsland1.map((e) => e.moduleId)).size).toBe(3);
    expect(exIsland1.filter((e) => e.difficulty === 2)).toHaveLength(7);

    const exIsland6 = buildLighthouseExercises('island-6');
    expect(exIsland6).toHaveLength(10);
    expect(exIsland6.filter((e) => e.difficulty === 3)).toHaveLength(2);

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

    // Score 8/10 -> phare allumé + +25 🎋 + +60 XP + badge lighthouse-1 (+3 🎋) + gardien Panda géant !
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
          'master-level': '2026-12-16T10:00:00.000Z',
          'master-5': '2026-12-16T10:00:00.000Z',
          'domain-calcul': '2026-12-16T10:00:00.000Z',
          'fifty-correct': '2026-12-16T10:00:00.000Z',
        },
      },
    };

    const done1 = applySessionCompletionRewards(state, summaryPass, false, {
      lighthouseIslandId: 'island-1',
    });
    state = done1.state;
    expect(done1.lighthouseOutcome?.newlyLit).toBe(true);
    expect(done1.newBadges).toEqual(['lighthouse-1']);
    expect(done1.newSpecies).toContain('giant-panda');
    expect(state.adventure.litLighthouses).toEqual(['island-1']);
    // Bonus session (15 XP + 2 🎋) + Phare (60 XP + 25 🎋) + badge Bronze (+3 🎋)
    expect(done1.xpBonus).toBe(75);
    expect(done1.bambooBonus).toBe(30);

    // Rejouer le phare déjà allumé ne redonne pas les +25 🎋
    const doneAgain = applySessionCompletionRewards(state, summaryPass, false, {
      lighthouseIslandId: 'island-1',
    });
    expect(doneAgain.lighthouseOutcome?.newlyLit).toBe(false);
    expect(doneAgain.bambooBonus).toBe(2);

    // Allumer le 6e phare -> badge Or lighthouse-all + Petit Dragon Céleste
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
    expect(done6.newSpecies).toContain('dragon');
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

  it('suit la Quête des 6 Phares et la Fin Légende (6/6 Phares + 84/84 ⭐ = 100 %)', () => {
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
    expect(initialQuest.totalStarsMax).toBe(84);
    expect(initialQuest.nextTargetIslandId).toBe('island-1');
    expect(initialQuest.nextStepLabel).toContain('Niveau 2');

    // Débloquer N2 complet sur les 3 chapitres de l'Île 1 rend son phare prêt
    state = earnStars(state, 'vocab-operations', 2, 2);
    state = earnStars(state, 'priorites-operatoires', 2, 2);
    state = earnStars(state, 'calcul-reflechi-divisibilite', 2, 2);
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

    // 6 phares sans les 84 ⭐ -> Victoire principale ("Maître des Phares")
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
    expect(victoryQuest.nextStepLabel).toContain('Fin Légende (100 %)');

    // Compléter les 84/84 ⭐ (N1 1⭐ + N2 2⭐ + N3 3⭐ sur tous les modules) -> Fin Légende
    for (const isl of ISLANDS_CATALOG) {
      for (const modId of isl.moduleIds) {
        state = earnStars(state, modId, 1, 1);
        state = earnStars(state, modId, 2, 2);
        state = earnStars(state, modId, 3, 3);
      }
    }
    const legendQuest = getMainQuestProgress(state);
    expect(legendQuest.totalStarsEarned).toBe(84);
    expect(legendQuest.phase).toBe('legend');
    expect(legendQuest.isLegendVictory).toBe(true);
    expect(legendQuest.victoryTitle).toBe('Légende de l’Archipel');

    // Messages d'étape de la mascotte
    expect(
      getMascotMilestoneMessage({ litCount: 1, totalStarsEarned: 10, totalStarsMax: 84 }),
    ).toBeNull();
    expect(
      getMascotMilestoneMessage({
        litCount: 3,
        totalStarsEarned: 35,
        totalStarsMax: 84,
        newlyLitIslandName: 'Cap de la Boussole',
      }),
    ).toContain('3/6 phares');
    expect(
      getMascotMilestoneMessage({
        litCount: 0,
        totalStarsEarned: 6,
        totalStarsMax: 84,
        newlyUnlockedIslandNames: ['Fjord des Glaces', 'Cap de la Boussole'],
      }),
    ).toContain('Fjord des Glaces');
    expect(
      getMascotMilestoneMessage({
        litCount: 6,
        totalStarsEarned: 84,
        totalStarsMax: 84,
        justEarnedStar: true,
      }),
    ).toContain('Légende de l’Archipel');
  });
});
