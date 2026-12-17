import { describe, expect, it } from 'vitest';
import { applyAttemptWithRewards } from '../progression';
import {
  createDefaultState,
  getLevelMastery,
  getModuleStars,
  getTotalStars,
  isModuleMastered,
  isModuleValidated,
  recordAttempt,
  sanitizeAppState,
} from '../storage';

describe('Système à 3 Étoiles & Validation des niveaux', () => {
  it('applique la jauge plancher /15 et empêche le 100 % prématuré', () => {
    let state = createDefaultState();

    state = recordAttempt(state, 'vocab-operations', 1, true, {
      mode: 'mixed',
      skillTag: 'somme',
    });
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 7,
      count: 1,
      stars: 0,
      status: 'en-progres',
    });

    for (let i = 0; i < 3; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 27,
      count: 4,
      stars: 0,
      status: 'en-progres',
    });

    state = recordAttempt(state, 'vocab-operations', 1, true, {
      mode: 'mixed',
      skillTag: 'somme',
    });
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 33,
      count: 5,
      stars: 0,
      status: 'en-progres',
    });

    for (let i = 0; i < 5; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'produit',
      });
    }
    // 10/10 : 67 % vers ⭐⭐, et déjà ⭐ car ≥ 8 bonnes réponses et ≥ 60 %
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 67,
      count: 10,
      stars: 1,
      status: 'en-progres',
    });
  });

  it('exige 8 bonnes réponses et ≥ 60 % sur recentWindow pour ⭐', () => {
    let state = createDefaultState();

    // 7 bonnes réponses puis 6 erreurs -> 7/13 (54 %), pas d'étoile
    for (let i = 0; i < 7; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    }
    for (let i = 0; i < 6; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, false, { mode: 'fr-to-math' });
    }
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(0);

    // 8e bonne réponse -> 8/14 (57 %) : toujours < 60 %, donc encore 0 étoile
    state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(0);

    // 9e bonne réponse -> 9/15 = 60 % : ⭐ débloquée
    state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(1);
  });

  it('exige 15 questions, ≥ 80 % et diversité pour ⭐⭐ (bloque le contournement 14+1)', () => {
    let state = createDefaultState();

    // 14 questions en mono-mode sur une seule compétence + 1 seule en mode mixed -> bloqué à ⭐
    for (let i = 0; i < 14; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'fr-to-math',
        skillTag: 'somme',
      });
    }
    state = recordAttempt(state, 'vocab-operations', 1, true, {
      mode: 'mixed',
      skillTag: 'somme',
    });

    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      count: 15,
      mixedAnswered: 1,
      skillsMasteredCount: 1,
      stars: 1,
      status: 'en-progres',
    });

    // 4 questions supplémentaires en mode mixed (total mixedAnswered = 5) -> ⭐⭐ débloquée !
    for (let i = 0; i < 4; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      mixedAnswered: 5,
      stars: 2,
      status: 'maitrise',
    });

    // Cas alternatif : 15 questions avec 2 compétences distinctes sans mode mixed -> ⭐⭐ ok
    let altState = createDefaultState();
    for (let i = 0; i < 10; i += 1) {
      altState = recordAttempt(altState, 'vocab-operations', 2, true, {
        mode: 'fr-to-math',
        skillTag: 'somme',
      });
    }
    for (let i = 0; i < 5; i += 1) {
      altState = recordAttempt(altState, 'vocab-operations', 2, true, {
        mode: 'math-to-fr',
        skillTag: 'produit',
      });
    }
    expect(getLevelMastery(altState, 'vocab-operations', 2).stars).toBe(2);
  });

  it('exige 20 questions, ≥ 90 %, mixed ≥ 10 et 2 à 3 compétences selon le module pour ⭐⭐⭐', () => {
    // priorites-operatoires a 4 sous-modes hors mixed -> exige 3 skillTags
    let state = createDefaultState();
    for (let i = 0; i < 20; i += 1) {
      state = recordAttempt(state, 'priorites-operatoires', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'skill-a' : 'skill-b',
      });
    }
    expect(getLevelMastery(state, 'priorites-operatoires', 1)).toMatchObject({
      count: 20,
      mixedAnswered: 20,
      skillsMasteredCount: 2,
      minSkillsForThreeStars: 3,
      stars: 2,
    });

    // 3e compétence -> passe à ⭐⭐⭐
    state = recordAttempt(state, 'priorites-operatoires', 1, true, {
      mode: 'mixed',
      skillTag: 'skill-c',
    });
    expect(getLevelMastery(state, 'priorites-operatoires', 1).stars).toBe(3);

    // vocab-operations a 3 sous-modes hors mixed -> 2 skillTags suffisent
    let vocabState = createDefaultState();
    for (let i = 0; i < 20; i += 1) {
      vocabState = recordAttempt(vocabState, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }
    expect(getLevelMastery(vocabState, 'vocab-operations', 1)).toMatchObject({
      minSkillsForThreeStars: 2,
      stars: 3,
    });
  });

  it('exclut strictement les révisions d’erreurs du calcul de maîtrise et des étoiles', () => {
    let state = createDefaultState();

    // 7 bonnes en normal + 10 bonnes en révision d'erreurs -> toujours 0 étoile
    for (let i = 0; i < 7; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    for (let i = 0; i < 10; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'produit',
        isRetrySession: true,
      });
    }

    const info = getLevelMastery(state, 'vocab-operations', 1);
    expect(info.count).toBe(7);
    expect(info.stars).toBe(0);
    expect(state.stats.totalCorrect).toBe(17); // stats globales bien incrémentées
  });

  it('conserve les étoiles de façon monotone même après des erreurs ultérieures', () => {
    let state = createDefaultState();
    for (let i = 0; i < 15; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(2);

    // 10 erreurs de suite -> la forme récente baisse, mais les ⭐⭐ restent acquises
    for (let i = 0; i < 10; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, false, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    const after = getLevelMastery(state, 'vocab-operations', 1);
    expect(after.stars).toBe(2);
    expect(after.recentAccuracy).toBe(33);
  });

  it('attribue un bonus unique par étoile franchie (+2/+4/+6 🎋 et +15/+30/+50 XP)', () => {
    let state = createDefaultState();
    let totalStarXp = 0;
    let totalStarBamboos = 0;
    const gainedTiers: number[] = [];

    for (let i = 0; i < 20; i += 1) {
      const res = applyAttemptWithRewards(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
      state = res.state;
      if (res.starGain) {
        gainedTiers.push(res.starGain.newStars);
        totalStarXp += res.starGain.xpBonus;
        totalStarBamboos += res.starGain.bambooBonus;
      }
    }

    expect(gainedTiers).toEqual([1, 2, 3]);
    expect(totalStarXp).toBe(15 + 30 + 50);
    expect(totalStarBamboos).toBe(2 + 4 + 6);
  });

  it('migre sans perte l’ancien format boolean[] dans sanitizeAppState', () => {
    const legacy = {
      profile: { name: 'Jodie', mascotName: 'Mochi' },
      stats: {
        currentStreak: 3,
        bestStreak: 6,
        totalAnswered: 10,
        totalCorrect: 9,
        moduleMastery: {
          'vocab-operations': {
            1: [true, true, true, true, true, true, true, true, false, true],
            2: [true, true],
            3: [],
          },
        },
      },
    };

    const sanitized = sanitizeAppState(legacy);
    const l1 = getLevelMastery(sanitized, 'vocab-operations', 1);
    const l2 = getLevelMastery(sanitized, 'vocab-operations', 2);

    expect(l1.count).toBe(10);
    expect(l1.totalCorrect).toBe(9);
    expect(l1.stars).toBe(1); // 9 bonnes et 90 % -> ⭐ méritée, mais pas ⭐⭐ (car < 15)
    expect(l1.percent).toBe(60); // 9 / 15
    expect(l2.count).toBe(2);
    expect(l2.stars).toBe(0);
  });

  it('calcule correctement getModuleStars, getTotalStars, isModuleValidated et isModuleMastered', () => {
    let state = createDefaultState();

    // Valider N1 (⭐⭐) et N2 (⭐⭐) sur vocab-operations
    for (const lvl of [1, 2] as const) {
      for (let i = 0; i < 15; i += 1) {
        state = recordAttempt(state, 'vocab-operations', lvl, true, {
          mode: 'mixed',
          skillTag: 'somme',
        });
      }
    }

    expect(getModuleStars(state, 'vocab-operations')).toEqual({ earned: 4, max: 9 });
    expect(getTotalStars(state)).toEqual({ earned: 4, max: 126 });
    expect(isModuleValidated(state, 'vocab-operations')).toBe(true);
    expect(isModuleMastered(state, 'vocab-operations')).toBe(false);

    // Valider N3 (⭐⭐) -> chapitre 100 % maîtrisé
    for (let i = 0; i < 15; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 3, true, {
        mode: 'mixed',
        skillTag: 'produit',
      });
    }
    expect(getModuleStars(state, 'vocab-operations')).toEqual({ earned: 6, max: 9 });
    expect(isModuleMastered(state, 'vocab-operations')).toBe(true);
  });
});
