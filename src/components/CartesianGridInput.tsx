import { useEffect } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check } from 'lucide-react';
import type { CartesianGridInputConfig } from '../core/types';

interface CartesianGridInputProps {
  config: CartesianGridInputConfig;
  value: { x: number; y: number } | null;
  onChange: (pt: { x: number; y: number }) => void;
  onSubmit: () => void;
  onTapSound?: () => void;
  disabled?: boolean;
}

export function CartesianGridInput({
  config,
  value,
  onChange,
  onSubmit,
  onTapSound,
  disabled = false,
}: CartesianGridInputProps) {
  const { xMin, xMax, yMin, yMax, pointLabel = 'M' } = config;
  const xSpan = Math.max(1, xMax - xMin);
  const ySpan = Math.max(1, yMax - yMin);

  const selectPoint = (x: number, y: number) => {
    if (disabled) return;
    const cx = Math.max(xMin, Math.min(xMax, x));
    const cy = Math.max(yMin, Math.min(yMax, y));
    onTapSound?.();
    onChange({ x: cx, y: cy });
  };

  const nudge = (dx: number, dy: number) => {
    if (disabled) return;
    const base = value ?? {
      x: xMin <= 0 && xMax >= 0 ? 0 : xMin,
      y: yMin <= 0 && yMax >= 0 ? 0 : yMin,
    };
    selectPoint(base.x + dx, base.y + dy);
  };

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        nudge(-1, 0);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        nudge(1, 0);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        nudge(0, 1);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        nudge(0, -1);
      } else if (e.key === 'Enter' && value !== null) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const width = 440;
  const height = 300;
  const padL = 38;
  const padR = 26;
  const padT = 24;
  const padB = 34;
  const plotW = width - padL - padR;
  const plotH = height - padT - padB;

  const toX = (x: number) => padL + ((x - xMin) / xSpan) * plotW;
  const toY = (y: number) => padT + ((yMax - y) / ySpan) * plotH;

  const xAxisY = yMin <= 0 && yMax >= 0 ? toY(0) : toY(yMin);
  const yAxisX = xMin <= 0 && xMax >= 0 ? toX(0) : toX(xMin);

  const xs = Array.from({ length: xSpan + 1 }, (_, i) => xMin + i);
  const ys = Array.from({ length: ySpan + 1 }, (_, i) => yMin + i);

  return (
    <div className="space-y-4">
      <div
        tabIndex={0}
        className="overflow-x-auto rounded-2xl border-2 border-[var(--mq-accent-soft)] bg-white p-3 shadow-inner dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
            Touche une intersection du quadrillage pour placer le point {pointLabel}
          </span>
          <span
            role="status"
            aria-live="polite"
            className="mq-accent-pill rounded-full px-2.5 py-0.5 text-xs font-extrabold tabular-nums"
          >
            {value ? `Point ${pointLabel} : (${value.x} ; ${value.y})` : `Point ${pointLabel} : non placé`}
          </span>
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto w-full max-w-lg select-none"
          role="img"
          aria-label={`Repère orthogonal pour placer ${pointLabel}`}
        >
          {/* Lignes verticales & horizontales */}
          {xs.map((x) => (
            <line
              key={`vx-${x}`}
              x1={toX(x)}
              y1={padT}
              x2={toX(x)}
              y2={padT + plotH}
              stroke="currentColor"
              strokeWidth={x === 0 ? 2 : 1}
              className={
                x === 0
                  ? 'text-slate-600 dark:text-slate-300'
                  : 'text-slate-200 dark:text-slate-800'
              }
            />
          ))}
          {ys.map((y) => (
            <line
              key={`hy-${y}`}
              x1={padL}
              y1={toY(y)}
              x2={padL + plotW}
              y2={toY(y)}
              stroke="currentColor"
              strokeWidth={y === 0 ? 2 : 1}
              className={
                y === 0
                  ? 'text-slate-600 dark:text-slate-300'
                  : 'text-slate-200 dark:text-slate-800'
              }
            />
          ))}

          {/* Étiquettes des axes */}
          {xs.map((x) => (
            <text
              key={`xl-${x}`}
              x={toX(x)}
              y={xAxisY + 16}
              textAnchor="middle"
              className="fill-slate-600 text-[11px] font-bold dark:fill-slate-300"
            >
              {x}
            </text>
          ))}
          {ys
            .filter((y) => y !== 0 || xMin > 0)
            .map((y) => (
              <text
                key={`yl-${y}`}
                x={yAxisX - 8}
                y={toY(y) + 4}
                textAnchor="end"
                className="fill-slate-600 text-[11px] font-bold dark:fill-slate-300"
              >
                {y}
              </text>
            ))}

          {/* Zones de clic sur chaque intersection entière */}
          {xs.map((x) =>
            ys.map((y) => {
              const cx = toX(x);
              const cy = toY(y);
              const isSelected = value !== null && value.x === x && value.y === y;
              return (
                <g
                  key={`pt-${x}-${y}`}
                  onClick={() => selectPoint(x, y)}
                  className="cursor-pointer"
                >
                  <circle cx={cx} cy={cy} r="13" fill="transparent" />
                  {!isSelected && (
                    <circle
                      cx={cx}
                      cy={cy}
                      r="2.5"
                      className="fill-slate-300 hover:fill-indigo-400 dark:fill-slate-700"
                    />
                  )}
                </g>
              );
            }),
          )}

          {/* Points de référence non cliquables (ex: point et centre de symétrie) */}
          {config.referencePoints?.map((ref, idx) => {
            const rx = toX(ref.x);
            const ry = toY(ref.y);
            const fill =
              ref.color === 'emerald'
                ? 'fill-emerald-600 dark:fill-emerald-400'
                : ref.color === 'rose'
                  ? 'fill-rose-600 dark:fill-rose-400'
                  : 'fill-indigo-600 dark:fill-indigo-400';
            const textFill =
              ref.color === 'emerald'
                ? 'fill-emerald-700 dark:fill-emerald-300'
                : ref.color === 'rose'
                  ? 'fill-rose-700 dark:fill-rose-300'
                  : 'fill-indigo-700 dark:fill-indigo-300';
            return (
              <g key={`ref-${idx}`} pointerEvents="none">
                <circle
                  cx={rx}
                  cy={ry}
                  r="5"
                  className={`${fill} stroke-white dark:stroke-slate-900`}
                  strokeWidth="1.5"
                />
                <text
                  x={rx + 8}
                  y={ry - 7}
                  fontSize="11"
                  fontWeight="700"
                  className={textFill}
                >
                  {ref.label}
                </text>
              </g>
            );
          })}

          {/* Point sélectionné */}
          {value !== null && (
            <g pointerEvents="none">
              <circle
                cx={toX(value.x)}
                cy={toY(value.y)}
                r="7.5"
                className="fill-[var(--mq-accent)] stroke-white dark:stroke-slate-900"
                strokeWidth="2.5"
              />
              <rect
                x={toX(value.x) + 8}
                y={toY(value.y) - 22}
                width="22"
                height="20"
                rx="6"
                className="fill-[var(--mq-accent)]"
              />
              <text
                x={toX(value.x) + 19}
                y={toY(value.y) - 8}
                textAnchor="middle"
                className="fill-white text-[12px] font-extrabold"
              >
                {pointLabel}
              </text>
            </g>
          )}
        </svg>
      </div>

      {/* Flèches d'ajustement + Valider */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudge(-1, 0)}
            aria-label="Gauche"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-xs active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowLeft className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudge(0, 1)}
            aria-label="Haut"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-xs active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowUp className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudge(0, -1)}
            aria-label="Bas"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-xs active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowDown className="h-4.5 w-4.5" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => nudge(1, 0)}
            aria-label="Droite"
            className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-300 bg-white text-slate-700 shadow-xs active:scale-95 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <ArrowRight className="h-4.5 w-4.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={disabled || value === null}
          onClick={onSubmit}
          className="mq-accent-btn flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 text-base font-bold shadow-md transition active:scale-[0.99] disabled:cursor-not-allowed"
        >
          <Check className="h-5 w-5" />
          <span>Valider la position</span>
        </button>
      </div>
    </div>
  );
}
