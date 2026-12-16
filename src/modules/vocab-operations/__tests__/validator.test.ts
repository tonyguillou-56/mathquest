import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import { vocabOperationsModule } from '../index';
import type { OpNode } from '../ast';
import { astToBricks, astToFrench } from '../french';
import { validateFrToMath, validateMathToFr, type VocabExercisePayload } from '../validator';

function makePayload(ast: OpNode): VocabExercisePayload {
  return {
    ast,
    frenchSentence: astToFrench(ast),
    expectedBricks: astToBricks(ast),
  };
}

function chars(str: string): MathToken[] {
  return Array.from(str).map((value) => ({ type: 'char', value }));
}

describe('vocab-operations validator', () => {
  it('normalise espaces, points, * et / en Mode A', () => {
    const payload = makePayload({
      op: '÷',
      left: { op: '-', left: 31, right: 4.6 },
      right: 4,
    });
    const res = validateFrToMath(payload, '( 31 - 4.6 ) / 4');
    expect(res.isCorrect).toBe(true);
    expect(res.hint).toBeUndefined();
  });

  it('accepte indifféremment une fraction visuelle ou des parenthèses avec ÷', () => {
    const payload = makePayload({
      op: '÷',
      asFraction: true,
      left: { op: '+', left: 18, right: 6 },
      right: { op: '-', left: 8, right: 2 },
    });

    const fractionTokens: MathToken[] = [
      {
        type: 'fraction',
        id: 'f1',
        num: chars('18+6'),
        den: chars('8-2'),
      },
    ];
    expect(validateFrToMath(payload, fractionTokens).isCorrect).toBe(true);
    expect(validateFrToMath(payload, '(18 + 6) ÷ (8 - 2)').isCorrect).toBe(true);
    // Sans parenthèses autour de + et -, la priorité change -> refusé !
    const wrong = validateFrToMath(payload, '18 + 6 ÷ 8 - 2');
    expect(wrong.isCorrect).toBe(false);
    expect(wrong.decomposition).toBeDefined();
  });

  it('refuse l’ordre inversé (4,5 + 12 au lieu de 12 + 4,5) avec feedback ciblé', () => {
    const payload = makePayload({ op: '+', left: 12, right: 4.5 });
    const res = validateFrToMath(payload, '4,5 + 12');
    expect(res.isCorrect).toBe(false);
    expect(res.feedback).toContain('ordre');
    expect(res.decomposition).toBeDefined();
  });

  it('accepte les parenthèses superflues avec une astuce pédagogique', () => {
    const payload = makePayload({
      op: '+',
      left: 15,
      right: { op: '×', left: 4, right: 3 },
    });
    const res = validateFrToMath(payload, '15 + (4 × 3)');
    expect(res.isCorrect).toBe(true);
    expect(res.hint).toBeDefined();
    expect(res.hint).toContain('prioritaires');
  });

  it('valide correctement le Mode B (briques de mots) et explique les erreurs', () => {
    const payload = makePayload({
      op: '×',
      left: 7,
      right: { op: '+', left: 12, right: 3.5 },
    });
    const ok = validateMathToFr(payload, payload.expectedBricks);
    expect(ok.isCorrect).toBe(true);

    const bad = validateMathToFr(payload, [
      'La somme',
      'de 7',
      'par la somme',
      'de 12',
      'et de 3,5',
    ]);
    expect(bad.isCorrect).toBe(false);
    expect(bad.decomposition?.steps.length).toBeGreaterThan(0);
  });

  it('expose correctement l’interface MathModule via vocabOperationsModule', () => {
    const exA = vocabOperationsModule.generateExercise(2, { mode: 'fr-to-math' });
    expect(exA.moduleId).toBe('vocab-operations');
    expect(exA.inputKind).toBe('math-editor');

    const exB = vocabOperationsModule.generateExercise(3, { mode: 'math-to-fr' });
    expect(exB.inputKind).toBe('word-bricks');
    expect(exB.inputConfig?.bricks?.length).toBeGreaterThan(0);
  });

  it('génère et valide le mode Identification (nature et opérandes)', () => {
    for (const lvl of [1, 2, 3] as const) {
      for (let i = 0; i < 20; i++) {
        const ex = vocabOperationsModule.generateExercise(lvl, { mode: 'identification' });
        expect(ex.inputKind).toBe('choice-cards');
        const payload = ex.payload as VocabExercisePayload;
        const ident = payload.identification!;
        expect(ident.choices.length).toBeGreaterThanOrEqual(3);
        expect(vocabOperationsModule.validateAnswer(ex, ident.correctChoiceId).isCorrect).toBe(
          true,
        );

        const wrong = ident.choices.find((c) => c.id !== ident.correctChoiceId)!;
        const badRes = vocabOperationsModule.validateAnswer(ex, wrong.id);
        expect(badRes.isCorrect).toBe(false);
        expect(badRes.decomposition).toBeDefined();
      }
    }
  });
});
