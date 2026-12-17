import { validateAlgebraAnswer } from '../../core/algebra';
import type {
  DecompositionStep,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export type EnFonctionPayload =
  | {
      subKind: 'produire-formule';
      promptText: string;
      variable: 'x' | 'n';
      lhsLabel: string;
      expectedExpr: string;
      expectedLatex: string;
      usesPower?: boolean;
      explanation: string;
    }
  | {
      subKind: 'tableau-valeurs';
      formulaLatex: string;
      xTarget: number;
      expectedValue: number;
      visual: ExerciseVisual;
      steps: DecompositionStep[];
      summary: string;
    };

export function generateProduireFormule(difficulty: Difficulty): Extract<
  EnFonctionPayload,
  { subKind: 'produire-formule' }
> {
  const templatesLevel1to2: Array<() => {
    text: string;
    variable: 'x' | 'n';
    lhsLabel: string;
    ok: string;
    exp: string;
    usesPower?: boolean;
  }> = [
    () => {
      const p = randInt(5, 9);
      return {
        text: `Une place de cinéma coûte ${p} €. Exprime le prix total P (en €) en fonction du nombre n de places achetées.`,
        variable: 'n',
        lhsLabel: 'P',
        ok: `${p}n`,
        exp: `Chaque place coûte ${p} € : pour n places, on paie ${p} × n = ${p}n € (P = ${p}n).`,
      };
    },
    () => {
      const fixed = randInt(4, 10);
      const hourly = randInt(2, 5);
      return {
        text: `La location d’un vélo coûte ${fixed} € fixes plus ${hourly} € par heure. Exprime le prix P en fonction de la durée x (en heures).`,
        variable: 'x',
        lhsLabel: 'P',
        ok: `${hourly}x + ${fixed}`,
        exp: `On paie ${hourly} € pour chacune des x heures (${hourly}x), plus les ${fixed} € fixes : P = ${hourly}x + ${fixed}.`,
      };
    },
    () => {
      const length = randInt(4, 10);
      return {
        text: `Un rectangle a pour longueur ${length} cm et pour largeur x cm. Exprime son périmètre P en fonction de x.`,
        variable: 'x',
        lhsLabel: 'P',
        ok: `2x + ${2 * length}`,
        exp: `Périmètre = 2 × longueur + 2 × largeur = 2 × ${length} + 2 × x = 2x + ${2 * length}.`,
      };
    },
    () => {
      const rate = pick([10, 12, 15]);
      return {
        text: `Une imprimante imprime ${rate} pages par minute. Exprime le nombre total N de pages en fonction du nombre n de minutes.`,
        variable: 'n',
        lhsLabel: 'N',
        ok: `${rate}n`,
        exp: `En n minutes, à ${rate} pages/min, on obtient ${rate} × n = ${rate}n pages.`,
      };
    },
  ];

  const squareAreaTemplate = () => {
    const border = randInt(2, 6);
    return {
      text: `Un jardin carré de côté x m possède une terrasse fixe de ${border} m² en plus. Exprime l’aire totale A (en m²) en fonction de x.`,
      variable: 'x' as const,
      lhsLabel: 'A',
      ok: `x^2 + ${border}`,
      usesPower: true,
      exp: `L’aire du carré vaut x × x = x², à laquelle on ajoute ${border} m² : A = x² + ${border}.`,
    };
  };

  const chosen =
    difficulty === 1
      ? templatesLevel1to2[0]!()
      : difficulty === 3 && Math.random() < 0.45
        ? squareAreaTemplate()
        : pick(templatesLevel1to2)();

  return {
    subKind: 'produire-formule',
    promptText: chosen.text,
    variable: chosen.variable,
    lhsLabel: chosen.lhsLabel,
    expectedExpr: chosen.ok,
    expectedLatex: chosen.ok,
    usesPower: chosen.usesPower,
    explanation: chosen.exp,
  };
}

export function generateTableauValeurs(difficulty: Difficulty): Extract<
  EnFonctionPayload,
  { subKind: 'tableau-valeurs' }
> {
  const xs = [1, 2, 3, 5];
  const missingIdx = randInt(1, 3);
  const xTarget = xs[missingIdx]!;

  let formulaLatex = '';
  let evalFn: (x: number) => number;
  let stepDesc = '';

  if (difficulty === 1) {
    const a = randInt(2, 6);
    formulaLatex = `y = ${a}x`;
    evalFn = (x) => a * x;
    stepDesc = `On multiplie ${xTarget} par ${a} : ${a} × ${xTarget} = ${a * xTarget}.`;
  } else if (difficulty === 2) {
    const a = randInt(2, 5);
    const b = randInt(1, 7);
    const isPlus = Math.random() < 0.65;
    formulaLatex = isPlus ? `y = ${a}x + ${b}` : `y = ${a}x - ${b}`;
    evalFn = (x) => (isPlus ? a * x + b : a * x - b);
    stepDesc = isPlus
      ? `On remplace x par ${xTarget} : ${a} × ${xTarget} + ${b} = ${evalFn(xTarget)}.`
      : `On remplace x par ${xTarget} : ${a} × ${xTarget} − ${b} = ${evalFn(xTarget)}.`;
  } else {
    if (Math.random() < 0.5) {
      const c = randInt(1, 5);
      formulaLatex = `y = x^2 + ${c}`;
      evalFn = (x) => x * x + c;
      stepDesc = `On remplace x par ${xTarget} : ${xTarget}² + ${c} = ${xTarget * xTarget} + ${c} = ${evalFn(xTarget)}.`;
    } else {
      const a = pick([1.5, 2.5]);
      const b = randInt(1, 5);
      formulaLatex = `y = ${formatLtx(a)}x + ${b}`;
      evalFn = (x) => Number((a * x + b).toFixed(1));
      stepDesc = `On remplace x par ${xTarget} : ${formatFr(a)} × ${xTarget} + ${b} = ${formatFr(
        evalFn(xTarget),
      )}.`;
    }
  }

  const expectedValue = evalFn(xTarget);
  const yCells = xs.map((x, idx) => (idx === missingIdx ? '?' : formatFr(evalFn(x))));

  return {
    subKind: 'tableau-valeurs',
    formulaLatex,
    xTarget,
    expectedValue,
    visual: {
      kind: 'data-table',
      rows: [
        { label: 'x', values: xs },
        { label: 'y', values: yCells, highlightCol: missingIdx },
      ],
    },
    summary: stepDesc,
    steps: [
      {
        badge: 'f(x)',
        title: `Substituer x = ${xTarget} dans la formule`,
        description: stepDesc,
        mathLatex: `x = ${xTarget} \\quad\\Longrightarrow\\quad y = ${formatLtx(expectedValue)}`,
      },
    ],
  };
}

export function validateEnFonction(
  payload: EnFonctionPayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'produire-formule') {
    const check = validateAlgebraAnswer({
      userAnswer,
      expectedExpr: payload.expectedExpr,
      expectedLatex: payload.expectedLatex,
      allowedVariables: [payload.variable],
      requiredForm: 'any',
      stripLhsVar: payload.lhsLabel,
    });

    if (check.isCorrect) {
      return {
        isCorrect: true,
        feedback: `Bravo ! ${payload.explanation}`,
        expectedDisplay: { kind: 'latex', value: check.expectedLatex },
        userDisplay: { kind: 'latex', value: check.userLatex },
      };
    }

    return {
      isCorrect: false,
      feedback: check.parseError
        ? check.parseError
        : `Pas tout à fait ! ${payload.explanation}`,
      expectedDisplay: { kind: 'latex', value: check.expectedLatex },
      userDisplay: { kind: 'latex', value: check.userLatex },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: payload.variable,
            title: 'Traduire la dépendance entre grandeurs',
            description: payload.explanation,
            mathLatex: `${payload.lhsLabel} = ${check.expectedLatex}`,
          },
        ],
      },
    };
  }

  const parsed = parseNumInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);
  const decomp = {
    summary: payload.summary,
    steps: payload.steps,
  };

  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition: decomp,
    };
  }

  if (Math.abs(parsed.value - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Exact ! Pour x = ${payload.xTarget}, on obtient y = ${formatFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Remplace x par ${payload.xTarget} dans ${payload.formulaLatex}.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
