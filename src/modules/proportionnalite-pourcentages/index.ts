import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import {
  type EchelleVitessePayload,
  generateEchelleVitesse,
  validateEchelleVitesse,
} from './echellesVitesses';
import { pick } from './helpers';
import {
  type PourcentagePayload,
  generatePourcentage,
  validatePourcentage,
} from './pourcentages';
import {
  type ReconnaitrePayload,
  generateReconnaitre,
  validateReconnaitre,
} from './reconnaitre';
import {
  type TableauPropPayload,
  generateTableauProp,
  validateTableauProp,
} from './tableaux';

export type PropPourcentPayload =
  | { family: 'reconnaitre'; data: ReconnaitrePayload }
  | { family: 'tableaux'; data: TableauPropPayload }
  | { family: 'pourcentages'; data: PourcentagePayload }
  | { family: 'echelles-vitesses'; data: EchelleVitessePayload };

type ConcreteMode = 'reconnaitre' | 'tableaux' | 'pourcentages' | 'echelles-vitesses';

const ALL_MODES: readonly ConcreteMode[] = [
  'reconnaitre',
  'tableaux',
  'pourcentages',
  'echelles-vitesses',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'reconnaitre' ||
    requested === 'tableaux' ||
    requested === 'pourcentages' ||
    requested === 'echelles-vitesses'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const proportionnalitePourcentagesModule: MathModule = {
  id: 'proportionnalite-pourcentages',
  title: 'Proportionnalité & Pourcentages',
  shortDescription:
    'Tableaux, linéarité, retour à l’unité, graphiques, échelles, vitesses et pourcentages.',
  level: 'Collège',
  domain: 'proportionnalite-fonctions',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Situations simples, doublements/moitiés et pourcentages usuels (10 %, 25 %, 50 %)',
    2: 'Coefficients décimaux, graphiques et vitesses moyennes',
    3: 'Retour à l’unité complet, échelles avec conversions et pourcentages variés',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre reconnaissance, tableaux, pourcentages et échelles/vitesses.',
    },
    {
      id: 'reconnaitre',
      label: 'Reconnaître la proportionnalité',
      description: 'Distinguer situations, tableaux et graphiques proportionnels ou non.',
    },
    {
      id: 'tableaux',
      label: 'Compléter un tableau',
      description: 'Linéarité, coefficient multiplicateur et passage par l’unité.',
    },
    {
      id: 'pourcentages',
      label: 'Pourcentages',
      description: 'Calculer et appliquer des pourcentages dans des situations concrètes.',
    },
    {
      id: 'echelles-vitesses',
      label: 'Vitesses & Échelles',
      description: 'Problèmes de vitesse constante et d’échelle de plan.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'reconnaitre') {
      const data = generateReconnaitre(difficulty);
      const payload: PropPourcentPayload = { family: 'reconnaitre', data };
      return {
        id,
        moduleId: 'proportionnalite-pourcentages',
        difficulty,
        mode,
        skillTag: `prop-n${difficulty}-${data.subKind}`,
        skillLabel: 'Identifier une situation de proportionnalité',
        prompt: {
          instruction: 'Indique s’il s’agit d’une situation de proportionnalité :',
          content: { kind: 'text', value: data.promptText },
          visual: data.visual,
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: data.choices,
          choiceColumns: 2,
        },
        payload,
      };
    }

    if (mode === 'tableaux') {
      const data = generateTableauProp(difficulty);
      const payload: PropPourcentPayload = { family: 'tableaux', data };
      return {
        id,
        moduleId: 'proportionnalite-pourcentages',
        difficulty,
        mode,
        skillTag: `prop-n${difficulty}-tableau`,
        skillLabel: 'Compléter un tableau de proportionnalité',
        prompt: {
          instruction: 'Trouve la valeur qui remplace le point d’interrogation :',
          content: { kind: 'text', value: data.storyText },
          visual: data.visual,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: difficulty >= 2,
          placeholder: 'Valeur manquante',
        },
        payload,
      };
    }

    if (mode === 'pourcentages') {
      const data = generatePourcentage(difficulty);
      const payload: PropPourcentPayload = { family: 'pourcentages', data };

      if (data.subKind === 'appliquer-pourcentage') {
        return {
          id,
          moduleId: 'proportionnalite-pourcentages',
          difficulty,
          mode,
          skillTag: `prop-n${difficulty}-appliquer-pct`,
          skillLabel: 'Appliquer un pourcentage',
          prompt: {
            instruction: 'Calcule ce pourcentage :',
            content: {
              kind: 'latex',
              value: `${data.pct}\\,\\% \\text{ de } ${data.total}`,
            },
          },
          inputKind: 'math-editor',
          inputConfig: {
            allowFraction: false,
            allowOperators: false,
            allowParens: false,
            allowDecimal: true,
            placeholder: 'Résultat',
          },
          payload,
        };
      }

      return {
        id,
        moduleId: 'proportionnalite-pourcentages',
        difficulty,
        mode,
        skillTag: `prop-n${difficulty}-calculer-pct`,
        skillLabel: 'Calculer un pourcentage',
        prompt: {
          instruction: 'Réponds par un nombre (sans écrire le symbole %) :',
          content: { kind: 'text', value: data.storyText },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Pourcentage (ex. 25)',
        },
        payload,
      };
    }

    // echelles-vitesses
    const data = generateEchelleVitesse(difficulty);
    const payload: PropPourcentPayload = { family: 'echelles-vitesses', data };

    return {
      id,
      moduleId: 'proportionnalite-pourcentages',
      difficulty,
      mode,
      skillTag: `prop-n${difficulty}-${data.subKind}`,
      skillLabel: data.subKind === 'vitesse' ? 'Vitesse moyenne & distance' : 'Échelle d’un plan',
      prompt: {
        instruction: `Résous ce problème (réponse attendue en ${data.unitLabel}) :`,
        content: { kind: 'text', value: data.promptText },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: true,
        placeholder: `Valeur en ${data.unitLabel}`,
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as PropPourcentPayload;
    switch (payload.family) {
      case 'reconnaitre':
        return validateReconnaitre(payload.data, userAnswer);
      case 'tableaux':
        return validateTableauProp(payload.data, userAnswer);
      case 'pourcentages':
        return validatePourcentage(payload.data, userAnswer);
      case 'echelles-vitesses':
        return validateEchelleVitesse(payload.data, userAnswer);
    }
  },
};
