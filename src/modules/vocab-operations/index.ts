import type {
  ChoiceOption,
  Difficulty,
  Exercise,
  MathModule,
  ValidationResult,
} from '../../core/types';
import {
  type ExprNode,
  type Operator,
  type OpNode,
  astToLatex,
  collectLeaves,
  countOps,
  formatLatexNumber,
  hasFractionNode,
  isOpNode,
} from './ast';
import { astToBricks, astToFrench, generateWordBricks, operatorNoun } from './french';
import { generateAst } from './generator';
import {
  type VocabExercisePayload,
  validateFrToMath,
  validateIdentification,
  validateMathToFr,
} from './validator';

type ConcreteMode = 'fr-to-math' | 'math-to-fr' | 'identification';

function resolveConcreteMode(requested?: string): ConcreteMode {
  if (
    requested === 'fr-to-math' ||
    requested === 'math-to-fr' ||
    requested === 'identification'
  ) {
    return requested;
  }
  const r = Math.random();
  if (r < 0.38) return 'fr-to-math';
  if (r < 0.76) return 'math-to-fr';
  return 'identification';
}

function getSkillInfo(
  difficulty: Difficulty,
  hasFraction: boolean,
  mode: ConcreteMode,
): { skillTag: string; skillLabel: string } {
  const dirLabel =
    mode === 'fr-to-math'
      ? 'Français → Maths'
      : mode === 'math-to-fr'
        ? 'Maths → Français'
        : 'Identification';
  if (difficulty === 1) {
    return {
      skillTag: `vocab-n1-${mode}`,
      skillLabel: `Opération simple (${dirLabel})`,
    };
  }
  if (difficulty === 2) {
    return {
      skillTag: `vocab-n2-${mode}`,
      skillLabel: `2 opérations & priorités (${dirLabel})`,
    };
  }
  if (hasFraction) {
    return {
      skillTag: `vocab-n3-fraction-${mode}`,
      skillLabel: `Écriture fractionnaire (${dirLabel})`,
    };
  }
  return {
    skillTag: `vocab-n3-priorite-${mode}`,
    skillLabel: `3 opérations & pièges de priorité (${dirLabel})`,
  };
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

function collectSubNodesLatex(node: ExprNode): string[] {
  if (!isOpNode(node)) return [formatLatexNumber(node)];
  return [
    astToLatex(node),
    ...collectSubNodesLatex(node.left),
    ...collectSubNodesLatex(node.right),
  ];
}

function buildIdentificationData(ast: OpNode): {
  instruction: string;
  subKind: 'nature' | 'operand';
  correctChoiceId: string;
  choices: ChoiceOption[];
  explanation: string;
} {
  const useOperand = Math.random() < 0.45 && (isOpNode(ast.left) || isOpNode(ast.right));

  if (!useOperand) {
    const opMap: Record<Operator, string> = {
      '+': 'nat-sum',
      '-': 'nat-diff',
      '×': 'nat-prod',
      '÷': 'nat-quot',
    };
    const choices: ChoiceOption[] = [
      { id: 'nat-sum', content: { kind: 'text', value: 'Une somme' }, subtitle: 'Opération principale : +' },
      { id: 'nat-diff', content: { kind: 'text', value: 'Une différence' }, subtitle: 'Opération principale : −' },
      { id: 'nat-prod', content: { kind: 'text', value: 'Un produit' }, subtitle: 'Opération principale : ×' },
      { id: 'nat-quot', content: { kind: 'text', value: 'Un quotient' }, subtitle: 'Opération principale : ÷ ou fraction' },
    ];
    return {
      instruction: 'Quelle est la nature globale de cette expression ?',
      subKind: 'nature',
      correctChoiceId: opMap[ast.op],
      choices,
      explanation: `En respectant les priorités et les parenthèses, la dernière opération effectuée est ${operatorNoun(
        ast.op,
      )}.`,
    };
  }

  const pickLeft = Math.random() < 0.5;
  const targetNode = pickLeft ? ast.left : ast.right;
  const otherNode = pickLeft ? ast.right : ast.left;
  const targetLatex = astToLatex(targetNode);
  const otherLatex = astToLatex(otherNode);

  let roleQuestion: string;
  if (ast.op === '+' || ast.op === '-') {
    roleQuestion = pickLeft
      ? `Quel est le 1er terme de cette ${ast.op === '+' ? 'somme' : 'différence'} ?`
      : `Quel est le 2e terme de cette ${ast.op === '+' ? 'somme' : 'différence'} ?`;
  } else if (ast.op === '×') {
    roleQuestion = pickLeft
      ? 'Quel est le 1er facteur de ce produit ?'
      : 'Quel est le 2e facteur de ce produit ?';
  } else if (ast.asFraction) {
    roleQuestion = pickLeft
      ? 'Quel est le numérateur (dividende) de ce quotient ?'
      : 'Quel est le dénominateur (diviseur) de ce quotient ?';
  } else {
    roleQuestion = pickLeft
      ? 'Quel est le dividende (1er terme) de ce quotient ?'
      : 'Quel est le diviseur (2e terme) de ce quotient ?';
  }

  const decoySet = new Set<string>();
  if (otherLatex !== targetLatex) decoySet.add(otherLatex);
  for (const sub of collectSubNodesLatex(ast)) {
    if (sub !== targetLatex && sub !== astToLatex(ast)) {
      decoySet.add(sub);
    }
  }
  const leaves = collectLeaves(ast);
  for (const lf of leaves) {
    const ltx = formatLatexNumber(lf);
    if (ltx !== targetLatex) decoySet.add(ltx);
  }
  let extra = 1;
  while (decoySet.size < 3) {
    const fallback = `${leaves[0]! + extra}`;
    if (fallback !== targetLatex) decoySet.add(fallback);
    extra += 1;
  }

  const decoys = shuffle(Array.from(decoySet)).slice(0, 3);
  const rawChoices: ChoiceOption[] = [
    { id: 'op-correct', content: { kind: 'latex', value: targetLatex } },
    ...decoys.map((ltx, i) => ({
      id: `op-decoy-${i}`,
      content: { kind: 'latex' as const, value: ltx },
    })),
  ];

  return {
    instruction: roleQuestion,
    subKind: 'operand',
    correctChoiceId: 'op-correct',
    choices: shuffle(rawChoices),
    explanation: `L’opération principale étant ${operatorNoun(
      ast.op,
    )}, l’élément demandé est bien l’un des deux blocs qu’elle relie.`,
  };
}

export const vocabOperationsModule: MathModule = {
  id: 'vocab-operations',
  title: 'Vocabulaire & Natures de calcul',
  shortDescription:
    'Traduire des phrases en expressions mathématiques (somme, différence, produit, quotient) et inversement.',
  level: 'Collège',
  domain: 'nombres-calculs',
  defaultMode: 'mixed',
  modeSectionLabel: '2. Sens de l’exercice',
  difficultyDescriptions: {
    1: '1 opération (entiers ou décimaux simples à 1 décimale)',
    2: '2 opérations imbriquées avec parenthèses ou priorités',
    3: '3 opérations, écritures fractionnaires et pièges de priorité',
  },
  modes: [
    {
      id: 'mixed',
      label: 'Alternance aléatoire',
      description: 'Alterne entre écriture chiffrée, phrase en briques et identification.',
    },
    {
      id: 'fr-to-math',
      label: 'Français → Expression',
      description: 'Lis la phrase et saisis le calcul avec le clavier mathématique.',
    },
    {
      id: 'math-to-fr',
      label: 'Expression → Français',
      description: 'Observe le calcul et reconstitue la phrase avec les briques de mots.',
    },
    {
      id: 'identification',
      label: 'Identification',
      description: 'Reconnaître la nature globale du calcul ou ses termes et facteurs.',
    },
  ],

  generateExercise(difficulty: Difficulty, options?: { mode?: string }): Exercise {
    const concreteMode = resolveConcreteMode(options?.mode);
    const ast = generateAst(difficulty);
    const frenchSentence = astToFrench(ast);
    const expectedBricks = astToBricks(ast);
    const latex = astToLatex(ast);
    const withFraction = hasFractionNode(ast);
    const { skillTag, skillLabel } = getSkillInfo(difficulty, withFraction, concreteMode);

    const payload: VocabExercisePayload = {
      ast,
      frenchSentence,
      expectedBricks,
    };

    const id = `ex-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    if (concreteMode === 'fr-to-math') {
      return {
        id,
        moduleId: 'vocab-operations',
        difficulty,
        mode: concreteMode,
        skillTag,
        skillLabel,
        prompt: {
          instruction: 'Écris l’expression mathématique qui correspond à cette phrase :',
          content: { kind: 'text', value: frenchSentence },
        },
        inputKind: 'math-editor',
        inputConfig: {
          allowFraction: difficulty >= 2 || countOps(ast) >= 2,
        },
        payload,
      };
    }

    if (concreteMode === 'identification') {
      const ident = buildIdentificationData(ast);
      payload.identification = {
        subKind: ident.subKind,
        correctChoiceId: ident.correctChoiceId,
        choices: ident.choices,
        explanation: ident.explanation,
      };
      return {
        id,
        moduleId: 'vocab-operations',
        difficulty,
        mode: concreteMode,
        skillTag,
        skillLabel,
        prompt: {
          instruction: ident.instruction,
          content: { kind: 'latex', value: latex },
        },
        inputKind: 'choice-cards',
        inputConfig: {
          choices: ident.choices,
          choiceColumns: 2,
        },
        payload,
      };
    }

    return {
      id,
      moduleId: 'vocab-operations',
      difficulty,
      mode: concreteMode,
      skillTag,
      skillLabel,
      prompt: {
        instruction: 'Reconstitue la phrase française qui décrit cette expression :',
        content: { kind: 'latex', value: latex },
      },
      inputKind: 'word-bricks',
      inputConfig: {
        bricks: generateWordBricks(ast, difficulty),
      },
      payload,
    };
  },

  validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult {
    const payload = exercise.payload as VocabExercisePayload;
    if (exercise.mode === 'math-to-fr') {
      return validateMathToFr(payload, userAnswer);
    }
    if (exercise.mode === 'identification') {
      return validateIdentification(payload, userAnswer);
    }
    return validateFrToMath(payload, userAnswer);
  },
};
