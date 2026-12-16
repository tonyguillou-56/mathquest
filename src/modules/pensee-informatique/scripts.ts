import type {
  ChoiceOption,
  DecompositionStep,
  Difficulty,
  ScratchBlockNode,
  ValidationResult,
} from '../../core/types';
import { formatFr, formatLtx, parseNumInput, randInt, shuffle } from './helpers';

export type AlgoPayload =
  | {
      subKind: 'entrees-sorties' | 'boucle-repeter' | 'modifier-parametre';
      promptText: string;
      blocks: ScratchBlockNode[];
      expectedValue: number;
      steps: DecompositionStep[];
      summary: string;
    }
  | {
      subKind: 'formules-blocs';
      promptText: string;
      blocks: ScratchBlockNode[];
      choices: ChoiceOption[];
      correctChoiceId: string;
      explanation: string;
    };

export function generateAlgoScript(
  difficulty: Difficulty,
  mode: 'entrees-sorties' | 'formules-blocs' | 'boucle-repeter' | 'modifier-parametre',
): AlgoPayload {
  if (mode === 'entrees-sorties') {
    const x = randInt(2, 9);
    const a = randInt(2, 6);
    const b = randInt(2, 8);

    if (difficulty === 1) {
      // Saisie x -> +a -> ×b
      const s1 = x + a;
      const out = s1 * b;
      return {
        subKind: 'entrees-sorties',
        promptText: `On saisit le nombre ${x}. Quelle valeur affiche le lutin à la fin du programme ?`,
        blocks: [
          { kind: 'hat', text: 'Quand ⚑ est cliqué' },
          { kind: 'input', text: `Demander "Nombre x ?" (on saisit x = ${x})` },
          { kind: 'action', text: `Mettre A à (x + ${a})` },
          { kind: 'action', text: `Mettre Résultat à (A × ${b})` },
          { kind: 'say', text: 'Dire (Résultat)' },
        ],
        expectedValue: out,
        summary: `A prend la valeur ${x} + ${a} = ${s1}, puis Résultat vaut ${s1} × ${b} = ${out}.`,
        steps: [
          {
            badge: '1',
            title: 'Lire l’entrée et calculer A',
            description: `x vaut ${x}, donc A = ${x} + ${a}.`,
            mathLatex: `A = ${s1}`,
          },
          {
            badge: '2',
            title: 'Calculer Résultat et afficher la sortie',
            description: `On multiplie A par ${b}.`,
            mathLatex: `\\text{Résultat} = ${s1} \\times ${b} = ${out}`,
          },
        ],
      };
    }

    // N2 / N3 : 3 instructions séquentielles (×a, +b, -c)
    const c = randInt(2, 10);
    const s1 = x * a;
    const s2 = s1 + b;
    const out = s2 - c;
    return {
      subKind: 'entrees-sorties',
      promptText: `On saisit x = ${x}. Quelle valeur s’affiche en sortie ?`,
      blocks: [
        { kind: 'hat', text: 'Quand ⚑ est cliqué' },
        { kind: 'input', text: `Demander "Nombre x ?" (x = ${x})` },
        { kind: 'action', text: `Mettre R à (x × ${a})` },
        { kind: 'action', text: `Mettre R à (R + ${b})` },
        { kind: 'action', text: `Mettre R à (R − ${c})` },
        { kind: 'say', text: 'Dire (R)' },
      ],
      expectedValue: out,
      summary: `R passe successivement par ${s1}, puis ${s2}, puis ${out}.`,
      steps: [
        { badge: '1', title: `R ← ${x} × ${a}`, description: `On obtient ${s1}.` },
        { badge: '2', title: `R ← ${s1} + ${b}`, description: `On obtient ${s2}.` },
        { badge: '3', title: `R ← ${s2} − ${c}`, description: `Sortie affichée : ${out}.` },
      ],
    };
  }

  if (mode === 'formules-blocs') {
    const a = randInt(2, 7);
    const b = randInt(2, 6);
    const variant = difficulty === 1 ? 0 : randInt(0, 2);

    if (variant === 0) {
      // (x + a) × b
      const blocks: ScratchBlockNode[] = [
        { kind: 'hat', text: 'Quand ⚑ est cliqué' },
        { kind: 'input', text: 'Demander "x ?"' },
        { kind: 'action', text: `Mettre A à (x + ${a})` },
        { kind: 'action', text: `Mettre R à (A × ${b})` },
        { kind: 'say', text: 'Dire (R)' },
      ];
      const ok = `(x + ${a}) \\times ${b}`;
      const decoys = [
        `x + ${a} \\times ${b}`,
        `${a}x + ${b}`,
        `x \\times (${a} + ${b})`,
      ];
      return {
        subKind: 'formules-blocs',
        promptText: 'Quelle expression mathématique correspond à ce programme par blocs ?',
        blocks,
        correctChoiceId: 'fb-ok',
        explanation: `On calcule d’abord x + ${a}, puis on multiplie le résultat par ${b} : il faut des parenthèses autour de x + ${a}.`,
        choices: shuffle<ChoiceOption>([
          { id: 'fb-ok', content: { kind: 'latex', value: ok } },
          ...decoys.map((ltx, i) => ({
            id: `fb-d-${i}`,
            content: { kind: 'latex' as const, value: ltx },
          })),
        ]),
      };
    }

    if (variant === 1) {
      // a × x + b
      const blocks: ScratchBlockNode[] = [
        { kind: 'hat', text: 'Quand ⚑ est cliqué' },
        { kind: 'input', text: 'Demander "x ?"' },
        { kind: 'action', text: `Mettre A à (${a} × x)` },
        { kind: 'action', text: `Mettre R à (A + ${b})` },
        { kind: 'say', text: 'Dire (R)' },
      ];
      const ok = `${a}x + ${b}`;
      const decoys = [
        `${a}(x + ${b})`,
        `x + ${a * b}`,
        `${b}x + ${a}`,
      ];
      return {
        subKind: 'formules-blocs',
        promptText: 'Quelle formule traduit ce script ?',
        blocks,
        correctChoiceId: 'fb-ok',
        explanation: `On multiplie d’abord x par ${a} (${a}x), puis on ajoute ${b} : ${a}x + ${b}.`,
        choices: shuffle<ChoiceOption>([
          { id: 'fb-ok', content: { kind: 'latex', value: ok } },
          ...decoys.map((ltx, i) => ({
            id: `fb-d-${i}`,
            content: { kind: 'latex' as const, value: ltx },
          })),
        ]),
      };
    }

    // (a × x - b) / 2
    const blocks: ScratchBlockNode[] = [
      { kind: 'hat', text: 'Quand ⚑ est cliqué' },
      { kind: 'input', text: 'Demander "x ?"' },
      { kind: 'action', text: `Mettre A à (${a} × x − ${b})` },
      { kind: 'action', text: 'Mettre R à (A ÷ 2)' },
      { kind: 'say', text: 'Dire (R)' },
    ];
    const ok = `\\frac{${a}x - ${b}}{2}`;
    const decoys = [
      `${a}x - \\frac{${b}}{2}`,
      `\\frac{${a}x}{2} - ${b}`,
      `2(${a}x - ${b})`,
    ];
    return {
      subKind: 'formules-blocs',
      promptText: 'Quelle expression correspond à ce programme ?',
      blocks,
      correctChoiceId: 'fb-ok',
      explanation: `Tout le bloc (${a}x − ${b}) est divisé par 2 : c’est la fraction (${a}x − ${b})/2.`,
      choices: shuffle<ChoiceOption>([
        { id: 'fb-ok', content: { kind: 'latex', value: ok } },
        ...decoys.map((ltx, i) => ({
          id: `fb-d-${i}`,
          content: { kind: 'latex' as const, value: ltx },
        })),
      ]),
    };
  }

  if (mode === 'boucle-repeter') {
    const reps = randInt(3, difficulty === 1 ? 5 : 7);
    const step = randInt(3, 12);
    const useGeometry = Math.random() < 0.5;

    if (useGeometry) {
      const side = step * 5;
      const total = reps * side;
      return {
        subKind: 'boucle-repeter',
        promptText: `Un lutin dessine un polygone avec cette boucle. Quelle distance totale (en pas) parcourt-il ?`,
        blocks: [
          { kind: 'hat', text: 'Quand ⚑ est cliqué' },
          { kind: 'action', text: 'Stylo en position d’écriture' },
          {
            kind: 'repeat',
            text: `Répéter ${reps} fois`,
            children: [
              { kind: 'action', text: `Avancer de ${side} pas` },
              { kind: 'action', text: `Tourner de ${Math.round(360 / reps)}°` },
            ],
          },
        ],
        expectedValue: total,
        summary: `Le lutin avance de ${side} pas, ${reps} fois de suite : ${reps} × ${side} = ${total} pas.`,
        steps: [
          {
            badge: '↻',
            title: `Compter les ${reps} répétitions`,
            description: `À chaque tour de boucle, le lutin avance de ${side} pas.`,
            mathLatex: `${reps} \\times ${side} = ${total}`,
          },
        ],
      };
    }

    const start = difficulty === 1 ? 0 : randInt(2, 10);
    const finalScore = start + reps * step;
    return {
      subKind: 'boucle-repeter',
      promptText: 'Que dira le lutin à la fin de l’exécution de cette boucle ?',
      blocks: [
        { kind: 'hat', text: 'Quand ⚑ est cliqué' },
        { kind: 'action', text: `Mettre Score à ${start}` },
        {
          kind: 'repeat',
          text: `Répéter ${reps} fois`,
          children: [{ kind: 'action', text: `Ajouter ${step} à Score` }],
        },
        { kind: 'say', text: 'Dire (Score)' },
      ],
      expectedValue: finalScore,
      summary: `On part de ${start} et on ajoute ${step}, ${reps} fois : ${start} + ${reps} × ${step} = ${finalScore}.`,
      steps: [
        {
          badge: '↻',
          title: 'Calculer l’ajout total de la boucle',
          description: `La boucle ajoute ${step} exactement ${reps} fois.`,
          mathLatex: `${reps} \\times ${step} = ${reps * step}`,
        },
        {
          badge: '+',
          title: 'Ajouter à la valeur de départ',
          description: `On partait de Score = ${start}.`,
          mathLatex: `${start} + ${reps * step} = ${finalScore}`,
        },
      ],
    };
  }

  // modifier-parametre : trouver la valeur manquante □ pour atteindre la sortie cible
  if (Math.random() < 0.5) {
    const reps = randInt(3, 8);
    const step = randInt(4, 15);
    const target = reps * step;
    return {
      subKind: 'modifier-parametre',
      promptText: `On veut que le lutin parcourt exactement ${target} pas au total. Par quel nombre remplacer □ dans la boucle ?`,
      blocks: [
        { kind: 'hat', text: 'Quand ⚑ est cliqué' },
        {
          kind: 'repeat',
          text: 'Répéter □ fois',
          children: [{ kind: 'action', text: `Avancer de ${step} pas` }],
        },
      ],
      expectedValue: reps,
      summary: `Pour obtenir ${target} pas avec des pas de ${step}, il faut ${target} ÷ ${step} = ${reps} répétitions.`,
      steps: [
        {
          badge: '÷',
          title: 'Diviser l’objectif par le pas d’un tour',
          description: `Chaque répétition fait avancer de ${step}.`,
          mathLatex: `${target} \\div ${step} = ${reps}`,
        },
      ],
    };
  }

  const start = randInt(2, 9);
  const mult = randInt(2, 6);
  const addMissing = randInt(3, 12);
  const targetOut = start * mult + addMissing;
  return {
    subKind: 'modifier-parametre',
    promptText: `On saisit x = ${start} et on veut que le lutin affiche ${targetOut}. Quel nombre mettre à la place de □ ?`,
    blocks: [
      { kind: 'hat', text: 'Quand ⚑ est cliqué' },
      { kind: 'input', text: `Demander "x ?" (on saisit x = ${start})` },
      { kind: 'action', text: `Mettre R à (x × ${mult})` },
      { kind: 'action', text: 'Mettre R à (R + □)' },
      { kind: 'say', text: `Dire (R)  → objectif : ${targetOut}` },
    ],
    expectedValue: addMissing,
    summary: `Après x × ${mult}, R vaut ${start * mult}. Pour atteindre ${targetOut}, il faut ajouter ${targetOut} − ${
      start * mult
    } = ${addMissing}.`,
    steps: [
      {
        badge: '1',
        title: 'Calculer la valeur avant □',
        description: `${start} × ${mult} = ${start * mult}.`,
        mathLatex: `R = ${start * mult}`,
      },
      {
        badge: '-',
        title: 'Compléter jusqu’à la sortie cible',
        description: `On cherche ${start * mult} + □ = ${targetOut}.`,
        mathLatex: `${targetOut} - ${start * mult} = ${addMissing}`,
      },
    ],
  };
}

export function validateAlgoScript(payload: AlgoPayload, userAnswer: unknown): ValidationResult {
  if (payload.subKind === 'formules-blocs') {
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
      feedback: `Pas celle-ci ! ${payload.explanation}`,
      expectedDisplay: expected.content,
      userDisplay: selected?.content ?? { kind: 'text', value: 'Aucun choix' },
      decomposition: {
        summary: payload.explanation,
        steps: [
          {
            badge: '🧩',
            title: 'Suivre les blocs de haut en bas',
            description: payload.explanation,
            mathLatex: expected.content.value,
          },
        ],
      },
    };
  }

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
      feedback: `Exact ! ${payload.summary}`,
      expectedDisplay: { kind: 'latex', value: expectedLatex },
      userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    };
  }

  return {
    isCorrect: false,
    feedback: `Ce n’est pas ${formatFr(parsed.value)}. Exécute les blocs ligne par ligne dans l’ordre.`,
    expectedDisplay: { kind: 'latex', value: expectedLatex },
    userDisplay: { kind: 'latex', value: formatLtx(parsed.value) },
    decomposition: decomp,
  };
}
