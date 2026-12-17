import { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ArrowRight, BookOpen, CheckCircle2, Flag, Lightbulb, XCircle } from 'lucide-react';
import { CascadeStepsInput } from '../components/CascadeStepsInput';
import { CartesianGridInput } from '../components/CartesianGridInput';
import { ChoiceCardsInput } from '../components/ChoiceCardsInput';
import { DecompositionPanel } from '../components/DecompositionPanel';
import { ExerciseVisualView } from '../components/ExerciseVisualView';
import { MascotBubble } from '../components/MascotBubble';
import { ContentDisplay } from '../components/MathDisplay';
import { MathEditor } from '../components/MathEditor';
import { MemoModal } from '../components/MemoModal';
import { MultiSelectChipsInput } from '../components/MultiSelectChipsInput';
import { NumberLineInput } from '../components/NumberLineInput';
import { SoftTimerBar } from '../components/SoftTimerBar';
import { WordBricksInput } from '../components/WordBricksInput';
import { getIslandById, getIslandForModule } from '../core/adventure';
import { getProgressiveHints } from '../core/exerciseHints';
import {
  generateUniqueExerciseForModule,
  getExerciseFingerprint,
  recordSeenFingerprint,
} from '../core/exerciseSession';
import { type CursorPosition, INITIAL_CURSOR, type MathToken } from '../core/mathTokens';
import { getModuleMemo } from '../core/moduleMemos';
import { BADGE_CATALOG, SPECIES_CATALOG } from '../core/progression';
import { getModuleById } from '../core/registry';
import {
  playChestOpened,
  playCorrect,
  playIncorrect,
  playLevelUp,
  playRewardUnlocked,
  playStarEarned,
  playStreakMilestone,
  playTap,
} from '../core/sound';
import type {
  BadgeId,
  CascadeAnswer,
  ChestOpenedEvent,
  Difficulty,
  Exercise,
  IslandId,
  IslandRoute,
  MascotAccessoryId,
  MascotSpeciesId,
  MathModule,
  PandaMood,
  SessionAttempt,
  SessionLength,
  StarGainEvent,
  ValidationResult,
  WordBrick,
} from '../core/types';

export interface AttemptRewardFeedback {
  xpDelta: number;
  bambooDelta: number;
  newBadges: BadgeId[];
  starGain: StarGainEvent | null;
  newSpecies?: MascotSpeciesId[];
  chestsOpened?: ChestOpenedEvent[];
  leveledUp?: boolean;
}

interface ExerciseScreenProps {
  module: MathModule;
  difficulty: Difficulty;
  mode: string;
  length: SessionLength;
  retryQueue?: Exercise[];
  exerciseQueue?: Exercise[];
  lighthouseIslandId?: IslandId;
  lighthouseIslandName?: string;
  isDailyQuest?: boolean;
  soundEnabled: boolean;
  timerEnabled: boolean;
  currentStreak: number;
  mascotName: string;
  equippedAccessory: MascotAccessoryId;
  equippedSpecies?: MascotSpeciesId;
  onAttemptRecorded: (attempt: SessionAttempt) => AttemptRewardFeedback;
  onFinishSession: (
    attempts: SessionAttempt[],
    bestStreakInSession: number,
    sessionRewards: {
      xpEarned: number;
      bamboosEarned: number;
      newBadges: BadgeId[];
      starsGained: StarGainEvent[];
      newSpecies: MascotSpeciesId[];
      chestsOpened: ChestOpenedEvent[];
    },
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
  exerciseQueue,
  lighthouseIslandId,
  lighthouseIslandName,
  isDailyQuest = false,
  soundEnabled,
  timerEnabled,
  currentStreak,
  mascotName,
  equippedAccessory,
  equippedSpecies = 'red-panda',
  onAttemptRecorded,
  onFinishSession,
  onAbort,
}: ExerciseScreenProps) {
  const isRetrySession = Boolean(retryQueue && retryQueue.length > 0);
  const isLighthouse = Boolean(lighthouseIslandName && exerciseQueue && exerciseQueue.length > 0);
  const hasPresetQueue = Boolean(exerciseQueue && exerciseQueue.length > 0);
  const targetCount = isRetrySession
    ? retryQueue!.length
    : hasPresetQueue
      ? exerciseQueue!.length
      : length === 'free'
        ? null
        : length;

  const seenFingerprintsRef = useRef<Set<string>>(new Set());
  const lastSkillTagRef = useRef<string | undefined>(undefined);

  const [questionIndex, setQuestionIndex] = useState(0);
  const [exercise, setExercise] = useState<Exercise>(() => {
    const initial = isRetrySession
      ? retryQueue![0]!
      : hasPresetQueue
        ? exerciseQueue![0]!
        : generateUniqueExerciseForModule(
            module,
            difficulty,
            mode,
            seenFingerprintsRef.current,
          );
    recordSeenFingerprint(seenFingerprintsRef.current, getExerciseFingerprint(initial));
    lastSkillTagRef.current = initial.skillTag;
    return initial;
  });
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
  const [sessionStarsGained, setSessionStarsGained] = useState<StarGainEvent[]>([]);
  const [sessionNewSpecies, setSessionNewSpecies] = useState<MascotSpeciesId[]>([]);
  const [sessionChestsOpened, setSessionChestsOpened] = useState<ChestOpenedEvent[]>([]);
  const [attempts, setAttempts] = useState<SessionAttempt[]>([]);
  const [sessionStreak, setSessionStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [revealedHintCount, setRevealedHintCount] = useState(0);
  const [memoOpen, setMemoOpen] = useState(false);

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
    setRevealedHintCount(0);
    setMemoOpen(false);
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
    const targetModule = getModuleById(exercise.moduleId) ?? module;
    const result = targetModule.validateAnswer(exercise, userAnswer);
    const hadTimer = Boolean(timerEnabled && exercise.inputConfig?.softTimerSeconds);
    setFastReflex(Boolean(result.isCorrect && hadTimer && timerRemainingRef.current > 0));

    const attempt: SessionAttempt = {
      exercise,
      result,
      timestamp: new Date().toISOString(),
      ...(revealedHintCount > 0
        ? { hintUsed: true, hintLevel: revealedHintCount }
        : {}),
    };

    const nextAttempts = [...attempts, attempt];
    setAttempts(nextAttempts);
    setValidation(result);

    const nextGlobalStreak = currentStreak + 1;
    if (result.isCorrect) {
      const nextSessionStreak = sessionStreak + 1;
      setSessionStreak(nextSessionStreak);
      setBestSessionStreak((prev) => Math.max(prev, nextSessionStreak));
    } else {
      setSessionStreak(0);
    }

    const reward = onAttemptRecorded(attempt);
    setLastReward(reward);
    setSessionXpEarned((prev) => prev + reward.xpDelta);
    setSessionBamboosEarned((prev) => prev + reward.bambooDelta);

    if (result.isCorrect) {
      if (reward.chestsOpened && reward.chestsOpened.length > 0) {
        playChestOpened(soundEnabled);
      } else if (reward.starGain) {
        playStarEarned(soundEnabled, reward.starGain.newStars);
      } else if (reward.leveledUp) {
        playLevelUp(soundEnabled);
      } else if (reward.newSpecies && reward.newSpecies.length > 0) {
        playRewardUnlocked(soundEnabled);
      } else if (CONFETTI_MILESTONES.has(nextGlobalStreak)) {
        playStreakMilestone(soundEnabled, nextGlobalStreak);
      } else {
        playCorrect(soundEnabled);
      }

      if (CONFETTI_MILESTONES.has(nextGlobalStreak)) {
        confetti({
          particleCount: 55,
          spread: 65,
          origin: { y: 0.72 },
          disableForReducedMotion: true,
        });
      }
      if (reward.leveledUp) {
        confetti({
          particleCount: 60,
          spread: 70,
          origin: { y: 0.72 },
          disableForReducedMotion: true,
        });
      }
    } else {
      playIncorrect(soundEnabled);
    }

    if (reward.newBadges.length > 0) {
      setSessionNewBadges((prev) => Array.from(new Set([...prev, ...reward.newBadges])));
    }
    if (reward.newSpecies && reward.newSpecies.length > 0) {
      setSessionNewSpecies((prev) => Array.from(new Set([...prev, ...reward.newSpecies!])));
      confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.7 },
        disableForReducedMotion: true,
      });
    }
    if (reward.chestsOpened && reward.chestsOpened.length > 0) {
      setSessionChestsOpened((prev) => {
        const seen = new Set(prev.map((c) => c.islandId));
        const additions = reward.chestsOpened!.filter((c) => !seen.has(c.islandId));
        return [...prev, ...additions];
      });
      confetti({
        particleCount: 80,
        spread: 80,
        origin: { y: 0.7 },
        colors: ['#f59e0b', '#10b981', '#fde047'],
        disableForReducedMotion: true,
      });
    }
    if (reward.starGain) {
      setSessionStarsGained((prev) => [...prev, reward.starGain!]);
      confetti({
        particleCount: 70,
        spread: 75,
        origin: { y: 0.7 },
        colors: ['#f59e0b', '#fbbf24', '#fef08a', '#10b981'],
        disableForReducedMotion: true,
      });
    }
  };

  const handleNext = () => {
    const nextIdx = questionIndex + 1;
    if (targetCount !== null && nextIdx >= targetCount) {
      onFinishSession(attempts, bestSessionStreak, {
        xpEarned: sessionXpEarned,
        bamboosEarned: sessionBamboosEarned,
        newBadges: sessionNewBadges,
        starsGained: sessionStarsGained,
        newSpecies: sessionNewSpecies,
        chestsOpened: sessionChestsOpened,
      });
      return;
    }

    setQuestionIndex(nextIdx);
    const nextEx = isRetrySession
      ? retryQueue![nextIdx]!
      : hasPresetQueue
        ? exerciseQueue![nextIdx]!
        : generateUniqueExerciseForModule(
            module,
            difficulty,
            mode,
            seenFingerprintsRef.current,
            { lastSkillTag: lastSkillTagRef.current },
          );
    lastSkillTagRef.current = nextEx.skillTag;
    resetInputsFor(nextEx);
  };

  // Touche Entrée pour passer à la question suivante quand le feedback est affiché
  useEffect(() => {
    if (!validation || memoOpen) return;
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
  const activeIsland = lighthouseIslandId
    ? getIslandById(lighthouseIslandId)
    : getIslandForModule(exercise.moduleId);
  const assetBase = import.meta.env.BASE_URL;
  const routeBannerStyles: Record<IslandRoute, string> = {
    start:
      'border-emerald-200/80 bg-gradient-to-r from-emerald-50/90 via-teal-50/60 to-white dark:border-emerald-900/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900',
    north:
      'border-sky-200/80 bg-gradient-to-r from-sky-50/90 via-cyan-50/60 to-white dark:border-sky-900/60 dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-900',
    south:
      'border-amber-200/80 bg-gradient-to-r from-amber-50/90 via-orange-50/60 to-white dark:border-amber-900/60 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900',
    final:
      'border-violet-200/80 bg-gradient-to-r from-violet-50/90 via-indigo-50/60 to-white dark:border-violet-900/60 dark:from-violet-950/40 dark:via-slate-900 dark:to-slate-900',
  };
  const lighthouseCorrectCount = attempts.filter((a) => a.result.isCorrect).length;
  const progressiveHints = getProgressiveHints(exercise);
  const activeMemo = getModuleMemo(exercise.moduleId);
  const visibleHints = progressiveHints.slice(0, revealedHintCount);
  const allHintsRevealed = revealedHintCount >= progressiveHints.length;

  return (
    <div className="space-y-4">
      {/* Bandeau d'immersion biome Île, Quête du jour ou Ascension du Phare */}
      {isDailyQuest ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/80 bg-gradient-to-r from-amber-50 via-orange-50/70 to-white px-4 py-2.5 shadow-xs dark:border-amber-800/70 dark:from-amber-950/50 dark:via-slate-900 dark:to-slate-900">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700 dark:text-amber-300">
              ✨ Quête du jour • Révision adaptative
            </div>
            <div className="text-sm font-extrabold text-slate-900 dark:text-white">
              {getModuleById(exercise.moduleId)?.title ?? exercise.moduleId}
            </div>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
            {attempts.filter((a) => a.result.isCorrect).length}/{targetCount ?? 5} réussies
          </span>
        </div>
      ) : isLighthouse && activeIsland ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-400/35 bg-gradient-to-r from-slate-900 via-sky-950 to-amber-950/90 px-4 py-2.5 text-white shadow-sm">
          <div className="flex items-center gap-3">
            <img
              src={`${assetBase}assets/islands/${activeIsland.id}.webp`}
              alt={activeIsland.name}
              draggable={false}
              className="h-12 w-16 shrink-0 object-contain drop-shadow"
            />
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                🗼 Ascension du Phare • Île {activeIsland.code}
              </div>
              <div className="text-sm font-extrabold sm:text-base">
                {lighthouseIslandName ?? activeIsland.name}
                <span className="ml-2 text-xs font-semibold text-amber-200/90">
                  — {activeIsland.mathSubtitle}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1">
            <span className="text-xs font-bold text-amber-200">
              {lighthouseCorrectCount} / 8 requises pour allumer le phare
            </span>
            <div className="flex items-center gap-1" aria-label={`Jauge phare : ${lighthouseCorrectCount} réussies`}>
              {Array.from({ length: targetCount ?? 10 }, (_, idx) => {
                const att = attempts[idx];
                const isThreshold = idx === 7;
                return (
                  <span
                    key={idx}
                    title={`Question ${idx + 1}${isThreshold ? ' (seuil 8/10)' : ''}`}
                    className={`h-3 w-3 rounded-full transition ${
                      att
                        ? att.result.isCorrect
                          ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.85)]'
                          : 'bg-rose-400/50'
                        : isThreshold
                          ? 'border-2 border-amber-300 bg-white/15'
                          : 'bg-white/20'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        activeIsland && (
          <div
            className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-2 ${routeBannerStyles[activeIsland.route]}`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <img
                src={`${assetBase}assets/islands/${activeIsland.id}.webp`}
                alt={activeIsland.name}
                draggable={false}
                className="h-11 w-14 shrink-0 object-contain drop-shadow-xs"
              />
              <div className="min-w-0">
                <div className="truncate text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Île {activeIsland.code} • {activeIsland.name} — {activeIsland.mathSubtitle}
                </div>
                <div className="truncate text-sm font-extrabold text-slate-900 dark:text-white">
                  {getModuleById(exercise.moduleId)?.title ?? module.title}
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* Barre supérieure de progression */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1">
          <div className="mb-1 flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-300">
            <span>
              {isRetrySession
                ? `Révision des erreurs • ${questionIndex + 1} / ${targetCount}`
                : isDailyQuest
                  ? `✨ Quête du jour • ${questionIndex + 1} / ${targetCount}`
                  : isLighthouse
                    ? `🔦 Phare — ${lighthouseIslandName} • ${questionIndex + 1} / ${targetCount}`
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
              className="mq-accent-progress h-full rounded-full transition-all duration-300"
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
                starsGained: sessionStarsGained,
                newSpecies: sessionNewSpecies,
                chestsOpened: sessionChestsOpened,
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
            species={equippedSpecies}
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
          <div className="flex flex-wrap items-center gap-2">
            <span className="mq-accent-pill rounded-full px-3 py-1 text-xs font-bold">
              {exercise.skillLabel}
            </span>
            {(isLighthouse || isDailyQuest) && (
              <span className="rounded-full bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-sky-700 dark:bg-sky-950 dark:text-sky-300">
                {getModuleById(exercise.moduleId)?.title ?? exercise.moduleId}
              </span>
            )}
          </div>

          {!validation && (
            <div className="flex flex-wrap items-center gap-2">
              {progressiveHints.length > 0 && (
                <button
                  type="button"
                  disabled={allHintsRevealed}
                  onClick={() => {
                    playTap(soundEnabled);
                    setRevealedHintCount((c) => Math.min(progressiveHints.length, c + 1));
                  }}
                  className="flex h-8 items-center gap-1.5 rounded-xl border border-amber-300/80 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 disabled:cursor-default disabled:opacity-60 dark:border-amber-700/70 dark:bg-amber-950/50 dark:text-amber-200 dark:hover:bg-amber-950"
                >
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>
                    {revealedHintCount === 0
                      ? 'Coup de pouce'
                      : !allHintsRevealed
                        ? `Indice ${revealedHintCount + 1}/${progressiveHints.length}`
                        : 'Indices affichés'}
                  </span>
                </button>
              )}

              {activeMemo && (
                <button
                  type="button"
                  onClick={() => {
                    playTap(soundEnabled);
                    setMemoOpen(true);
                  }}
                  className="flex h-8 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Mémo</span>
                </button>
              )}
            </div>
          )}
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

        {!validation && visibleHints.length > 0 && (
          <div className="mt-3 space-y-2 rounded-2xl border border-amber-200/90 bg-amber-50/90 p-3.5 text-xs text-amber-950 dark:border-amber-800/80 dark:bg-amber-950/45 dark:text-amber-100">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 font-extrabold text-amber-800 dark:text-amber-300">
                <Lightbulb className="h-4 w-4 shrink-0" />
                <span>
                  {visibleHints.length > 1 ? 'Coups de pouce' : 'Coup de pouce'}
                </span>
              </span>
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                Série conservée • XP légèrement ajustée
              </span>
            </div>
            <ul className="space-y-1.5 pl-1">
              {visibleHints.map((hintText, idx) => (
                <li key={idx} className="flex items-start gap-2 leading-relaxed">
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-200/80 text-[10px] font-extrabold text-amber-900 dark:bg-amber-900 dark:text-amber-200">
                    {idx + 1}
                  </span>
                  <span>{hintText}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Chrono bienveillant optionnel */}
      {timerEnabled && exercise.inputConfig?.softTimerSeconds && !validation && (
        <SoftTimerBar
          exerciseKey={exercise.id}
          seconds={exercise.inputConfig.softTimerSeconds}
          paused={Boolean(validation) || memoOpen}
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
              allowVariables={exercise.inputConfig?.allowVariables ?? false}
              allowPowers={exercise.inputConfig?.allowPowers ?? false}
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
                  {revealedHintCount > 0 && validation.isCorrect && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-200">
                      💡 Avec coup de pouce
                    </span>
                  )}
                  {lastReward.starGain && (
                    <span className="rounded-full border border-amber-300 bg-amber-100 px-3 py-0.5 text-xs font-extrabold text-amber-900 shadow-xs dark:border-amber-700 dark:bg-amber-950 dark:text-amber-200">
                      {lastReward.starGain.newStars === 3
                        ? '⭐⭐⭐ Maîtrise experte !'
                        : lastReward.starGain.newStars === 2
                          ? '⭐⭐ Niveau validé !'
                          : '⭐ Découverte !'}{' '}
                      (+{lastReward.starGain.bambooBonus} 🎋)
                    </span>
                  )}
                  {lastReward.chestsOpened &&
                    lastReward.chestsOpened.map((chest) => (
                      <span
                        key={chest.islandId}
                        className="rounded-full border border-emerald-300 bg-emerald-100 px-3 py-0.5 text-xs font-extrabold text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-200"
                      >
                        🧰 Coffre ouvert : {chest.islandName} (+{chest.bamboos} 🎋) !
                      </span>
                    ))}
                  {lastReward.newSpecies &&
                    lastReward.newSpecies.map((spId) => {
                      const sp = SPECIES_CATALOG.find((s) => s.id === spId);
                      return sp ? (
                        <span
                          key={spId}
                          className="rounded-full border border-purple-300 bg-purple-100 px-2.5 py-0.5 text-xs font-extrabold text-purple-900 dark:border-purple-700 dark:bg-purple-950 dark:text-purple-200"
                        >
                          🐾 Nouveau compagnon : {sp.label} ({sp.defaultName}) !
                        </span>
                      ) : null;
                    })}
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
                : 'mq-accent-btn'
            }`}
          >
            <span>{isLastQuestion ? 'Voir le bilan' : 'Question suivante'}</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </section>
      )}
      {memoOpen && activeMemo && (
        <MemoModal
          memo={activeMemo}
          onClose={() => setMemoOpen(false)}
          actionLabel="Retour à l’exercice"
        />
      )}
    </div>
  );
}
