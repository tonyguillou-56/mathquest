import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, CheckCircle2, Flag, Lightbulb, XCircle } from 'lucide-react';
import { CascadeStepsInput } from '../components/CascadeStepsInput';
import { CartesianGridInput } from '../components/CartesianGridInput';
import { ChoiceCardsInput } from '../components/ChoiceCardsInput';
import { DecompositionPanel } from '../components/DecompositionPanel';
import { ExerciseVisualView } from '../components/ExerciseVisualView';
import { MascotBubble } from '../components/MascotBubble';
import { ContentDisplay } from '../components/MathDisplay';
import { MathEditor } from '../components/MathEditor';
import { MultiSelectChipsInput } from '../components/MultiSelectChipsInput';
import { NumberLineInput } from '../components/NumberLineInput';
import { SoftTimerBar } from '../components/SoftTimerBar';
import { WordBricksInput } from '../components/WordBricksInput';
import { type CursorPosition, INITIAL_CURSOR, type MathToken } from '../core/mathTokens';
import { BADGE_CATALOG } from '../core/progression';
import { playCorrect, playIncorrect, playStreakMilestone, playTap } from '../core/sound';
import type {
  BadgeId,
  CascadeAnswer,
  Difficulty,
  Exercise,
  MascotAccessoryId,
  MathModule,
  PandaMood,
  SessionAttempt,
  SessionLength,
  ValidationResult,
  WordBrick,
} from '../core/types';

export interface AttemptRewardFeedback {
  xpDelta: number;
  bambooDelta: number;
  newBadges: BadgeId[];
}

interface ExerciseScreenProps {
  module: MathModule;
  difficulty: Difficulty;
  mode: string;
  length: SessionLength;
  retryQueue?: Exercise[];
  soundEnabled: boolean;
  timerEnabled: boolean;
  currentStreak: number;
  mascotName: string;
  equippedAccessory: MascotAccessoryId;
  onAttemptRecorded: (attempt: SessionAttempt) => AttemptRewardFeedback;
  onFinishSession: (
    attempts: SessionAttempt[],
    bestStreakInSession: number,
    sessionRewards: { xpEarned: number; bamboosEarned: number; newBadges: BadgeId[] },
  ) => void;
  onAbort: () => void;
}

const CONFETTI_MILESTONES = new Set([3, 5, 10, 15, 20, 25, 30]);

export function ExerciseScreen({
  module,
  difficulty,
  mode,
  length,
  retryQueue,
  soundEnabled,
  timerEnabled,
  currentStreak,
  mascotName,
  equippedAccessory,
  onAttemptRecorded,
  onFinishSession,
  onAbort,
}: ExerciseScreenProps) {
  const isRetrySession = Boolean(retryQueue && retryQueue.length > 0);
  const targetCount = isRetrySession
    ? retryQueue!.length
    : length === 'free'
      ? null
      : length;

  const [questionIndex, setQuestionIndex] = useState(0);
  const [exercise, setExercise] = useState<Exercise>(() =>
    isRetrySession ? retryQueue![0]! : module.generateExercise(difficulty, { mode }),
  );
  const [tokens, setTokens] = useState<MathToken[]>([]);
  const [cursor, setCursor] = useState<CursorPosition>(INITIAL_CURSOR);
  const [selectedBricks, setSelectedBricks] = useState<WordBrick[]>([]);
  const [selectedChoiceId, setSelectedChoiceId] = useState<string | null>(null);
  const [selectedMultiIds, setSelectedMultiIds] = useState<string[]>([]);
  const [selectedLineValue, setSelectedLineValue] = useState<number | null>(null);
  const [selectedPoint, setSelectedPoint] = useState<{ x: number; y: number } | null>(null);
  const [fastReflex, setFastReflex] = useState(false);
  const timerRemainingRef = useRef<number>(0);
  const [validation, setValidation] = useState<ValidationResult | null>(null);
  const [lastReward, setLastReward] = useState<AttemptRewardFeedback | null>(null);
  const [sessionXpEarned, setSessionXpEarned] = useState(0);
  const [sessionBamboosEarned, setSessionBamboosEarned] = useState(0);
  const [sessionNewBadges, setSessionNewBadges] = useState<BadgeId[]>([]);
  const [attempts, setAttempts] = useState<SessionAttempt[]>([]);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);

  const resetInputsFor = (nextEx: Exercise) => {
    setExercise(nextEx);
    setTokens([]);
    setCursor(INITIAL_CURSOR);
    setSelectedBricks([]);
    setSelectedChoiceId(null);
    setSelectedMultiIds([]);
    setSelectedLineValue(null);
    setSelectedPoint(null);
    setFastReflex(false);
    timerRemainingRef.current = nextEx.inputConfig?.softTimerSeconds ?? 0;
    setValidation(null);
    setLastReward(null);
  };

  const handleSubmit = (overrideAnswer?: CascadeAnswer) => {
    if (validation) return;

    const userAnswer =
      overrideAnswer !== undefined
        ? overrideAnswer
        : exercise.inputKind === 'math-editor'
          ? tokens
          : exercise.inputKind === 'choice-cards'
            ? selectedChoiceId
            : exercise.inputKind === 'multi-select'
              ? selectedMultiIds
              : exercise.inputKind === 'number-line'
                ? selectedLineValue
                : exercise.inputKind === 'cartesian-grid'
                  ? selectedPoint
                  : selectedBricks;
    const result = module.validateAnswer(exercise, userAnswer);
    const hadTimer = Boolean(timerEnabled && exercise.inputConfig?.softTimerSeconds);
    setFastReflex(Boolean(result.isCorrect && hadTimer && timerRemainingRef.current > 0));

    const attempt: SessionAttempt = {
      exercise,
      result,
      timestamp: new Date().toISOString(),
    };

    const nextAttempts = [...attempts, attempt];
    setAttempts(nextAttempts);
    setValidation(result);

    if (result.isCorrect) {
      const nextGlobalStreak = currentStreak + 1;
      const nextSessionStreak = sessionStreak + 1;
      setSessionStreak(nextSessionStreak);
      setBestSessionStreak((prev) => Math.max(prev, nextSessionStreak));

      if (CONFETTI_MILESTONES.has(nextGlobalStreak)) {
        playStreakMilestone(soundEnabled, nextGlobalStreak);
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.72 },
          disableForReducedMotion: true,
        });
      } else {
        playCorrect(soundEnabled);
      }
    } else {
      setSessionStreak(0);
      playIncorrect(soundEnabled);
    }

    const reward = onAttemptRecorded(attempt);
    setLastReward(reward);
    setSessionXpEarned((prev) => prev + reward.xpDelta);
    setSessionBamboosEarned((prev) => prev + reward.bambooDelta);
    if (reward.newBadges.length > 0) {
      setSessionNewBadges((prev) => Array.from(new Set([...prev, ...reward.newBadges])));
    }
  };

  const handleNext = () => {
    const nextIdx = questionIndex + 1;
    if (targetCount !== null && nextIdx >= targetCount) {
      onFinishSession(attempts, bestSessionStreak, {
        xpEarned: sessionXpEarned,
        bamboosEarned: sessionBamboosEarned,
        newBadges: sessionNewBadges,
      });
      return;
    }

    setQuestionIndex(nextIdx);
    const nextEx = isRetrySession
      ? retryQueue![nextIdx]!
      : module.generateExercise(difficulty, { mode });
    resetInputsFor(nextEx);
  };

  // Touche Entrée pour passer à la question suivante quand le feedback est affiché
  useEffect(() => {
    if (!validation) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct =
    targetCount !== null
      ? Math.round(((questionIndex + (validation ? 1 : 0)) / targetCount) * 100)
      : 100;

  const isLastQuestion = targetCount !== null && questionIndex + 1 >= targetCount;

  return (
    <div className="space-y-4">
      {/* Barre supérieure de progression */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>
              {isRetrySession
                ? `Révision des erreurs • ${questionIndex + 1} / ${targetCount}`
                : targetCount !== null
                  ? `Question ${questionIndex + 1} sur ${targetCount}`
                  : `Question ${questionIndex + 1} (mode libre)`}
            </span>
            <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] dark:bg-slate-800">
              Niveau {exercise.difficulty}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
              style={{ width: `${Math.max(5, progressPct)}%` }}
            />
          </div>
        </div>

        {length === 'free' && !isRetrySession ? (
          <button
            type="button"
            onClick={() =>
              onFinishSession(attempts, bestSessionStreak, {
                xpEarned: sessionXpEarned,
                bamboosEarned: sessionBamboosEarned,
                newBadges: sessionNewBadges,
              })
            }
            disabled={attempts.length === 0}
            className="flex h-10 items-center gap-1.5 rounded-xl bg-slate-900 px-3 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-40 dark:bg-slate-100 dark:text-slate-900"
          >
            <Flag className="h-3.5 w-3.5" />
            <span>Terminer ({attempts.length})</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onAbort}
            className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
          >
            Quitter
          </button>
        )}
      </div>

      {/* Petit mot de la mascotte */}
      {(() => {
        let mood: PandaMood = currentStreak >= 3 ? 'excited' : 'idle';
        let message =
          currentStreak >= 3
            ? `Série de ${currentStreak} ! Reste concentrée, tu es super forte !`
            : 'Prends ton temps pour bien observer la question.';

        if (validation) {
          if (validation.isCorrect) {
            mood = CONFETTI_MILESTONES.has(currentStreak) ? 'excited' : 'happy';
            message = CONFETTI_MILESTONES.has(currentStreak)
              ? `Ouah ! Palier de ${currentStreak} atteint !`
              : 'Bien joué ! On enchaîne avec confiance.';
          } else {
            mood = 'encouraging';
            message = 'Pas de souci ! Regarde les étapes ci-dessous, tu vas vite maîtriser ça.';
          }
        }

        return (
          <MascotBubble
            mascotName={mascotName}
            accessory={equippedAccessory}
            mood={mood}
            message={message}
            size="sm"
            compact
          />
        );
      })()}

      {/* Carte d'énoncé */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
            {exercise.skillLabel}
          </span>
        </div>
        <p className="mt-3 text-sm font-semibold text-slate-500 dark:text-slate-400">
          {exercise.prompt.instruction}
        </p>
        <div className="mt-3 rounded-2xl bg-slate-50 p-4 text-center dark:bg-slate-950/70">
          <ContentDisplay
            content={exercise.prompt.content}
            block={exercise.prompt.content.kind === 'latex'}
            className={
              exercise.prompt.content.kind === 'latex'
                ? 'text-2xl text-slate-900 sm:text-3xl dark:text-white'
                : 'text-lg font-bold leading-relaxed text-slate-900 sm:text-xl dark:text-white'
            }
          />
        </div>
        {exercise.prompt.visual && <ExerciseVisualView visual={exercise.prompt.visual} />}
      </section>

      {/* Chrono bienveillant optionnel */}
      {timerEnabled && exercise.inputConfig?.softTimerSeconds && !validation && (
        <SoftTimerBar
          exerciseKey={exercise.id}
          seconds={exercise.inputConfig.softTimerSeconds}
          paused={Boolean(validation)}
          onTickRemaining={(rem) => {
            timerRemainingRef.current = rem;
          }}
        />
      )}

      {/* Zone de réponse dynamique selon inputKind */}
      {!validation && (
        <section>
          {exercise.inputKind === 'math-editor' ? (
            <MathEditor
              tokens={tokens}
              cursor={cursor}
              onChange={(nextTokens, nextCursor) => {
                setTokens(nextTokens);
                setCursor(nextCursor);
              }}
              onSubmit={() => handleSubmit()}
              onTapSound={() => playTap(soundEnabled)}
              allowFraction={exercise.inputConfig?.allowFraction ?? true}
              allowOperators={exercise.inputConfig?.allowOperators ?? true}
              allowParens={exercise.inputConfig?.allowParens ?? true}
              allowDecimal={exercise.inputConfig?.allowDecimal ?? true}
              allowNegative={exercise.inputConfig?.allowNegative ?? false}
              placeholder={exercise.inputConfig?.placeholder}
            />
          ) : exercise.inputKind === 'choice-cards' ? (
            <ChoiceCardsInput
              choices={exercise.inputConfig?.choices ?? []}
              selectedId={selectedChoiceId}
              onSelect={setSelectedChoiceId}
              onSubmit={() => handleSubmit()}
              onTapSound={() => playTap(soundEnabled)}
              columns={exercise.inputConfig?.choiceColumns}
            />
          ) : exercise.inputKind === 'multi-select' ? (
            <MultiSelectChipsInput
              options={exercise.inputConfig?.multiSelectOptions ?? []}
              selectedIds={selectedMultiIds}
              onChange={setSelectedMultiIds}
              onSubmit={() => handleSubmit()}
              onTapSound={() => playTap(soundEnabled)}
              allowEmpty={exercise.inputConfig?.allowEmptySelection ?? false}
            />
          ) : exercise.inputKind === 'number-line' && exercise.inputConfig?.numberLine ? (
            <NumberLineInput
              config={exercise.inputConfig.numberLine}
              value={selectedLineValue}
              onChange={setSelectedLineValue}
              onSubmit={() => handleSubmit()}
              onTapSound={() => playTap(soundEnabled)}
            />
          ) : exercise.inputKind === 'cartesian-grid' && exercise.inputConfig?.cartesianGrid ? (
            <CartesianGridInput
              config={exercise.inputConfig.cartesianGrid}
              value={selectedPoint}
              onChange={setSelectedPoint}
              onSubmit={() => handleSubmit()}
              onTapSound={() => playTap(soundEnabled)}
            />
          ) : exercise.inputKind === 'cascade-steps' ? (
            <CascadeStepsInput
              key={exercise.id}
              steps={exercise.inputConfig?.cascadeSteps ?? []}
              onComplete={(ans) => handleSubmit(ans)}
              onTapSound={() => playTap(soundEnabled)}
              onStepFeedbackSound={(ok) =>
                ok ? playCorrect(soundEnabled) : playIncorrect(soundEnabled)
              }
            />
          ) : (
            <WordBricksInput
              availableBricks={exercise.inputConfig?.bricks ?? []}
              selectedBricks={selectedBricks}
              onChange={setSelectedBricks}
              onSubmit={() => handleSubmit()}
              onTapSound={() => playTap(soundEnabled)}
              placeholder={exercise.inputConfig?.bricksPlaceholder}
              bankLabel={exercise.inputConfig?.bricksBankLabel}
              submitLabel={exercise.inputConfig?.bricksSubmitLabel}
            />
          )}
        </section>
      )}

      {/* Feedback immédiat & décomposition */}
      {validation && (
        <section
          className={`rounded-3xl border p-5 shadow-sm ${
            validation.isCorrect
              ? 'animate-pop-in border-emerald-300 bg-emerald-50/90 dark:border-emerald-800 dark:bg-emerald-950/40'
              : 'animate-gentle-shake border-rose-300 bg-rose-50/90 dark:border-rose-800 dark:bg-rose-950/40'
          }`}
        >
          <div className="flex items-start gap-3">
            {validation.isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-rose-600 dark:text-rose-400" />
            )}
            <div className="flex-1 space-y-2">
              <h3
                className={`text-base font-extrabold ${
                  validation.isCorrect
                    ? 'text-emerald-900 dark:text-emerald-200'
                    : 'text-rose-900 dark:text-rose-200'
                }`}
              >
                {validation.feedback}
              </h3>

              {lastReward && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200">
                    +{lastReward.xpDelta} XP
                  </span>
                  {lastReward.bambooDelta > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
                      +{lastReward.bambooDelta} 🎋
                    </span>
                  )}
                  {fastReflex && (
                    <span className="rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800 dark:bg-orange-950 dark:text-orange-200">
                      ⚡ Réflexe éclair !
                    </span>
                  )}
                  {lastReward.newBadges.map((bId) => {
                    const badge = BADGE_CATALOG.find((b) => b.id === bId);
                    return badge ? (
                      <span
                        key={bId}
                        className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-200"
                      >
                        {badge.emoji} Badge : {badge.title} !
                      </span>
                    ) : null;
                  })}
                </div>
              )}

              {validation.hint && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                  <span>{validation.hint}</span>
                </div>
              )}

              {!validation.isCorrect && (
                <div className="grid gap-2 pt-1 sm:grid-cols-2">
                  <div className="rounded-xl border border-rose-200 bg-white/80 p-3 dark:border-rose-900 dark:bg-slate-900/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-rose-600 dark:text-rose-400">
                      Ta réponse
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-800 dark:text-slate-100">
                      <ContentDisplay content={validation.userDisplay} />
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-white/80 p-3 dark:border-emerald-900 dark:bg-slate-900/80">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                      Réponse attendue
                    </div>
                    <div className="mt-1 text-base font-semibold text-slate-900 dark:text-white">
                      <ContentDisplay content={validation.expectedDisplay} />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {!validation.isCorrect && validation.decomposition && (
            <DecompositionPanel
              summary={validation.decomposition.summary}
              steps={validation.decomposition.steps}
              tree={validation.decomposition.tree}
            />
          )}

          <button
            type="button"
            onClick={handleNext}
            className={`mt-4 flex h-13 w-full items-center justify-center gap-2 rounded-2xl text-base font-extrabold text-white shadow-md transition active:scale-[0.99] ${
              validation.isCorrect
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            <span>{isLastQuestion ? 'Voir le bilan' : 'Question suivante'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </section>
      )}
    </div>
  );
}
