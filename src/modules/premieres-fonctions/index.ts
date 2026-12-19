import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import {
  type EnFonctionPayload,
  generateProduireFormule,
  generateTableauValeurs,
  validateEnFonction,
} from './enFonctionDe';
import {
  type GraphiquePayload,
  generateLireGraphique,
  generatePlacerPoint,
  validateGraphique,
} from './graphiques';
import { pick } from './helpers';

export type PremieresFonctionsPayload =
  | { family: 'en-fonction'; data: EnFonctionPayload }
  | { family: 'graphique'; data: GraphiquePayload };

type ConcreteMode =
  | 'en-fonction-de'
  | 'tableau-valeurs'
  | 'lire-graphique'
  | 'placer-point';

const ALL_MODES: readonly ConcreteMode[] = [
  'en-fonction-de',
  'tableau-valeurs',
  'lire-graphique',
  'placer-point',
];

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'en-fonction-de' ||
    requested === 'tableau-valeurs' ||
    requested === 'lire-graphique' ||
    requested === 'placer-point'
  ) {
    return requested;
  }
  return pick(ALL_MODES);
}

export const premieresFonctionsModule: MathModule = {
  id: 'premieres-fonctions',
  title: 'Premières fonctions (« en fonction de »)',
  shortDescription:
    'Formules simples, tableaux de valeurs, lecture graphique et placement de points dans un repère.',
  level: 'Collège',
  domain: 'proportionnalite-fonctions',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Domaine d’entraînement',
  difficultyDescriptions: {
    1: 'Formules y = ax, tableaux directs et repère positif (1er quadrant)',
    2: 'Formules y = ax + b, lecture d’abscisse/ordonnée et tableaux',
    3: 'Carrés x², coefficients décimaux et repère avec coordonnées négatives',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Mélange complet',
      description: 'Alterne entre formules, tableaux de valeurs, lecture et placement.',
    },
    {
      id: 'en-fonction-de',
      label: 'Exprimer « en fonction de »',
      description: 'Traduire la dépendance entre deux grandeurs par une formule.',
    },
    {
      id: 'tableau-valeurs',
      label: 'Tableau de valeurs',
      description: 'Compléter un tableau à partir d’une formule donnée.',
    },
    {
      id: 'lire-graphique',
      label: 'Lecture graphique',
      description: 'Lire une valeur sur une droite ou un nuage de points.',
    },
    {
      id: 'placer-point',
      label: 'Placer dans un repère',
      description: 'Placer un point (x ; y) directement sur le quadrillage.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const mode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (mode === 'en-fonction-de') {
      const data = generateProduireFormule(difficulty);
      const payload: PremieresFonctionsPayload = { family: 'en-fonction', data };
      return {
        id,
        moduleId: 'premieres-fonctions',
        difficulty,
        mode,
        skillTag: `fonctions-n${difficulty}-formule`,
        skillLabel: 'Exprimer « en fonction de »',
        prompt: {
          instruction: `Écris la formule donnant ${data.lhsLabel} en fonction de ${data.variable} :`,
          content: { kind: 'text', value: data.promptText },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: true,
          allowParens: true,
          allowDecimal: false,
          allowVariables: [data.variable],
          allowPowers: Boolean(data.usesPower || difficulty === 3),
          placeholder: `Expression avec ${data.variable} (ex. : 3${data.variable} + 2)`,
        },
        payload,
      };
    }

    if (mode === 'tableau-valeurs') {
      const data = generateTableauValeurs(difficulty);
      const payload: PremieresFonctionsPayload = { family: 'en-fonction', data };
      return {
        id,
        moduleId: 'premieres-fonctions',
        difficulty,
        mode,
        skillTag: `fonctions-n${difficulty}-tableau`,
        skillLabel: 'Compléter un tableau de valeurs',
        prompt: {
          instruction: 'À partir de la formule ci-dessous, calcule la valeur manquante :',
          content: { kind: 'latex', value: data.formulaLatex },
          visual: data.visual,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: difficulty === 3,
          allowNegative: false,
          placeholder: `Valeur de y pour x = ${data.xTarget}`,
        },
        payload,
      };
    }

    if (mode === 'lire-graphique') {
      const data = generateLireGraphique(difficulty);
      const payload: PremieresFonctionsPayload = { family: 'graphique', data };
      return {
        id,
        moduleId: 'premieres-fonctions',
        difficulty,
        mode,
        skillTag: `fonctions-n${difficulty}-lire-graph`,
        skillLabel: 'Lire un graphique cartésien',
        prompt: {
          instruction: 'Observe attentivement le repère :',
          content: { kind: 'text', value: data.questionText },
          visual: data.visual,
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: false,
          allowOperators: false,
          allowParens: false,
          allowDecimal: false,
          placeholder: `Valeur de ${data.askAxis}`,
        },
        payload,
      };
    }

    // placer-point
    const data = generatePlacerPoint(difficulty);
    const payload: PremieresFonctionsPayload = { family: 'graphique', data };
    return {
      id,
      moduleId: 'premieres-fonctions',
      difficulty,
      mode,
      skillTag: `fonctions-n${difficulty}-placer-point`,
      skillLabel: 'Placer un point dans un repère',
      prompt: {
        instruction: data.formulaNote
          ? `Place le point ${data.pointLabel} correspondant à cette relation :`
          : `Place le point ${data.pointLabel} de coordonnées données :`,
        content: {
          kind: 'latex',
          value: `${data.pointLabel}(${data.targetX} \\,;\\, ${data.targetY})`,
        },
      },
      inputKind: 'cartesian-grid',
      inputConfig: {
        cartesianGrid: data.gridConfig,
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as PremieresFonctionsPayload;
    if (payload.family === 'en-fonction') {
      return validateEnFonction(payload.data, userAnswer);
    }
    return validateGraphique(payload.data, userAnswer);
  },
};
