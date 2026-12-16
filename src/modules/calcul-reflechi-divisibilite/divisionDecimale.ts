import { type MathToken, tokensToPlainDisplay } from '../../core/mathTokens';
import type { DecompositionStep, Difficulty, ValidationResult } from '../../core/types';
import { formatFr, formatLtx, parseNumericInput, pick, randInt } from './helpers';

export type DivisionDecimalePayload =
  | {
      subKind: 'transformer-quotient';
      numValue: number;
      denValue: number;
      scale: 10 | 100 | 1000;
      scaledNumInt: number;
      scaledDenInt: number;
      steps: DecompositionStep[];
    }
  | {
      subKind: 'calculer-quotient';
      numValue: number;
      denValue: number;
      scale: 10 | 100;
      scaledNumInt: number;
      scaledDenInt: number;
      expectedValue: number;
      steps: DecompositionStep[];
    };

function buildScaledDivision(difficulty: Difficulty): {
  numValue: number;
  denValue: number;
  scale: 10 | 100 | 1000;
  scaledNumInt: number;
  scaledDenInt: number;
  quotient: number;
} {
  if (difficulty === 1) {
    const scale = 10 as const;
    const denInt = pick([2, 3, 4, 5, 6, 7, 8, 9]);
    let q = randInt(2, 12);
    while ((q * denInt) % 10 === 0 && q < 15) {
      q += 1;
    }
    const numInt = q * denInt;
    return {
      numValue: Number((numInt / scale).toFixed(1)),
      denValue: Number((denInt / scale).toFixed(1)),
      scale,
      scaledNumInt: numInt,
      scaledDenInt: denInt,
      quotient: q,
    };
  }

  if (difficulty === 2) {
    const scale = 100 as const;
    const denInt = pick([4, 5, 6, 8, 12, 15, 25]);
    const q = randInt(4, 30);
    const numInt = q * denInt;
    return {
      numValue: Number((numInt / scale).toFixed(2)),
      denValue: Number((denInt / scale).toFixed(2)),
      scale,
      scaledNumInt: numInt,
      scaledDenInt: denInt,
      quotient: q,
    };
  }

  // Niveau 3 : 2 ou 3 décimales au dénominateur
  const scale = pick([100, 1000] as const);
  const denInt =
    scale === 1000 ? pick([4, 5, 6, 8, 12, 15, 25]) : pick([12, 14, 15, 16, 18, 24, 35]);
  const q = randInt(5, 40);
  const numInt = q * denInt;
  return {
    numValue: Number((numInt / scale).toFixed(3)),
    denValue: Number((denInt / scale).toFixed(3)),
    scale,
    scaledNumInt: numInt,
    scaledDenInt: denInt,
    quotient: q,
  };
}

export function generateDivisionDecimale(difficulty: Difficulty): DivisionDecimalePayload {
  const useTransform = Math.random() < 0.55;
  const data = buildScaledDivision(difficulty);

  if (useTransform) {
    const steps: DecompositionStep[] = [
      {
        badge: '×',
        title: `Multiplier numérateur et dénominateur par ${data.scale}`,
        description: `Pour supprimer la virgule du dénominateur (${formatFr(
          data.denValue,
        )}), on multiplie en haut et en bas par ${data.scale}.`,
        mathLatex: `\\frac{${formatLtx(data.numValue)}}{${formatLtx(data.denValue)}} = \\frac{${formatLtx(
          data.numValue,
        )} \\times ${data.scale}}{${formatLtx(data.denValue)} \\times ${data.scale}} = \\frac{${
          data.scaledNumInt
        }}{${data.scaledDenInt}}`,
      },
    ];
    return {
      subKind: 'transformer-quotient',
      numValue: data.numValue,
      denValue: data.denValue,
      scale: data.scale,
      scaledNumInt: data.scaledNumInt,
      scaledDenInt: data.scaledDenInt,
      steps,
    };
  }

  const effectiveScale: 10 | 100 = data.scale === 1000 ? 100 : data.scale;
  const n2 =
    data.scale === 1000 ? Number((data.scaledNumInt / 1000).toFixed(3)) : data.numValue;
  const d2 =
    data.scale === 1000 ? Number((data.scaledDenInt / 1000).toFixed(3)) : data.denValue;
  // Garantit scale 10 ou 100 en calcul direct pour rester lisible
  const calcData =
    data.scale === 1000
      ? buildScaledDivision(2)
      : {
          ...data,
          numValue: n2,
          denValue: d2,
          scale: effectiveScale,
        };

  return {
    subKind: 'calculer-quotient',
    numValue: calcData.numValue,
    denValue: calcData.denValue,
    scale: calcData.scale as 10 | 100,
    scaledNumInt: calcData.scaledNumInt,
    scaledDenInt: calcData.scaledDenInt,
    expectedValue: calcData.quotient,
    steps: [
      {
        badge: '×',
        title: `Rendre le diviseur entier (× ${calcData.scale})`,
        description: `On multiplie les deux nombres par ${calcData.scale} sans changer le quotient.`,
        mathLatex: `${formatLtx(calcData.numValue)} \\div ${formatLtx(calcData.denValue)} = ${
          calcData.scaledNumInt
        } \\div ${calcData.scaledDenInt}`,
      },
      {
        badge: '÷',
        title: 'Effectuer la division entière',
        description: `On calcule maintenant facilement avec des entiers.`,
        mathLatex: `${calcData.scaledNumInt} \\div ${calcData.scaledDenInt} = ${calcData.quotient}`,
      },
    ],
  };
}

function parseIntegerFraction(userAnswer: unknown): {
  ok: boolean;
  num?: number;
  den?: number;
  wasFraction?: boolean;
  displayText: string;
  displayLatex?: string;
  error?: string;
} {
  if (Array.isArray(userAnswer)) {
    const tokens = userAnswer as MathToken[];
    if (tokens.length === 0) {
      return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
    }
    if (tokens.length === 1 && tokens[0]?.type === 'fraction') {
      const nStr = tokensToPlainDisplay(tokens[0].num).trim();
      const dStr = tokensToPlainDisplay(tokens[0].den).trim();
      if (!nStr || nStr.includes('?') || !dStr || dStr.includes('?')) {
        return {
          ok: false,
          displayText: tokensToPlainDisplay(tokens),
          error: 'Complète bien le numérateur et le dénominateur.',
        };
      }
      if (!/^\d+$/.test(nStr) || !/^\d+$/.test(dStr)) {
        return {
          ok: false,
          displayText: `${nStr}/${dStr}`,
          error: 'On attend des nombres entiers (sans virgule) en haut et en bas.',
        };
      }
      const num = Number(nStr);
      const den = Number(dStr);
      if (den === 0) {
        return {
          ok: false,
          displayText: `${num}/0`,
          error: 'Le dénominateur ne peut pas être 0.',
        };
      }
      return {
        ok: true,
        num,
        den,
        wasFraction: true,
        displayText: `${num}/${den}`,
        displayLatex: `\\frac{${num}}{${den}}`,
      };
    }
    const plain = tokensToPlainDisplay(tokens).trim();
    return parseFractionString(plain);
  }

  if (typeof userAnswer === 'string') {
    return parseFractionString(userAnswer);
  }

  return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
}

function parseFractionString(raw: string): {
  ok: boolean;
  num?: number;
  den?: number;
  wasFraction?: boolean;
  displayText: string;
  displayLatex?: string;
  error?: string;
} {
  const cleaned = raw.replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
  }
  if (/[.,]/.test(cleaned)) {
    return {
      ok: false,
      displayText: raw.trim(),
      error: 'On veut justement supprimer les virgules : écris une fraction avec deux entiers !',
    };
  }
  const m = cleaned.match(/^\(?(\d+)\)?(?:\/|÷|:)\(?(\d+)\)?$/);
  if (!m) {
    return {
      ok: false,
      displayText: raw.trim(),
      error: 'Utilise le bouton fraction pour écrire un quotient de deux entiers.',
    };
  }
  const num = Number(m[1]);
  const den = Number(m[2]);
  if (den === 0) {
    return {
      ok: false,
      displayText: `${num}/0`,
      error: 'Le dénominateur ne peut pas être 0.',
    };
  }
  return {
    ok: true,
    num,
    den,
    wasFraction: true,
    displayText: `${num}/${den}`,
    displayLatex: `\\frac{${num}}{${den}}`,
  };
}

export function validateDivisionDecimale(
  payload: DivisionDecimalePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'transformer-quotient') {
    const expectedLatex = `\\frac{${payload.scaledNumInt}}{${payload.scaledDenInt}}`;
    const decomposition = {
      summary: `On multiplie numérateur et dénominateur par ${payload.scale} pour obtenir un dénominateur entier.`,
      steps: payload.steps,
    };

    const parsed = parseIntegerFraction(userAnswer);
    if (!parsed.ok || parsed.num === undefined || parsed.den === undefined) {
      return {
        isCorrect: false,
        feedback: parsed.error ?? 'Réponse invalide.',
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'text', value: parsed.displayText },
        decomposition,
      };
    }

    const userLatex = parsed.displayLatex ?? `\\frac{${parsed.num}}{${parsed.den}}`;
    if (parsed.num * payload.scaledDenInt === parsed.den * payload.scaledNumInt) {
      const hint =
        parsed.den > payload.scaledDenInt
          ? `Bien joué ! Note que ${payload.scaledNumInt}/${payload.scaledDenInt} suffit déjà (en multipliant par ${payload.scale}).`
          : undefined;
      return {
        isCorrect: true,
        feedback: 'Bravo ! Ce quotient équivalent a bien un dénominateur entier.',
        ...(hint ? { hint } : {}),
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: userLatex },
      };
    }

    // Détection oubli de multiplier le numérateur autant que le dénominateur
    if (parsed.den === payload.scaledDenInt && parsed.num !== payload.scaledNumInt) {
      const unscaledCheck10 = Math.round(payload.numValue * 10);
      const unscaledCheck1 = Math.round(payload.numValue);
      if (parsed.num === unscaledCheck10 || parsed.num === unscaledCheck1) {
        return {
          isCorrect: false,
          feedback: `Attention ! Tu as multiplié le dénominateur par ${payload.scale}, mais tu n’as pas multiplié le numérateur (${formatFr(
            payload.numValue,
          )}) par ${payload.scale} !`,
          expectedDisplay: { kind: 'latex', value: expectedLatex },
          userDisplay: { kind: 'latex', value: userLatex },
          decomposition,
        };
      }
    }

    return {
      isCorrect: false,
      feedback: `Ce quotient n’est pas égal au quotient de départ. Multiplie en haut et en bas par le même nombre (${payload.scale}).`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: userLatex },
      decomposition,
    };
  }

  const parsed = parseNumericInput(userAnswer);
  const expectedLatex = formatLtx(payload.expectedValue);
  const decomposition = {
    summary: `En multipliant par ${payload.scale}, on ramène le calcul à ${payload.scaledNumInt} ÷ ${payload.scaledDenInt} = ${payload.expectedValue}.`,
    steps: payload.steps,
  };

  if (!parsed.ok || parsed.value === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition,
    };
  }

  if (Math.abs(parsed.value - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Bravo ! ${formatFr(payload.numValue)} ÷ ${formatFr(payload.denValue)} = ${formatFr(
        payload.expectedValue,
      )}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  if (
    Math.abs(parsed.value * 10 - payload.expectedValue) < 1e-6 ||
    Math.abs(parsed.value / 10 - payload.expectedValue) < 1e-6
  ) {
    return {
      isCorrect: false,
      feedback:
        'Attention au décalage de la virgule ! Vérifie que tu as bien multiplié les deux nombres par la même puissance de 10.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
      decomposition,
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Pense à multiplier d’abord par ${payload.scale}.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition,
  };
}
