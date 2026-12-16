import { describe, expect, it } from 'vitest';
import {
  collectLeaves,
  countOps,
  evaluateAst,
  hasFractionNode,
} from '../ast';
import { astToFrench } from '../french';
import { generateAst, isValidGeneratedAst } from '../generator';

describe('vocab-operations generator', () => {
  it('génère des AST valides pour le Niveau 1 (1 opération, sans négatifs ni div/0)', () => {
    for (let i = 0; i < 120; i++) {
      const ast = generateAst(1);
      expect(countOps(ast)).toBe(1);
      expect(isValidGeneratedAst(ast)).toBe(true);
      expect(evaluateAst(ast)).toBeGreaterThan(0);
    }
  });

  it('génère des AST valides pour le Niveau 2 (2 opérations, feuilles distinctes)', () => {
    for (let i = 0; i < 120; i++) {
      const ast = generateAst(2);
      expect(countOps(ast)).toBe(2);
      expect(isValidGeneratedAst(ast)).toBe(true);
      expect(evaluateAst(ast)).toBeGreaterThan(0);
      const leaves = collectLeaves(ast);
      expect(new Set(leaves).size).toBe(leaves.length);
    }
  });

  it('génère des AST valides pour le Niveau 3 (3 opérations, fractions et priorités)', () => {
    let sawFraction = false;
    let sawWithoutFraction = false;

    for (let i = 0; i < 150; i++) {
      const ast = generateAst(3);
      expect(countOps(ast)).toBe(3);
      expect(isValidGeneratedAst(ast)).toBe(true);
      expect(evaluateAst(ast)).toBeGreaterThan(0);
      const sentence = astToFrench(ast);
      expect(sentence).not.toMatch(/et de \d+(?:,\d+)? et de /);
      if (hasFractionNode(ast)) {
        sawFraction = true;
      } else {
        sawWithoutFraction = true;
      }
    }

    expect(sawFraction).toBe(true);
    expect(sawWithoutFraction).toBe(true);
  });
});
