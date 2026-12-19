import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import {
  type EcrituresDroitePayload,
  generateEcrituresDroite,
  validateEcrituresDroite,
} from './ecrituresDroite';
import {
  type FractionsPayload,
  generateComparer,
  generateOperations,
  generateProportions,
  generateSimplifier,
} from './generator';
import { fractionToLatex, fractionToRawLatex } from './rational';
import { validateFractionsAnswer } from './validator';

type ConcreteMode =
  | 'simplifier'
  | 'comparer'
  | 'operations'
  | 'proportions'
  | 'ecritures-droite';

const CONCRETE_MODES: readonly ConcreteMode[] = [
  'simplifier',
  'comparer',
  'operations',
  'proportions',
  'ecritures-droite',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'simplifier' ||
    requested === 'comparer' ||
    requested === 'operations' ||
    requested === 'proportions' ||
    requested === 'ecritures-droite'
  ) {
    return requested;
  }
  return CONCRETE_MODES[Math.floor(Math.random() * CONCRETE_MODES.length)]!;
}

export const fractionsComparaisonsModule: MathModule = {
  id: 'fractions-comparaisons',
  title: 'Fractions & Proportions',
  shortDescription:
    'Simplifier, comparer, additionner des fractions et résoudre des problèmes de proportion.',
  level: 'Collège',
  domain: 'nombres-calculs',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Même dénominateur, facteurs simples (×2, ×3, ×5) et comparaisons visuelles',
    2: 'Dénominateurs multiples, égalités à compléter et fraction d’une quantité',
    3: 'Dénominateurs différents, grands facteurs et proportions à simplifier',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre simplification, comparaison, calculs et proportions.',
    },
    {
      id: 'simplifier',
      label: 'Simplifier',
      description: 'Rendre une fraction irréductible en divisant numérateur et dénominateur.',
    },
    {
      id: 'comparer',
      label: 'Comparer',
      description: 'Comparer deux fractions avec <, = ou >.',
    },
    {
      id: 'operations',
      label: 'Addition & Soustraction',
      description: 'Additionner ou soustraire des fractions et simplifier le résultat.',
    },
    {
      id: 'proportions',
      label: 'Proportions & Égalités',
      description: 'Fractions égales à compléter, proportions et fraction d’une quantité.',
    },
    {
      id: 'ecritures-droite',
      label: 'Écritures & Droite graduée',
      description: 'Entier + fraction, pourcentages/décimaux, nombre quotient et abscisses.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'simplifier') {
      const payload = generateSimplifier(difficulty);
      return {
        id,
        moduleId: 'fractions-comparaisons',
        difficulty,
        mode,
        skillTag: `fractions-n${difficulty}-simplifier`,
        skillLabel: 'Simplifier une fraction',
        prompt: {
          instruction: 'Simplifie au maximum cette fraction (forme irréductible) :',
          content: { kind: 'latex', value: fractionToRawLatex(payload.initial) },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: true,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Utilise le bouton fraction pour répondre',
        },
        payload,
      };
    }

    if (mode === 'comparer') {
      const payload = generateComparer(difficulty);
      return {
        id,
        moduleId: 'fractions-comparaisons',
        difficulty,
        mode,
        skillTag: `fractions-n${difficulty}-comparer`,
        skillLabel: 'Comparer deux fractions',
        prompt: {
          instruction: 'Choisis le bon symbole entre ces deux fractions :',
          content: {
            kind: 'latex',
            value: `${fractionToRawLatex(payload.left)} \\; \\square \\; ${fractionToRawLatex(payload.right)}`,
          },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: payload.choices,
          choiceColumns: 3,
        },
        payload,
      };
    }

    if (mode === 'operations') {
      const payload = generateOperations(difficulty);
      return {
        id,
        moduleId: 'fractions-comparaisons',
        difficulty,
        mode,
        skillTag: `fractions-n${difficulty}-operations`,
        skillLabel:
          payload.op === '+' ? 'Addition de fractions' : 'Soustraction de fractions',
        prompt: {
          instruction: 'Calcule et donne le résultat sous forme irréductible :',
          content: {
            kind: 'latex',
            value: `${fractionToLatex(payload.left)} ${payload.op} ${fractionToLatex(payload.right)}`,
          },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: true,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Saisis la fraction irréductible (ou l’entier)',
        },
        payload,
      };
    }

    if (mode === 'ecritures-droite') {
      const payload = generateEcrituresDroite(difficulty);

      if (payload.kind === 'entier-plus-fraction') {
        return {
          id,
          moduleId: 'fractions-comparaisons',
          difficulty,
          mode,
          skillTag: `fractions-n${difficulty}-entier-fraction`,
          skillLabel: 'Décomposer en entier + fraction < 1',
          prompt: {
            instruction:
              'Écris cette fraction comme la somme d’un nombre entier et d’une fraction inférieure à 1 :',
            content: { kind: 'latex', value: fractionToRawLatex(payload.frac) },
          },
          inputKind: 'choice-cards',
          inputConfig: {
            choices: payload.choices,
            choiceColumns: 2,
          },
          payload,
        };
      }

      if (payload.kind === 'ecritures-multiples') {
        return {
          id,
          moduleId: 'fractions-comparaisons',
          difficulty,
          mode,
          skillTag: `fractions-n${difficulty}-ecritures-multiples`,
          skillLabel: 'Fractions, décimaux & pourcentages',
          prompt: {
            instruction: 'Quelle écriture représente exactement le même nombre ?',
            content: { kind: 'latex', value: payload.promptLatex },
          },
          inputKind: 'choice-cards',
          inputConfig: {
            choices: payload.choices,
            choiceColumns: 2,
          },
          payload,
        };
      }

      if (payload.kind === 'nombre-quotient') {
        return {
          id,
          moduleId: 'fractions-comparaisons',
          difficulty,
          mode,
          skillTag: `fractions-n${difficulty}-nombre-quotient`,
          skillLabel: 'Fraction quotient (a × □ = b)',
          prompt: {
            instruction: 'Trouve la fraction qui complète cette multiplication :',
            content: {
              kind: 'latex',
              value: `${payload.multiplier} \\times \\square = ${payload.product}`,
            },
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
      }

      return {
        id,
        moduleId: 'fractions-comparaisons',
        difficulty,
        mode,
        skillTag: `fractions-n${difficulty}-droite`,
        skillLabel: 'Abscisse fractionnaire sur droite graduée',
        prompt: {
          instruction: `Lis l’abscisse du point ${payload.markerLabel} sous forme de fraction :`,
          content: { kind: 'text', value: `Point ${payload.markerLabel}` },
          visual: payload.visual,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: true,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: `Abscisse de ${payload.markerLabel}`,
        },
        payload,
      };
    }

    // proportions
    const payload = generateProportions(difficulty);

    if (payload.kind === 'egalite-manquante') {
      const rightPart =
        payload.rightNum === null
          ? `\\frac{?}{${payload.rightDen}}`
          : `\\frac{${payload.rightNum}}{?}`;
      return {
        id,
        moduleId: 'fractions-comparaisons',
        difficulty,
        mode,
        skillTag: `fractions-n${difficulty}-egalite`,
        skillLabel: 'Égalité de fractions',
        prompt: {
          instruction: 'Trouve le nombre manquant pour que les deux fractions soient égales :',
          content: {
            kind: 'latex',
            value: `${fractionToRawLatex(payload.left)} = ${rightPart}`,
          },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Saisis le nombre manquant',
        },
        payload,
      };
    }

    if (payload.kind === 'proportion-simplifiee') {
      return {
        id,
        moduleId: 'fractions-comparaisons',
        difficulty,
        mode,
        skillTag: `fractions-n${difficulty}-proportion`,
        skillLabel: 'Proportion sous forme de fraction',
        prompt: {
          instruction: 'Exprime cette proportion sous forme de fraction irréductible :',
          content: { kind: 'text', value: payload.sentence },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: true,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Utilise le bouton fraction pour répondre',
        },
        payload,
      };
    }

    return {
      id,
      moduleId: 'fractions-comparaisons',
      difficulty,
      mode,
      skillTag: `fractions-n${difficulty}-quantite`,
      skillLabel: 'Fraction d’une quantité',
      prompt: {
        instruction: 'Calcule cette fraction de quantité (écris le nombre obtenu) :',
        content: {
          kind: 'latex',
          value: `${fractionToRawLatex(payload.frac)} \\text{ de } ${payload.quantity}`,
        },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        placeholder: 'Saisis le nombre résultat',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    if (exercise.mode === 'ecritures-droite') {
      return validateEcrituresDroite(
        exercise.payload as EcrituresDroitePayload,
        userAnswer,
      );
    }
    const payload = exercise.payload as FractionsPayload;
    return validateFractionsAnswer(payload, userAnswer);
  },
};
