import { describe, expect, it } from 'vitest';
import { astToLatex, type OpNode } from '../ast';
import { astToBricks, astToFrench, generateWordBricks } from '../french';

describe('vocab-operations french grammar & bricks', () => {
  it('formule correctement une opération simple avec décimal (12 - 4,5)', () => {
    const ast: OpNode = { op: '-', left: 12, right: 4.5 };
    expect(astToFrench(ast)).toBe('La différence de 12 et de 4,5');
    expect(astToBricks(ast)).toEqual(['La différence', 'de 12', 'et de 4,5']);
  });

  it('formule correctement (31 - 4,6) ÷ 4', () => {
    const ast: OpNode = {
      op: '÷',
      left: { op: '-', left: 31, right: 4.6 },
      right: 4,
    };
    expect(astToFrench(ast)).toBe('Le quotient de la différence de 31 et de 4,6 par 4');
    expect(astToBricks(ast)).toEqual([
      'Le quotient',
      'de la différence',
      'de 31',
      'et de 4,6',
      'par 4',
    ]);
  });

  it('gère les contractions naturelles pour 15 + 4 × 3', () => {
    const ast: OpNode = {
      op: '+',
      left: 15,
      right: { op: '×', left: 4, right: 3 },
    };
    expect(astToFrench(ast)).toBe('La somme de 15 et du produit de 4 par 3');
    expect(astToLatex(ast)).toBe('15 + 4 \\times 3');
  });

  it('formule correctement la fraction (18 + 6) / (8 - 2)', () => {
    const ast: OpNode = {
      op: '÷',
      asFraction: true,
      left: { op: '+', left: 18, right: 6 },
      right: { op: '-', left: 8, right: 2 },
    };
    expect(astToLatex(ast)).toBe('\\frac{18 + 6}{8 - 2}');
    expect(astToFrench(ast)).toBe(
      'Le quotient de la somme de 18 et de 6 par la différence de 8 et de 2',
    );
  });

  it('génère des briques contenant toutes les vraies briques plus 2 ou 3 leurres uniques', () => {
    const ast: OpNode = {
      op: '÷',
      left: { op: '-', left: 31, right: 4.6 },
      right: 4,
    };
    const real = astToBricks(ast);
    const bricks = generateWordBricks(ast, 2);
    expect(bricks.length).toBe(real.length + 3);
    const texts = bricks.map((b) => b.text);
    for (const r of real) {
      expect(texts).toContain(r);
    }
    expect(new Set(texts).size).toBe(texts.length);
  });
});
