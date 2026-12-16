import type { MathToken } from '../../core/mathTokens';
import { type ExprNode, type Operator, type OpNode } from './ast';

export interface ParsedOpNode extends OpNode {
  left: ParsedExprNode;
  right: ParsedExprNode;
  hadParens?: boolean;
}

export type ParsedExprNode = number | ParsedOpNode;

export type ParseResult =
  | { ok: true; ast: ParsedExprNode }
  | { ok: false; error: string };

type RawToken =
  | { kind: 'num'; value: number }
  | { kind: 'op'; value: Operator }
  | { kind: 'lparen' }
  | { kind: 'rparen' }
  | { kind: 'fraction'; num: MathToken[]; den: MathToken[] };

function isDigit(ch: string): boolean {
  return ch >= '0' && ch <= '9';
}

function normalizeChar(ch: string): string {
  if (ch === '.' || ch === ',') return ',';
  if (ch === '*' || ch === 'x' || ch === 'X' || ch === '×') return '×';
  if (ch === '/' || ch === ':' || ch === '÷') return '÷';
  if (ch === '−' || ch === '–' || ch === '-') return '-';
  return ch;
}

function tokenizeInput(input: MathToken[] | string): { ok: true; tokens: RawToken[] } | { ok: false; error: string } {
  const mathTokens: MathToken[] =
    typeof input === 'string'
      ? Array.from(input).map((ch) => ({ type: 'char', value: ch }))
      : input;

  const out: RawToken[] = [];
  let i = 0;

  while (i < mathTokens.length) {
    const tok = mathTokens[i]!;
    if (tok.type === 'fraction') {
      if (tok.num.length === 0 || tok.den.length === 0) {
        return {
          ok: false,
          error: 'Complète bien le haut (numérateur) et le bas (dénominateur) de la fraction.',
        };
      }
      out.push({ kind: 'fraction', num: tok.num, den: tok.den });
      i += 1;
      continue;
    }

    const ch = normalizeChar(tok.value);
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i += 1;
      continue;
    }

    if (isDigit(ch) || ch === ',') {
      let numStr = '';
      let commaCount = 0;
      while (i < mathTokens.length) {
        const cur = mathTokens[i]!;
        if (cur.type !== 'char') break;
        const nch = normalizeChar(cur.value);
        if (isDigit(nch)) {
          numStr += nch;
          i += 1;
        } else if (nch === ',') {
          commaCount += 1;
          if (commaCount > 1) {
            return { ok: false, error: 'Un nombre ne peut pas contenir deux virgules.' };
          }
          numStr += '.';
          i += 1;
        } else {
          break;
        }
      }
      if (numStr === '.' || numStr.startsWith('.') || numStr.endsWith('.')) {
        return { ok: false, error: 'Nombre décimal incomplet autour de la virgule.' };
      }
      const value = Number(numStr);
      if (!Number.isFinite(value)) {
        return { ok: false, error: 'Nombre invalide dans ton expression.' };
      }
      out.push({ kind: 'num', value });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '×' || ch === '÷') {
      out.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(') {
      out.push({ kind: 'lparen' });
      i += 1;
      continue;
    }

    if (ch === ')') {
      out.push({ kind: 'rparen' });
      i += 1;
      continue;
    }

    return { ok: false, error: `Caractère non reconnu : "${tok.value}".` };
  }

  return { ok: true, tokens: out };
}

function parseTokensList(tokens: RawToken[]): ParseResult {
  if (tokens.length === 0) {
    return { ok: false, error: 'Saisis une expression avant de valider.' };
  }

  let pos = 0;

  function peek(): RawToken | undefined {
    return tokens[pos];
  }

  function parseExpression(): ParseResult {
    let leftRes = parseTerm();
    if (!leftRes.ok) return leftRes;
    let left = leftRes.ast;

    while (true) {
      const tok = peek();
      if (tok && tok.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        pos += 1;
        const rightRes = parseTerm();
        if (!rightRes.ok) return rightRes;
        left = { op: tok.value, left, right: rightRes.ast };
      } else {
        break;
      }
    }

    return { ok: true, ast: left };
  }

  function parseTerm(): ParseResult {
    let leftRes = parseFactor();
    if (!leftRes.ok) return leftRes;
    let left = leftRes.ast;

    while (true) {
      const tok = peek();
      if (tok && tok.kind === 'op' && (tok.value === '×' || tok.value === '÷')) {
        pos += 1;
        const rightRes = parseFactor();
        if (!rightRes.ok) return rightRes;
        left = { op: tok.value, left, right: rightRes.ast };
      } else {
        break;
      }
    }

    return { ok: true, ast: left };
  }

  function parseFactor(): ParseResult {
    const tok = peek();
    if (!tok) {
      return { ok: false, error: 'Ton expression semble incomplète à la fin.' };
    }

    if (tok.kind === 'num') {
      pos += 1;
      const next = peek();
      if (next && (next.kind === 'lparen' || next.kind === 'fraction')) {
        return {
          ok: false,
          error: 'N’oublie pas d’écrire le signe × devant une parenthèse ou une fraction.',
        };
      }
      return { ok: true, ast: tok.value };
    }

    if (tok.kind === 'fraction') {
      pos += 1;
      const numParsed = parseMathExpression(tok.num);
      if (!numParsed.ok) {
        return { ok: false, error: `Au numérateur de la fraction : ${numParsed.error}` };
      }
      const denParsed = parseMathExpression(tok.den);
      if (!denParsed.ok) {
        return { ok: false, error: `Au dénominateur de la fraction : ${denParsed.error}` };
      }
      const next = peek();
      if (next && (next.kind === 'lparen' || next.kind === 'num' || next.kind === 'fraction')) {
        return {
          ok: false,
          error: 'Il manque un signe d’opération juste après la fraction.',
        };
      }
      return {
        ok: true,
        ast: {
          op: '÷',
          left: numParsed.ast,
          right: denParsed.ast,
          asFraction: true,
        },
      };
    }

    if (tok.kind === 'lparen') {
      pos += 1;
      if (peek()?.kind === 'rparen') {
        return { ok: false, error: 'Les parenthèses ne peuvent pas être vides.' };
      }
      const inner = parseExpression();
      if (!inner.ok) return inner;
      const closing = peek();
      if (!closing || closing.kind !== 'rparen') {
        return { ok: false, error: 'Il manque une parenthèse fermante ")".' };
      }
      pos += 1;
      const next = peek();
      if (next && (next.kind === 'lparen' || next.kind === 'num' || next.kind === 'fraction')) {
        return {
          ok: false,
          error: 'Il manque un signe d’opération juste après ")".',
        };
      }
      if (typeof inner.ast !== 'number') {
        return { ok: true, ast: { ...inner.ast, hadParens: true } };
      }
      return inner;
    }

    if (tok.kind === 'op') {
      return {
        ok: false,
        error: `Le signe "${tok.value}" ne peut pas être placé ici sans nombre avant.`,
      };
    }

    return {
      ok: false,
      error: 'Parenthèse fermante ")" sans parenthèse ouvrante correspondante.',
    };
  }

  const res = parseExpression();
  if (!res.ok) return res;

  if (pos < tokens.length) {
    const leftover = tokens[pos]!;
    if (leftover.kind === 'rparen') {
      return { ok: false, error: 'Il y a une parenthèse fermante ")" en trop.' };
    }
    return { ok: false, error: 'Ton expression contient une erreur de syntaxe.' };
  }

  return res;
}

export function parseMathExpression(input: MathToken[] | string): ParseResult {
  const tokenized = tokenizeInput(input);
  if (!tokenized.ok) return tokenized;
  return parseTokensList(tokenized.tokens);
}

export function stripParseMetadata(node: ParsedExprNode): ExprNode {
  if (typeof node === 'number') return node;
  return {
    op: node.op,
    left: stripParseMetadata(node.left),
    right: stripParseMetadata(node.right),
    ...(node.asFraction ? { asFraction: true } : {}),
  };
}
