import { useState } from 'react';
import { ArrowRight, CheckCircle2, Info } from 'lucide-react';
import {
  type CursorPosition,
  INITIAL_CURSOR,
  type MathToken,
  tokensToPlainDisplay,
} from '../core/mathTokens';
import type { CascadeAnswer, CascadeStepSpec } from '../core/types';
import { MathDisplay } from './MathDisplay';
import { MathEditor } from './MathEditor';

interface CascadeStepsInputProps {
  steps: CascadeStepSpec[];
  onComplete: (answer: CascadeAnswer) => void;
  onTapSound?: () => void;
  onStepFeedbackSound?: (ok: boolean) => void;
  disabled?: boolean;
}

export function CascadeStepsInput({
  steps,
  onComplete,
  onTapSound,
  onStepFeedbackSound,
  disabled = false,
}: CascadeStepsInputProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<'pick-op' | 'enter-val'>(() =>
    (steps[0]?.choices.length ?? 0) > 1 ? 'pick-op' : 'enter-val',
  );
  const [historyLatex, setHistoryLatex] = useState<string[]>([]);
  const [tokens, setTokens] = useState<MathToken[]>([]);
  const [cursor, setCursor] = useState<CursorPosition>(INITIAL_CURSOR);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [firstMistakeNote, setFirstMistakeNote] = useState<string | undefined>(undefined);
  const [opNotice, setOpNotice] = useState<string | null>(null);
  const [lineCorrection, setLineCorrection] = useState<string | null>(null);

  const currentStep = steps[stepIndex];
  if (!currentStep) return null;

  const advanceToNextStep = (nextMistakes: number, nextNote: string | undefined) => {
    const nextHistory = [...historyLatex, currentStep.expressionAfterLatex];
    const nextIdx = stepIndex + 1;

    if (nextIdx >= steps.length) {
      onComplete({
        completedSteps: steps.length,
        totalSteps: steps.length,
        mistakeCount: nextMistakes,
        firstMistakeNote: nextNote,
        finalValueDisplay: currentStep.expectedValueDisplay,
      });
      return;
    }

    setHistoryLatex(nextHistory);
    setStepIndex(nextIdx);
    setPhase((steps[nextIdx]?.choices.length ?? 0) > 1 ? 'pick-op' : 'enter-val');
    setTokens([]);
    setCursor(INITIAL_CURSOR);
    setOpNotice(null);
    setLineCorrection(null);
  };

  const handlePickOp = (choiceId: string) => {
    if (disabled || phase !== 'pick-op') return;
    if (choiceId === currentStep.correctChoiceId) {
      onStepFeedbackSound?.(true);
      setOpNotice(null);
      setPhase('enter-val');
    } else {
      onStepFeedbackSound?.(false);
      const note = `Étape ${stepIndex + 1} : ${currentStep.ruleHint}`;
      setMistakeCount((c) => c + 1);
      setFirstMistakeNote((prev) => prev ?? note);
      setOpNotice(`${currentStep.ruleHint} On commence par cette opération.`);
      setPhase('enter-val');
    }
  };

  const handleSubmitVal = () => {
    if (disabled || phase !== 'enter-val' || lineCorrection) return;
    const raw = tokensToPlainDisplay(tokens).trim().replace(/\s+/g, '').replace(/,/g, '.');
    if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
      setOpNotice('Saisis un nombre valide pour cette étape.');
      return;
    }

    const val = Number(raw);
    const isCorrect = Number.isFinite(val) && Math.abs(val - currentStep.expectedValue) < 1e-6;
    const isFinalStep = stepIndex + 1 >= steps.length;

    if (isCorrect) {
      if (!isFinalStep) {
        onStepFeedbackSound?.(true);
      }
      advanceToNextStep(mistakeCount, firstMistakeNote);
    } else {
      onStepFeedbackSound?.(false);
      const note = `Étape ${stepIndex + 1} : erreur sur le calcul intermédiaire (${currentStep.expectedValueDisplay} attendu).`;
      setMistakeCount((c) => c + 1);
      setFirstMistakeNote((prev) => prev ?? note);
      setLineCorrection(
        `Pas tout à fait : ce calcul intermédiaire vaut ${currentStep.expectedValueDisplay}.`,
      );
    }
  };

  return (
    <div className="space-y-4">
      {/* Entonnoir / lignes déjà réécrites */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-2 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <span>
            Étape {stepIndex + 1} sur {steps.length}
          </span>
          {mistakeCount > 0 && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              {mistakeCount} coup de pouce
            </span>
          )}
        </div>

        <div className="space-y-1.5 text-center">
          <div className="rounded-xl bg-slate-50 px-3 py-2 text-lg dark:bg-slate-950/60">
            <MathDisplay latex={steps[0]!.expressionLatex} />
          </div>
          {historyLatex.map((line, i) => (
            <div
              key={i}
              className="animate-pop-in flex items-center justify-center gap-2 rounded-xl bg-emerald-50/70 px-3 py-1.5 text-lg text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-200"
            >
              <span className="font-bold text-emerald-600 dark:text-emerald-400">=</span>
              <MathDisplay latex={line} />
            </div>
          ))}
        </div>
      </div>

      {/* Notice bienveillante si erreur de choix ou de calcul */}
      {opNotice && !lineCorrection && (
        <div className="animate-pop-in flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <Info className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-600 dark:text-amber-400" />
          <div>
            <p className="font-medium">{opNotice}</p>
            <div className="mt-1 text-base font-bold">
              <MathDisplay latex={currentStep.subExprLatex} />
            </div>
          </div>
        </div>
      )}

      {/* Phase 1 : choisir l'opération prioritaire */}
      {phase === 'pick-op' && (
        <div className="space-y-2.5">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            1. Clique sur l’opération prioritaire à calculer maintenant :
          </p>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {currentStep.choices.map((opt) => (
              <button
                key={opt.id}
                type="button"
                disabled={disabled}
                onClick={() => handlePickOp(opt.id)}
                className="flex min-h-16 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white px-4 py-3 text-xl font-bold text-slate-900 shadow-xs transition hover:border-indigo-400 hover:bg-indigo-50/40 active:scale-[0.98] dark:border-slate-800 dark:bg-slate-900 dark:text-white dark:hover:border-indigo-500"
              >
                <MathDisplay latex={opt.content.value} />
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Phase 2 : calculer le résultat intermédiaire */}
      {phase === 'enter-val' && !lineCorrection && (
        <div className="space-y-3">
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-lg font-bold text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-100">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-indigo-600 dark:text-indigo-400" />
            <span>Calcule :</span>
            <MathDisplay latex={`${currentStep.subExprLatex} = \\; ?`} />
          </div>

          <MathEditor
            tokens={tokens}
            cursor={cursor}
            onChange={(nextTokens, nextCursor) => {
              setTokens(nextTokens);
              setCursor(nextCursor);
            }}
            onSubmit={handleSubmitVal}
            onTapSound={onTapSound}
            allowFraction={false}
            allowOperators={false}
            allowParens={false}
            allowDecimal={true}
            placeholder="Résultat de cette étape"
            disabled={disabled}
          />
        </div>
      )}

      {/* Correction guidée d'une ligne avant de poursuivre la cascade */}
      {lineCorrection && (
        <div className="animate-gentle-shake space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <p className="text-sm font-bold text-amber-950 dark:text-amber-200">{lineCorrection}</p>
          <div className="rounded-xl bg-white px-3 py-2 text-center text-lg dark:bg-slate-900">
            <MathDisplay
              latex={`${currentStep.subExprLatex} = ${currentStep.expectedValueDisplay}`}
            />
          </div>
          <button
            type="button"
            onClick={() => advanceToNextStep(mistakeCount, firstMistakeNote)}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 text-sm font-extrabold text-white shadow-sm hover:bg-indigo-700"
          >
            <span>
              {stepIndex + 1 >= steps.length
                ? 'Voir le bilan de la cascade'
                : 'Continuer la cascade'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
