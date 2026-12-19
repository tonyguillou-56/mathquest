import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { pick } from './helpers';
import { type AlgoPayload, generateAlgoScript, validateAlgoScript } from './scripts';

type ConcreteMode =
  | 'entrees-sorties'
  | 'formules-blocs'
  | 'boucle-repeter'
  | 'modifier-parametre';

const ALL_MODES: readonly ConcreteMode[] = [
  'entrees-sorties',
  'formules-blocs',
  'boucle-repeter',
  'modifier-parametre',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'entrees-sorties' ||
    requested === 'formules-blocs' ||
    requested === 'boucle-repeter' ||
    requested === 'modifier-parametre'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const penseeInformatiqueModule: MathModule = {
  id: 'pensee-informatique',
  title: 'Blocs, Formules & Boucles Répéter',
  shortDescription:
    'Séquences d’instructions par blocs, entrées/sorties, traduction en formule et boucles inconditionnelles.',
  level: 'Collège',
  domain: 'pensee-informatique',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Programmes à 2 instructions, boucles simples et parenthèses guidées',
    2: 'Séquences à 3 étapes, mise à jour de variable et valeur de départ',
    3: 'Scripts avec quotient, boucles géométriques et recherche de paramètre □',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre entrées/sorties, formules, boucles et débogage.',
    },
    {
      id: 'entrees-sorties',
      label: 'Entrées & Sorties',
      description: 'Prévoir le résultat affiché par une suite de blocs.',
    },
    {
      id: 'formules-blocs',
      label: 'Blocs ↔ Formules',
      description: 'Associer un programme en blocs à son expression mathématique.',
    },
    {
      id: 'boucle-repeter',
      label: 'Boucle « Répéter N fois »',
      description: 'Calculer l’effet d’une répétition inconditionnelle.',
    },
    {
      id: 'modifier-parametre',
      label: 'Trouver un paramètre □',
      description: 'Adapter un nombre du script pour atteindre une sortie cible.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const payload = generateAlgoScript(difficulty, mode);

    if (payload.subKind === 'formules-blocs') {
      return {
        id,
        moduleId: 'pensee-informatique',
        difficulty,
        mode,
        skillTag: `algo-n${difficulty}-formule`,
        skillLabel: 'Traduire des blocs en formule',
        prompt: {
          instruction: 'Observe ce programme en blocs :',
          content: { kind: 'text', value: payload.promptText },
          visual: { kind: 'scratch-blocks', blocks: payload.blocks },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: payload.choices,
          choiceColumns: 2,
        },
        payload,
      };
    }

    const labelMap = {
      'entrees-sorties': 'Prévoir la sortie d’un programme',
      'boucle-repeter': 'Exécuter une boucle Répéter',
      'modifier-parametre': 'Ajuster le paramètre d’un script',
    } as const;

    return {
      id,
      moduleId: 'pensee-informatique',
      difficulty,
      mode,
      skillTag: `algo-n${difficulty}-${payload.subKind}`,
      skillLabel: labelMap[payload.subKind],
      prompt: {
        instruction: 'Observe attentivement le script ci-dessous :',
        content: { kind: 'text', value: payload.promptText },
        visual: { kind: 'scratch-blocks', blocks: payload.blocks },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: false,
        allowNegative: true,
        placeholder: 'Valeur attendue',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    return validateAlgoScript(exercise.payload as AlgoPayload, userAnswer);
  },
};
