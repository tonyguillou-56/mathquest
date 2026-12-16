import { useState } from 'react';
import { ArrowLeft, Play } from 'lucide-react';
import { getLevelMastery } from '../core/storage';
import type { AppState, Difficulty, MathModule, SessionLength } from '../core/types';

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

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Accueil</span>
        </button>
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
            {module.level}
          </span>
          <h1 className="text-xl font-extrabold text-slate-900 dark:text-white">
            {module.title}
          </h1>
        </div>
      </div>

      {/* Difficulté */}
      <section className="space-y-2.5">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
          1. Choisis ton niveau
        </h2>
        <div className="grid gap-2.5">
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.level;
            const info = getLevelMastery(state, module.id, opt.level);
            return (
              <button
                key={opt.level}
                type="button"
                onClick={() => setDifficulty(opt.level)}
                className={`flex items-center justify-between rounded-2xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/50'
                    : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div>
                  <div className="text-base font-bold text-slate-900 dark:text-white">
                    {opt.title}
                  </div>
                  <div className="text-sm text-slate-600 dark:text-slate-300">
                    {module.difficultyDescriptions?.[opt.level] ?? opt.fallbackSubtitle}
                  </div>
                </div>
                <span
                  className={`ml-3 shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
                    info.status === 'maitrise'
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                      : info.percent !== null
                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {info.percent !== null ? `${info.percent}%` : 'Nouveau'}
                </span>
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
            module.modes.length === 2 || module.modes.length === 4
              ? 'sm:grid-cols-2'
              : 'sm:grid-cols-3'
          }`}
        >
          {module.modes.map((m) => {
            const active = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMode(m.id)}
                className={`rounded-2xl border p-3.5 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-500/20 dark:border-indigo-400 dark:bg-indigo-950/50'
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
                    ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      <button
        type="button"
        onClick={() => onStart({ difficulty, mode, length })}
        className="flex h-14 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 text-lg font-extrabold text-white shadow-lg shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99]"
      >
        <Play className="h-5 w-5 fill-current" />
        <span>C’est parti !</span>
      </button>
    </div>
  );
}
