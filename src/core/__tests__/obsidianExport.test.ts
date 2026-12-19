import { describe, expect, it } from 'vitest';
import { buildObsidianFilename, buildObsidianMarkdown } from '../obsidianExport';
import type { Exercise, SessionSummary } from '../types';

function makeDummyExercise(id: string, promptLatex: boolean): Exercise {
  return {
    id,
    moduleId: 'vocab-operations',
    difficulty: 3,
    mode: promptLatex ? 'math-to-fr' : 'fr-to-math',
    skillTag: 'vocab-n3',
    skillLabel: 'Écriture fractionnaire',
    prompt: {
      instruction: 'Test',
      content: promptLatex
        ? { kind: 'latex', value: '\\frac{18 + 6}{8 - 2}' }
        : { kind: 'text', value: 'La somme de 15 et du produit de 4 par 3' },
    },
    inputKind: promptLatex ? 'word-bricks' : 'math-editor',
    payload: {},
  };
}

describe('obsidianExport', () => {
  it('génère un nom de fichier horodaté et un frontmatter YAML complet avec erreurs', () => {
    const summary: SessionSummary = {
      moduleId: 'vocab-operations',
      moduleTitle: 'Vocabulaire & Natures de calcul',
      difficulty: 3,
      modeLabel: 'Alternance aléatoire',
      startedAt: '2026-12-16T14:00:00.000Z',
      endedAt: '2026-12-16T14:04:30.000Z',
      durationSeconds: 270,
      bestStreakInSession: 1,
      attempts: [
        {
          exercise: makeDummyExercise('1', false),
          timestamp: '2026-12-16T14:01:00.000Z',
          result: {
            isCorrect: true,
            feedback: 'Bravo !',
            expectedDisplay: { kind: 'latex', value: '15 + 4 \\times 3' },
            userDisplay: { kind: 'latex', value: '15 + 4 \\times 3' },
          },
        },
        {
          exercise: makeDummyExercise('2', true),
          timestamp: '2026-12-16T14:03:00.000Z',
          result: {
            isCorrect: false,
            feedback: 'Erreur sur l’opération principale.',
            expectedDisplay: {
              kind: 'text',
              value: 'Le quotient de la somme de 18 et de 6 par la différence de 8 et de 2',
            },
            userDisplay: { kind: 'text', value: 'La somme de 18 et de 6' },
            decomposition: {
              summary: 'La barre de fraction représente la division principale.',
              steps: [],
            },
          },
        },
      ],
    };

    expect(buildObsidianFilename(summary)).toBe('2026-12-16_mathquest_vocab-operations.md');

    const md = buildObsidianMarkdown(summary, 'Jodie');
    expect(md).toContain('type: suivi-maths');
    expect(md).toContain('eleve: "Jodie"');
    expect(md).toContain('niveau: college');
    expect(md).toContain('module: vocab-operations');
    expect(md).toContain('score: 1/2');
    expect(md).toContain('taux_reussite: 50');
    expect(md).toContain('> [!summary]');
    expect(md).toContain('> [!failure]');
    expect(md).toContain('$\\frac{18 + 6}{8 - 2}$');
  });

  it('affiche un callout [!success] quand il n’y a aucune erreur', () => {
    const summary: SessionSummary = {
      moduleId: 'vocab-operations',
      moduleTitle: 'Vocabulaire & Natures de calcul',
      difficulty: 1,
      modeLabel: 'Français → Expression',
      startedAt: '2026-12-16T14:00:00.000Z',
      endedAt: '2026-12-16T14:01:00.000Z',
      durationSeconds: 60,
      bestStreakInSession: 1,
      attempts: [
        {
          exercise: makeDummyExercise('1', false),
          timestamp: '2026-12-16T14:00:30.000Z',
          result: {
            isCorrect: true,
            feedback: 'Bravo !',
            expectedDisplay: { kind: 'latex', value: '12 - 4{,}5' },
            userDisplay: { kind: 'latex', value: '12 - 4{,}5' },
          },
        },
      ],
    };

    const md = buildObsidianMarkdown(summary, 'Jodie');
    expect(md).toContain('> [!success] Sans faute !');
    expect(md).not.toContain('> [!failure]');
  });
});
