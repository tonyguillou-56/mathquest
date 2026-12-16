import type {
  ChoiceOption,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { formatFr, pick, randInt } from './helpers';

const YES_NO_CHOICES: ChoiceOption[] = [
  { id: 'yes', content: { kind: 'text', value: 'Oui' }, subtitle: 'Situation proportionnelle' },
  { id: 'no', content: { kind: 'text', value: 'Non' }, subtitle: 'Pas proportionnelle' },
];

export type ReconnaitrePayload = {
  subKind: 'reconnaitre-contexte' | 'reconnaitre-tableau' | 'reconnaitre-graphique';
  promptText: string;
  visual?: ExerciseVisual;
  isProportional: boolean;
  explanation: string;
  choices: ChoiceOption[];
};

export function generateReconnaitre(difficulty: Difficulty): ReconnaitrePayload {
  const roll = Math.random();

  if (roll < 0.34) {
    const situations: Array<{ text: string; prop: boolean; exp: string }> = [
      {
        text: 'Des pommes vendues au kilogramme (sans promotion) : prix payé en fonction de la masse achetée.',
        prop: true,
        exp: 'Le prix s’obtient en multipliant la masse par le prix d’un kilogramme : c’est proportionnel.',
      },
      {
        text: 'La taille d’une personne en fonction de son âge.',
        prop: false,
        exp: 'À 20 ans, on ne mesure pas deux fois sa taille de 10 ans : ce n’est pas proportionnel.',
      },
      {
        text: 'Un trajet en taxi facturé 4 € de prise en charge fixe plus 1,50 € par kilomètre.',
        prop: false,
        exp: 'À cause des 4 € fixes au départ, si on double les kilomètres, le prix ne double pas.',
      },
      {
        text: 'Le périmètre d’un carré en fonction de la longueur de son côté.',
        prop: true,
        exp: 'Périmètre = 4 × côté : on multiplie toujours par 4, c’est proportionnel.',
      },
      {
        text: 'L’aire d’un carré en fonction de la longueur de son côté.',
        prop: false,
        exp: 'Aire = côté × côté. Si on double le côté, l’aire est multipliée par 4 (pas par 2).',
      },
      {
        text: 'La distance parcourue par un train roulant à vitesse constante en fonction du temps.',
        prop: true,
        exp: 'À vitesse constante, si la durée double, la distance double : c’est proportionnel.',
      },
    ];
    const item = pick(situations);
    return {
      subKind: 'reconnaitre-contexte',
      promptText: item.text,
      isProportional: item.prop,
      explanation: item.exp,
      choices: YES_NO_CHOICES,
    };
  }

  if (roll < 0.68) {
    const isProp = Math.random() < 0.5;
    const x1 = randInt(2, 4);
    const x2 = x1 + randInt(2, 3);
    const x3 = x2 + randInt(2, 4);
    const coeff = difficulty === 1 ? randInt(2, 5) : Number((randInt(3, 9) / 2).toFixed(1));
    const y1 = Number((x1 * coeff).toFixed(1));
    const y2 = Number((x2 * coeff).toFixed(1));
    const y3 = isProp
      ? Number((x3 * coeff).toFixed(1))
      : Number((x3 * coeff + pick([2, 3, -1])).toFixed(1));

    const visual: ExerciseVisual = {
      kind: 'data-table',
      rows: [
        { label: 'Grandeur A', values: [formatFr(x1), formatFr(x2), formatFr(x3)] },
        { label: 'Grandeur B', values: [formatFr(y1), formatFr(y2), formatFr(y3)] },
      ],
    };

    const explanation = isProp
      ? `Chaque valeur de B vaut ${formatFr(coeff)} fois celle de A (${formatFr(y1)} ÷ ${x1} = ${formatFr(
          y2,
        )} ÷ ${x2} = ${formatFr(y3)} ÷ ${x3} = ${formatFr(coeff)}).`
      : `Le quotient n’est pas le même dans toutes les colonnes (${formatFr(y1)} ÷ ${x1} = ${formatFr(
          coeff,
        )}, mais pour la 3ᵉ colonne on n’a pas ${formatFr(x3 * coeff)}).`;

    return {
      subKind: 'reconnaitre-tableau',
      promptText: 'Ce tableau représente-t-il une situation de proportionnalité ?',
      visual,
      isProportional: isProp,
      explanation,
      choices: YES_NO_CHOICES,
    };
  }

  // reconnaitre-graphique
  const variant = randInt(0, 2); // 0 -> prop passant par (0,0), 1 -> droite ne passant pas par (0,0), 2 -> points non alignés
  const isProp = variant === 0;
  const slope = randInt(1, 2);
  let points: Array<{ x: number; y: number }>;

  if (variant === 0) {
    points = [
      { x: 0, y: 0 },
      { x: 1, y: slope },
      { x: 2, y: 2 * slope },
      { x: 3, y: 3 * slope },
    ];
  } else if (variant === 1) {
    const offset = randInt(2, 3);
    points = [
      { x: 0, y: offset },
      { x: 1, y: slope + offset },
      { x: 2, y: 2 * slope + offset },
      { x: 3, y: 3 * slope + offset },
    ];
  } else {
    points = [
      { x: 0, y: 0 },
      { x: 1, y: 1 },
      { x: 2, y: 4 },
      { x: 3, y: 9 },
    ];
  }

  const explanation =
    variant === 0
      ? 'Les points sont alignés sur une droite qui passe par l’origine (0 ; 0) : c’est une situation de proportionnalité.'
      : variant === 1
        ? 'Attention ! Les points sont alignés, mais la droite ne passe PAS par l’origine (0 ; 0) : ce n’est pas proportionnel.'
        : 'Les points ne sont pas alignés : ce n’est pas une situation de proportionnalité.';

  return {
    subKind: 'reconnaitre-graphique',
    promptText: 'Ce graphique représente-t-il une situation de proportionnalité ?',
    visual: {
      kind: 'cartesian-plot',
      xMin: 0,
      xMax: 4,
      yMin: 0,
      yMax: 10,
      points,
      connectLines: variant !== 2,
    },
    isProportional: isProp,
    explanation,
    choices: YES_NO_CHOICES,
  };
}

export function validateReconnaitre(
  payload: ReconnaitrePayload,
  userAnswer: unknown,
): ValidationResult {
  const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
  const expectedId = payload.isProportional ? 'yes' : 'no';
  const expected = payload.choices.find((c) => c.id === expectedId)!;
  const selected = payload.choices.find((c) => c.id === selectedId);

  if (selectedId === expectedId) {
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
          badge: payload.isProportional ? '✓' : '✕',
          title: 'Vérifier le critère de proportionnalité',
          description: payload.explanation,
        },
      ],
    },
  };
}
