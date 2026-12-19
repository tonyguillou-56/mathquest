import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import {
  type DistributivitePayload,
  generateDistributivite,
  validateDistributivite,
} from './distributivite';
import {
  DIVISOR_OPTIONS,
  type DivisibilitePayload,
  generateDivisibilite,
  validateDivisibilite,
} from './divisibilite';
import {
  type DivisionDecimalePayload,
  generateDivisionDecimale,
  validateDivisionDecimale,
} from './divisionDecimale';
import { formatFr, formatLtx, pick } from './helpers';
import {
  type VraisemblancePayload,
  generateVraisemblance,
  validateVraisemblance,
} from './vraisemblance';

export type CalculReflechiPayload =
  | { family: 'distributivite'; data: DistributivitePayload }
  | { family: 'division-decimale'; data: DivisionDecimalePayload }
  | { family: 'vraisemblance'; data: VraisemblancePayload }
  | { family: 'divisibilite'; data: DivisibilitePayload };

type ConcreteMode =
  | 'distributivite'
  | 'division-decimale'
  | 'vraisemblance'
  | 'divisibilite';

const ALL_MODES: readonly ConcreteMode[] = [
  'distributivite',
  'division-decimale',
  'vraisemblance',
  'divisibilite',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'distributivite' ||
    requested === 'division-decimale' ||
    requested === 'vraisemblance' ||
    requested === 'divisibilite'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const calculReflechiDivisibiliteModule: MathModule = {
  id: 'calcul-reflechi-divisibilite',
  title: 'Calcul réfléchi, Division décimale & Divisibilité',
  shortDescription:
    'Distributivité numérique, division par un décimal, ordre de grandeur et critères de divisibilité (2, 3, 5, 9, 10).',
  level: 'Collège',
  domain: 'nombres-calculs',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Distributivité simple, diviseur à 1 décimale et critères sur petits entiers',
    2: 'Calcul malin (×99, ×102), diviseur à 2 décimales et grands multiples',
    3: 'Factorisation décimale, diviseur à 3 décimales, grands nombres et reste euclidien',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre calcul malin, division décimale, vraisemblance et divisibilité.',
    },
    {
      id: 'distributivite',
      label: 'Distributivité & Calcul malin',
      description: 'Développer, factoriser et calculer mentalement sans brouillon.',
    },
    {
      id: 'division-decimale',
      label: 'Division décimale',
      description: 'Rendre le diviseur entier (×10, ×100…) puis calculer le quotient.',
    },
    {
      id: 'vraisemblance',
      label: 'Vraisemblance & Problèmes',
      description: 'Détecter les résultats absurdes par ordre de grandeur et choisir l’opération.',
    },
    {
      id: 'divisibilite',
      label: 'Divisibilité & Euclide',
      description: 'Critères par 2, 3, 5, 9, 10 et division euclidienne.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'distributivite') {
      const data = generateDistributivite(difficulty);
      const payload: CalculReflechiPayload = { family: 'distributivite', data };

      if (data.subKind === 'distributivite-choix') {
        return {
          id,
          moduleId: 'calcul-reflechi-divisibilite',
          difficulty,
          mode,
          skillTag: `reflexe-n${difficulty}-distrib-choix`,
          skillLabel: 'Distributivité simple',
          prompt: {
            instruction: 'Quelle écriture est égale à cette expression ?',
            content: { kind: 'latex', value: data.promptLatex },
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
        moduleId: 'calcul-reflechi-divisibilite',
        difficulty,
        mode,
        skillTag: `reflexe-n${difficulty}-calcul-malin`,
        skillLabel: 'Défi Calcul malin',
        prompt: {
          instruction: 'Utilise la distributivité pour calculer de tête (sans brouillon) :',
          content: { kind: 'latex', value: data.promptLatex },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Résultat de tête',
          softTimerSeconds: 10,
        },
        payload,
      };
    }

    if (mode === 'division-decimale') {
      const data = generateDivisionDecimale(difficulty);
      const payload: CalculReflechiPayload = { family: 'division-decimale', data };

      if (data.subKind === 'transformer-quotient') {
        return {
          id,
          moduleId: 'calcul-reflechi-divisibilite',
          difficulty,
          mode,
          skillTag: `reflexe-n${difficulty}-quotient-transform`,
          skillLabel: 'Rendre le diviseur entier',
          prompt: {
            instruction:
              'Écris ce quotient sous forme d’une fraction équivalente à dénominateur entier (sans calculer le résultat) :',
            content: {
              kind: 'latex',
              value: `\\frac{${formatLtx(data.numValue)}}{${formatLtx(data.denValue)}}`,
            },
          },
          inputKind: 'math-editor',
          inputConfig: {
            allowFraction: true,
            allowOperators: false,
            allowParens: false,
            allowDecimal: false,
            placeholder: 'Utilise le bouton fraction (entiers uniquement)',
          },
          payload,
        };
      }

      return {
        id,
        moduleId: 'calcul-reflechi-divisibilite',
        difficulty,
        mode,
        skillTag: `reflexe-n${difficulty}-quotient-calcul`,
        skillLabel: 'Division par un décimal',
        prompt: {
          instruction: 'Calcule ce quotient en ramenant le diviseur à un entier :',
          content: {
            kind: 'latex',
            value: `${formatLtx(data.numValue)} \\div ${formatLtx(data.denValue)}`,
          },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: true,
          placeholder: 'Résultat du quotient',
        },
        payload,
      };
    }

    if (mode === 'vraisemblance') {
      const data = generateVraisemblance(difficulty);
      const payload: CalculReflechiPayload = { family: 'vraisemblance', data };

      if (data.subKind === 'ordre-grandeur') {
        return {
          id,
          moduleId: 'calcul-reflechi-divisibilite',
          difficulty,
          mode,
          skillTag: `reflexe-n${difficulty}-ordre-grandeur`,
          skillLabel: 'Détecteur d’erreurs (ordre de grandeur)',
          prompt: {
            instruction:
              'Sans poser l’opération, retrouve le seul résultat vraisemblable par ordre de grandeur :',
            content: { kind: 'latex', value: data.promptLatex },
          },
          inputKind: 'choice-cards',
          inputConfig: {
            choices: data.choices,
            choiceColumns: 2,
            softTimerSeconds: 10,
          },
          payload,
        };
      }

      return {
        id,
        moduleId: 'calcul-reflechi-divisibilite',
        difficulty,
        mode,
        skillTag: `reflexe-n${difficulty}-choix-operation`,
        skillLabel: 'Choisir la bonne opération',
        prompt: {
          instruction: 'Lis le problème et choisis le calcul qui permet de le résoudre :',
          content: { kind: 'text', value: data.problemText },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: data.choices,
          choiceColumns: 2,
        },
        payload,
      };
    }

    // divisibilite
    const data = generateDivisibilite(difficulty);
    const payload: CalculReflechiPayload = { family: 'divisibilite', data };

    if (data.subKind === 'tri-diviseurs') {
      return {
        id,
        moduleId: 'calcul-reflechi-divisibilite',
        difficulty,
        mode,
        skillTag: `reflexe-n${difficulty}-diviseurs`,
        skillLabel: 'Critères de divisibilité',
        prompt: {
          instruction: 'Coche TOUS les diviseurs de ce nombre (ou valide « Aucun ») :',
          content: { kind: 'latex', value: formatFr(data.targetNumber).replace(/\B(?=(\d{3})+(?!\d))/g, '\\,') },
        },
        inputKind: 'multi-select',
        inputConfig: {
          multiSelectOptions: DIVISOR_OPTIONS,
          allowEmptySelection: true,
        },
        payload,
      };
    }

    return {
      id,
      moduleId: 'calcul-reflechi-divisibilite',
      difficulty,
      mode,
      skillTag: `reflexe-n${difficulty}-euclide`,
      skillLabel: 'Division euclidienne',
      prompt: {
        instruction:
          data.askFor === 'quotient'
            ? `Dans la division euclidienne de ${data.dividend} par ${data.divisor}, quel est le QUOTIENT entier ?`
            : `Dans la division euclidienne de ${data.dividend} par ${data.divisor}, quel est le RESTE ?`,
        content: { kind: 'latex', value: `${data.dividend} \\div ${data.divisor}` },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        placeholder: data.askFor === 'quotient' ? 'Quotient entier' : 'Reste',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as CalculReflechiPayload;
    switch (payload.family) {
      case 'distributivite':
        return validateDistributivite(payload.data, userAnswer);
      case 'division-decimale':
        return validateDivisionDecimale(payload.data, userAnswer);
      case 'vraisemblance':
        return validateVraisemblance(payload.data, userAnswer);
      case 'divisibilite':
        return validateDivisibilite(payload.data, userAnswer);
    }
  },
};
