import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, pick, randInt, shuffle } from './helpers';

export type VraisemblancePayload =
  | {
      subKind: 'ordre-grandeur';
      promptLatex: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
      steps: DecompositionStep[];
    }
  | {
      subKind: 'choix-operation';
      problemText: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
      steps: DecompositionStep[];
    };

export function generateVraisemblance(difficulty: Difficulty): VraisemblancePayload {
  const useOrderOfMagnitude = Math.random() < 0.55;

  if (useOrderOfMagnitude) {
    if (difficulty === 1 || Math.random() < 0.65) {
      // Multiplication proche d'entiers ronds (ex: 49,8 × 19,2)
      const roundA = difficulty === 1 ? pick([20, 30, 40, 50]) : pick([30, 40, 50, 60, 80, 100]);
      const roundB = difficulty === 1 ? pick([10, 20, 30]) : pick([12, 15, 20, 25, 30, 40]);
      const deltaA = pick([-0.3, -0.2, 0.2, 0.4]);
      const deltaB = difficulty === 1 ? 0 : pick([-0.8, -0.4, 0.3, 0.7]);
      const a = Number((roundA + deltaA).toFixed(1));
      const b = Number((roundB + deltaB).toFixed(1));
      const exact = Number((a * b).toFixed(2));
      const approx = roundA * roundB;

      const trapSet = new Set<number>([
        Number((exact * 10).toFixed(2)),
        Number((exact / 10).toFixed(2)),
        Number((a + b).toFixed(1)),
      ]);
      while (trapSet.size < 3) {
        trapSet.add(Number((exact * 100).toFixed(2)));
      }

      const traps = Array.from(trapSet)
        .filter((v) => Math.abs(v - exact) > 1e-4)
        .slice(0, 3);

      const choices = shuffle<ChoiceOption>([
        { id: 'og-ok', content: { kind: 'latex', value: formatLtx(exact, 2) } },
        ...traps.map((val, i) => ({
          id: `og-trap-${i}`,
          content: { kind: 'latex' as const, value: formatLtx(val, 3) },
        })),
      ]);

      return {
        subKind: 'ordre-grandeur',
        promptLatex: `${formatLtx(a)} \\times ${formatLtx(b)}`,
        choices,
        correctChoiceId: 'og-ok',
        explanation: `${formatFr(a)} est proche de ${roundA} et ${formatFr(b)} est proche de ${roundB} : ${roundA} × ${roundB} = ${approx}.`,
        steps: [
          {
            badge: '≈',
            title: 'Arrondir chaque facteur',
            description: 'On remplace chaque nombre par un ordre de grandeur simple.',
            mathLatex: `${formatLtx(a)} \\approx ${roundA} \\quad \\text{et} \\quad ${formatLtx(b)} \\approx ${roundB}`,
          },
          {
            badge: '×',
            title: 'Estimer le produit',
            description: `Le bon résultat doit donc être proche de ${approx}.`,
            mathLatex: `${roundA} \\times ${roundB} = ${approx} \\quad\\Longrightarrow\\quad ${formatLtx(exact, 2)}`,
          },
        ],
      };
    }

    // Division par ordre de grandeur (N2 / N3)
    const approxDen = pick([20, 25, 40, 50]);
    const approxQ = randInt(12, 38);
    const approxNum = approxDen * approxQ;
    const den = Number((approxDen + pick([-0.2, -0.1, 0.2, 0.3])).toFixed(1));
    const exact = Number((approxNum / den).toFixed(2));
    const num = Number((exact * den).toFixed(2));
    const trueExact = Number((num / den).toFixed(2));

    const traps = [
      Number((trueExact * 10).toFixed(2)),
      Number((trueExact / 10).toFixed(2)),
      Number((approxNum - den).toFixed(1)),
    ];

    const choices = shuffle<ChoiceOption>([
      { id: 'og-ok', content: { kind: 'latex', value: formatLtx(trueExact, 2) } },
      ...traps.map((val, i) => ({
        id: `og-trap-${i}`,
        content: { kind: 'latex' as const, value: formatLtx(val, 2) },
      })),
    ]);

    return {
      subKind: 'ordre-grandeur',
      promptLatex: `${formatLtx(num, 2)} \\div ${formatLtx(den)}`,
      choices,
      correctChoiceId: 'og-ok',
      explanation: `${formatFr(num, 2)} est proche de ${approxNum} et ${formatFr(den)} est proche de ${approxDen} : ${approxNum} ÷ ${approxDen} = ${approxQ}.`,
      steps: [
        {
          badge: '≈',
          title: 'Estimer avec des nombres simples',
          description: `On arrondit pour trouver l’ordre de grandeur du quotient.`,
          mathLatex: `${approxNum} \\div ${approxDen} = ${approxQ}`,
        },
        {
          badge: '✓',
          title: 'Éliminer les valeurs absurdes',
          description: `Seul ${formatFr(trueExact, 2)} est proche de ${approxQ}.`,
          mathLatex: formatLtx(trueExact, 2),
        },
      ],
    };
  }

  // Mini-problèmes à choix d'opération
  const templates: Array<() => {
    text: string;
    ok: string;
    decoys: [string, string, string];
    explanation: string;
  }> = [
    () => {
      const count = randInt(4, 9);
      const price = pick([2.4, 3.5, 4.2, 6.5]);
      return {
        text: `Jodie achète ${count} cahiers identiques à ${formatFr(price)} € pièce. Quel calcul donne le prix total ?`,
        ok: `${count} \\times ${formatLtx(price)}`,
        decoys: [
          `${count} + ${formatLtx(price)}`,
          `${formatLtx(price)} \\div ${count}`,
          `${count} - ${formatLtx(price)}`,
        ],
        explanation: `Chaque cahier coûte ${formatFr(price)} € et il y en a ${count} : on multiplie le prix unitaire par la quantité.`,
      };
    },
    () => {
      const total = randInt(36, 96);
      const friends = pick([4, 6, 8]);
      return {
        text: `Un ruban de ${total} cm est partagé en ${friends} morceaux de même longueur. Quel calcul donne la longueur d’un morceau ?`,
        ok: `${total} \\div ${friends}`,
        decoys: [
          `${total} \\times ${friends}`,
          `${total} - ${friends}`,
          `${total} + ${friends}`,
        ],
        explanation: 'Partager équitablement en parts égales correspond à une division.',
      };
    },
    () => {
      const paid = pick([20, 50]);
      const itemPrice = randInt(11, 18) + 0.5;
      const qty = difficulty >= 2 ? randInt(2, 3) : 1;
      if (qty === 1) {
        return {
          text: `À la librairie, Jodie paie un livre à ${formatFr(itemPrice)} € avec un billet de ${paid} €. Quel calcul donne la monnaie rendue ?`,
          ok: `${paid} - ${formatLtx(itemPrice)}`,
          decoys: [
            `${paid} + ${formatLtx(itemPrice)}`,
            `${formatLtx(itemPrice)} - ${paid}`,
            `${paid} \\div ${formatLtx(itemPrice)}`,
          ],
          explanation: `Pour trouver ce qu’il reste après un achat, on soustrait le prix (${formatFr(itemPrice)} €) du billet donné (${paid} €).`,
        };
      }
      const p2 = pick([4.5, 6.2, 7.5]);
      return {
        text: `Jodie achète ${qty} BD à ${formatFr(p2)} € l’une et paie avec un billet de ${paid} €. Quel calcul donne la monnaie rendue ?`,
        ok: `${paid} - ${qty} \\times ${formatLtx(p2)}`,
        decoys: [
          `${paid} + ${qty} \\times ${formatLtx(p2)}`,
          `${qty} \\times ${formatLtx(p2)} - ${paid}`,
          `(${paid} - ${qty}) \\times ${formatLtx(p2)}`,
        ],
        explanation: `On calcule d’abord le prix des ${qty} BD (${qty} × ${formatFr(p2)}), puis on le retranche à ${paid} €.`,
      };
    },
    () => {
      const km1 = randInt(12, 28);
      const km2 = randInt(7, 19);
      return {
        text: `Un cycliste parcourt ${km1} km le matin, puis ${km2} km l’après-midi. Quel calcul donne la distance totale parcourue ?`,
        ok: `${km1} + ${km2}`,
        decoys: [
          `${km1} \\times ${km2}`,
          `${km1} - ${km2}`,
          `${km1} \\div ${km2}`,
        ],
        explanation: 'Pour réunir deux distances successives, on effectue une addition.',
      };
    },
  ];

  const chosen = pick(templates)();
  const choices = shuffle<ChoiceOption>([
    { id: 'op-ok', content: { kind: 'latex', value: chosen.ok } },
    ...chosen.decoys.map((ltx, i) => ({
      id: `op-err-${i}`,
      content: { kind: 'latex' as const, value: ltx },
    })),
  ]);

  return {
    subKind: 'choix-operation',
    problemText: chosen.text,
    choices,
    correctChoiceId: 'op-ok',
    explanation: chosen.explanation,
    steps: [
      {
        badge: '✓',
        title: 'Traduire la situation',
        description: chosen.explanation,
        mathLatex: chosen.ok,
      },
    ],
  };
}

export function validateVraisemblance(
  payload: VraisemblancePayload,
  userAnswer: unknown,
): ValidationResult {
  const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
  const selected = payload.choices.find((c) => c.id === selectedId);
  const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;

  if (selectedId === payload.correctChoiceId) {
    return {
      isCorrect: true,
      feedback: `Bien vu ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? expected.content,
    };
  }

  return {
    isCorrect: false,
    feedback:
      payload.subKind === 'ordre-grandeur'
        ? `Attention à l’ordre de grandeur ! ${payload.explanation}`
        : `Ce n’est pas la bonne opération. ${payload.explanation}`,
    expectedDisplay: expected.content,
    userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
    decomposition: {
      summary: payload.explanation,
      steps: payload.steps,
    },
  };
}
