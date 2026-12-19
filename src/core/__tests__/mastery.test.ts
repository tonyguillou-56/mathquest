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

describe('Système d’Étoiles 1+2+3 & Validation des niveaux', () => {
  it('valide rapidement le Niveau 1 (1/1 ⭐ dès 5 bonnes réponses ≥ 75 %)', () => {
    let state = createDefaultState();

    state = recordAttempt(state, 'vocab-operations', 1, true, {
      mode: 'mixed',
      skillTag: 'somme',
    });
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 20,
      count: 1,
      targetCount: 5,
      stars: 0,
      maxStars: 1,
      status: 'en-progres',
    });

    for (let i = 0; i < 3; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 80,
      count: 4,
      stars: 0,
      maxStars: 1,
      status: 'en-progres',
    });

    // 5e bonne réponse -> 1/1 ⭐ immédiat, Niveau 1 complet !
    state = recordAttempt(state, 'vocab-operations', 1, true, {
      mode: 'mixed',
      skillTag: 'produit',
    });
    expect(getLevelMastery(state, 'vocab-operations', 1)).toMatchObject({
      percent: 100,
      count: 5,
      stars: 1,
      maxStars: 1,
      status: 'maitrise',
    });
  });

  it('exige 5 bonnes réponses et ≥ 75 % sur la fenêtre récente pour ⭐ en N1', () => {
    let state = createDefaultState();

    // 4 bonnes + 2 erreurs -> 4/6 (67 %), pas d'étoile
    for (let i = 0; i < 4; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    }
    for (let i = 0; i < 2; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, false, { mode: 'fr-to-math' });
    }
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(0);

    // 5e bonne réponse -> fenêtre 5 récentes = [true, true, false, false, true] = 3/5 = 60 % (< 75 %) -> toujours 0 ⭐
    state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(0);

    // Encore 2 bonnes réponses -> fenêtre 5 récentes = [false, true, true, true] -> [true, true, true, true, false]?
    // Vérifions après 2 de plus : derniers 5 = [false, true, true, true, true]? Wait: 4T,2F,1T -> derniers 5 = [T,T,F,F,T], +1T -> [T,F,F,T,T] (3/5=60%), +1T -> [F,F,T,T,T] (3/5=60%), +1T -> [F,T,T,T,T] (4/5=80% >= 75%)!
    state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(0);
    state = recordAttempt(state, 'vocab-operations', 1, true, { mode: 'fr-to-math' });
    expect(getLevelMastery(state, 'vocab-operations', 1).stars).toBe(1);
  });

  it('exige 10 questions, ≥ 80 % et diversité pour ⭐⭐ en Niveau 2 (2/2 ⭐ max)', () => {
    let state = createDefaultState();

    // 9 questions mono-mode sur une seule compétence + 1 seule en mode mixed -> bloqué à ⭐
    for (let i = 0; i < 9; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 2, true, {
        mode: 'fr-to-math',
        skillTag: 'somme',
      });
    }
    state = recordAttempt(state, 'vocab-operations', 2, true, {
      mode: 'mixed',
      skillTag: 'somme',
    });

    expect(getLevelMastery(state, 'vocab-operations', 2)).toMatchObject({
      count: 10,
      mixedAnswered: 1,
      skillsMasteredCount: 1,
      stars: 1,
      maxStars: 2,
      status: 'en-progres',
    });

    // 3 questions supplémentaires en mode mixed (total mixedAnswered = 4) -> 2/2 ⭐⭐ débloquée !
    for (let i = 0; i < 3; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 2, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    expect(getLevelMastery(state, 'vocab-operations', 2)).toMatchObject({
      mixedAnswered: 4,
      stars: 2,
      maxStars: 2,
      status: 'maitrise',
    });

    // Cas alternatif : 10 questions avec 2 compétences distinctes sans mode mixed -> ⭐⭐ ok
    let altState = createDefaultState();
    for (let i = 0; i < 6; i += 1) {
      altState = recordAttempt(altState, 'vocab-operations', 2, true, {
        mode: 'fr-to-math',
        skillTag: 'somme',
      });
    }
    for (let i = 0; i < 4; i += 1) {
      altState = recordAttempt(altState, 'vocab-operations', 2, true, {
        mode: 'math-to-fr',
        skillTag: 'produit',
      });
    }
    expect(getLevelMastery(altState, 'vocab-operations', 2).stars).toBe(2);
  });

  it('exige 15 questions, ≥ 90 %, mixed ≥ 8 et 2 à 3 compétences en Niveau 3 pour ⭐⭐⭐', () => {
    // priorites-operatoires a 4 sous-modes hors mixed -> exige 3 skillTags
    let state = createDefaultState();
    for (let i = 0; i < 15; i += 1) {
      state = recordAttempt(state, 'priorites-operatoires', 3, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'skill-a' : 'skill-b',
      });
    }
    expect(getLevelMastery(state, 'priorites-operatoires', 3)).toMatchObject({
      count: 15,
      mixedAnswered: 15,
      skillsMasteredCount: 2,
      minSkillsForThreeStars: 3,
      stars: 2,
      maxStars: 3,
    });

    // 3e compétence -> passe à ⭐⭐⭐
    state = recordAttempt(state, 'priorites-operatoires', 3, true, {
      mode: 'mixed',
      skillTag: 'skill-c',
    });
    expect(getLevelMastery(state, 'priorites-operatoires', 3).stars).toBe(3);

    // vocab-operations a 3 sous-modes hors mixed -> 2 skillTags suffisent
    let vocabState = createDefaultState();
    for (let i = 0; i < 15; i += 1) {
      vocabState = recordAttempt(vocabState, 'vocab-operations', 3, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }
    expect(getLevelMastery(vocabState, 'vocab-operations', 3)).toMatchObject({
      minSkillsForThreeStars: 2,
      stars: 3,
    });
  });

  it('exclut strictement les révisions d’erreurs du calcul de maîtrise et des étoiles', () => {
    let state = createDefaultState();

    // 4 bonnes en normal + 10 bonnes en révision d'erreurs -> toujours 0 étoile en N1
    for (let i = 0; i < 4; i += 1) {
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
    expect(info.count).toBe(4);
    expect(info.stars).toBe(0);
    expect(state.stats.totalCorrect).toBe(14);
  });

  it('conserve les étoiles de façon monotone même après des erreurs ultérieures', () => {
    let state = createDefaultState();
    for (let i = 0; i < 10; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 2, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }
    expect(getLevelMastery(state, 'vocab-operations', 2).stars).toBe(2);

    // 7 erreurs de suite -> la forme récente baisse, mais les ⭐⭐ restent acquises
    for (let i = 0; i < 7; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 2, false, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    const after = getLevelMastery(state, 'vocab-operations', 2);
    expect(after.stars).toBe(2);
    expect(after.recentAccuracy).toBe(30);
  });

  it('attribue les bonus différenciés en N3 (+3/+5/+8 🎋 et +25/+40/+60 XP)', () => {
    let state = createDefaultState();
    let totalStarXp = 0;
    let totalStarBamboos = 0;
    const gainedTiers: number[] = [];

    for (let i = 0; i < 15; i += 1) {
      const res = applyAttemptWithRewards(state, 'vocab-operations', 3, true, {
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
    expect(totalStarXp).toBe(25 + 40 + 60);
    expect(totalStarBamboos).toBe(3 + 5 + 8);
  });

  it('migre sans perte l’ancien format boolean[] et borne rétrocompatibillement les étoiles à 1/2/3', () => {
    const legacy = {
      profile: { name: 'Jodie', mascotName: 'Mochi' },
      stats: {
        currentStreak: 3,
        bestStreak: 6,
        totalAnswered: 30,
        totalCorrect: 29,
        moduleMastery: {
          'vocab-operations': {
            1: [true, true, true, true, true, true, true, true, false, true],
            2: {
              recentWindow: Array.from({ length: 15 }, () => true),
              totalAnswered: 20,
              totalCorrect: 20,
              mixedAnswered: 15,
              starsEarned: 3, // ancien plafond à 3 sur N2 -> doit être borné à 2
              skillsMastered: ['somme', 'produit'],
              modesPracticed: ['mixed'],
            },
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
    expect(l1.stars).toBe(1);
    expect(l1.maxStars).toBe(1);
    expect(l1.percent).toBe(80); // 4 dernières sur 5 = 80 %
    expect(l2.stars).toBe(2); // borné au plafond 2 du Niveau 2
    expect(l2.maxStars).toBe(2);
  });

  it('calcule correctement getModuleStars (sur 6), getTotalStars (sur 84), isModuleValidated et isModuleMastered', () => {
    let state = createDefaultState();

    // Valider N1 (1/1 ⭐) et N2 (2/2 ⭐) sur vocab-operations
    for (let i = 0; i < 5; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }
    for (let i = 0; i < 10; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 2, true, {
        mode: 'mixed',
        skillTag: 'somme',
      });
    }

    expect(getModuleStars(state, 'vocab-operations')).toEqual({ earned: 3, max: 6 });
    expect(getTotalStars(state)).toEqual({ earned: 3, max: 84 });
    expect(isModuleValidated(state, 'vocab-operations')).toBe(true);
    expect(isModuleMastered(state, 'vocab-operations')).toBe(false);

    // Valider N3 à ⭐⭐ (10 q.) -> chapitre maîtrisé, puis 3⭐ (15 q.) -> 6/6 ⭐
    for (let i = 0; i < 10; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 3, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }
    expect(getModuleStars(state, 'vocab-operations')).toEqual({ earned: 5, max: 6 });
    expect(isModuleMastered(state, 'vocab-operations')).toBe(true);

    for (let i = 0; i < 5; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 3, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }
    expect(getModuleStars(state, 'vocab-operations')).toEqual({ earned: 6, max: 6 });
  });
});
