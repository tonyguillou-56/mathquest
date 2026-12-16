import type { Difficulty, ValidationResult } from '../../core/types';
import { formatRelFr, formatRelLtx, parseRelNumeric, pick, randInt } from './helpers';

export type ReperagePayload =
  | {
      subKind: 'lire-abscisse';
      min: number;
      max: number;
      subdivisions: number;
      markerLabel: string;
      expectedValue: number;
    }
  | {
      subKind: 'placer-point';
      min: number;
      max: number;
      subdivisions: number;
      pointLabel: string;
      expectedValue: number;
    };

export function generateReperage(difficulty: Difficulty): ReperagePayload {
  const isRead = Math.random() < 0.5;
  const label = pick(['A', 'B', 'C', 'M', 'P']);

  if (isRead) {
    if (difficulty === 1) {
      let val = randInt(-5, 5);
      if (val === 0) val = -3;
      return {
        subKind: 'lire-abscisse',
        min: -5,
        max: 5,
        subdivisions: 1,
        markerLabel: label,
        expectedValue: val,
      };
    }
    if (difficulty === 2) {
      const steps = randInt(-7, 7);
      const val = steps % 2 === 0 ? (steps >= 0 ? steps + 1 : steps - 1) / 2 : steps / 2;
      return {
        subKind: 'lire-abscisse',
        min: -4,
        max: 4,
        subdivisions: 2,
        markerLabel: label,
        expectedValue: Math.max(-4, Math.min(4, val)),
      };
    }
    const quarterOptions = [-2.75, -2.25, -1.75, -1.25, -0.75, -0.25, 0.25, 0.75, 1.25, 1.75, 2.25, 2.75];
    return {
      subKind: 'lire-abscisse',
      min: -3,
      max: 3,
      subdivisions: 4,
      markerLabel: label,
      expectedValue: pick(quarterOptions),
    };
  }

  // placer-point
  if (difficulty === 1) {
    let val = randInt(-5, 5);
    if (val === 0) val = -2;
    return {
      subKind: 'placer-point',
      min: -5,
      max: 5,
      subdivisions: 1,
      pointLabel: label,
      expectedValue: val,
    };
  }

  const halfOptions = [-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5];
  const val = difficulty === 3 && Math.random() < 0.3 ? randInt(-3, 3) : pick(halfOptions);
  return {
    subKind: 'placer-point',
    min: -4,
    max: 4,
    subdivisions: 2,
    pointLabel: label,
    expectedValue: val === 0 ? -1.5 : val,
  };
}

export function validateReperage(
  payload: ReperagePayload,
  userAnswer: unknown,
): ValidationResult {
  const expectedLatex = formatRelLtx(payload.expectedValue);
  const directionNote =
    payload.expectedValue < 0
      ? `${formatRelFr(payload.expectedValue)} est négatif : il se trouve à GAUCHE de 0, à ${formatRelFr(
          Math.abs(payload.expectedValue),
        )} unité(s) de distance.`
      : `${formatRelFr(payload.expectedValue)} est positif : il se trouve à DROITE de 0, à ${formatRelFr(
          payload.expectedValue,
        )} unité(s) de distance.`;

  const decomp = {
    summary: directionNote,
    steps: [
      {
        badge: payload.expectedValue < 0 ? '◀' : '▶',
        title: 'Repérer le signe puis compter les graduations depuis 0',
        description: `${directionNote} Chaque unité est découpée en ${payload.subdivisions} graduation${
          payload.subdivisions > 1 ? 's' : ''
        }.`,
        mathLatex: `${
          payload.subKind === 'lire-abscisse' ? payload.markerLabel : payload.pointLabel
        }(${expectedLatex})`,
      },
    ],
  };

  if (payload.subKind === 'lire-abscisse') {
    const parsed = parseRelNumeric(userAnswer);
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
        feedback: `Bravo ! L’abscisse du point ${payload.markerLabel} est bien ${formatRelFr(
          payload.expectedValue,
        )}.`,
        expectedDisplay: { kind: 'latex', value: expectedLatex },
        userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
      };
    }

    let feedback = `Ce n’est pas ${formatRelFr(parsed.value)}. Regarde de quel côté de 0 est le point et combien vaut chaque petite graduation.`;
    if (Math.abs(parsed.value + payload.expectedValue) < 1e-6) {
      feedback = `Attention au signe ! Le point ${payload.markerLabel} est à ${
        payload.expectedValue < 0 ? 'gauche de 0 (négatif)' : 'droite de 0 (positif)'
      }.`;
    }

    return {
      isCorrect: false,
      feedback,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatRelLtx(parsed.value) },
      decomposition: decomp,
    };
  }

  // placer-point
  const placed = typeof userAnswer === 'number' ? userAnswer : NaN;
  if (!Number.isFinite(placed)) {
    return {
      isCorrect: false,
      feedback: 'Clique sur une graduation de la droite pour placer le point.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: 'Aucun point placé' },
      decomposition: decomp,
    };
  }

  if (Math.abs(placed - payload.expectedValue) < 1e-6) {
    return {
      isCorrect: true,
      feedback: `Parfait ! Le point ${payload.pointLabel} est exactement à l’abscisse ${formatRelFr(
        payload.expectedValue,
      )}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatRelLtx(placed) },
    };
  }

  const feedback =
    Math.abs(placed + payload.expectedValue) < 1e-6
      ? `Attention au signe ! Tu as placé ${payload.pointLabel} du mauvais côté de 0.`
      : `Tu as placé ${payload.pointLabel} en ${formatRelFr(placed)} au lieu de ${formatRelFr(
          payload.expectedValue,
        )}.`;

  return {
    isCorrect: false,
    feedback,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatRelLtx(placed) },
    decomposition: decomp,
  };
}
