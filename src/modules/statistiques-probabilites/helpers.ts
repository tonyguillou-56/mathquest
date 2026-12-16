import { type MathToken, tokensToPlainDisplay } from '../../core/mathTokens';

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)]!;
}

export function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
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

export function formatFr(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  return String(rounded).replace('.', ',');
}

export function formatLtx(value: number): string {
  return formatFr(value).replace(',', '{,}');
}

export function parseNumInput(userAnswer: unknown): {
  ok: boolean;
  value?: number;
  displayText: string;
  error?: string;
} {
  let raw = '';
  if (typeof userAnswer === 'string') {
    raw = userAnswer.trim();
  } else if (Array.isArray(userAnswer)) {
    raw = tokensToPlainDisplay(userAnswer as MathToken[]).trim();
  }

  if (!raw) {
    return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
  }

  const normalized = raw.replace(/\s+/g, '').replace(/,/g, '.');
  if (!/^-?\d+(?:\.\d+)?$/.test(normalized)) {
    return { ok: false, displayText: raw, error: 'Saisis uniquement le nombre attendu.' };
  }

  const value = Number(normalized);
  if (!Number.isFinite(value)) {
    return { ok: false, displayText: raw, error: 'Nombre invalide.' };
  }

  return {
    ok: true,
    value: Math.round(value * 1e9) / 1e9,
    displayText: formatFr(value),
  };
}

export function parseFractionInput(userAnswer: unknown): {
  ok: boolean;
  num?: number;
  den?: number;
  displayText: string;
  displayLatex?: string;
  error?: string;
} {
  if (Array.isArray(userAnswer)) {
    const tokens = userAnswer as MathToken[];
    if (tokens.length === 0) {
      return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
    }
    if (tokens.length === 1 && tokens[0]?.type === 'fraction') {
      const nStr = tokensToPlainDisplay(tokens[0].num).trim();
      const dStr = tokensToPlainDisplay(tokens[0].den).trim();
      if (!nStr || nStr.includes('?') || !dStr || dStr.includes('?')) {
        return {
          ok: false,
          displayText: tokensToPlainDisplay(tokens),
          error: 'Complète bien le numérateur et le dénominateur.',
        };
      }
      if (!/^\d+$/.test(nStr) || !/^\d+$/.test(dStr)) {
        return {
          ok: false,
          displayText: `${nStr}/${dStr}`,
          error: 'Utilise uniquement des nombres entiers dans la fraction.',
        };
      }
      const num = Number(nStr);
      const den = Number(dStr);
      if (den === 0) {
        return { ok: false, displayText: `${num}/0`, error: 'Le dénominateur ne peut pas être 0.' };
      }
      return {
        ok: true,
        num,
        den,
        displayText: `${num}/${den}`,
        displayLatex: `\\frac{${num}}{${den}}`,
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

function parseFractionString(raw: string): {
  ok: boolean;
  num?: number;
  den?: number;
  displayText: string;
  displayLatex?: string;
  error?: string;
} {
  const cleaned = raw.replace(/\s+/g, '');
  if (!cleaned) {
    return { ok: false, displayText: 'Aucune réponse', error: 'Tu n’as rien saisi.' };
  }
  const m = cleaned.match(/^\(?(\d+)\)?(?:\/|÷|:)\(?(\d+)\)?$/);
  if (m) {
    const num = Number(m[1]);
    const den = Number(m[2]);
    if (den === 0) {
      return { ok: false, displayText: `${num}/0`, error: 'Le dénominateur ne peut pas être 0.' };
    }
    return {
      ok: true,
      num,
      den,
      displayText: `${num}/${den}`,
      displayLatex: `\\frac{${num}}{${den}}`,
    };
  }
  if (/^\d+$/.test(cleaned)) {
    const n = Number(cleaned);
    return { ok: true, num: n, den: 1, displayText: cleaned, displayLatex: cleaned };
  }
  return {
    ok: false,
    displayText: raw.trim(),
    error: 'Utilise le bouton fraction pour écrire la probabilité (ex. 2/5).',
  };
}
