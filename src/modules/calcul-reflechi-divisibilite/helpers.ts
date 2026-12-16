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

export function formatFr(value: number, maxDecimals = 4): string {
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(value * factor) / factor;
  return String(rounded).replace('.', ',');
}

export function formatLtx(value: number, maxDecimals = 4): string {
  return formatFr(value, maxDecimals).replace(',', '{,}');
}

export function parseNumericInput(userAnswer: unknown): {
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
    return {
      ok: false,
      displayText: raw,
      error: 'Saisis uniquement un nombre (ex. 24 ou 7,5).',
    };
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
