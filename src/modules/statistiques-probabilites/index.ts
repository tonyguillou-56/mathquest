import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { pick } from './helpers';
import {
  type ProbabilitePayload,
  generateProbabilite,
  validateProbabilite,
} from './probabilites';
import {
  type StatsPayload,
  generateStatistiques,
  validateStatistiques,
} from './statistiques';

export type StatsProbasPayload =
  | { family: 'stats'; data: StatsPayload }
  | { family: 'probas'; data: ProbabilitePayload };

type ConcreteMode =
  | 'effectifs-frequences'
  | 'moyenne'
  | 'vocabulaire-echelle'
  | 'probabilites';

const ALL_MODES: readonly ConcreteMode[] = [
  'effectifs-frequences',
  'moyenne',
  'vocabulaire-echelle',
  'probabilites',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'effectifs-frequences' ||
    requested === 'moyenne' ||
    requested === 'vocabulaire-echelle' ||
    requested === 'probabilites'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const statistiquesProbabilitesModule: MathModule = {
  id: 'statistiques-probabilites',
  title: 'Statistiques & Probabilités',
  shortDescription:
    'Effectifs, fréquences, diagrammes en barres, moyenne simple, vocabulaire et équiprobabilité.',
  level: 'Collège',
  domain: 'donnees-probas',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Lecture de diagrammes, effectif total, moyenne de 4 valeurs et urnes simples',
    2: 'Fréquences en pourcentage, moyenne de 5 valeurs et probabilités sur un dé',
    3: 'Calcul d’une valeur manquante pour une moyenne cible et fractions simplifiées',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre diagrammes, moyennes, échelle et probabilités.',
    },
    {
      id: 'effectifs-frequences',
      label: 'Effectifs & Fréquences',
      description: 'Lire un diagramme en barres et calculer effectifs ou fréquences.',
    },
    {
      id: 'moyenne',
      label: 'Moyenne simple',
      description: 'Calculer une moyenne ou retrouver une valeur manquante.',
    },
    {
      id: 'vocabulaire-echelle',
      label: 'Vocabulaire & Échelle (0 à 1)',
      description: 'Impossible, certain, issue et équivalences fraction / %.',
    },
    {
      id: 'probabilites',
      label: 'Probabilités (Urnes & Dés)',
      description: 'Calculer une probabilité dans une situation d’équiprobabilité.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'effectifs-frequences' || mode === 'moyenne') {
      const data = generateStatistiques(difficulty, mode);
      const payload: StatsProbasPayload = { family: 'stats', data };

      return {
        id,
        moduleId: 'statistiques-probabilites',
        difficulty,
        mode,
        skillTag: `stats-n${difficulty}-${data.subKind}`,
        skillLabel:
          data.subKind === 'lire-diagramme' ? 'Diagramme, effectif & fréquence' : 'Moyenne simple',
        prompt: {
          instruction:
            data.subKind === 'lire-diagramme'
              ? 'Observe ce diagramme en barres :'
              : 'Réponds à la question :',
          content: { kind: 'text', value: data.questionText },
          visual: data.subKind === 'lire-diagramme' ? data.visual : undefined,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: data.subKind === 'moyenne-simple',
          placeholder: 'Réponse',
        },
        payload,
      };
    }

    const data = generateProbabilite(difficulty, mode);
    const payload: StatsProbasPayload = { family: 'probas', data };

    if (data.subKind === 'vocabulaire-echelle') {
      return {
        id,
        moduleId: 'statistiques-probabilites',
        difficulty,
        mode,
        skillTag: `probas-n${difficulty}-vocab`,
        skillLabel: 'Vocabulaire & échelle de probabilité',
        prompt: {
          instruction: 'Choisis la bonne réponse :',
          content: { kind: 'text', value: data.promptText },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: data.choices,
          choiceColumns: 2,
        },
        payload,
      };
    }

    return {
      id,
      moduleId: 'statistiques-probabilites',
      difficulty,
      mode,
      skillTag: `probas-n${difficulty}-equiprobabilite`,
      skillLabel: 'Calculer une probabilité',
      prompt: {
        instruction: 'Donne la probabilité sous forme de fraction :',
        content: { kind: 'text', value: data.promptText },
        visual: data.visual,
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: true,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        placeholder: 'Utilise le bouton fraction',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as StatsProbasPayload;
    if (payload.family === 'stats') {
      return validateStatistiques(payload.data, userAnswer);
    }
    return validateProbabilite(payload.data, userAnswer);
  },
};
