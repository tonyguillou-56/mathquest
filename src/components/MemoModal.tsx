import { useEffect } from 'react';
import { BookOpen, Lightbulb, X } from 'lucide-react';
import { BACK_OVERLAY_EVENT } from '../core/capacitorBridge';
import type { ModuleMemo } from '../core/types';
import { ExerciseVisualView } from './ExerciseVisualView';
import { MathDisplay } from './MathDisplay';

interface MemoModalProps {
  memo: ModuleMemo;
  onClose: () => void;
  actionLabel?: string;
}

export function MemoModal({ memo, onClose, actionLabel = 'Compris !' }: MemoModalProps) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    const onBackOverlay = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(BACK_OVERLAY_EVENT, onBackOverlay);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(BACK_OVERLAY_EVENT, onBackOverlay);
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="memo-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* En-tête */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <div className="flex min-w-0 items-start gap-3">
            <div className="mq-accent-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl">
              <BookOpen className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="memo-modal-title"
                className="text-base font-extrabold text-slate-900 sm:text-lg dark:text-white"
              >
                {memo.title}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm dark:text-slate-300">
                {memo.subtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le mémo"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Cartes de révision */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid gap-3.5 sm:grid-cols-2">
            {memo.cards.map((card, idx) => (
              <article
                key={`${card.title}-${idx}`}
                className="flex flex-col justify-between gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-950/60"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {card.title}
                    </h3>
                    {card.badge && (
                      <span className="mq-accent-pill shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold">
                        {card.badge}
                      </span>
                    )}
                  </div>

                  <p className="text-xs leading-relaxed text-slate-700 sm:text-sm dark:text-slate-300">
                    {card.explanation}
                  </p>

                  {card.diagram && (
                    <div className="rounded-xl border border-slate-200/80 bg-white p-2 dark:border-slate-800 dark:bg-slate-900/80">
                      <ExerciseVisualView visual={card.diagram} />
                    </div>
                  )}

                  {card.formulaLatex && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white px-3 py-2 text-center text-sm text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
                      <MathDisplay latex={card.formulaLatex} block />
                    </div>
                  )}

                  {card.exampleLatex && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 text-xs text-slate-800 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
                      <div className="mb-1 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        Exemple
                      </div>
                      <MathDisplay latex={card.exampleLatex} />
                    </div>
                  )}

                  {card.exampleText && (
                    <div className="rounded-xl border border-slate-200/70 bg-white/80 px-3 py-2 text-xs text-slate-700 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-200">
                      <span className="font-bold text-slate-900 dark:text-white">Exemple : </span>
                      {card.exampleText}
                    </div>
                  )}
                </div>

                {card.tip && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/90 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/70 dark:bg-amber-950/40 dark:text-amber-200">
                    <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>{card.tip}</span>
                  </div>
                )}
              </article>
            ))}
          </div>
        </div>

        {/* Pied de modale */}
        <div className="flex items-center justify-end border-t border-slate-200/80 bg-slate-50/60 px-5 py-3 dark:border-slate-800 dark:bg-slate-900/90">
          <button
            type="button"
            onClick={onClose}
            className="mq-accent-btn h-10 rounded-xl px-5 text-sm font-extrabold shadow-xs transition active:scale-[0.99]"
          >
            {actionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
