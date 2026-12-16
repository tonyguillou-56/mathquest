import type {
  DecompositionStep,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, pick, randInt } from './helpers';

export type StatsPayload =
  | {
      subKind: 'lire-diagramme';
      askType: 'effectif' | 'total' | 'frequence-pct';
      questionText: string;
      visual: ExerciseVisual;
      expectedValue: number;
      steps: DecompositionStep[];
      summary: string;
    }
  | {
      subKind: 'moyenne-simple';
      askMissing: boolean;
      values: number[];
      targetMean: number;
      expectedValue: number;
      questionText: string;
      steps: DecompositionStep[];
      summary: string;
    };

export function generateStatistiques(
  difficulty: Difficulty,
  mode: 'effectifs-frequences' | 'moyenne',
): StatsPayload {
  if (mode === 'effectifs-frequences') {
    const themes = [
      { title: 'Sports préférés (5ème B)', labels: ['Foot', 'Natation', 'Basket', 'Danse'] },
      { title: 'Transports utilisés', labels: ['Bus', 'À pied', 'Vélo', 'Voiture'] },
      { title: 'Couleurs préférées', labels: ['Bleu', 'Vert', 'Corail', 'Violet'] },
    ];
    const theme = pick(themes);
    const total = difficulty === 1 ? 20 : difficulty === 2 ? pick([20, 25, 40]) : pick([25, 40, 50]);

    // Répartir le total sur 4 barres (valeurs propres >= 2)
    const unitStep = total === 25 ? 1 : total === 50 ? 2 : total === 40 ? 2 : 1;
    const slots = Math.round(total / unitStep);
    const c0 = randInt(2, Math.floor(slots / 2));
    const c1 = randInt(2, Math.floor((slots - c0) / 2));
    const c2 = randInt(2, slots - c0 - c1 - 2);
    const c3 = slots - c0 - c1 - c2;
    const rawCounts = [c0 * unitStep, c1 * unitStep, c2 * unitStep, c3 * unitStep];
    const bars = theme.labels.map((label, idx) => ({ label, value: rawCounts[idx]! }));

    const visual: ExerciseVisual = {
      kind: 'bar-chart',
      title: theme.title,
      bars,
    };

    const askType: 'effectif' | 'total' | 'frequence-pct' =
      difficulty === 1
        ? pick(['effectif', 'total'] as const)
        : pick(['total', 'frequence-pct'] as const);

    if (askType === 'effectif') {
      const idx = randInt(0, 3);
      const bar = bars[idx]!;
      return {
        subKind: 'lire-diagramme',
        askType,
        questionText: `Quel est l’effectif de la catégorie « ${bar.label} » ?`,
        visual,
        expectedValue: bar.value,
        summary: `En lisant la hauteur de la barre « ${bar.label} », on trouve ${bar.value}.`,
        steps: [
          {
            badge: '📊',
            title: 'Lire directement sur le diagramme',
            description: `La barre « ${bar.label} » monte jusqu’à ${bar.value}.`,
            mathLatex: String(bar.value),
          },
        ],
      };
    }

    if (askType === 'total') {
      return {
        subKind: 'lire-diagramme',
        askType,
        questionText: 'Quel est l’effectif TOTAL de cette série ?',
        visual,
        expectedValue: total,
        summary: `On additionne tous les effectifs : ${rawCounts.join(' + ')} = ${total}.`,
        steps: [
          {
            badge: '+',
            title: 'Additionner les effectifs de toutes les barres',
            description: 'L’effectif total est la somme de tous les effectifs.',
            mathLatex: `${rawCounts.join(' + ')} = ${total}`,
          },
        ],
      };
    }

    // frequence-pct (toujours entière grâce au choix de total & unitStep)
    const idx = randInt(0, 3);
    const bar = bars[idx]!;
    const pct = Math.round((bar.value / total) * 100);
    return {
      subKind: 'lire-diagramme',
      askType,
      questionText: `Quelle est la fréquence en POURCENTAGE de « ${bar.label} » ? (Écris le nombre sans le signe %)`,
      visual,
      expectedValue: pct,
      summary: `Fréquence = ${bar.value} / ${total} = ${pct} %.`,
      steps: [
        {
          badge: '+',
          title: '1. Calculer l’effectif total',
          description: `${rawCounts.join(' + ')} = ${total}.`,
          mathLatex: `\\text{Total} = ${total}`,
        },
        {
          badge: '%',
          title: '2. Calculer la fréquence en pourcentage',
          description: `On divise l’effectif de « ${bar.label} » par le total et on multiplie par 100.`,
          mathLatex: `\\frac{${bar.value}}{${total}} \\times 100 = ${pct}\\,\\%`,
        },
      ],
    };
  }

  // moyenne-simple
  const count = difficulty === 1 ? 4 : 5;
  const targetMean =
    difficulty === 1
      ? randInt(10, 16)
      : difficulty === 2
        ? randInt(9, 17)
        : pick([11, 12, 13, 14, 15]);
  const totalSum = count * targetMean;

  // Générer `count` valeurs autour de `targetMean` dont la somme vaut exactement `totalSum`
  const values: number[] = [];
  let running = 0;
  for (let i = 0; i < count - 1; i++) {
    const v = Math.max(2, targetMean + randInt(-4, 4));
    values.push(v);
    running += v;
  }
  const lastVal = totalSum - running;
  if (lastVal >= 2) {
    values.push(lastVal);
  } else {
    // Fallback propre
    values.length = 0;
    for (let i = 0; i < count; i++) {
      values.push(targetMean + (i % 2 === 0 ? 2 : -2) * (i === count - 1 && count % 2 === 1 ? 0 : 1));
    }
  }
  const actualSum = values.reduce((a, b) => a + b, 0);
  const actualMean = Number((actualSum / values.length).toFixed(2));

  const askMissing = difficulty === 3 && Math.random() < 0.45;
  if (askMissing) {
    const hidden = values[values.length - 1]!;
    const known = values.slice(0, -1);
    const knownSum = known.reduce((a, b) => a + b, 0);
    return {
      subKind: 'moyenne-simple',
      askMissing: true,
      values: known,
      targetMean: actualMean,
      expectedValue: hidden,
      questionText: `Voici les ${known.length} premières notes de Jodie : ${known.join(
        ' ; ',
      )}. Quelle 5ᵉ note doit-elle obtenir pour avoir exactement ${formatFr(
        actualMean,
      )} de moyenne ?`,
      summary: `Pour avoir ${formatFr(actualMean)} de moyenne sur 5 notes, il faut un total de 5 × ${formatFr(
        actualMean,
      )} = ${actualSum}. Il manque donc ${actualSum} − ${knownSum} = ${hidden}.`,
      steps: [
        {
          badge: '×',
          title: '1. Trouver le total nécessaire pour 5 notes',
          description: `On multiplie la moyenne souhaitée par le nombre total de notes.`,
          mathLatex: `5 \\times ${formatLtx(actualMean)} = ${actualSum}`,
        },
        {
          badge: '-',
          title: '2. Soustraire la somme des notes déjà connues',
          description: `${known.join(' + ')} = ${knownSum}.`,
          mathLatex: `${actualSum} - ${knownSum} = ${hidden}`,
        },
      ],
    };
  }

  return {
    subKind: 'moyenne-simple',
    askMissing: false,
    values,
    targetMean: actualMean,
    expectedValue: actualMean,
    questionText: `Calcule la moyenne simple de cette série de valeurs : ${values.join(' ; ')}`,
    summary: `On additionne les ${values.length} valeurs (${actualSum}) puis on divise par ${values.length} : ${formatFr(
      actualMean,
    )}.`,
    steps: [
      {
        badge: '+',
        title: '1. Additionner toutes les valeurs',
        description: 'On calcule d’abord la somme de toute la série.',
        mathLatex: `${values.join(' + ')} = ${actualSum}`,
      },
      {
        badge: '÷',
        title: `2. Diviser par l’effectif total (${values.length})`,
        description: `Il y a ${values.length} valeurs dans la série.`,
        mathLatex: `${actualSum} \\div ${values.length} = ${formatLtx(actualMean)}`,
      },
    ],
  };
}

export function validateStatistiques(
  payload: StatsPayload,
  userAnswer: unknown,
): ValidationResult {
  const parsed = parseNumInput(userAnswer);
  const expectedLatex =
    payload.subKind === 'lire-diagramme' && payload.askType === 'frequence-pct'
      ? `${payload.expectedValue}\\,\\%`
      : formatLtx(payload.expectedValue);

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
      feedback: `Bravo ! ${payload.summary}`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. ${payload.summary}`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
