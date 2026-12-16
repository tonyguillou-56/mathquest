import { describe, expect, it } from 'vitest';
import type { Difficulty } from '../../../core/types';
import { type EcrituresDroitePayload } from '../ecrituresDroite';
import { type FractionsPayload } from '../generator';
import { fractionsComparaisonsModule } from '../index';
import {
  addFractions,
  areEqual,
  compareFractions,
  isIrreducible,
  lcm,
  subFractions,
} from '../rational';

describe('fractions-comparaisons generator', () => {
  const levels: Difficulty[] = [1, 2, 3];

  for (const level of levels) {
    it(`génère des simplifications valides au niveau ${level}`, () => {
      for (let i = 0; i < 40; i++) {
        const ex = fractionsComparaisonsModule.generateExercise(level, { mode: 'simplifier' });
        const payload = ex.payload as Extract<FractionsPayload, { kind: 'simplifier' }>;
        expect(isIrreducible(payload.initial)).toBe(false);
        expect(isIrreducible(payload.expected)).toBe(true);
        expect(areEqual(payload.initial, payload.expected)).toBe(true);
      }
    });

    it(`génère des comparaisons valides au niveau ${level}`, () => {
      for (let i = 0; i < 40; i++) {
        const ex = fractionsComparaisonsModule.generateExercise(level, { mode: 'comparer' });
        const payload = ex.payload as Extract<FractionsPayload, { kind: 'comparer' }>;
        expect(ex.inputKind).toBe('choice-cards');
        expect(payload.expectedSymbol).toBe(compareFractions(payload.left, payload.right));
        if (level === 3 && payload.left.den !== payload.right.den) {
          expect(lcm(payload.left.den, payload.right.den)).toBeLessThanOrEqual(60);
        }
      }
    });

    it(`génère des opérations positives et irréductibles au niveau ${level}`, () => {
      for (let i = 0; i < 40; i++) {
        const ex = fractionsComparaisonsModule.generateExercise(level, { mode: 'operations' });
        const payload = ex.payload as Extract<FractionsPayload, { kind: 'operations' }>;
        expect(isIrreducible(payload.expected)).toBe(true);
        expect(payload.expected.num).toBeGreaterThan(0);
        const calc =
          payload.op === '+'
            ? addFractions(payload.left, payload.right)
            : subFractions(payload.left, payload.right);
        expect(payload.expected).toEqual(calc);
      }
    });

    it(`génère des exercices de proportions valides au niveau ${level}`, () => {
      for (let i = 0; i < 50; i++) {
        const ex = fractionsComparaisonsModule.generateExercise(level, { mode: 'proportions' });
        const payload = ex.payload as FractionsPayload;

        if (payload.kind === 'egalite-manquante') {
          const right =
            payload.rightNum === null
              ? { num: payload.expectedValue, den: payload.rightDen! }
              : { num: payload.rightNum, den: payload.expectedValue };
          expect(areEqual(payload.left, right)).toBe(true);
          expect(Number.isInteger(payload.expectedValue)).toBe(true);
        } else if (payload.kind === 'proportion-simplifiee') {
          expect(isIrreducible(payload.expected)).toBe(true);
          expect(areEqual(payload.initial, payload.expected)).toBe(true);
        } else if (payload.kind === 'fraction-quantite') {
          expect((payload.quantity * payload.frac.num) / payload.frac.den).toBe(
            payload.expectedValue,
          );
          expect(Number.isInteger(payload.expectedValue)).toBe(true);
        } else {
          throw new Error(`Unexpected payload kind: ${payload.kind}`);
        }
      }
    });

    it(`génère des exercices "ecritures-droite" valides au niveau ${level}`, () => {
      for (let i = 0; i < 40; i++) {
        const ex = fractionsComparaisonsModule.generateExercise(level, {
          mode: 'ecritures-droite',
        });
        const payload = ex.payload as EcrituresDroitePayload;
        if (payload.kind === 'entier-plus-fraction' || payload.kind === 'ecritures-multiples') {
          expect(
            fractionsComparaisonsModule.validateAnswer(ex, payload.correctChoiceId).isCorrect,
          ).toBe(true);
        } else {
          expect(
            fractionsComparaisonsModule.validateAnswer(
              ex,
              `${payload.expected.num}/${payload.expected.den}`,
            ).isCorrect,
          ).toBe(true);
        }
      }
    });
  }
});
