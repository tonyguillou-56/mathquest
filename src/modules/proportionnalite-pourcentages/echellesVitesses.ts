import type {
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export interface EchelleVitessePayload {
  subKind: 'vitesse' | 'echelle';
  promptText: string;
  unitLabel: string;
  expectedValue: number;
  steps: DecompositionStep[];
  summary: string;
}

export function generateEchelleVitesse(difficulty: Difficulty): EchelleVitessePayload {
  const useScale = Math.random() < 0.48;

  if (!useScale) {
    if (Math.random() < 0.5) {
      // Distance à vitesse constante
      const speed = pick([40, 50, 60, 80, 90, 120]);
      const hours = difficulty === 1 ? randInt(2, 4) : pick([1.5, 2.5, 3.5]);
      const dist = Number((speed * hours).toFixed(1));
      return {
        subKind: 'vitesse',
        promptText: `Une voiture roule à une vitesse constante de ${speed} km/h pendant ${formatFr(
          hours,
        )} h. Quelle distance (en km) parcourt-elle ?`,
        unitLabel: 'km',
        expectedValue: dist,
        summary: `Distance = vitesse × durée = ${speed} × ${formatFr(hours)} = ${dist} km.`,
        steps: [
          {
            badge: '×',
            title: 'Multiplier la vitesse par la durée',
            description: `En 1 heure on parcourt ${speed} km, donc en ${formatFr(hours)} h on multiplie par ${formatFr(hours)}.`,
            mathLatex: `${speed} \\times ${formatLtx(hours)} = ${dist}`,
          },
        ],
      };
    }

    // Calcul de vitesse moyenne
    const speed = pick([15, 20, 45, 60, 80, 90]);
    const hours = difficulty === 1 ? randInt(2, 4) : pick([2, 3, 2.5]);
    const dist = Number((speed * hours).toFixed(1));
    return {
      subKind: 'vitesse',
      promptText: `Un cycliste ou train parcourt ${dist} km en ${formatFr(
        hours,
      )} heures à allure constante. Quelle est sa vitesse moyenne (en km/h) ?`,
      unitLabel: 'km/h',
      expectedValue: speed,
      summary: `Vitesse moyenne = distance ÷ durée = ${dist} ÷ ${formatFr(hours)} = ${speed} km/h.`,
      steps: [
        {
          badge: '÷',
          title: 'Diviser la distance par la durée',
          description: `On cherche la distance parcourue en 1 heure.`,
          mathLatex: `${dist} \\div ${formatLtx(hours)} = ${speed}`,
        },
      ],
    };
  }

  // Échelle : 1/100, 1/200, 1/500, 1/1000
  const scale = difficulty === 1 ? 100 : pick([100, 200, 500, 1000]);
  const mapCm = randInt(3, 12);
  const realCm = mapCm * scale;
  const realMeters = realCm / 100;

  if (Math.random() < 0.6) {
    return {
      subKind: 'echelle',
      promptText: `Sur un plan à l’échelle 1/${scale}, une allée mesure ${mapCm} cm. Quelle est sa longueur réelle en MÈTRES ?`,
      unitLabel: 'm',
      expectedValue: realMeters,
      summary: `${mapCm} cm × ${scale} = ${realCm} cm = ${formatFr(realMeters)} m.`,
      steps: [
        {
          badge: '×',
          title: `Multiplier par ${scale}`,
          description: `À l’échelle 1/${scale}, 1 cm sur le plan représente ${scale} cm en réalité.`,
          mathLatex: `${mapCm} \\times ${scale} = ${realCm}\\text{ cm}`,
        },
        {
          badge: '÷',
          title: 'Convertir les centimètres en mètres',
          description: '1 m = 100 cm, donc on divise par 100.',
          mathLatex: `${realCm} \\div 100 = ${formatLtx(realMeters)}\\text{ m}`,
        },
      ],
    };
  }

  return {
    subKind: 'echelle',
    promptText: `Une pièce mesure ${formatFr(
      realMeters,
    )} m en réalité. Quelle est sa longueur en CENTIMÈTRES sur un plan à l’échelle 1/${scale} ?`,
    unitLabel: 'cm',
    expectedValue: mapCm,
    summary: `${formatFr(realMeters)} m = ${realCm} cm, puis ${realCm} ÷ ${scale} = ${mapCm} cm.`,
    steps: [
      {
        badge: '×',
        title: 'Convertir en centimètres',
        description: `1 m = 100 cm, donc ${formatFr(realMeters)} m = ${realCm} cm.`,
        mathLatex: `${formatLtx(realMeters)} \\times 100 = ${realCm}\\text{ cm}`,
      },
      {
        badge: '÷',
        title: `Diviser par ${scale}`,
        description: `Sur le plan à l’échelle 1/${scale}, les longueurs sont ${scale} fois plus petites.`,
        mathLatex: `${realCm} \\div ${scale} = ${mapCm}\\text{ cm}`,
      },
    ],
  };
}

export function validateEchelleVitesse(
  payload: EchelleVitessePayload,
  userAnswer: unknown,
): ValidationResult {
  const parsed = parseNumInput(userAnswer);
  const expectedLatex = `${formatLtx(payload.expectedValue)}\\text{ ${payload.unitLabel}}`;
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
      feedback: `Bravo ! La réponse est bien ${formatFr(payload.expectedValue)} ${payload.unitLabel}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: {
        kind: 'latex',
        value: `${formatLtx(parsed.value)}\\text{ ${payload.unitLabel}}`,
      },
    };
  }

  return {
    isCorrect: false,
    feedback:
      payload.subKind === 'echelle'
        ? `Ce n’est pas ${formatFr(parsed.value)} ${payload.unitLabel}. Vérifie le facteur d’échelle et la conversion cm ↔ m.`
        : `Ce n’est pas ${formatFr(parsed.value)} ${payload.unitLabel}. Pense à la proportionnalité entre distance et durée.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
