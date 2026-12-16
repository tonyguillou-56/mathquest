import type { ChoiceOption, DecompositionStep, DisplayContent } from '../../core/types';
import { type MathToken, tokensToPlainDisplay } from '../../core/mathTokens';

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function pickRandom<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]!;
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export function generateExerciseId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatNumberFr(n: number): string {
  return Number.isInteger(n) ? String(n) : String(n).replace('.', ',');
}

export function formatPointCoords(x: number, y: number): string {
  return `(${formatNumberFr(x)} ; ${formatNumberFr(y)})`;
}

export function textContent(value: string): DisplayContent {
  return { kind: 'text', value };
}

export function latexContent(value: string): DisplayContent {
  return { kind: 'latex', value };
}

export function textChoice(id: string, value: string, subtitle?: string): ChoiceOption {
  return { id, content: { kind: 'text', value }, subtitle };
}

export function makeDecomposition(
  summary: string,
  lines: string[],
): { summary: string; steps: DecompositionStep[] } {
  return {
    summary,
    steps: lines.map((line, i) => ({
      title: `Étape ${i + 1}`,
      description: line,
    })),
  };
}

export function parseIntInput(answer: unknown): number | null {
  let raw = '';
  if (Array.isArray(answer)) {
    raw = tokensToPlainDisplay(answer as MathToken[]);
  } else if (typeof answer === 'string') {
    raw = answer;
  } else if (typeof answer === 'number') {
    return Number.isInteger(answer) ? answer : null;
  } else {
    return null;
  }
  const normalized = raw.replace(/\s+/g, '').replace('−', '-');
  if (!/^-?\d+$/.test(normalized)) return null;
  return Number(normalized);
}

export interface GridPointAnswer {
  x: number;
  y: number;
}

export function parseGridPoint(answer: unknown): GridPointAnswer | null {
  if (!answer || typeof answer !== 'object') return null;
  const candidate = answer as Record<string, unknown>;
  if (
    typeof candidate.x === 'number' &&
    Number.isFinite(candidate.x) &&
    typeof candidate.y === 'number' &&
    Number.isFinite(candidate.y)
  ) {
    return { x: candidate.x, y: candidate.y };
  }
  return null;
}
