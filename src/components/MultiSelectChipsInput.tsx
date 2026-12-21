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
                  ? 'mq-accent-card-active text-slate-950 dark:text-white'
                  : 'mq-accent-card-hover border-slate-200 bg-white text-slate-800 shadow-xs dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100'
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
              <span className="mq-accent-text mt-0.5">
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
          className="mq-accent-btn flex h-12 flex-1 items-center justify-center gap-2 rounded-xl text-base font-bold shadow-md transition active:scale-[0.99] disabled:cursor-not-allowed"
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
