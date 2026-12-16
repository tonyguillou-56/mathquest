import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import type { NumberLineInputConfig } from '../core/types';

interface NumberLineInputProps {
  config: NumberLineInputConfig;
  value: number | null;
  onChange: (val: number) => void;
  onSubmit: () => void;
  onTapSound?: () => void;
  disabled?: boolean;
}

function roundVal(val: number): number {
  return Math.round(val * 1e6) / 1e6;
}

export function NumberLineInput({
  config,
  value,
  onChange,
  onSubmit,
  onTapSound,
  disabled = false,
}: NumberLineInputProps) {
  const { min, max, subdivisions, pointLabel = 'M' } = config;
  const span = Math.max(1, max - min);
  const totalTicks = span * subdivisions;

  const currentTickIdx =
    value !== null ? Math.round((value - min) * subdivisions) : null;

  const selectTick = (tickIdx: number) => {
    if (disabled) return;
    const clamped = Math.max(0, Math.min(totalTicks, tickIdx));
    onTapSound?.();
    onChange(roundVal(min + clamped / subdivisions));
  };

  const stepLeft = () => {
    if (disabled) return;
    if (currentTickIdx === null) {
      selectTick(Math.round((0 - min) * subdivisions));
    } else {
      selectTick(currentTickIdx - 1);
    }
  };

  const stepRight = () => {
    if (disabled) return;
    if (currentTickIdx === null) {
      selectTick(Math.round((0 - min) * subdivisions));
    } else {
      selectTick(currentTickIdx + 1);
    }
  };

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLeft();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepRight();
      } else if (e.key === 'Enter' && value !== null) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const width = 620;
  const height = 112;
  const padX = 36;
  const lineY = 62;
  const toX = (idx: number) => padX + (idx / totalTicks) * (width - padX * 2);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-2xl border-2 border-indigo-200 bg-white p-3 shadow-inner dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-1 text-center text-xs font-semibold text-slate-500 dark:text-slate-400">
          Touche une graduation sur la droite pour placer le point {pointLabel}
        </div>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="mx-auto w-full max-w-2xl select-none"
          role="slider"
          aria-label={`Placer le point ${pointLabel} sur la droite`}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value ?? 0}
        >
          <line
            x1={padX - 14}
            y1={lineY}
            x2={width - padX + 18}
            y2={lineY}
            stroke="currentColor"
            strokeWidth="2.5"
            className="text-slate-600 dark:text-slate-300"
          />
          <polygon
            points={`${width - padX + 24},${lineY} ${width - padX + 13},${lineY - 5} ${width - padX + 13},${lineY + 5}`}
            className="fill-slate-600 dark:fill-slate-300"
          />

          {Array.from({ length: totalTicks + 1 }).map((_, idx) => {
            const val = min + idx / subdivisions;
            const isMajor = idx % subdivisions === 0;
            const isZero = Math.abs(val) < 1e-6;
            const x = toX(idx);
            const tickHalf = isMajor ? 10 : 6;
            const isSelected = currentTickIdx === idx;

            return (
              <g
                key={idx}
                onClick={() => selectTick(idx)}
                className="cursor-pointer"
              >
                {/* Zone de clic large tactile */}
                <rect
                  x={x - Math.max(10, (width - padX * 2) / totalTicks / 2)}
                  y={lineY - 34}
                  width={Math.max(20, (width - padX * 2) / totalTicks)}
                  height={68}
                  fill="transparent"
                />
                <line
                  x1={x}
                  y1={lineY - tickHalf}
                  x2={x}
                  y2={lineY + tickHalf}
                  stroke="currentColor"
                  strokeWidth={isZero ? 3 : isMajor ? 2.2 : 1.4}
                  className={
                    isZero
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : isMajor
                        ? 'text-slate-700 dark:text-slate-200'
                        : 'text-slate-400 dark:text-slate-500'
                  }
                />
                {isMajor && (
                  <text
                    x={x}
                    y={lineY + 28}
                    textAnchor="middle"
                    className={`text-[14px] font-bold ${
                      isZero
                        ? 'fill-indigo-600 dark:fill-indigo-400'
                        : 'fill-slate-700 dark:fill-slate-200'
                    }`}
                  >
                    {Math.round(val)}
                  </text>
                )}
                {isSelected && (
                  <g>
                    <circle
                      cx={x}
                      cy={lineY}
                      r="8"
                      className="fill-orange-500 stroke-white dark:stroke-slate-900"
                      strokeWidth="2.5"
                    />
                    <rect
                      x={x - 13}
                      y={lineY - 40}
                      width="26"
                      height="22"
                      rx="7"
                      className="fill-orange-500"
                    />
                    <text
                      x={x}
                      y={lineY - 24}
                      textAnchor="middle"
                      className="fill-white text-[13px] font-extrabold"
                    >
                      {pointLabel}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Contrôles tactiles d'ajustement fin + Validation */}
      <div className="flex gap-2">
        <button
          type="button"
          disabled={disabled || (currentTickIdx !== null && currentTickIdx <= 0)}
          onClick={stepLeft}
          aria-label="Décaler à gauche"
          className="flex h-13 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-4 font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Gauche</span>
        </button>

        <button
          type="button"
          disabled={disabled || value === null}
          onClick={onSubmit}
          className="flex h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-base font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <Check className="h-5 w-5" />
          <span>Valider la position</span>
        </button>

        <button
          type="button"
          disabled={disabled || (currentTickIdx !== null && currentTickIdx >= totalTicks)}
          onClick={stepRight}
          aria-label="Décaler à droite"
          className="flex h-13 items-center justify-center gap-1 rounded-xl border border-slate-300 bg-white px-4 font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <span className="hidden sm:inline">Droite</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
