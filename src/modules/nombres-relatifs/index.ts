import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { type AddSubPayload, generateAddSub, validateAddSub } from './addSub';
import {
  type ComparerRangerPayload,
  generateComparerRanger,
  validateComparerRanger,
} from './comparerRanger';
import { formatRelLtx, pick } from './helpers';
import {
  type OpposeAbsoluePayload,
  generateOpposeAbsolue,
  validateOpposeAbsolue,
} from './opposeAbsolue';
import { type ReperagePayload, generateReperage, validateReperage } from './reperage';

export type RelatifsPayload =
  | { family: 'reperage'; data: ReperagePayload }
  | { family: 'oppose-absolue'; data: OpposeAbsoluePayload }
  | { family: 'comparer-ranger'; data: ComparerRangerPayload }
  | { family: 'add-sub'; data: AddSubPayload };

type ConcreteMode = 'reperage' | 'oppose-absolue' | 'comparer-ranger' | 'add-sub';

const ALL_MODES: readonly ConcreteMode[] = [
  'reperage',
  'oppose-absolue',
  'comparer-ranger',
  'add-sub',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'reperage' ||
    requested === 'oppose-absolue' ||
    requested === 'comparer-ranger' ||
    requested === 'add-sub'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const nombresRelatifsModule: MathModule = {
  id: 'nombres-relatifs',
  title: 'Nombres relatifs',
  shortDescription:
    'Opposé, valeur absolue, repérage sur droite graduée, comparaison, additions et soustractions.',
  level: 'Collège',
  domain: 'nombres-calculs',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Entiers relatifs, droite graduée unitaire, opposé et premières additions',
    2: 'Décimaux relatifs, demi-graduations, comparaison fine et soustractions',
    3: 'Quarts sur la droite, tri de 5 nombres et enchaînements simplifiés',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre repérage, valeur absolue, comparaison et calculs.',
    },
    {
      id: 'reperage',
      label: 'Droite graduée',
      description: 'Lire l’abscisse d’un point ou le placer directement sur l’axe.',
    },
    {
      id: 'oppose-absolue',
      label: 'Opposé & Valeur absolue',
      description: 'Maîtriser le signe contraire, |x| et les situations concrètes.',
    },
    {
      id: 'comparer-ranger',
      label: 'Comparer & Ranger',
      description: 'Comparer deux relatifs et ordonner une liste dans l’ordre.',
    },
    {
      id: 'add-sub',
      label: 'Additions & Soustractions',
      description: 'Calculer avec parenthèses puis en écriture simplifiée.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'reperage') {
      const data = generateReperage(difficulty);
      const payload: RelatifsPayload = { family: 'reperage', data };

      if (data.subKind === 'lire-abscisse') {
        return {
          id,
          moduleId: 'nombres-relatifs',
          difficulty,
          mode,
          skillTag: `relatifs-n${difficulty}-lire`,
          skillLabel: 'Lire une abscisse sur droite graduée',
          prompt: {
            instruction: `Lis l’abscisse du point ${data.markerLabel} sur cette droite graduée :`,
            content: { kind: 'text', value: `Point ${data.markerLabel}` },
            visual: {
              kind: 'number-line',
              min: data.min,
              max: data.max,
              subdivisions: data.subdivisions,
              markerValue: data.expectedValue,
              markerLabel: data.markerLabel,
            },
          },
          inputKind: 'math-editor',
          inputConfig: {
            allowFraction: false,
            allowOperators: false,
            allowParens: false,
            allowDecimal: difficulty >= 2,
            allowNegative: true,
            placeholder: `Abscisse de ${data.markerLabel}`,
          },
          payload,
        };
      }

      return {
        id,
        moduleId: 'nombres-relatifs',
        difficulty,
        mode,
        skillTag: `relatifs-n${difficulty}-placer`,
        skillLabel: 'Placer un point sur droite graduée',
        prompt: {
          instruction: `Place le point ${data.pointLabel} à l’abscisse indiquée :`,
          content: {
            kind: 'latex',
            value: `${data.pointLabel}\\left(${formatRelLtx(data.expectedValue)}\\right)`,
          },
        },
        inputKind: 'number-line',
        inputConfig: {
          numberLine: {
            min: data.min,
            max: data.max,
            subdivisions: data.subdivisions,
            pointLabel: data.pointLabel,
          },
        },
        payload,
      };
    }

    if (mode === 'oppose-absolue') {
      const data = generateOpposeAbsolue(difficulty);
      const payload: RelatifsPayload = { family: 'oppose-absolue', data };

      if (data.subKind === 'contexte') {
        return {
          id,
          moduleId: 'nombres-relatifs',
          difficulty,
          mode,
          skillTag: `relatifs-n${difficulty}-contexte`,
          skillLabel: 'Grandeurs positives et négatives',
          prompt: {
            instruction: 'Choisis le nombre relatif qui correspond à la situation :',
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
        moduleId: 'nombres-relatifs',
        difficulty,
        mode,
        skillTag: `relatifs-n${difficulty}-${data.subKind}`,
        skillLabel:
          data.subKind === 'oppose' ? 'Opposé d’un nombre' : 'Valeur absolue |x|',
        prompt: {
          instruction:
            data.subKind === 'oppose'
              ? 'Quel est l’opposé de ce nombre ?'
              : 'Quelle est la valeur absolue (distance à zéro) de ce nombre ?',
          content: {
            kind: 'latex',
            value:
              data.subKind === 'oppose'
                ? formatRelLtx(data.givenValue)
                : `\\lvert ${formatRelLtx(data.givenValue)} \\rvert`,
          },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: difficulty >= 2,
          allowNegative: true,
          placeholder:
            data.subKind === 'oppose' ? 'Opposé' : 'Valeur absolue',
        },
        payload,
      };
    }

    if (mode === 'comparer-ranger') {
      const data = generateComparerRanger(difficulty);
      const payload: RelatifsPayload = { family: 'comparer-ranger', data };

      if (data.subKind === 'comparer') {
        return {
          id,
          moduleId: 'nombres-relatifs',
          difficulty,
          mode,
          skillTag: `relatifs-n${difficulty}-comparer`,
          skillLabel: 'Comparer deux nombres relatifs',
          prompt: {
            instruction: 'Choisis le bon symbole entre ces deux nombres relatifs :',
            content: {
              kind: 'latex',
              value: `${formatRelLtx(data.left)} \\; \\square \\; ${formatRelLtx(data.right)}`,
            },
          },
          inputKind: 'choice-cards',
          inputConfig: {
            choices: data.choices,
            choiceColumns: 3,
          },
          payload,
        };
      }

      const orderLabel =
        data.order === 'asc'
          ? 'croissant (du plus petit au plus grand)'
          : 'décroissant (du plus grand au plus petit)';

      return {
        id,
        moduleId: 'nombres-relatifs',
        difficulty,
        mode,
        skillTag: `relatifs-n${difficulty}-ranger`,
        skillLabel: 'Ranger des nombres relatifs',
        prompt: {
          instruction: `Range ces nombres dans l’ordre ${orderLabel} :`,
          content: {
            kind: 'latex',
            value: data.values.map(formatRelLtx).join(' \\quad;\\quad '),
          },
        },
        inputKind: 'word-bricks',
        inputConfig: {
          bricks: data.bricks,
          bricksPlaceholder: `Touche les nombres dans l’ordre ${
            data.order === 'asc' ? 'croissant' : 'décroissant'
          }.`,
          bricksBankLabel: 'Nombres à classer',
          bricksSubmitLabel: 'Valider l’ordre',
        },
        payload,
      };
    }

    // add-sub
    const data = generateAddSub(difficulty);
    const payload: RelatifsPayload = { family: 'add-sub', data };

    if (data.subKind === 'simplifier-ecriture') {
      return {
        id,
        moduleId: 'nombres-relatifs',
        difficulty,
        mode,
        skillTag: `relatifs-n${difficulty}-simplifier-ecriture`,
        skillLabel: 'Simplifier une écriture avec parenthèses',
        prompt: {
          instruction: 'Quelle écriture simplifiée (sans parenthèses) correspond à ce calcul ?',
          content: { kind: 'latex', value: data.exprLatex },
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
      moduleId: 'nombres-relatifs',
      difficulty,
      mode,
      skillTag: `relatifs-n${difficulty}-addsub`,
      skillLabel: 'Addition & soustraction de relatifs',
      prompt: {
        instruction: 'Calcule cette expression avec des nombres relatifs :',
        content: { kind: 'latex', value: data.exprLatex },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: difficulty >= 2,
        allowNegative: true,
        placeholder: 'Résultat (ex. -3)',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as RelatifsPayload;
    switch (payload.family) {
      case 'reperage':
        return validateReperage(payload.data, userAnswer);
      case 'oppose-absolue':
        return validateOpposeAbsolue(payload.data, userAnswer);
      case 'comparer-ranger':
        return validateComparerRanger(payload.data, userAnswer);
      case 'add-sub':
        return validateAddSub(payload.data, userAnswer);
    }
  },
};
