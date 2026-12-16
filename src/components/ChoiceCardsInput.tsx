import { useEffect } from 'react';
import { Check } from 'lucide-react';
import type { ChoiceOption } from '../core/types';
import { ContentDisplay } from './MathDisplay';

interface ChoiceCardsInputProps {
  choices: ChoiceOption[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onSubmit: () => void;
  onTapSound?: () => void;
  columns?: 2 | 3;
  disabled?: boolean;
}

export function ChoiceCardsInput({
  choices,
  selectedId,
  onSelect,
  onSubmit,
  onTapSound,
  columns = 2,
  disabled = false,
}: ChoiceCardsInputProps) {
  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key >= '1' && e.key <= '4') {
        const idx = Number(e.key) - 1;
        const choice = choices[idx];
        if (choice) {
          e.preventDefault();
          onTapSound?.();
          onSelect(choice.id);
        }
      } else if (e.key === 'Enter' && selectedId !== null) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const gridClass =
    columns === 3 ? 'grid-cols-3 gap-2.5 sm:gap-3' : 'grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3';

  return (
    <div className="space-y-4">
      <div className={`grid ${gridClass}`}>
        {choices.map((option) => {
          const selected = selectedId === option.id;
          return (
            <button
              key={option.id}
              type="button"
              disabled={disabled}
              onClick={() => {
                if (disabled) return;
                onTapSound?.();
                onSelect(option.id);
              }}
              aria-pressed={selected}
              className={`flex min-h-18 flex-col items-center justify-center rounded-2xl border-2 px-4 py-3 text-center transition active:scale-[0.98] disabled:opacity-50 ${
                selected
                  ? 'border-indigo-600 bg-indigo-50/90 text-indigo-950 shadow-md ring-2 ring-indigo-500/25 dark:border-indigo-400 dark:bg-indigo-950/70 dark:text-white'
                  : 'border-slate-200 bg-white text-slate-900 shadow-sm hover:border-indigo-300 hover:bg-indigo-50/30 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-indigo-600'
              }`}
            >
              <div
                className={
                  option.content.kind === 'latex'
                    ? 'text-xl font-bold sm:text-2xl'
                    : 'text-base font-bold sm:text-lg'
                }
              >
                <ContentDisplay content={option.content} />
              </div>
              {option.subtitle && (
                <span className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {option.subtitle}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={disabled || selectedId === null}
        onClick={onSubmit}
        className="flex h-13 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-base font-bold text-white shadow-md shadow-indigo-600/20 transition hover:bg-indigo-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-500 disabled:shadow-none dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
      >
        <Check className="h-5 w-5" />
        <span>Valider</span>
      </button>
    </div>
  );
}
