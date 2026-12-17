import { describe, expect, it } from 'vitest';
import { ACTIVE_MODULES } from '../registry';
import { createDefaultState, recordAttempt } from '../storage';
import type { Exercise, SessionSummary, UserProfileRecord } from '../types';
import { appendSessionToState, buildUserProfileMarkdown } from '../userMarkdown';

function makeExercise(skillLabel: string, promptLatex: string): Exercise {
  return {
    id: 'ex-md-1',
    moduleId: 'priorites-operatoires',
    difficulty: 2,
    mode: 'cascade',
    skillTag: 'priorites-n2',
    skillLabel,
    prompt: {
      instruction: 'Calcule',
      content: { kind: 'latex', value: promptLatex },
    },
    inputKind: 'math-editor',
    payload: {},
  };
}

describe('userMarkdown', () => {
  it('génère un fichier Markdown complet avec frontmatter, tableau des 14 chapitres et historique', () => {
    let state = createDefaultState();
    state.profile.name = 'Jodie';
    state.profile.mascotName = 'Mochi';
    state.progression.xp = 240;
    state.progression.bamboos = 42;
    state.progression.sessionsCompleted = 2;
    state.progression.unlockedSpecies = ['red-panda', 'kitten'];
    state.progression.equippedSpecies = 'kitten';
    state.progression.mascotNames = { 'red-panda': 'Mochi', kitten: 'Plume' };
    state.progression.unlockedBadges['first-step'] = '2026-12-16T10:00:00.000Z';
    state.dailyQuest = {
      completedDates: ['2026-12-16'],
      lastCompletedDate: '2026-12-16',
      totalCompleted: 1,
    };

    for (let i = 0; i < 15; i += 1) {
      state = recordAttempt(state, 'vocab-operations', 1, true, {
        mode: 'mixed',
        skillTag: i % 2 === 0 ? 'somme' : 'produit',
      });
    }

    const summaryWithMistake: SessionSummary = {
      moduleId: 'priorites-operatoires',
      moduleTitle: 'Priorités opératoires',
      difficulty: 2,
      modeLabel: 'Calcul en cascade',
      startedAt: '2026-12-16T14:00:00.000Z',
      endedAt: '2026-12-16T14:03:00.000Z',
      durationSeconds: 180,
      bestStreakInSession: 1,
      attempts: [
        {
          exercise: makeExercise('Multiplication prioritaire', '3 + 4 \\times 5'),
          timestamp: '2026-12-16T14:01:00.000Z',
          result: {
            isCorrect: true,
            feedback: 'Bravo !',
            expectedDisplay: { kind: 'text', value: '23' },
            userDisplay: { kind: 'text', value: '23' },
          },
        },
        {
          exercise: makeExercise('Parenthèses', '(2 + 3) \\times 4'),
          timestamp: '2026-12-16T14:02:00.000Z',
          result: {
            isCorrect: false,
            feedback: 'Commence par la parenthèse.',
            expectedDisplay: { kind: 'text', value: '20' },
            userDisplay: { kind: 'text', value: '14' },
            decomposition: {
              summary: '2 + 3 = 5 puis 5 × 4 = 20.',
              steps: [],
            },
          },
        },
      ],
    };

    const perfectSummary: SessionSummary = {
      moduleId: 'vocab-operations',
      moduleTitle: 'Vocabulaire & Natures de calcul',
      difficulty: 1,
      modeLabel: 'Mixte',
      startedAt: '2026-12-16T15:00:00.000Z',
      endedAt: '2026-12-16T15:02:00.000Z',
      durationSeconds: 120,
      bestStreakInSession: 1,
      attempts: [
        {
          exercise: makeExercise('Somme', '8 + 7'),
          timestamp: '2026-12-16T15:01:00.000Z',
          result: {
            isCorrect: true,
            feedback: 'Bravo !',
            expectedDisplay: { kind: 'text', value: '15' },
            userDisplay: { kind: 'text', value: '15' },
          },
        },
      ],
    };

    state = appendSessionToState(state, summaryWithMistake);
    state = appendSessionToState(state, perfectSummary);

    const record: UserProfileRecord = {
      id: 'jodie',
      updatedAt: '2026-12-16T15:02:00.000Z',
      state,
    };

    const md = buildUserProfileMarkdown(record);

    expect(md).toContain('type: profil-maths');
    expect(md).toContain('eleve: "Jodie"');
    expect(md).toContain('xp: 240');
    expect(md).toContain('compagnon_actif: "kitten"');
    expect(md).toContain('compagnon_nom: "Plume"');
    expect(md).toContain('compagnons_debloques: 2');
    expect(md).toContain('etoiles_total: 2');
    expect(md).toContain('etoiles_max: 126');
    expect(md).toContain('iles_debloquees: 1');
    expect(md).toContain('quetes_quotidiennes: 1');
    expect(md).toContain('phares_allumes: 0');
    expect(md).toContain('coffres_ouverts: 0');
    expect(md).toContain('quete_statut: "En cours"');
    expect(md).toContain('**Étoiles :** 2 / 126 ⭐');
    expect(md).toContain('**Aventure :** 1 / 6 îles débloquées • 0 / 6 phares allumés • 0 / 6 coffres ouverts');
    expect(md).toContain('**Quête des 6 Phares :** 0 / 6 phares allumés');
    expect(md).toContain('## Avancement dans l’Archipel');
    expect(md).toContain('| 1 — Atoll des Bambous (Bases du calcul) | Départ | Débloquée | 2/27 ⭐ | Éteint | Fermé (2/21 ⭐) |');
    expect(md).toContain('## Compagnons débloqués');
    expect(md).toContain('**Plume** — Chaton curieux *(actif)*');
    expect(md).toContain('**Mochi** — Panda roux');
    expect(md).toContain('## Maîtrise par chapitre (5ème)');
    expect(md).toContain('⭐⭐☆ (100 % • 15 q.)');
    expect(md).toContain('2/9 ⭐');
    for (const mod of ACTIVE_MODULES) {
      expect(md).toContain(`| ${mod.title} |`);
    }
    expect(md).toContain('Premier pas** *(Bronze)*');
    expect(md).toContain('> [!success] Sans faute !');
    expect(md).toContain('> [!failure] Erreur 1 — Parenthèses');
    expect(md).toContain('$(2 + 3) \\times 4$');
  });
});
