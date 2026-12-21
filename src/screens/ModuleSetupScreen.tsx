import { Suspense, lazy, useState } from 'react';
import { ArrowLeft, BookOpen, Lock, Play } from 'lucide-react';
import { StarRating } from '../components/StarRating';
import { getIslandForModule, getIslandStatus, isLevelUnlocked } from '../core/adventure';
import { getModuleMemo } from '../core/moduleMemos';
import { getLevelMastery } from '../core/storage';
import type { AppState, Difficulty, MathModule, SessionLength } from '../core/types';

const MemoModal = lazy(() =>
  import('../components/MemoModal').then((m) => ({ default: m.MemoModal })),
);

interface ModuleSetupScreenProps {
  module: MathModule;
  state: AppState;
  onBack: () => void;
  onStart: (config: { difficulty: Difficulty; mode: string; length: SessionLength }) => void;
}

const DIFFICULTY_OPTIONS: Array<{
  level: Difficulty;
  title: string;
  fallbackSubtitle: string;
}> = [
  {
    level: 1,
    title: 'Niveau 1 — Simple',
    fallbackSubtitle: 'Bases essentielles du chapitre et nombres simples',
  },
  {
    level: 2,
    title: 'Niveau 2 — Intermédiaire',
    fallbackSubtitle: 'Enchaînements intermédiaires et cas classiques',
  },
  {
    level: 3,
    title: 'Niveau 3 — Avancé',
    fallbackSubtitle: 'Cas complexes et pièges avancés du programme',
  },
];

const LENGTH_OPTIONS: Array<{ value: SessionLength; label: string }> = [
  { value: 5, label: '5 questions' },
  { value: 10, label: '10 questions' },
  { value: 15, label: '15 questions' },
  { value: 'free', label: 'Entraînement libre' },
];

export function ModuleSetupScreen({
  module,
  state,
  onBack,
  onStart,
}: ModuleSetupScreenProps) {
  const [difficulty, setDifficulty] = useState<Difficulty>(1);
  const [mode, setMode] = useState<string>(module.defaultMode);
  const [length, setLength] = useState<SessionLength>(10);
  const [memoOpen, setMemoOpen] = useState(false);

  const island = getIslandForModule(module.id);
  const islandStatus = island ? getIslandStatus(state, island.id) : null;
  const memo = getModuleMemo(module.id);

  const selectedLock = isLevelUnlocked(state, module.id, difficulty);
  const activeDifficulty: Difficulty = selectedLock.unlocked ? difficulty : 1;
  const canStart = isLevelUnlocked(state, module.id, activeDifficulty).unlocked;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Accueil</span>
          </button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mq-accent-text text-xs font-bold uppercase tracking-wider">
                {module.level}
                {island ? ` • Île ${island.code} : ${island.name} — ${island.mathSubtitle}` : ''}
              </span>
              {islandStatus?.isRevisionAccess && (
                <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  Accès révision
                </span>
              )}
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {module.title}
            </h1>
          </div>
        </div>

        {memo && (
          <button
            type="button"
            onClick={() => setMemoOpen(true)}
            className="mq-accent-pill flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold shadow-xs transition hover:brightness-95"
          >
            <BookOpen className="h-4 w-4" />
            <span>Mémo du chapitre</span>
          </button>
        )}
      </div>

      {/* Difficulté */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          1. Choisis ton niveau
        </h2>
        <div className="grid gap-2.5">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const lockInfo = isLevelUnlocked(state, module.id, opt.level);
            const active = activeDifficulty === opt.level && lockInfo.unlocked;
            const info = getLevelMastery(state, module.id, opt.level);
            const pillText = !lockInfo.unlocked
              ? 'Verrouillé'
              : info.maxStars === 3 && info.stars === 3
                ? `Expert • ${info.recentAccuracy ?? 0}%`
                : info.stars >= info.maxStars || (info.maxStars === 3 && info.stars === 2)
                  ? `Validé • ${info.recentAccuracy ?? 0}%`
                  : info.count > 0
                    ? info.count < info.targetCount
                      ? `${info.percent ?? 0}% (${info.count}/${info.targetCount})`
                      : `${info.recentAccuracy ?? 0}% (${info.count} q.)`
                    : 'Nouveau';

            return (
              <button
                key={opt.level}
                type="button"
                disabled={!lockInfo.unlocked}
                onClick={() => lockInfo.unlocked && setDifficulty(opt.level)}
                className={`flex items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                  !lockInfo.unlocked
                    ? 'cursor-not-allowed border-slate-200 bg-slate-50/80 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
                    : active
                      ? 'mq-accent-card-active'
                      : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                    {!lockInfo.unlocked && <Lock className="h-4 w-4 shrink-0 text-slate-500" />}
                    <span>{opt.title}</span>
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {module.difficultyDescriptions?.[opt.level] ?? opt.fallbackSubtitle}
                  </div>
                  <div className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                    {!lockInfo.unlocked ? lockInfo.reason : info.nextGoalHint}
                  </div>
                </div>
                <div className="ml-2 flex shrink-0 flex-col items-end gap-1">
                  <StarRating stars={info.stars} maxStars={info.maxStars} size="sm" />
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                      !lockInfo.unlocked
                        ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                        : info.status === 'maitrise'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                          : info.count > 0
                            ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                    }`}
                  >
                    {pillText}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Mode d'exercice */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          {module.modeSectionLabel ?? '2. Mode d’entraînement'}
        </h2>
        <div
          className={`grid gap-2.5 ${
            module.modes.length === 2 || module.modes.length === 4 || module.modes.length === 5
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-3'
          }`}
        >
          {module.modes.map((m, idx) => {
            const active = mode === m.id;
            const spanFull = module.modes.length === 5 && idx === 0;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  spanFull ? 'sm:col-span-2' : ''
                } ${
                  active
                    ? 'mq-accent-card-active'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="text-sm font-bold text-slate-900 dark:text-white">{m.label}</div>
                <div className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {m.description}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Longueur de session */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          3. Nombre de questions
        </h2>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {LENGTH_OPTIONS.map((opt) => {
            const active = length === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => setLength(opt.value)}
                className={`rounded-xl border px-3 py-3 text-sm font-bold transition ${
                  active
                    ? 'mq-accent-btn border-transparent shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      <div className="sticky bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-20 sm:static">
        <button
          type="button"
          disabled={!canStart}
          onClick={() => canStart && onStart({ difficulty: activeDifficulty, mode, length })}
          className="mq-accent-btn flex h-14 w-full items-center justify-center gap-2 rounded-2xl text-lg font-extrabold shadow-lg transition active:scale-[0.99] disabled:opacity-50"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>C’est parti !</span>
        </button>
      </div>

      {memoOpen && memo && (
        <Suspense fallback={null}>
          <MemoModal
            memo={memo}
            onClose={() => setMemoOpen(false)}
            actionLabel="Retour à la préparation"
          />
        </Suspense>
      )}
    </div>
  );
}
