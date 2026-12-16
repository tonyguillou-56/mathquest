import type { ChoiceOption, Difficulty, ValidationResult } from '../../core/types';
import { pick, randInt, shuffle } from './helpers';

export interface DistributiviteLitteralePayload {
  subKind: 'developper' | 'factoriser' | 'reduire';
  promptLatex: string;
  choices: ChoiceOption[];
  correctChoiceId: string;
  explanation: string;
}

export function generateDistributiviteLitterale(
  difficulty: Difficulty,
): DistributiviteLitteralePayload {
  const mode = pick(['developper', 'factoriser', 'reduire'] as const);

  if (mode === 'developper') {
    const k = randInt(2, 7);
    const b = randInt(2, 9);
    const sign: '+' | '-' = Math.random() < 0.5 ? '+' : '-';
    const oppSign = sign === '+' ? '-' : '+';

    if (difficulty <= 2) {
      const promptLatex = `${k}(x ${sign} ${b})`;
      const correct = `${k}x ${sign} ${k * b}`;
      const decoys = [
        `${k}x ${sign} ${b}`,
        `${k}x ${oppSign} ${k * b}`,
        `${k}x ${sign} ${k + b}`,
      ];
      return {
        subKind: 'developper',
        promptLatex,
        correctChoiceId: 'dl-ok',
        explanation: `On multiplie ${k} par x (ce qui donne ${k}x) ET ${k} par ${b} (ce qui donne ${k * b}), en gardant le signe « ${sign} ».`,
        choices: shuffle<ChoiceOption>([
          { id: 'dl-ok', content: { kind: 'latex', value: correct } },
          ...decoys.map((ltx, i) => ({
            id: `dl-d-${i}`,
            content: { kind: 'latex' as const, value: ltx },
          })),
        ]),
      };
    }

    // Niveau 3 : k(ax ± b)
    const a = randInt(2, 4);
    const promptLatex = `${k}(${a}x ${sign} ${b})`;
    const correct = `${k * a}x ${sign} ${k * b}`;
    const decoys = [
      `${k * a}x ${sign} ${b}`,
      `${k + a}x ${sign} ${k * b}`,
      `${k * a}x ${oppSign} ${k * b}`,
    ];
    return {
      subKind: 'developper',
      promptLatex,
      correctChoiceId: 'dl-ok',
      explanation: `On distribue ${k} sur ${a}x (${k} × ${a}x = ${k * a}x) et sur ${b} (${k} × ${b} = ${k * b}).`,
      choices: shuffle<ChoiceOption>([
        { id: 'dl-ok', content: { kind: 'latex', value: correct } },
        ...decoys.map((ltx, i) => ({
          id: `dl-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  if (mode === 'factoriser') {
    const k = randInt(2, 7);
    const b = randInt(2, 8);
    const sign: '+' | '-' = Math.random() < 0.5 ? '+' : '-';
    const oppSign = sign === '+' ? '-' : '+';

    if (difficulty <= 2) {
      const promptLatex = `${k}x ${sign} ${k * b}`;
      const correct = `${k}(x ${sign} ${b})`;
      const decoys = [
        `${k}(x ${sign} ${k * b})`,
        `${k}(x ${oppSign} ${b})`,
        `${k * b}(x ${sign} 1)`,
      ];
      return {
        subKind: 'factoriser',
        promptLatex,
        correctChoiceId: 'dl-ok',
        explanation: `${k}x ${sign} ${k * b} = ${k} × x ${sign} ${k} × ${b} = ${k}(x ${sign} ${b}).`,
        choices: shuffle<ChoiceOption>([
          { id: 'dl-ok', content: { kind: 'latex', value: correct } },
          ...decoys.map((ltx, i) => ({
            id: `dl-d-${i}`,
            content: { kind: 'latex' as const, value: ltx },
          })),
        ]),
      };
    }

    const a = randInt(2, 4);
    const promptLatex = `${k * a}x ${sign} ${k * b}`;
    const correct = `${k}(${a}x ${sign} ${b})`;
    const decoys = [
      `${k}(${a}x ${sign} ${k * b})`,
      `${k}(${k * a}x ${sign} ${b})`,
      `${k}(${a}x ${oppSign} ${b})`,
    ];
    return {
      subKind: 'factoriser',
      promptLatex,
      correctChoiceId: 'dl-ok',
      explanation: `On repère le facteur commun ${k} : ${k * a}x = ${k} × ${a}x et ${k * b} = ${k} × ${b}.`,
      choices: shuffle<ChoiceOption>([
        { id: 'dl-ok', content: { kind: 'latex', value: correct } },
        ...decoys.map((ltx, i) => ({
          id: `dl-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  // reduire : regrouper termes en x et constantes
  const a1 = randInt(2, 6);
  const a2 = randInt(2, 6);
  const b1 = randInt(3, 12);
  const b2 = randInt(1, b1 - 1);
  const signConst: '+' | '-' = difficulty === 1 ? '+' : '-';

  const sumX = a1 + a2;
  const resConst = signConst === '+' ? b1 + b2 : b1 - b2;
  const promptLatex = `${a1}x + ${b1} + ${a2}x ${signConst} ${b2}`;
  const correct = `${sumX}x + ${resConst}`;
  const decoys = [
    `${sumX + resConst}x`,
    `${a1 * a2}x + ${resConst}`,
    `${sumX}x + ${b1 + (signConst === '+' ? b2 + 2 : b2)}`,
  ];

  return {
    subKind: 'reduire',
    promptLatex,
    correctChoiceId: 'dl-ok',
    explanation: `On regroupe les termes en x ensemble (${a1}x + ${a2}x = ${sumX}x) et les nombres seuls ensemble (${b1} ${signConst} ${b2} = ${resConst}).`,
    choices: shuffle<ChoiceOption>([
      { id: 'dl-ok', content: { kind: 'latex', value: correct } },
      ...decoys.map((ltx, i) => ({
        id: `dl-d-${i}`,
        content: { kind: 'latex' as const, value: ltx },
      })),
    ]),
  };
}

export function validateDistributiviteLitterale(
  payload: DistributiviteLitteralePayload,
  userAnswer: unknown,
): ValidationResult {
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
          badge: '=',
          title:
            payload.subKind === 'developper'
              ? 'Développer avec k(a ± b)'
              : payload.subKind === 'factoriser'
                ? 'Mettre le facteur commun devant'
                : 'Regrouper les termes de même nature',
          description: payload.explanation,
          mathLatex: `${payload.promptLatex} = ${expected.content.value}`,
        },
      ],
    },
  };
}
