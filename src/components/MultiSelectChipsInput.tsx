import { useEffect } from 'react';
import { Ban, Check, CheckSquare, Square } from 'lucide-react';
import type { ChoiceOption } from '../core/types';
import { ContentDisplay } from './MathDisplay';

interface MultiSelectChipsInputProps {
  options: ChoiceOption[];
  selectedIds: string[];
  onChange: (ids: string[]) => void;
  onSubmit: () => void;
  onTapSound?: () => void;
  allowEmpty?: boolean;
  disabled?: boolean;
}

export function MultiSelectChipsInput({
  options,
  selectedIds,
  onChange,
  onSubmit,
  onTapSound,
  allowEmpty = false,
  disabled = false,
}: MultiSelectChipsInputProps) {
  const selectedSet = new Set(selectedIds);

  const toggle = (id: string) => {
    if (disabled) return;
    onTapSound?.();
    if (selectedSet.has(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const clearAll = () => {
    if (disabled) return;
    onTapSound?.();
    onChange([]);
  };

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'Enter' && (allowEmpty || selectedIds.length > 0)) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const gridClass =
    options.length === 5
      ? 'grid-cols-5 gap-2 sm:gap-2.5'
      : 'grid-cols-2 gap-2.5 sm:grid-cols-3';

  return (
    <div className="space-y-4">
      <div className={`grid ${gridClass}`}>
        {options.map((option) => {
          const isSelected = selectedSet.has(option.id);
          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => toggle(option.id)}
              className={`flex min-h-18 flex-col items-center justify-center gap-1 rounded-2xl border-2 px-2 py-3 text-center transition active:scale-95 disabled:opacity-50 ${
                isSelected
                  ? 'border-indigo-600 bg-indigo-50 text-indigo-950 shadow-md ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/70 dark:text-white'
                  : 'border-slate-200 bg-white text-slate-800 shadow-xs hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
              }`}
            >
              <div className="text-xl font-extrabold sm:text-2xl">
                <ContentDisplay content={option.content} />
              </div>
              {option.subtitle && (
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {option.subtitle}
                </span>
              )}
              <span className="mt-0.5 text-indigo-600 dark:text-indigo-400">
                {isSelected ? (
                  <CheckSquare className="h-4 w-4" />
                ) : (
                  <Square className="h-4 w-4 text-slate-300 dark:text-slate-600" />
                )}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex gap-2.5">
        {allowEmpty && (
          <button
            type="button"
            disabled={disabled || selectedIds.length === 0}
            onClick={clearAll}
            className="flex h-13 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            <Ban className="h-4 w-4" />
            <span>Aucun</span>
          </button>
        )}

        <button
          type="button"
          disabled={disabled || (!allowEmpty && selectedIds.length === 0)}
          onClick={onSubmit}
          className="flex h-13 flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 text-base font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
        >
          <Check className="h-5 w-5" />
          <span>
            {selectedIds.length === 0 && allowEmpty
              ? 'Valider (aucun diviseur)'
              : 'Valider la sélection'}
          </span>
        </button>
      </div>
    </div>
  );
}
