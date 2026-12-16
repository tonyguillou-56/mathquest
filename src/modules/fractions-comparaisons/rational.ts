import { type MathToken, tokensToPlainDisplay } from '../../core/mathTokens';

export interface Fraction {
  num: number;
  den: number;
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x === 0 ? 1 : x;
}

export function lcm(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return Math.abs((a * b) / gcd(a, b));
}

export function simplify(f: Fraction): Fraction {
  if (f.den === 0) {
    throw new Error('Denominator cannot be zero');
  }
  const sign = f.den < 0 ? -1 : 1;
  const num = f.num * sign;
  const den = Math.abs(f.den);
  if (num === 0) return { num: 0, den: 1 };
  const d = gcd(num, den);
  return { num: num / d, den: den / d };
}

export function isIrreducible(f: Fraction): boolean {
  return f.den > 0 && gcd(f.num, f.den) === 1;
}

export function areEqual(a: Fraction, b: Fraction): boolean {
  return a.num * b.den === b.num * a.den;
}

export function compareFractions(a: Fraction, b: Fraction): '<' | '=' | '>' {
  const left = a.num * b.den;
  const right = b.num * a.den;
  if (left < right) return '<';
  if (left > right) return '>';
  return '=';
}

export function addFractions(a: Fraction, b: Fraction): Fraction {
  return simplify({
    num: a.num * b.den + b.num * a.den,
    den: a.den * b.den,
  });
}

export function subFractions(a: Fraction, b: Fraction): Fraction {
  return simplify({
    num: a.num * b.den - b.num * a.den,
    den: a.den * b.den,
  });
}

export function fractionToRawLatex(f: Fraction): string {
  return `\\frac{${f.num}}{${f.den}}`;
}

export function fractionToLatex(f: Fraction): string {
  if (f.den === 1) return `${f.num}`;
  return `\\frac{${f.num}}{${f.den}}`;
}

export interface ParsedFractionResult {
  ok: boolean;
  fraction?: Fraction;
  wasFractionNotation?: boolean;
  displayLatex?: string;
  displayText: string;
  error?: string;
}

export function parseUserFraction(userAnswer: unknown): ParsedFractionResult {
  if (Array.isArray(userAnswer)) {
    const tokens = userAnswer as MathToken[];
    if (tokens.length === 0) {
      return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
    }

    if (tokens.length === 1 && tokens[0]?.type === 'fraction') {
      const fracTok = tokens[0];
      const numStr = tokensToPlainDisplay(fracTok.num).trim();
      const denStr = tokensToPlainDisplay(fracTok.den).trim();

      if (!numStr || numStr.includes('?') || !denStr || denStr.includes('?')) {
        return {
          ok: false,
          displayText: tokensToPlainDisplay(tokens),
          error: 'Complète bien le numérateur et le dénominateur de la fraction.',
        };
      }

      if (!/^\d+$/.test(numStr) || !/^\d+$/.test(denStr)) {
        return {
          ok: false,
          displayText: `${numStr}/${denStr}`,
          error: 'Utilise uniquement des nombres entiers au numérateur et au dénominateur.',
        };
      }

      const num = Number(numStr);
      const den = Number(denStr);
      if (den === 0) {
        return {
          ok: false,
          displayText: `${num}/0`,
          error: 'Le dénominateur d’une fraction ne peut jamais être égal à 0.',
        };
      }

      return {
        ok: true,
        fraction: { num, den },
        wasFractionNotation: true,
        displayLatex: `\\frac{${num}}{${den}}`,
        displayText: `${num}/${den}`,
      };
    }

    const plain = tokensToPlainDisplay(tokens).trim();
    return parseFractionString(plain);
  }

  if (typeof userAnswer === 'string') {
    return parseFractionString(userAnswer);
  }

  return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
}

function parseFractionString(rawInput: string): ParsedFractionResult {
  const cleaned = rawInput.replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
  }

  if (/[.,]/.test(cleaned)) {
    return {
      ok: false,
      displayText: rawInput.trim(),
      error: 'On attend une fraction ou un entier, pas un nombre décimal.',
    };
  }

  if (/^\d+$/.test(cleaned)) {
    const num = Number(cleaned);
    return {
      ok: true,
      fraction: { num, den: 1 },
      wasFractionNotation: false,
      displayLatex: `${num}`,
      displayText: `${num}`,
    };
  }

  const match = cleaned.match(/^\(?(\d+)\)?(?:\/|÷|:)\(?(\d+)\)?$/);
  if (match) {
    const num = Number(match[1]);
    const den = Number(match[2]);
    if (den === 0) {
      return {
        ok: false,
        displayText: `${num}/0`,
        error: 'Le dénominateur d’une fraction ne peut jamais être égal à 0.',
      };
    }
    return {
      ok: true,
      fraction: { num, den },
      wasFractionNotation: true,
      displayLatex: `\\frac{${num}}{${den}}`,
      displayText: `${num}/${den}`,
    };
  }

  return {
    ok: false,
    displayText: rawInput.trim(),
    error: 'Saisis une fraction (bouton fraction) ou un nombre entier.',
  };
}

export function parseUserInteger(userAnswer: unknown): {
  ok: boolean;
  value?: number;
  displayText: string;
  error?: string;
} {
  let raw = '';
  if (typeof userAnswer === 'string') {
    raw = userAnswer.trim();
  } else if (Array.isArray(userAnswer)) {
    const tokens = userAnswer as MathToken[];
    if (tokens.some((t) => t.type === 'fraction')) {
      return {
        ok: false,
        displayText: tokensToPlainDisplay(tokens),
        error: 'On attend ici un nombre entier, pas une fraction.',
      };
    }
    raw = tokensToPlainDisplay(tokens).trim();
  }

  const cleaned = raw.replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
  }

  if (!/^\d+$/.test(cleaned)) {
    return {
      ok: false,
      displayText: raw,
      error: 'Saisis uniquement un nombre entier.',
    };
  }

  return {
    ok: true,
    value: Number(cleaned),
    displayText: cleaned,
  };
}
