import { describe, expect, it } from 'vitest';
import type { MathToken } from '../../../core/mathTokens';
import {
  addFractions,
  areEqual,
  compareFractions,
  gcd,
  isIrreducible,
  lcm,
  parseUserFraction,
  parseUserInteger,
  simplify,
  subFractions,
} from '../rational';

function fracToken(num: string, den: string): MathToken[] {
  return [
    {
      type: 'fraction',
      id: 'f1',
      num: num.split('').map((v) => ({ type: 'char', value: v })),
      den: den.split('').map((v) => ({ type: 'char', value: v })),
    },
  ];
}

describe('fractions-comparaisons rational utils', () => {
  it('calcule gcd, lcm et simplifie correctement', () => {
    expect(gcd(18, 24)).toBe(6);
    expect(lcm(6, 8)).toBe(24);
    expect(simplify({ num: 18, den: 24 })).toEqual({ num: 3, den: 4 });
    expect(simplify({ num: 12, den: 4 })).toEqual({ num: 3, den: 1 });
    expect(isIrreducible({ num: 3, den: 4 })).toBe(true);
    expect(isIrreducible({ num: 6, den: 8 })).toBe(false);
  });

  it('compare, additionne et soustrait des fractions', () => {
    expect(areEqual({ num: 2, den: 3 }, { num: 6, den: 9 })).toBe(true);
    expect(compareFractions({ num: 3, den: 4 }, { num: 5, den: 6 })).toBe('<');
    expect(compareFractions({ num: 4, den: 5 }, { num: 3, den: 4 })).toBe('>');
    expect(addFractions({ num: 1, den: 6 }, { num: 1, den: 3 })).toEqual({ num: 1, den: 2 });
    expect(subFractions({ num: 5, den: 6 }, { num: 1, den: 2 })).toEqual({ num: 1, den: 3 });
  });

  it('parse les réponses fractions et entiers depuis MathToken[] ou string', () => {
    expect(parseUserFraction(fracToken('3', '4'))).toMatchObject({
      ok: true,
      fraction: { num: 3, den: 4 },
      wasFractionNotation: true,
    });
    expect(parseUserFraction('6/8')).toMatchObject({
      ok: true,
      fraction: { num: 6, den: 8 },
    });
    expect(parseUserFraction('5')).toMatchObject({
      ok: true,
      fraction: { num: 5, den: 1 },
      wasFractionNotation: false,
    });
    expect(parseUserFraction(fracToken('3', '0')).ok).toBe(false);
    expect(parseUserFraction(fracToken('3', '')).ok).toBe(false);
    expect(parseUserFraction('1,5').ok).toBe(false);

    expect(parseUserInteger('14')).toMatchObject({ ok: true, value: 14 });
    expect(parseUserInteger(fracToken('3', '4')).ok).toBe(false);
    expect(parseUserInteger('3,5').ok).toBe(false);
  });
});
