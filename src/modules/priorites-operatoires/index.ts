import type { Difficulty, Exercise, MathModule, ValidationResult } from '../../core/types';
import { evaluateNode, exprToLatex } from './ast';
import {
  buildCascadeStepSpecs,
  generateFirstStepChoices,
  generatePriorityAst,
} from './generator';
import { generateProgramSpec } from './program';
import {
  type PriorityExercisePayload,
  validateCalculer,
  validateCascade,
  validatePremiereEtape,
  validateProgramEval,
  validateProgramExpr,
} from './validator';

type ConcreteMode = 'calculer' | 'premiere-etape' | 'cascade' | 'programme-calcul';

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'calculer' ||
    requested === 'premiere-etape' ||
    requested === 'cascade' ||
    requested === 'programme-calcul'
  ) {
    return requested;
  }
  const r = Math.random();
  if (r < 0.3) return 'cascade';
  if (r < 0.55) return 'programme-calcul';
  if (r < 0.8) return 'calculer';
  return 'premiere-etape';
}

function getSkillInfo(
  difficulty: Difficulty,
  mode: ConcreteMode,
): { skillTag: string; skillLabel: string } {
  const action =
    mode === 'cascade'
      ? 'Calcul en cascade'
      : mode === 'programme-calcul'
        ? 'Programme de calcul'
        : mode === 'calculer'
          ? 'Calcul complet'
          : '1ère étape prioritaire';
  if (difficulty === 1) {
    return {
      skillTag: `priorites-n1-${mode}`,
      skillLabel: `Priorités simples (${action})`,
    };
  }
  if (difficulty === 2) {
    return {
      skillTag: `priorites-n2-${mode}`,
      skillLabel: `Enchaînements & parenthèses (${action})`,
    };
  }
  return {
    skillTag: `priorites-n3-${mode}`,
    skillLabel: `Crochets & quotients fractionnaires (${action})`,
  };
}

export const prioritesOperatoiresModule: MathModule = {
  id: 'priorites-operatoires',
  title: 'Priorités opératoires & Calcul pas à pas',
  shortDescription:
    'Enchaînements d’opérations, calcul en cascade, programmes de calcul et parenthèses imbriquées.',
  level: 'Collège',
  domain: 'nombres-calculs',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Type d’exercice',
  difficultyDescriptions: {
    1: '2 opérations (priorité de × / ÷, parenthèses simples, gauche à droite)',
    2: '3 opérations avec parenthèses, cascades et programmes de calcul',
    3: 'Parenthèses imbriquées [...], crochets et quotients fractionnaires',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Alternance complète',
      description: 'Alterne entre cascade guidée, programmes, calcul direct et 1ère étape.',
    },
    {
      id: 'cascade',
      label: 'Calcul en cascade',
      description: 'Clique l’opération prioritaire puis calcule ligne par ligne.',
    },
    {
      id: 'programme-calcul',
      label: 'Programme de calcul',
      description: 'Exécuter un programme ou l’écrire en une seule expression.',
    },
    {
      id: 'calculer',
      label: 'Calculer l’expression',
      description: 'Effectue les calculs de tête/brouillon et saisis le résultat final.',
    },
    {
      id: 'premiere-etape',
      label: 'Identifier la 1ère étape',
      description: 'Repère rapidement l’opération à effectuer en tout premier.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const concreteMode = resolveConcreteMode(options?.mode);
    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (concreteMode === 'programme-calcul') {
      const program = generateProgramSpec(difficulty);
      const kind = program.subKind === 'eval' ? 'programme-eval' : 'programme-expr';
      const payload: PriorityExercisePayload = {
        kind,
        ast: program.ast,
        expectedValue: program.expectedValue,
        program,
      };
      const textPrompt = program.lines.map((l, idx) => `${idx + 1}. ${l}`).join('\n');

      return {
        id,
        moduleId: 'priorites-operatoires',
        difficulty,
        mode: concreteMode,
        skillTag: `priorites-n${difficulty}-programme-${program.subKind}`,
        skillLabel:
          program.subKind === 'eval'
            ? 'Exécuter un programme de calcul'
            : 'Traduire un programme en expression',
        prompt: {
          instruction:
            program.subKind === 'eval'
              ? 'Suis ce programme de calcul étape par étape et donne le résultat final :'
              : `Écris en une seule expression (avec ${program.startValue}, sans calculer) ce programme :`,
          content: { kind: 'text', value: textPrompt },
        },
        inputKind: 'math-editor',
        inputConfig:
          program.subKind === 'eval'
            ? {
                allowFraction: false,
                allowOperators: false,
                allowParens: false,
                allowDecimal: false,
                placeholder: 'Résultat obtenu',
              }
            : {
                allowFraction: difficulty === 3,
                allowOperators: true,
                allowParens: true,
                allowDecimal: false,
                placeholder: `Ex : (${program.startValue} + ...) × ...`,
              },
        payload,
      };
    }

    if (concreteMode === 'cascade') {
      const ast = generatePriorityAst(difficulty, true, true);
      const expectedValue = evaluateNode(ast);
      const latex = exprToLatex(ast);
      const cascadeSteps = buildCascadeStepSpecs(ast);
      const { skillTag, skillLabel } = getSkillInfo(difficulty, concreteMode);
      const payload: PriorityExercisePayload = {
        kind: 'cascade',
        ast,
        expectedValue,
      };

      return {
        id,
        moduleId: 'priorites-operatoires',
        difficulty,
        mode: concreteMode,
        skillTag,
        skillLabel,
        prompt: {
          instruction: 'Calcule cette expression étape par étape (en cascade) :',
          content: { kind: 'latex', value: latex },
        },
        inputKind: 'cascade-steps',
        inputConfig: {
          cascadeSteps,
        },
        payload,
      };
    }

    const requireUniqueFirst = concreteMode === 'premiere-etape';
    const ast = generatePriorityAst(difficulty, requireUniqueFirst, false);
    const expectedValue = evaluateNode(ast);
    const latex = exprToLatex(ast);
    const { skillTag, skillLabel } = getSkillInfo(difficulty, concreteMode);

    if (concreteMode === 'premiere-etape') {
      const { choices, correctChoiceId } = generateFirstStepChoices(ast);
      const payload: PriorityExercisePayload = {
        kind: 'premiere-etape',
        ast,
        expectedValue,
        correctChoiceId,
        choices,
      };

      return {
        id,
        moduleId: 'priorites-operatoires',
        difficulty,
        mode: concreteMode,
        skillTag,
        skillLabel,
        prompt: {
          instruction: 'Quelle opération faut-il effectuer en premier ?',
          content: { kind: 'latex', value: latex },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices,
          choiceColumns: 2,
        },
        payload,
      };
    }

    const payload: PriorityExercisePayload = {
      kind: 'calculer',
      ast,
      expectedValue,
    };

    return {
      id,
      moduleId: 'priorites-operatoires',
      difficulty,
      mode: concreteMode,
      skillTag,
      skillLabel,
      prompt: {
        instruction: 'Calcule cette expression en respectant les priorités opératoires :',
        content: { kind: 'latex', value: latex },
      },
      inputKind: 'math-editor',
      inputConfig: {
        allowFraction: false,
        allowOperators: false,
        allowParens: false,
        allowDecimal: true,
        placeholder: 'Saisis le résultat final',
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as PriorityExercisePayload;
    if (payload.kind === 'premiere-etape') {
      return validatePremiereEtape(payload, userAnswer);
    }
    if (payload.kind === 'cascade') {
      return validateCascade(payload, userAnswer);
    }
    if (payload.kind === 'programme-eval') {
      return validateProgramEval(payload, userAnswer);
    }
    if (payload.kind === 'programme-expr') {
      return validateProgramExpr(payload, userAnswer);
    }
    return validateCalculer(payload, userAnswer);
  },
};
