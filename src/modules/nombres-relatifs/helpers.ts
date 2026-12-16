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

export function formatRelFr(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const clean = Object.is(rounded, -0) ? 0 : rounded;
  return String(clean).replace('.', ',');
}

export function formatRelLtx(value: number): string {
  return formatRelFr(value).replace(',', '{,}');
}

export function formatSignedParenLtx(value: number): string {
  if (value > 0) return `(+${formatRelLtx(value)})`;
  if (value < 0) return `(${formatRelLtx(value)})`;
  return '0';
}

export function parseRelNumeric(userAnswer: unknown): {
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

  const normalized = raw.replace(/\s+/g, '').replace(/−/g, '-').replace(/,/g, '.');
  if (!/^[+-]?\d+(?:\.\d+)?$/.test(normalized)) {
    return {
      ok: false,
      displayText: raw,
      error: 'Saisis un nombre relatif valide (ex. -4 ou 2,5).',
    };
  }

  const val = Number(normalized);
  if (!Number.isFinite(val)) {
    return { ok: false, displayText: raw, error: 'Nombre invalide.' };
  }

  const clean = Object.is(val, -0) ? 0 : Math.round(val * 1e9) / 1e9;
  return {
    ok: true,
    value: clean,
    displayText: formatRelFr(clean),
  };
}
