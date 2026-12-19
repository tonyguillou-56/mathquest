import { describe, expect, it } from 'vitest';
import { isLevelUnlocked, isModuleAccessible } from '../adventure';
import {
  applyDailyQuestCompletion,
  buildDailyQuestExercises,
  DAILY_QUEST_REWARDS,
  getAdaptiveQuestTargets,
  getDailyQuestPreview,
  getLocalDateKey,
  getRecentDaysMask,
} from '../dailyQuest';
import { getExerciseFingerprint } from '../exerciseSession';
import { createDefaultState, recordAttempt } from '../storage';
import type { SessionAttempt } from '../types';

function makeDummyAttempts(count: number, correctCount: number): SessionAttempt[] {
  return Array.from({ length: count }, (_, idx) => ({
    exercise: {
      id: `q-${idx}`,
      moduleId: 'vocab-operations',
      difficulty: 1,
      mode: 'mixed',
      skillTag: 'vocab-n1-mixed',
      skillLabel: 'Vocabulaire',
      prompt: { instruction: 'Calcule', content: { kind: 'text', value: `${idx} + 1` } },
      inputKind: 'math-editor',
      payload: {},
    },
    timestamp: new Date().toISOString(),
    result: {
      isCorrect: idx < correctCount,
      feedback: idx < correctCount ? 'OK' : 'KO',
      expectedDisplay: { kind: 'text', value: `${idx + 1}` },
      userDisplay: { kind: 'text', value: `${idx + 1}` },
    },
  }));
}

describe('dailyQuest (Quête Quotidienne & Révision Adaptative)', () => {
  it('génère une quête de 5 ou 10 exercices sans doublon sur un profil neuf, sans jamais sortir des îles accessibles', () => {
    const fresh = createDefaultState();

    const q5 = buildDailyQuestExercises(fresh, 5);
    expect(q5.exercises).toHaveLength(5);
    expect(new Set(q5.exercises.map(getExerciseFingerprint)).size).toBe(5);
    for (const ex of q5.exercises) {
      expect(isModuleAccessible(fresh, ex.moduleId)).toBe(true);
      expect(isLevelUnlocked(fresh, ex.moduleId, ex.difficulty).unlocked).toBe(true);
    }

    const q10 = buildDailyQuestExercises(fresh, 10);
    expect(q10.exercises).toHaveLength(10);
    expect(new Set(q10.exercises.map(getExerciseFingerprint)).size).toBe(10);
  });

  it('priorise les erreurs récentes de sessionHistory et les niveaux proches d’une étoile', () => {
    let state = createDefaultState();
    // Rendre priorites-operatoires N1 proche de 1 étoile (3 réussites sur 5)
    for (let i = 0; i < 3; i += 1) {
      state = recordAttempt(state, 'priorites-operatoires', 1, true, {
        mode: 'mixed',
        skillTag: 'priorites-n1-cascade',
      });
    }
    // Ajouter un historique d'erreurs récentes sur vocab-operations N1 + un module verrouillé (doit être ignoré)
    state.sessionHistory = [
      {
        endedAt: '2026-12-17T18:00:00.000Z',
        moduleId: 'vocab-operations',
        moduleTitle: 'Vocabulaire',
        difficulty: 1,
        modeLabel: 'Mixte',
        correctCount: 2,
        totalCount: 5,
        durationSeconds: 120,
        bestStreakInSession: 2,
        mistakes: [
          {
            skillLabel: 'Quotient',
            prompt: '18 ÷ 3',
            userAnswer: '15',
            expectedAnswer: '6',
            feedback: 'KO',
          },
          {
            skillLabel: 'Différence',
            prompt: '12 - 5',
            userAnswer: '17',
            expectedAnswer: '7',
            feedback: 'KO',
          },
        ],
      },
      {
        endedAt: '2026-12-17T17:00:00.000Z',
        moduleId: 'solides-volumes', // Île 3S verrouillée -> jamais proposé !
        moduleTitle: 'Solides',
        difficulty: 2,
        modeLabel: 'Mixte',
        correctCount: 1,
        totalCount: 5,
        durationSeconds: 100,
        bestStreakInSession: 1,
        mistakes: [
          {
            skillLabel: 'Cylindre',
            prompt: 'V',
            userAnswer: '1',
            expectedAnswer: '2',
            feedback: 'KO',
          },
        ],
      },
    ];

    const targets = getAdaptiveQuestTargets(state);
    expect(targets[0]?.moduleId).toBe('vocab-operations');
    expect(targets[0]?.signal).toBe('recent-mistakes');

    expect(
      targets.some((t) => t.moduleId === 'priorites-operatoires' && t.signal === 'near-star'),
    ).toBe(true);
    expect(targets.some((t) => t.moduleId === 'solides-volumes')).toBe(false);

    const built = buildDailyQuestExercises(state, 10);
    expect(built.exercises.some((e) => e.moduleId === 'vocab-operations')).toBe(true);
    expect(built.exercises.some((e) => e.moduleId === 'solides-volumes')).toBe(false);
  });

  it('crédite le bonus quotidien 🎋 une seule fois par jour local et suit les 7 derniers jours sans punition', () => {
    const day1 = new Date(2026, 11, 15, 10, 0, 0);
    const day3 = new Date(2026, 11, 17, 16, 30, 0);
    let state = createDefaultState();

    // Jour 1 : Quête Express 5 q. -> +4 🎋, +20 XP
    const r1 = applyDailyQuestCompletion(state, makeDummyAttempts(5, 4), 5, day1);
    state = r1.state;
    expect(r1.outcome.newlyCompletedToday).toBe(true);
    expect(r1.outcome.bamboosBonus).toBe(DAILY_QUEST_REWARDS[5].bamboos);
    expect(r1.outcome.xpBonus).toBe(DAILY_QUEST_REWARDS[5].xp);
    expect(state.dailyQuest?.completedDates).toEqual([getLocalDateKey(day1)]);
    expect(state.dailyQuest?.totalCompleted).toBe(1);

    // Même jour 1 (2e passage) : 0 bonus supplémentaire
    const r1Again = applyDailyQuestCompletion(state, makeDummyAttempts(10, 10), 10, day1);
    state = r1Again.state;
    expect(r1Again.outcome.newlyCompletedToday).toBe(false);
    expect(r1Again.outcome.bamboosBonus).toBe(0);
    expect(r1Again.outcome.xpBonus).toBe(0);
    expect(state.dailyQuest?.totalCompleted).toBe(1);

    // Pause le jour 2 -> aucune perte le jour 3, Quête Complète 10 q. (+6 🎋, +35 XP)
    const previewBeforeDay3 = getDailyQuestPreview(state, day3);
    expect(previewBeforeDay3.completedToday).toBe(false);
    expect(previewBeforeDay3.daysLast7).toBe(1);

    const r3 = applyDailyQuestCompletion(state, makeDummyAttempts(10, 9), 10, day3);
    state = r3.state;
    expect(r3.outcome.newlyCompletedToday).toBe(true);
    expect(r3.outcome.bamboosBonus).toBe(DAILY_QUEST_REWARDS[10].bamboos);
    expect(r3.outcome.xpBonus).toBe(DAILY_QUEST_REWARDS[10].xp);
    expect(r3.outcome.daysLast7).toBe(2);
    expect(r3.outcome.totalDaysCompleted).toBe(2);

    const mask = getRecentDaysMask(state.dailyQuest!.completedDates, day3);
    expect(mask).toHaveLength(7);
    expect(mask[6]?.isToday).toBe(true);
    expect(mask[6]?.completed).toBe(true);
    expect(mask[4]?.completed).toBe(true);
  });
});
