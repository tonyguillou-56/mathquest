import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ExerciseVisual,
  ValidationResult,
} from '../../core/types';
import { gcd, parseFractionInput, pick, randInt, shuffle } from './helpers';

export type ProbabilitePayload =
  | {
      subKind: 'vocabulaire-echelle';
      promptText: string;
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    }
  | {
      subKind: 'urne-equiprobabilite';
      promptText: string;
      visual?: ExerciseVisual;
      favorable: number;
      total: number;
      expectedNum: number;
      expectedDen: number;
      steps: DecompositionStep[];
      summary: string;
    };

export function generateProbabilite(
  difficulty: Difficulty,
  mode: 'vocabulaire-echelle' | 'probabilites',
): ProbabilitePayload {
  if (mode === 'vocabulaire-echelle') {
    const bank: Array<{
      prompt: string;
      ok: string;
      decoys: [string, string, string];
      exp: string;
    }> = [
      {
        prompt: 'On lance un dé classique à 6 faces (numérotées de 1 à 6). Quelle est la probabilité d’obtenir « 7 » ?',
        ok: '0',
        decoys: ['\\frac{1}{6}', '\\frac{1}{7}', '1'],
        exp: 'Il n’y a pas de face 7 : c’est un événement IMPOSSIBLE, sa probabilité vaut 0.',
      },
      {
        prompt: 'On lance un dé à 6 faces. Quelle est la probabilité d’obtenir un nombre plus petit que 10 ?',
        ok: '1',
        decoys: ['0', '\\frac{5}{6}', '\\frac{1}{2}'],
        exp: 'Toutes les faces (1, 2, 3, 4, 5, 6) sont < 10 : c’est un événement CERTAIN, sa probabilité vaut 1.',
      },
      {
        prompt: '« Il y a une chance sur quatre de gagner. » À quelle écriture cela correspond-il ?',
        ok: '25\\,\\%',
        decoys: ['40\\,\\%', '4\\,\\%', '75\\,\\%'],
        exp: 'Une chance sur quatre = 1/4 = 0,25 = 25 %.',
      },
      {
        prompt: 'On lance une pièce équilibrée (Pile ou Face). Quelle est la probabilité d’obtenir Pile ?',
        ok: '0{,}5',
        decoys: ['0{,}2', '1', '2'],
        exp: '1 issue favorable sur 2 issues équiprobables : 1/2 = 0,5 = 50 %.',
      },
      {
        prompt: 'Dans une expérience aléatoire, comment appelle-t-on chacun des résultats possibles (ex. « obtenir 4 » au dé) ?',
        ok: '\\text{Une issue}',
        decoys: [
          '\\text{Une moyenne}',
          '\\text{Un effectif total}',
          '\\text{Une échelle}',
        ],
        exp: 'Chaque résultat possible d’une expérience aléatoire s’appelle une issue.',
      },
    ];
    const item = pick(bank);
    return {
      subKind: 'vocabulaire-echelle',
      promptText: item.prompt,
      correctChoiceId: 'pr-ok',
      explanation: item.exp,
      choices: shuffle<ChoiceOption>([
        { id: 'pr-ok', content: { kind: 'latex', value: item.ok } },
        ...item.decoys.map((ltx, i) => ({
          id: `pr-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  // urne-equiprobabilite (urne visuelle OU dé 6 faces)
  const useUrn = difficulty === 1 || Math.random() < 0.7;

  if (useUrn) {
    const palette: Array<{ color: 'red' | 'blue' | 'green' | 'amber'; label: string }> = [
      { color: 'red', label: 'billes rouges' },
      { color: 'blue', label: 'billes bleues' },
      { color: 'green', label: 'billes vertes' },
    ];
    const counts =
      difficulty === 1
        ? [randInt(2, 4), randInt(2, 4), 0]
        : [randInt(2, 5), randInt(2, 5), randInt(1, 4)];
    const total = counts[0]! + counts[1]! + counts[2]!;
    const targetIdx = counts[2]! > 0 && Math.random() < 0.35 ? 2 : Math.random() < 0.5 ? 0 : 1;
    const favorable = counts[targetIdx]!;
    const d = gcd(favorable, total);
    const expectedNum = favorable / d;
    const expectedDen = total / d;

    const balls: Array<{ color: 'red' | 'blue' | 'green' | 'amber'; label: string }> = [];
    counts.forEach((cnt, idx) => {
      const meta = palette[idx]!;
      for (let i = 0; i < cnt; i++) {
        balls.push({ color: meta.color, label: meta.label });
      }
    });

    const targetLabel = palette[targetIdx]!.label;
    return {
      subKind: 'urne-equiprobabilite',
      promptText: `On tire une bille au hasard dans cette urne (situation d’équiprobabilité). Quelle est la probabilité de tirer une des ${targetLabel} ?`,
      visual: { kind: 'urn', balls },
      favorable,
      total,
      expectedNum,
      expectedDen,
      summary: `Il y a ${favorable} ${targetLabel} sur ${total} billes au total : la probabilité vaut ${favorable}/${total}${
        d > 1 ? ` = ${expectedNum}/${expectedDen}` : ''
      }.`,
      steps: [
        {
          badge: '?',
          title: 'Compter les issues favorables et le total',
          description: `On compte ${favorable} ${targetLabel} sur ${total} billes en tout.`,
          mathLatex: `\\frac{\\text{issues favorables}}{\\text{nombre total}} = \\frac{${favorable}}{${total}}${
            d > 1 ? ` = \\frac{${expectedNum}}{${expectedDen}}` : ''
          }`,
        },
      ],
    };
  }

  // Dé équilibré à 6 faces
  const dieCases = [
    {
      text: 'On lance un dé équilibré à 6 faces. Quelle est la probabilité d’obtenir un nombre PAIR ?',
      favorable: 3,
      total: 6,
      desc: 'Les faces paires sont 2, 4 et 6 (3 issues sur 6).',
    },
    {
      text: 'On lance un dé équilibré à 6 faces. Quelle est la probabilité d’obtenir un nombre strictement inférieur à 5 ?',
      favorable: 4,
      total: 6,
      desc: 'Les faces < 5 sont 1, 2, 3 et 4 (4 issues sur 6).',
    },
    {
      text: 'On lance un dé équilibré à 6 faces. Quelle est la probabilité d’obtenir un multiple de 3 ?',
      favorable: 2,
      total: 6,
      desc: 'Les multiples de 3 sur un dé sont 3 et 6 (2 issues sur 6).',
    },
  ];
  const item = pick(dieCases);
  const d = gcd(item.favorable, item.total);
  const expectedNum = item.favorable / d;
  const expectedDen = item.total / d;

  return {
    subKind: 'urne-equiprobabilite',
    promptText: item.text,
    favorable: item.favorable,
    total: item.total,
    expectedNum,
    expectedDen,
    summary: `${item.desc} Donc la probabilité vaut ${item.favorable}/6 = ${expectedNum}/${expectedDen}.`,
    steps: [
      {
        badge: '🎲',
        title: 'Lister les issues favorables parmi {1, 2, 3, 4, 5, 6}',
        description: item.desc,
        mathLatex: `\\frac{${item.favorable}}{${item.total}} = \\frac{${expectedNum}}{${expectedDen}}`,
      },
    ],
  };
}

export function validateProbabilite(
  payload: ProbabilitePayload,
  userAnswer: unknown,
): ValidationResult {
  if (payload.subKind === 'vocabulaire-echelle') {
    const selectedId = typeof userAnswer === 'string' ? userAnswer : '';
    const selected = payload.choices.find((c) => c.id === selectedId);
    const expected = payload.choices.find((c) => c.id === payload.correctChoiceId)!;

    if (selectedId === payload.correctChoiceId) {
      return {
        isCorrect: true,
        feedback: `Bravo ! ${payload.explanation}`,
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
            badge: 'P',
            title: 'Retenir la règle de probabilité',
            description: payload.explanation,
            mathLatex: expected.content.value,
          },
        ],
      },
    };
  }

  const parsed = parseFractionInput(userAnswer);
  const expectedLatex = `\\frac{${payload.expectedNum}}{${payload.expectedDen}}`;
  const decomp = {
    summary: payload.summary,
    steps: payload.steps,
  };

  if (!parsed.ok || parsed.num === undefined || parsed.den === undefined) {
    return {
      isCorrect: false,
      feedback: parsed.error ?? 'Réponse invalide.',
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'text', value: parsed.displayText },
      decomposition: decomp,
    };
  }

  const userLatex = parsed.displayLatex ?? `\\frac{${parsed.num}}{${parsed.den}}`;
  if (parsed.num * payload.expectedDen === parsed.den * payload.expectedNum) {
    const canReduce = gcd(parsed.num, parsed.den) > 1;
    const hint = canReduce
      ? `Astuce : on peut simplifier ${parsed.num}/${parsed.den} en ${payload.expectedNum}/${payload.expectedDen}.`
      : undefined;
    return {
      isCorrect: true,
      feedback: `Bravo ! La probabilité est bien égale à ${expectedLatex.replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2')}.`,
      ...(hint ? { hint } : {}),
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: userLatex },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${parsed.num}/${parsed.den}. Divise le nombre d’issues favorables (${payload.favorable}) par le nombre total (${payload.total}).`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: userLatex },
    decomposition: decomp,
  };
}
