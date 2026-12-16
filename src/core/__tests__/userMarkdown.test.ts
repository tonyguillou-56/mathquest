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
    state.progression.unlockedBadges['first-step'] = '2026-12-16T10:00:00.000Z';

    state = recordAttempt(state, 'vocab-operations', 1, true);
    state = recordAttempt(state, 'vocab-operations', 1, true);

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
    expect(md).toContain('## Maîtrise par chapitre (5ème)');
    for (const mod of ACTIVE_MODULES) {
      expect(md).toContain(`| ${mod.title} |`);
    }
    expect(md).toContain('Premier pas');
    expect(md).toContain('> [!success] Sans faute !');
    expect(md).toContain('> [!failure] Erreur 1 — Parenthèses');
    expect(md).toContain('$(2 + 3) \\times 4$');
  });
});
