import type {
  DecompositionStep,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export interface TableauPropPayload {
  subKind: 'tableau-manquant';
  storyText: string;
  visual: ExerciseVisual;
  expectedValue: number;
  steps: DecompositionStep[];
  summary: string;
}

export function generateTableauProp(difficulty: Difficulty): TableauPropPayload {
  if (difficulty === 1) {
    // Recette ou lot simple (linéarité ×2, ×3 ou ÷2)
    const peopleBase = 4;
    const targetPeople = pick([2, 8, 12]);
    const qtyBase = targetPeople === 2 ? randInt(3, 12) * 2 : randInt(4, 15) * 2;
    const expected = (qtyBase * targetPeople) / peopleBase;
    const opLabel = targetPeople === 2 ? 'diviser par 2' : `multiplier par ${targetPeople / peopleBase}`;

    return {
      subKind: 'tableau-manquant',
      storyText: `Pour une recette de gâteau, il faut ${qtyBase} g de farine pour ${peopleBase} personnes. Complète le tableau pour ${targetPeople} personnes :`,
      visual: {
        kind: 'data-table',
        rows: [
          { label: 'Personnes', values: [peopleBase, targetPeople] },
          { label: 'Farine (g)', values: [qtyBase, '?'], highlightCol: 1 },
        ],
      },
      expectedValue: expected,
      summary: `Pour passer de ${peopleBase} à ${targetPeople} personnes, il suffit de ${opLabel} : ${expected} g.`,
      steps: [
        {
          badge: targetPeople === 2 ? '÷' : '×',
          title: 'Utiliser la linéarité entre colonnes',
          description: `De ${peopleBase} à ${targetPeople}, on fait ${opLabel}. On applique la même opération sur ${qtyBase}.`,
          mathLatex:
            targetPeople === 2
              ? `${qtyBase} \\div 2 = ${expected}`
              : `${qtyBase} \\times ${targetPeople / peopleBase} = ${expected}`,
        },
      ],
    };
  }

  if (difficulty === 2) {
    // Retour à l'unité ou linéarité (ex: 4 -> 6 personnes)
    const unitPrice = pick([1.5, 2.5, 3, 4]);
    const q1 = randInt(3, 5);
    const q2 = q1 + randInt(2, 4);
    const p1 = Number((q1 * unitPrice).toFixed(1));
    const expected = Number((q2 * unitPrice).toFixed(1));

    return {
      subKind: 'tableau-manquant',
      storyText: 'Ce tableau est proportionnel. Calcule le prix manquant :',
      visual: {
        kind: 'data-table',
        rows: [
          { label: 'Masse (kg)', values: [1, q1, q2] },
          { label: 'Prix (€)', values: [formatFr(unitPrice), formatFr(p1), '?'], highlightCol: 2 },
        ],
      },
      expectedValue: expected,
      summary: `Le coefficient de proportionnalité (prix pour 1 kg) est ${formatFr(unitPrice)}, donc ${q2} × ${formatFr(
        unitPrice,
      )} = ${formatFr(expected)} €.`,
      steps: [
        {
          badge: '×',
          title: 'Utiliser le coefficient de proportionnalité',
          description: `1 kg coûte ${formatFr(unitPrice)} €. On multiplie ${q2} par ${formatFr(unitPrice)}.`,
          mathLatex: `${q2} \\times ${formatLtx(unitPrice)} = ${formatLtx(expected)}`,
        },
      ],
    };
  }

  // Niveau 3 : passage à l'unité sans colonne "1" affichée (ex: 4 -> 6 ou 5 -> 8)
  const unit = pick([1.2, 1.5, 2.4, 3.5]);
  const a = pick([4, 5]);
  const b = a === 4 ? 6 : 8;
  const valA = Number((a * unit).toFixed(1));
  const expected = Number((b * unit).toFixed(1));

  return {
    subKind: 'tableau-manquant',
    storyText: 'Ce tableau est proportionnel. Trouve la valeur manquante (en passant par l’unité) :',
    visual: {
      kind: 'data-table',
      rows: [
        { label: 'Quantité', values: [a, b] },
        { label: 'Prix (€)', values: [formatFr(valA), '?'], highlightCol: 1 },
      ],
    },
    expectedValue: expected,
    summary: `Pour 1 unité : ${formatFr(valA)} ÷ ${a} = ${formatFr(unit)} €. Donc pour ${b} : ${b} × ${formatFr(
      unit,
    )} = ${formatFr(expected)} €.`,
    steps: [
      {
        badge: '÷',
        title: '1. Retour à l’unité',
        description: `On cherche d’abord le prix pour 1 unité.`,
        mathLatex: `${formatLtx(valA)} \\div ${a} = ${formatLtx(unit)}`,
      },
      {
        badge: '×',
        title: `2. Multiplier par ${b}`,
        description: `On multiplie le prix unitaire par ${b}.`,
        mathLatex: `${b} \\times ${formatLtx(unit)} = ${formatLtx(expected)}`,
      },
    ],
  };
}

export function validateTableauProp(
  payload: TableauPropPayload,
  userAnswer: unknown,
): ValidationResult {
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
      feedback: `Bravo ! La valeur manquante est bien ${formatFr(payload.expectedValue)}.`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Utilise la linéarité ou le retour à l’unité.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
