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
  if (!/^\d+$/.test(normalized)) return null;
  return Number(normalized);
}

/**
 * Construit un secteur circulaire SVG depuis startDeg jusqu'à endDeg
 * (en degrés trigonométriques standards : 0° vers la droite, 90° vers le haut).
 */
export function sectorPath(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const x1 = cx + r * Math.cos(toRad(startDeg));
  const y1 = cy - r * Math.sin(toRad(startDeg));
  const x2 = cx + r * Math.cos(toRad(endDeg));
  const y2 = cy - r * Math.sin(toRad(endDeg));
  const diff = ((endDeg - startDeg) % 360 + 360) % 360;
  const largeArc = diff > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${largeArc} 0 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`;
}

export function polarPoint(
  cx: number,
  cy: number,
  r: number,
  deg: number,
): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(1)),
    y: Number((cy - r * Math.sin(rad)).toFixed(1)),
  };
}
