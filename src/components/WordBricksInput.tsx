import { Check, RotateCcw } from 'lucide-react';
import type { WordBrick } from '../core/types';

interface WordBricksInputProps {
  availableBricks: WordBrick[];
  selectedBricks: WordBrick[];
  onChange: (selected: WordBrick[]) => void;
  onSubmit: () => void;
  onTapSound?: () => void;
  placeholder?: string;
  bankLabel?: string;
  submitLabel?: string;
  disabled?: boolean;
}

export function WordBricksInput({
  availableBricks,
  selectedBricks,
  onChange,
  onSubmit,
  onTapSound,
  placeholder = 'Touchez les briques ci-dessous dans le bon ordre pour former la phrase.',
  bankLabel = 'Briques disponibles (attention aux pièges !)',
  submitLabel = 'Valider la phrase',
  disabled = false,
}: WordBricksInputProps) {
  const selectedIds = new Set(selectedBricks.map((b) => b.id));

  const addBrick = (brick: WordBrick) => {
    if (disabled || selectedIds.has(brick.id)) return;
    onTapSound?.();
    onChange([...selectedBricks, brick]);
  };

  const removeBrick = (brickId: string) => {
    if (disabled) return;
    onTapSound?.();
    onChange(selectedBricks.filter((b) => b.id !== brickId));
  };

  const handleClear = () => {
    if (disabled) return;
    onTapSound?.();
    onChange([]);
  };

  return (
    <div className="space-y-4">
      {/* Zone de phrase construite */}
      <div className="min-h-24 rounded-2xl border-2 border-indigo-200 bg-white p-3.5 shadow-inner dark:border-slate-700 dark:bg-slate-900">
        {selectedBricks.length === 0 ? (
          <div className="flex min-h-16 items-center justify-center text-center text-sm text-slate-400 dark:text-slate-500">
            {placeholder}
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            {selectedBricks.map((brick) => (
              <button
                key={brick.id}
                type="button"
                disabled={disabled}
                onClick={() => removeBrick(brick.id)}
                title="Appuyer pour retirer"
                className="animate-pop-in rounded-xl border border-indigo-300 bg-indigo-50 px-3.5 py-2 text-base font-semibold text-indigo-900 shadow-sm transition hover:bg-rose-50 hover:border-rose-300 hover:text-rose-800 active:scale-95 disabled:pointer-events-none dark:border-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-100"
              >
                {brick.text}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Banque de briques mélangées (emplacements stables) */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100/80 p-3.5 dark:border-slate-800 dark:bg-slate-900/70">
        <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          {bankLabel}
        </div>
        <div className="flex flex-wrap gap-2">
          {availableBricks.map((brick) => {
            const used = selectedIds.has(brick.id);
            return (
              <button
                key={brick.id}
                type="button"
                disabled={disabled || used}
                onClick={() => addBrick(brick)}
                className={`rounded-xl px-3.5 py-2.5 text-base font-medium transition active:scale-95 ${
                  used
                    ? 'border border-dashed border-slate-300 bg-slate-200/50 text-transparent select-none dark:border-slate-700 dark:bg-slate-800/40'
                    : 'border border-slate-300 bg-white text-slate-800 shadow-sm hover:border-indigo-400 hover:bg-indigo-50/50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-indigo-500'
                }`}
              >
                {brick.text}
              </button>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={disabled || selectedBricks.length === 0}
          onClick={handleClear}
          className="flex h-13 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          <RotateCcw className="h-4 w-4" />
          <span>Effacer</span>
        </button>
        <button
          type="button"
          disabled={disabled || selectedBricks.length === 0}
          onClick={onSubmit}
          className="flex h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-base font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <Check className="h-5 w-5" />
          <span>{submitLabel}</span>
        </button>
      </div>
    </div>
  );
}
