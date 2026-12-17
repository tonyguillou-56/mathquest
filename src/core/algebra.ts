import { type MathToken, tokensToLatex } from './mathTokens';

export type AlgebraFormRequirement = 'any' | 'expanded' | 'factored' | 'power';

export type AlgebraAstNode =
  | { kind: 'number'; value: number }
  | { kind: 'variable'; name: string }
  | { kind: 'unaryMinus'; arg: AlgebraAstNode }
  | { kind: 'binary'; op: '+' | '-' | '*' | '/'; left: AlgebraAstNode; right: AlgebraAstNode }
  | { kind: 'pow'; base: AlgebraAstNode; exponent: number };

type LexToken =
  | { kind: 'number'; value: number }
  | { kind: 'variable'; name: string }
  | { kind: 'op'; value: '+' | '-' | '*' | '/' | '^' }
  | { kind: 'paren'; value: '(' | ')' };

const SAMPLE_POINTS = [-3.7, -1.3, 0, 0.5, 1, 2.3, 4.1, 7.9];

export function tokensToAlgebraString(
  tokens: MathToken[],
): { ok: boolean; value?: string; error?: string } {
  const parts: string[] = [];

  for (const tok of tokens) {
    if (tok.type === 'char') {
      if (tok.value === '×') parts.push('*');
      else if (tok.value === '÷') parts.push('/');
      else if (tok.value === ',') parts.push('.');
      else if (tok.value === '²') parts.push('^2');
      else if (tok.value === '³') parts.push('^3');
      else parts.push(tok.value);
    } else {
      if (tok.num.length === 0 || tok.den.length === 0) {
        return { ok: false, error: 'Une fraction doit être complètement remplie.' };
      }
      const numRes = tokensToAlgebraString(tok.num);
      const denRes = tokensToAlgebraString(tok.den);
      if (!numRes.ok || !denRes.ok) {
        return { ok: false, error: numRes.error ?? denRes.error };
      }
      parts.push(`((${numRes.value!})/(${denRes.value!}))`);
    }
  }

  return { ok: true, value: parts.join('') };
}

function stringToLatexFallback(raw: string): string {
  return raw
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\*/g, '\\times ')
    .replace(/\//g, '\\div ')
    .replace(/²/g, '^{2}')
    .replace(/³/g, '^{3}')
    .replace(/\^([0-9]+)/g, '^{$1}')
    .replace(/\./g, '{,}');
}

function normalizeAlgebraText(raw: string, stripLhsVar?: string): string {
  let s = raw
    .replace(/\u2212|–|—/g, '-')
    .replace(/×/g, '*')
    .replace(/÷|:/g, '/')
    .replace(/,/g, '.')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\s+/g, '')
    .trim();

  if (stripLhsVar) {
    const escaped = stripLhsVar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const eqPrefix = new RegExp(`^${escaped}=(.+)$`, 'i');
    const m = s.match(eqPrefix);
    if (m && m[1]) {
      s = m[1];
    }
  }

  return s;
}

export function extractAlgebraInput(
  userAnswer: unknown,
  stripLhsVar?: string,
): { ok: boolean; expr?: string; userLatex: string; error?: string } {
  if (Array.isArray(userAnswer)) {
    const tokens = userAnswer as MathToken[];
    if (tokens.length === 0) {
      return { ok: false, userLatex: '\\text{(vide)}', error: 'Saisie vide.' };
    }
    const userLatex = tokensToLatex(tokens) || '\\text{(vide)}';
    const conv = tokensToAlgebraString(tokens);
    if (!conv.ok || !conv.value) {
      return { ok: false, userLatex, error: conv.error ?? 'Expression incomplète.' };
    }
    return {
      ok: true,
      expr: normalizeAlgebraText(conv.value, stripLhsVar),
      userLatex,
    };
  }

  if (typeof userAnswer === 'string') {
    const trimmed = userAnswer.trim();
    if (!trimmed) {
      return { ok: false, userLatex: '\\text{(vide)}', error: 'Saisie vide.' };
    }
    const normalized = normalizeAlgebraText(trimmed, stripLhsVar);
    return {
      ok: true,
      expr: normalized,
      userLatex: stringToLatexFallback(trimmed),
    };
  }

  return { ok: false, userLatex: '\\text{(vide)}', error: 'Format de réponse invalide.' };
}

function tokenizeAlgebra(input: string): { ok: boolean; tokens: LexToken[]; error?: string } {
  const tokens: LexToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i]!;
    if (ch === ' ' || ch === '\t' || ch === '\n') {
      i += 1;
      continue;
    }

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let end = i;
      let dotCount = 0;
      while (end < input.length) {
        const c = input[end]!;
        if (c >= '0' && c <= '9') {
          end += 1;
        } else if (c === '.') {
          dotCount += 1;
          if (dotCount > 1) {
            return { ok: false, tokens: [], error: 'Un nombre ne peut contenir qu’une seule virgule.' };
          }
          end += 1;
        } else {
          break;
        }
      }
      const slice = input.slice(i, end);
      if (slice === '.') {
        return { ok: false, tokens: [], error: 'Virgule isolée invalide.' };
      }
      const num = Number(slice);
      if (!Number.isFinite(num)) {
        return { ok: false, tokens: [], error: `Nombre invalide : « ${slice} ».` };
      }
      tokens.push({ kind: 'number', value: num });
      i = end;
      continue;
    }

    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z')) {
      tokens.push({ kind: 'variable', name: ch.toLowerCase() });
      i += 1;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ kind: 'op', value: ch });
      i += 1;
      continue;
    }

    if (ch === '(' || ch === ')') {
      tokens.push({ kind: 'paren', value: ch });
      i += 1;
      continue;
    }

    return { ok: false, tokens: [], error: `Caractère non reconnu : « ${ch} ».` };
  }

  return { ok: true, tokens };
}

function needsImplicitMul(prev: LexToken | undefined, next: LexToken | undefined): boolean {
  if (!prev || !next) return false;
  const prevEndsValue =
    prev.kind === 'number' ||
    prev.kind === 'variable' ||
    (prev.kind === 'paren' && prev.value === ')');
  const nextStartsValue =
    next.kind === 'number' ||
    next.kind === 'variable' ||
    (next.kind === 'paren' && next.value === '(');
  return prevEndsValue && nextStartsValue;
}

export function collectVariables(node: AlgebraAstNode, out: Set<string> = new Set()): Set<string> {
  switch (node.kind) {
    case 'number':
      return out;
    case 'variable':
      out.add(node.name);
      return out;
    case 'unaryMinus':
      return collectVariables(node.arg, out);
    case 'binary':
      collectVariables(node.left, out);
      collectVariables(node.right, out);
      return out;
    case 'pow':
      return collectVariables(node.base, out);
  }
}

export function parseAlgebraExpression(
  rawInput: string,
  allowedVariables?: string[],
): { ok: boolean; ast?: AlgebraAstNode; variables?: string[]; error?: string } {
  const normalized = normalizeAlgebraText(rawInput);
  if (!normalized) {
    return { ok: false, error: 'Saisie vide.' };
  }

  const lexed = tokenizeAlgebra(normalized);
  if (!lexed.ok) {
    return { ok: false, error: lexed.error };
  }

  const tokens = lexed.tokens;
  let pos = 0;

  const peek = (offset = 0): LexToken | undefined => tokens[pos + offset];

  function parseExpr(): AlgebraAstNode {
    let left = parseTerm();
    while (true) {
      const tok = peek();
      if (tok && tok.kind === 'op' && (tok.value === '+' || tok.value === '-')) {
        pos += 1;
        const right = parseTerm();
        left = { kind: 'binary', op: tok.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseTerm(): AlgebraAstNode {
    let left = parseUnary();
    while (true) {
      const tok = peek();
      if (tok && tok.kind === 'op' && (tok.value === '*' || tok.value === '/')) {
        pos += 1;
        const right = parseUnary();
        left = { kind: 'binary', op: tok.value, left, right };
      } else if (pos > 0 && needsImplicitMul(tokens[pos - 1], tok)) {
        const right = parseUnary();
        left = { kind: 'binary', op: '*', left, right };
      } else {
        break;
      }
    }
    return left;
  }

  function parseUnary(): AlgebraAstNode {
    const tok = peek();
    if (tok && tok.kind === 'op' && tok.value === '+') {
      pos += 1;
      return parseUnary();
    }
    if (tok && tok.kind === 'op' && tok.value === '-') {
      pos += 1;
      const arg = parseUnary();
      return { kind: 'unaryMinus', arg };
    }
    return parsePower();
  }

  function parsePower(): AlgebraAstNode {
    let base = parsePrimary();
    while (true) {
      const tok = peek();
      if (tok && tok.kind === 'op' && tok.value === '^') {
        pos += 1;
        const expTok = peek();
        if (!expTok || expTok.kind !== 'number' || !Number.isInteger(expTok.value) || expTok.value < 1) {
          throw new Error('L’exposant après une puissance doit être un entier positif (ex. : ² ou ³).');
        }
        pos += 1;
        base = { kind: 'pow', base, exponent: expTok.value };
      } else {
        break;
      }
    }
    return base;
  }

  function parsePrimary(): AlgebraAstNode {
    const tok = peek();
    if (!tok) {
      throw new Error('Expression incomplète en fin de saisie.');
    }
    if (tok.kind === 'number') {
      pos += 1;
      return { kind: 'number', value: tok.value };
    }
    if (tok.kind === 'variable') {
      pos += 1;
      return { kind: 'variable', name: tok.name };
    }
    if (tok.kind === 'paren' && tok.value === '(') {
      pos += 1;
      const inner = parseExpr();
      const close = peek();
      if (!close || close.kind !== 'paren' || close.value !== ')') {
        throw new Error('Une parenthèse fermante « ) » manque.');
      }
      pos += 1;
      return inner;
    }
    if (tok.kind === 'op' && tok.value === '^') {
      throw new Error('Un exposant (² ou ³) doit suivre un nombre, une lettre ou une parenthèse.');
    }
    throw new Error('Syntaxe d’expression incorrecte.');
  }

  try {
    const ast = parseExpr();
    if (pos < tokens.length) {
      const stray = tokens[pos];
      if (stray?.kind === 'paren' && stray.value === ')') {
        return { ok: false, error: 'Parenthèse fermante « ) » en trop.' };
      }
      return { ok: false, error: 'Expression mal formée.' };
    }

    const vars = Array.from(collectVariables(ast));
    if (allowedVariables) {
      const allowedLower = allowedVariables.map((v) => v.toLowerCase());
      const unexpected = vars.find((v) => !allowedLower.includes(v));
      if (unexpected) {
        if (allowedLower.length === 0) {
          return {
            ok: false,
            error: `Aucune lettre n’est attendue ici (tu as utilisé « ${unexpected} »).`,
          };
        }
        return {
          ok: false,
          error: `Utilise la variable « ${allowedLower.join(' ou ')} » demandée dans l’énoncé (et non « ${unexpected} »).`,
        };
      }
    }

    return { ok: true, ast, variables: vars };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Expression invalide.',
    };
  }
}

export function evaluateAlgebraAst(
  node: AlgebraAstNode,
  env: Record<string, number>,
): number {
  switch (node.kind) {
    case 'number':
      return node.value;
    case 'variable': {
      const v = env[node.name];
      if (v === undefined) {
        throw new Error(`Variable manquante : ${node.name}`);
      }
      return v;
    }
    case 'unaryMinus':
      return -evaluateAlgebraAst(node.arg, env);
    case 'pow':
      return Math.pow(evaluateAlgebraAst(node.base, env), node.exponent);
    case 'binary': {
      const l = evaluateAlgebraAst(node.left, env);
      const r = evaluateAlgebraAst(node.right, env);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          if (Math.abs(r) < 1e-12) return Number.NaN;
          return l / r;
      }
    }
  }
}

export function areAlgebraExpressionsEquivalent(
  a: AlgebraAstNode,
  b: AlgebraAstNode,
): boolean {
  const vars = Array.from(new Set([...collectVariables(a), ...collectVariables(b)]));

  for (let idx = 0; idx < SAMPLE_POINTS.length; idx += 1) {
    const env: Record<string, number> = {};
    vars.forEach((v, vIdx) => {
      env[v] = SAMPLE_POINTS[(idx + vIdx * 3) % SAMPLE_POINTS.length]!;
    });

    const valA = evaluateAlgebraAst(a, env);
    const valB = evaluateAlgebraAst(b, env);
    if (!Number.isFinite(valA) || !Number.isFinite(valB)) continue;
    if (Math.abs(valA - valB) > 1e-6) {
      return false;
    }
  }

  return true;
}

function astContainsAddOrSub(node: AlgebraAstNode): boolean {
  switch (node.kind) {
    case 'number':
    case 'variable':
      return false;
    case 'unaryMinus':
      return astContainsAddOrSub(node.arg);
    case 'pow':
      return astContainsAddOrSub(node.base);
    case 'binary':
      return (
        node.op === '+' ||
        node.op === '-' ||
        astContainsAddOrSub(node.left) ||
        astContainsAddOrSub(node.right)
      );
  }
}

function astIsPureConstant(node: AlgebraAstNode): boolean {
  return collectVariables(node).size === 0;
}

function flattenAdditiveTerms(node: AlgebraAstNode, sign = 1): Array<{ sign: number; node: AlgebraAstNode }> {
  if (node.kind === 'binary' && node.op === '+') {
    return [
      ...flattenAdditiveTerms(node.left, sign),
      ...flattenAdditiveTerms(node.right, sign),
    ];
  }
  if (node.kind === 'binary' && node.op === '-') {
    return [
      ...flattenAdditiveTerms(node.left, sign),
      ...flattenAdditiveTerms(node.right, -sign),
    ];
  }
  if (node.kind === 'unaryMinus') {
    return flattenAdditiveTerms(node.arg, -sign);
  }
  return [{ sign, node }];
}

function extractMonomialSignature(node: AlgebraAstNode): { ok: boolean; signature: string } {
  const degrees: Record<string, number> = {};

  function walk(n: AlgebraAstNode): boolean {
    switch (n.kind) {
      case 'number':
        return true;
      case 'variable':
        degrees[n.name] = (degrees[n.name] ?? 0) + 1;
        return true;
      case 'unaryMinus':
        return walk(n.arg);
      case 'pow': {
        if (n.base.kind === 'variable') {
          degrees[n.base.name] = (degrees[n.base.name] ?? 0) + n.exponent;
          return true;
        }
        if (astIsPureConstant(n.base)) {
          return true;
        }
        return false;
      }
      case 'binary':
        if (n.op === '*') {
          return walk(n.left) && walk(n.right);
        }
        if (n.op === '/' && astIsPureConstant(n.right)) {
          return walk(n.left);
        }
        return false;
    }
  }

  const ok = walk(node);
  if (!ok) return { ok: false, signature: '' };
  const sig = Object.entries(degrees)
    .filter(([, deg]) => deg > 0)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([v, deg]) => `${v}^${deg}`)
    .join('*');
  return { ok: true, signature: sig || 'const' };
}

export type ExpandedFormIssue = 'unexpanded' | 'uncomputed-constant' | 'uncombined';

export function checkExpandedForm(ast: AlgebraAstNode): {
  valid: boolean;
  issue?: ExpandedFormIssue;
} {
  const terms = flattenAdditiveTerms(ast);
  const seenSignatures = new Set<string>();

  for (const term of terms) {
    if (astContainsAddOrSub(term.node)) {
      return { valid: false, issue: 'unexpanded' };
    }
    if (astIsPureConstant(term.node) && term.node.kind !== 'number') {
      return { valid: false, issue: 'uncomputed-constant' };
    }
    const sig = extractMonomialSignature(term.node);
    if (!sig.ok) {
      return { valid: false, issue: 'unexpanded' };
    }
    if (seenSignatures.has(sig.signature)) {
      return { valid: false, issue: 'uncombined' };
    }
    seenSignatures.add(sig.signature);
  }

  return { valid: true };
}

function collectMultiplicativeFactors(node: AlgebraAstNode): AlgebraAstNode[] {
  if (node.kind === 'binary' && node.op === '*') {
    return [
      ...collectMultiplicativeFactors(node.left),
      ...collectMultiplicativeFactors(node.right),
    ];
  }
  return [node];
}

export type FactoredFormIssue = 'not-factored' | 'partial-factor';

export function checkFactoredForm(
  ast: AlgebraAstNode,
  expectedFactor?: number,
): { valid: boolean; issue?: FactoredFormIssue } {
  if (ast.kind !== 'binary' || ast.op !== '*') {
    return { valid: false, issue: 'not-factored' };
  }

  const factors = collectMultiplicativeFactors(ast);
  const hasAdditiveFactor = factors.some((f) => astContainsAddOrSub(f));
  const hasNonTrivialOuter = factors.some(
    (f) => !astContainsAddOrSub(f) && (collectVariables(f).size > 0 || (f.kind === 'number' && Math.abs(f.value) > 1)),
  );

  if (!hasAdditiveFactor || !hasNonTrivialOuter) {
    return { valid: false, issue: 'not-factored' };
  }

  if (expectedFactor !== undefined) {
    let numericFactorProduct = 1;
    for (const f of factors) {
      if (!astContainsAddOrSub(f) && astIsPureConstant(f)) {
        const val = evaluateAlgebraAst(f, {});
        if (Number.isFinite(val)) {
          numericFactorProduct *= Math.abs(val);
        }
      }
    }
    if (numericFactorProduct + 1e-6 < expectedFactor) {
      return { valid: false, issue: 'partial-factor' };
    }
  }

  return { valid: true };
}

export function checkPowerForm(ast: AlgebraAstNode): boolean {
  return ast.kind === 'pow' && ast.exponent >= 2 && ast.base.kind === 'number';
}

export interface ValidateAlgebraOptions {
  userAnswer: unknown;
  expectedExpr: string;
  expectedLatex?: string;
  allowedVariables?: string[];
  requiredForm?: AlgebraFormRequirement;
  expectedFactor?: number;
  stripLhsVar?: string;
}

export interface ValidateAlgebraOutcome {
  ok: boolean;
  isCorrect: boolean;
  userLatex: string;
  expectedLatex: string;
  parseError?: string;
  formIssue?: ExpandedFormIssue | FactoredFormIssue | 'not-power';
  hint?: string;
}

export function validateAlgebraAnswer(options: ValidateAlgebraOptions): ValidateAlgebraOutcome {
  const expectedLatex = options.expectedLatex ?? stringToLatexFallback(options.expectedExpr);
  const extracted = extractAlgebraInput(options.userAnswer, options.stripLhsVar);

  if (!extracted.ok || !extracted.expr) {
    return {
      ok: false,
      isCorrect: false,
      userLatex: extracted.userLatex,
      expectedLatex,
      parseError: extracted.error ?? 'Expression invalide.',
    };
  }

  const parsedUser = parseAlgebraExpression(extracted.expr, options.allowedVariables);
  if (!parsedUser.ok || !parsedUser.ast) {
    return {
      ok: false,
      isCorrect: false,
      userLatex: extracted.userLatex,
      expectedLatex,
      parseError: parsedUser.error ?? 'Expression invalide.',
    };
  }

  const parsedExpected = parseAlgebraExpression(options.expectedExpr);
  if (!parsedExpected.ok || !parsedExpected.ast) {
    return {
      ok: false,
      isCorrect: false,
      userLatex: extracted.userLatex,
      expectedLatex,
      parseError: 'Erreur interne sur la réponse attendue.',
    };
  }

  const equivalent = areAlgebraExpressionsEquivalent(parsedUser.ast, parsedExpected.ast);
  if (!equivalent) {
    return {
      ok: true,
      isCorrect: false,
      userLatex: extracted.userLatex,
      expectedLatex,
    };
  }

  const req = options.requiredForm ?? 'any';
  if (req === 'expanded') {
    const check = checkExpandedForm(parsedUser.ast);
    if (!check.valid) {
      const hint =
        check.issue === 'unexpanded'
          ? 'Ton expression est équivalente, mais il faut développer en supprimant les parenthèses.'
          : check.issue === 'uncomputed-constant'
            ? 'Calcule jusqu’au bout les multiplications numériques (par exemple 3 × 5 = 15).'
            : 'Regroupe les termes de même nature ensemble (les termes en x ensemble, et les nombres ensemble).';
      return {
        ok: true,
        isCorrect: false,
        userLatex: extracted.userLatex,
        expectedLatex,
        formIssue: check.issue,
        hint,
      };
    }
  } else if (req === 'factored') {
    const check = checkFactoredForm(parsedUser.ast, options.expectedFactor);
    if (!check.valid) {
      const hint =
        check.issue === 'partial-factor'
          ? `Ton expression est équivalente, mais tu peux mettre un plus grand facteur commun devant la parenthèse (${options.expectedFactor}).`
          : 'Ton expression est équivalente, mais on attend une forme factorisée k(a ± b).';
      return {
        ok: true,
        isCorrect: false,
        userLatex: extracted.userLatex,
        expectedLatex,
        formIssue: check.issue,
        hint,
      };
    }
  } else if (req === 'power') {
    if (!checkPowerForm(parsedUser.ast)) {
      return {
        ok: true,
        isCorrect: false,
        userLatex: extracted.userLatex,
        expectedLatex,
        formIssue: 'not-power',
        hint: 'Écris ce nombre sous forme de puissance avec la touche ² ou ³ (ex. : 5² ou 10³).',
      };
    }
  }

  return {
    ok: true,
    isCorrect: true,
    userLatex: extracted.userLatex,
    expectedLatex,
  };
}
