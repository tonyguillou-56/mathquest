import type { ChoiceOption, Difficulty, ValidationResult } from '../../core/types';
import { formatRelFr, formatRelLtx, parseRelNumeric, pick, randInt, shuffle } from './helpers';

export type OpposeAbsoluePayload =
  | {
      subKind: 'oppose';
      givenValue: number;
      expectedValue: number;
    }
  | {
      subKind: 'valeur-absolue';
      givenValue: number;
      expectedValue: number;
    }
  | {
      subKind: 'contexte';
      promptText: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    };

export function generateOpposeAbsolue(difficulty: Difficulty): OpposeAbsoluePayload {
  const roll = Math.random();

  if (roll < 0.36) {
    let val = difficulty === 1 ? randInt(-18, 18) : (randInt(-95, 95) / 10);
    if (val === 0) val = -7;
    val = Number(val.toFixed(1));
    return {
      subKind: 'oppose',
      givenValue: val,
      expectedValue: Object.is(-val, -0) ? 0 : -val,
    };
  }

  if (roll < 0.72) {
    let val = difficulty === 1 ? randInt(-20, 20) : (randInt(-125, 125) / 10);
    if (val === 0) val = -4;
    val = Number(val.toFixed(1));
    return {
      subKind: 'valeur-absolue',
      givenValue: val,
      expectedValue: Math.abs(val),
    };
  }

  // contexte (température, altitude, ascenseur, histoire)
  const contexts = [
    () => {
      const deg = randInt(2, 14);
      return {
        promptText: `Il fait ${deg} °C en dessous de zéro. Quel nombre relatif représente cette température ?`,
        ok: `${-deg}`,
        decoys: [`+${deg}`, `${deg}`, `-${deg + 10}`],
        explanation: `En dessous de 0 °C, la température est négative : −${deg} °C.`,
      };
    },
    () => {
      const depth = randInt(15, 80);
      return {
        promptText: `Un sous-marin descend à ${depth} m sous le niveau de la mer. Quelle est son altitude relative ?`,
        ok: `${-depth}`,
        decoys: [`+${depth}`, `0`, `${depth}`],
        explanation: `Le niveau de la mer correspond à 0 m ; sous l’eau, l’altitude est négative : −${depth}.`,
      };
    },
    () => {
      const year = randInt(40, 350);
      return {
        promptText: `En quelle année relative se situe un événement ayant eu lieu en ${year} avant J.-C. ?`,
        ok: `${-year}`,
        decoys: [`+${year}`, `${year}`, `0`],
        explanation: `Sur une frise chronologique, les années avant l’an 0 sont notées négativement : −${year}.`,
      };
    },
    () => {
      const floor = randInt(1, 4);
      return {
        promptText: `Dans un immeuble, le parking est au ${floor}ᵉ sous-sol. À quel étage relatif est-on ?`,
        ok: `${-floor}`,
        decoys: [`+${floor}`, `${floor}`, `-${floor + 2}`],
        explanation: `Le rez-de-chaussée est l’étage 0 ; le ${floor}ᵉ sous-sol correspond à −${floor}.`,
      };
    },
  ];

  const chosen = pick(contexts)();
  const choices = shuffle<ChoiceOption>([
    { id: 'ctx-ok', content: { kind: 'latex', value: chosen.ok } },
    ...chosen.decoys.map((v, i) => ({
      id: `ctx-d-${i}`,
      content: { kind: 'latex' as const, value: v },
    })),
  ]);

  return {
    subKind: 'contexte',
    promptText: chosen.promptText,
    choices,
    correctChoiceId: 'ctx-ok',
    explanation: chosen.explanation,
  };
}

export function validateOpposeAbsolue(
  payload: OpposeAbsoluePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'contexte') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;

    if (selectedId === payload.correctChoiceId) {
      return {
        isCorrect: true,
        feedback: `Exact ! ${payload.explanation}`,
        expectedDisplay: expected.content,
        userDisplay: selected?.content ?? expected.content,
      };
    }

    return {
      isCorrect: false,
      feedback: `Pas tout à fait ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: '✓',
            title: 'Traduire le repère zéro',
            description: payload.explanation,
            mathLatex: expected.content.value,
          },
        ],
      },
    };
  }

  const parsed = parseRelNumeric(userAnswer);
  const expectedLatex = formatRelLtx(payload.expectedValue);

  if (payload.subKind === 'oppose') {
    const decomp = {
      summary: `L’opposé de ${formatRelFr(payload.givenValue)} a la même distance à 0 mais le signe contraire : ${formatRelFr(payload.expectedValue)}.`,
      steps: [
        {
          badge: '±',
          title: 'Changer le signe',
          description: 'Deux nombres opposés ont une somme égale à 0.',
          mathLatex: `${formatRelLtx(payload.givenValue)} + (${expectedLatex}) = 0`,
        },
      ],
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
        feedback: `Bravo ! L’opposé de ${formatRelFr(payload.givenValue)} est bien ${formatRelFr(
          payload.expectedValue,
        )}.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
      };
    }

    return {
      isCorrect: false,
      feedback: `Ce n’est pas ${formatRelFr(parsed.value)}. Pour trouver l’opposé, on garde le même nombre en changeant simplement son signe.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
      decomposition: decomp,
    };
  }

  // valeur-absolue
  const decomp = {
    summary: `La valeur absolue de ${formatRelFr(payload.givenValue)} est sa distance à zéro : c’est toujours un nombre positif, ici ${formatRelFr(payload.expectedValue)}.`,
    steps: [
      {
        badge: '|x|',
        title: 'Distance à zéro (toujours ≥ 0)',
        description: 'On enlève simplement le signe "−" s’il y en a un.',
        mathLatex: `\\lvert ${formatRelLtx(payload.givenValue)} \\rvert = ${expectedLatex}`,
      },
    ],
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
      feedback: `Bravo ! La valeur absolue vaut bien ${formatRelFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
    };
  }

  const confusedWithOpposite =
    payload.givenValue > 0 && Math.abs(parsed.value + payload.givenValue) < 1e-6;

  return {
    isCorrect: false,
    feedback: confusedWithOpposite
      ? `Attention ! Tu as donné l’opposé (−${formatRelFr(
          payload.givenValue,
        )}). La valeur absolue |x| est une distance : elle est toujours positive !`
      : `Ce n’est pas ${formatRelFr(parsed.value)}. La valeur absolue est la distance à 0 (toujours positive).`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
    decomposition: decomp,
  };
}
