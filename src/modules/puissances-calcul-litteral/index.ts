import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import {
  type DistributiviteLitteralePayload,
  generateDistributiviteLitterale,
  validateDistributiviteLitterale,
} from './distributiviteLitterale';
import { formatFr, pick } from './helpers';
import {
  type MotifsEquationsPayload,
  generateMotifsEquations,
  validateMotifsEquations,
} from './motifsEquations';
import {
  type PuissancesPayload,
  generatePuissances,
  validatePuissances,
} from './puissances';
import {
  type SubstitutionPayload,
  generateSubstitution,
  validateSubstitution,
} from './substitution';

export type PuissancesLitteralPayload =
  | { family: 'puissances'; data: PuissancesPayload }
  | { family: 'substitution-egalite'; data: SubstitutionPayload }
  | { family: 'distributivite-litterale'; data: DistributiviteLitteralePayload }
  | { family: 'motifs-equations'; data: MotifsEquationsPayload };

type ConcreteMode =
  | 'puissances'
  | 'substitution-egalite'
  | 'distributivite-litterale'
  | 'motifs-equations';

const ALL_MODES: readonly ConcreteMode[] = [
  'puissances',
  'substitution-egalite',
  'distributivite-litterale',
  'motifs-equations',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'puissances' ||
    requested === 'substitution-egalite' ||
    requested === 'distributivite-litterale' ||
    requested === 'motifs-equations'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const puissancesCalculLitteralModule: MathModule = {
  id: 'puissances-calcul-litteral',
  title: 'Carrés, Cubes & Calcul littéral',
  shortDescription:
    'Carrés de 0 à 12, cube de 10, motifs, formules, substitution, tests d’égalité, k(a ± b) et premières équations.',
  level: 'Collège',
  domain: 'nombres-calculs',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Carrés simples, substitution directe, motifs linéaires et opérations inverses',
    2: 'Carrés 0–12, cubes, test d’égalité et distributivité k(x ± b)',
    3: 'Priorités avec puissances, réduction ax + b et motifs/équations avancés',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre puissances, substitution, distributivité et motifs/équations.',
    },
    {
      id: 'puissances',
      label: 'Carrés & Cubes',
      description: 'Mémoriser les carrés de 0 à 12, 10³ et respecter les priorités.',
    },
    {
      id: 'substitution-egalite',
      label: 'Substitution & Égalités',
      description: 'Calculer pour une valeur de x, tester une égalité et identifier la nature.',
    },
    {
      id: 'distributivite-litterale',
      label: 'Développer, Factoriser & Réduire',
      description: 'Utiliser k(a ± b) = ka ± kb et réduire vers ax + b.',
    },
    {
      id: 'motifs-equations',
      label: 'Motifs, Formules & Équations',
      description: 'Suites géométriques, formules et équations x + b = c / ax = c.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'puissances') {
      const data = generatePuissances(difficulty);
      const payload: PuissancesLitteralPayload = { family: 'puissances', data };

      if (data.subKind === 'ecrire-puissance') {
        return {
          id,
          moduleId: 'puissances-calcul-litteral',
          difficulty,
          mode,
          skillTag: `litteral-n${difficulty}-ecrire-puissance`,
          skillLabel: 'Écrire sous forme de puissance',
          prompt: {
            instruction: 'Écris ce nombre sous la forme d’un carré ou d’un cube :',
            content: { kind: 'latex', value: String(data.targetNumber) },
          },
          inputKind: 'math-editor',
          inputConfig: {
            allowFraction: false,
            allowOperators: false,
            allowParens: false,
            allowDecimal: false,
            allowPowers: true,
            placeholder: 'Ex. : 5² ou 10³',
          },
          payload,
        };
      }

      if (data.subKind === 'flash-carre-cube') {
        return {
          id,
          moduleId: 'puissances-calcul-litteral',
          difficulty,
          mode,
          skillTag: `litteral-n${difficulty}-flash-puissance`,
          skillLabel: 'Automatismes carrés & cubes',
          prompt: {
            instruction: 'Calcule mentalement cette puissance :',
            content: { kind: 'latex', value: data.promptLatex },
          },
          inputKind: 'math-editor',
          inputConfig: {
            allowFraction: false,
            allowOperators: false,
            allowParens: false,
            allowDecimal: false,
            placeholder: 'Résultat',
            softTimerSeconds: 10,
          },
          payload,
        };
      }

      return {
        id,
        moduleId: 'puissances-calcul-litteral',
        difficulty,
        mode,
        skillTag: `litteral-n${difficulty}-priorite-puissance`,
        skillLabel: 'Priorités avec des puissances',
        prompt: {
          instruction: 'Calcule cette expression en respectant les priorités :',
          content: { kind: 'latex', value: data.exprLatex },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: 'Résultat final',
        },
        payload,
      };
    }

    if (mode === 'substitution-egalite') {
      const data = generateSubstitution(difficulty);
      const payload: PuissancesLitteralPayload = { family: 'substitution-egalite', data };

      if (data.subKind === 'substituer') {
        return {
          id,
          moduleId: 'puissances-calcul-litteral',
          difficulty,
          mode,
          skillTag: `litteral-n${difficulty}-substituer`,
          skillLabel: 'Calculer par substitution',
          prompt: {
            instruction: `Calcule la valeur de cette expression pour x = ${formatFr(data.xValue)} :`,
            content: { kind: 'latex', value: data.exprLatex },
          },
          inputKind: 'math-editor',
          inputConfig: {
            allowFraction: false,
            allowOperators: false,
            allowParens: false,
            allowDecimal: difficulty === 3,
            placeholder: 'Valeur obtenue',
          },
          payload,
        };
      }

      if (data.subKind === 'tester-egalite') {
        return {
          id,
          moduleId: 'puissances-calcul-litteral',
          difficulty,
          mode,
          skillTag: `litteral-n${difficulty}-tester-egalite`,
          skillLabel: 'Tester une égalité',
          prompt: {
            instruction: `Cette égalité est-elle vraie ou fausse pour x = ${data.xValue} ?`,
            content: { kind: 'latex', value: `${data.leftLatex} = ${data.rightLatex}` },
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
        moduleId: 'puissances-calcul-litteral',
        difficulty,
        mode,
        skillTag: `litteral-n${difficulty}-nature`,
        skillLabel: 'Somme, différence ou produit ?',
        prompt: {
          instruction: 'Quelle est la nature de cette expression littérale ?',
          content: { kind: 'latex', value: data.exprLatex },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: data.choices,
          choiceColumns: 3,
        },
        payload,
      };
    }

    if (mode === 'distributivite-litterale') {
      const data = generateDistributiviteLitterale(difficulty);
      const payload: PuissancesLitteralPayload = {
        family: 'distributivite-litterale',
        data,
      };

      const instr =
        data.subKind === 'developper'
          ? 'Développe cette expression littérale :'
          : data.subKind === 'factoriser'
            ? 'Factorise cette expression littérale :'
            : 'Réduis cette expression littérale :';

      return {
        id,
        moduleId: 'puissances-calcul-litteral',
        difficulty,
        mode,
        skillTag: `litteral-n${difficulty}-${data.subKind}`,
        skillLabel:
          data.subKind === 'developper'
            ? 'Développer k(a ± b)'
            : data.subKind === 'factoriser'
              ? 'Factoriser ka ± kb'
              : 'Réduire ax + b',
        prompt: {
          instruction: instr,
          content: { kind: 'latex', value: data.promptLatex },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: true,
          allowParens: true,
          allowDecimal: false,
          allowVariables: ['x'],
          allowPowers: Boolean(data.allowPowers),
          placeholder:
            data.subKind === 'factoriser'
              ? 'Ex. : 3(x + 2)'
              : data.allowPowers
                ? 'Ex. : x² + 3x'
                : 'Ex. : 3x + 6',
        },
        payload,
      };
    }

    // motifs-equations
    const data = generateMotifsEquations(difficulty);
    const payload: PuissancesLitteralPayload = { family: 'motifs-equations', data };

    if (data.subKind === 'motif-nombre') {
      return {
        id,
        moduleId: 'puissances-calcul-litteral',
        difficulty,
        mode,
        skillTag: `litteral-n${difficulty}-motif-nombre`,
        skillLabel: 'Motif évolutif (trouver une étape)',
        prompt: {
          instruction: 'Observe la suite de motifs ci-dessous :',
          content: {
            kind: 'text',
            value: `Combien de carrés comptera l’Étape ${data.targetStep} ?`,
          },
          visual: data.visual,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: `Nombre de carrés à l’étape ${data.targetStep}`,
        },
        payload,
      };
    }

    if (data.subKind === 'motif-formule') {
      return {
        id,
        moduleId: 'puissances-calcul-litteral',
        difficulty,
        mode,
        skillTag: `litteral-n${difficulty}-motif-formule`,
        skillLabel: 'Motif évolutif (trouver la formule)',
        prompt: {
          instruction: 'Observe la suite de motifs ci-dessous :',
          content: {
            kind: 'text',
            value: 'Écris une expression avec n qui donne le nombre de carrés à l’Étape n :',
          },
          visual: data.visual,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: true,
          allowParens: true,
          allowDecimal: false,
          allowVariables: ['n'],
          allowPowers: difficulty >= 2,
          placeholder: 'Expression avec n (ex. : 2n + 1)',
        },
        payload,
      };
    }

    if (data.subKind === 'produire-formule') {
      return {
        id,
        moduleId: 'puissances-calcul-litteral',
        difficulty,
        mode,
        skillTag: `litteral-n${difficulty}-formule`,
        skillLabel: 'Produire une formule littérale',
        prompt: {
          instruction: 'Traduis cette situation par une expression littérale :',
          content: { kind: 'text', value: data.promptText },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: true,
          allowParens: true,
          allowDecimal: false,
          allowVariables: [data.variable],
          allowPowers: Boolean(data.usesPower || difficulty >= 2),
          placeholder: `Expression avec ${data.variable}`,
        },
        payload,
      };
    }

    return {
      id,
      moduleId: 'puissances-calcul-litteral',
      difficulty,
      mode,
      skillTag: `litteral-n${difficulty}-equation`,
      skillLabel: 'Résoudre une équation simple',
      prompt: {
        instruction: 'Trouve la valeur du nombre inconnu x :',
        content: { kind: 'latex', value: data.equationLatex },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: difficulty === 3,
        placeholder: 'Valeur de x',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as PuissancesLitteralPayload;
    switch (payload.family) {
      case 'puissances':
        return validatePuissances(payload.data, userAnswer);
      case 'substitution-egalite':
        return validateSubstitution(payload.data, userAnswer);
      case 'distributivite-litterale':
        return validateDistributiviteLitterale(payload.data, userAnswer);
      case 'motifs-equations':
        return validateMotifsEquations(payload.data, userAnswer);
    }
  },
};
