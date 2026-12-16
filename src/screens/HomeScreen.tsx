import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Flame,
  Lock,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { RedPandaMascot } from '../components/RedPandaMascot';
import { CURRICULUM_DOMAINS } from '../core/domains';
import { BADGE_CATALOG, getLevelInfo } from '../core/progression';
import { ACTIVE_MODULES, UPCOMING_MODULES } from '../core/registry';
import { getLevelMastery, getModuleOverallMastery } from '../core/storage';
import type {
  AppState,
  CurriculumDomainId,
  Difficulty,
  MathModule,
} from '../core/types';

interface HomeScreenProps {
  state: AppState;
  onSelectModule: (module: MathModule) => void;
  onOpenRewards: () => void;
}

export function HomeScreen({ state, onSelectModule, onOpenRewards }: HomeScreenProps) {
  const [selectedDomain, setSelectedDomain] = useState<'all' | CurriculumDomainId>('all');

  const levelInfo = getLevelInfo(state.progression.xp);
  const unlockedBadgesCount = Object.keys(state.progression.unlockedBadges).length;

  const filteredActive =
    selectedDomain === 'all'
      ? ACTIVE_MODULES
      : ACTIVE_MODULES.filter((m) => (m.domain ?? 'nombres-calculs') === selectedDomain);

  const filteredUpcoming =
    selectedDomain === 'all'
      ? UPCOMING_MODULES
      : UPCOMING_MODULES.filter((u) => (u.domain ?? 'nombres-calculs') === selectedDomain);

  const welcomeMessage =
    state.stats.currentStreak >= 5
      ? `Incroyable série de ${state.stats.currentStreak} ! On continue sur cette lancée ?`
      : state.stats.totalAnswered === 0
        ? `Coucou ${state.profile.name} ! Choisis un chapitre pour gagner tes premiers bambous.`
        : `Prête pour une nouvelle série, ${state.profile.name} ? Tu gères !`;

  return (
    <div className="space-y-6">
      {/* Bannière d'accueil cosy avec mascotte panda roux & progression XP */}
      <section className="mq-hero-gradient rounded-3xl p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenRewards}
              title={`Personnaliser ${state.profile.mascotName}`}
              className="flex h-22 w-22 shrink-0 items-center justify-center rounded-3xl bg-white/20 p-1 shadow-inner backdrop-blur-xs transition hover:scale-105"
            >
              <RedPandaMascot
                mood={state.stats.currentStreak >= 3 ? 'excited' : 'happy'}
                accessory={state.progression.equippedAccessory}
                size="lg"
              />
            </button>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold backdrop-blur-xs">
                <Sparkles className="h-3.5 w-3.5" />
                <span>
                  Niveau {levelInfo.level} • {levelInfo.rankTitle}
                </span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Bonjour {state.profile.name} !
              </h1>
              <p className="mt-1 text-sm text-white/90">{welcomeMessage}</p>
            </div>
          </div>

          <div className="flex flex-col gap-2.5 sm:min-w-68">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/15 px-2.5 py-2 text-center backdrop-blur-xs">
                <div className="flex items-center justify-center gap-1 text-[11px] text-white/90">
                  <Flame className="h-3.5 w-3.5" />
                  <span>Série</span>
                </div>
                <div className="mt-0.5 text-lg font-extrabold">{state.stats.currentStreak}</div>
              </div>
              <button
                type="button"
                onClick={onOpenRewards}
                className="rounded-2xl bg-white/15 px-2.5 py-2 text-center backdrop-blur-xs transition hover:bg-white/25"
              >
                <div className="flex items-center justify-center gap-1 text-[11px] text-white/90">
                  <span aria-hidden="true">🎋</span>
                  <span>Bambous</span>
                </div>
                <div className="mt-0.5 text-lg font-extrabold">{state.progression.bamboos}</div>
              </button>
              <button
                type="button"
                onClick={onOpenRewards}
                className="rounded-2xl bg-white/15 px-2.5 py-2 text-center backdrop-blur-xs transition hover:bg-white/25"
              >
                <div className="flex items-center justify-center gap-1 text-[11px] text-white/90">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Badges</span>
                </div>
                <div className="mt-0.5 text-lg font-extrabold">
                  {unlockedBadgesCount}/{BADGE_CATALOG.length}
                </div>
              </button>
            </div>

            <div className="rounded-2xl bg-white/15 px-3 py-2 backdrop-blur-xs">
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                <span>{state.progression.xp} XP</span>
                <span>
                  {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp} XP
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-black/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onOpenRewards}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/30"
          >
            <Award className="h-3.5 w-3.5" />
            <span>Compagnon & Trophées</span>
          </button>
        </div>
      </section>

      {/* Navigation par les 5 domaines officiels de 5ème */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Programme 5ème par domaines
          </h2>
          <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {ACTIVE_MODULES.length} module{ACTIVE_MODULES.length > 1 ? 's' : ''} actif
            {ACTIVE_MODULES.length > 1 ? 's' : ''}
          </span>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedDomain('all')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
              selectedDomain === 'all'
                ? 'mq-accent-btn shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            Tous les domaines
          </button>
          {CURRICULUM_DOMAINS.map((dom) => {
            const activeCount = ACTIVE_MODULES.filter(
              (m) => (m.domain ?? 'nombres-calculs') === dom.id,
            ).length;
            const selected = selectedDomain === dom.id;
            return (
              <button
                key={dom.id}
                type="button"
                onClick={() => setSelectedDomain(dom.id)}
                className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  selected
                    ? 'mq-accent-btn shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {dom.shortLabel}
                {activeCount > 0 ? ` (${activeCount})` : ''}
              </button>
            );
          })}
        </div>
      </section>

      {/* Chapitres actifs */}
      {filteredActive.length > 0 ? (
        <section className="space-y-3">
          <div className="grid gap-4">
            {filteredActive.map((mod) => {
              const overall = getModuleOverallMastery(state, mod.id);
              const levels: Difficulty[] = [1, 2, 3];
              const domainMeta = CURRICULUM_DOMAINS.find((d) => d.id === mod.domain);

              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onSelectModule(mod)}
                  className="group w-full rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-sm transition hover:border-orange-400 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-500"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="mq-accent-pill inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold">
                          <BookOpen className="h-3.5 w-3.5" />
                          {mod.level}
                        </span>
                        {domainMeta && (
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                            {domainMeta.shortLabel}
                          </span>
                        )}
                        <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                          Maîtrise : {overall}%
                        </span>
                      </div>
                      <h3 className="text-xl font-extrabold text-slate-900 group-hover:text-orange-600 dark:text-white dark:group-hover:text-orange-400">
                        {mod.title}
                      </h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300">
                        {mod.shortDescription}
                      </p>
                    </div>

                    <div className="mq-accent-btn flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition group-hover:translate-x-0.5">
                      <ArrowRight className="h-5 w-5" />
                    </div>
                  </div>

                  {/* Barre de maîtrise globale */}
                  <div className="mt-4">
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-orange-400 to-emerald-500 transition-all duration-500"
                        style={{ width: `${Math.max(4, overall)}%` }}
                      />
                    </div>
                  </div>

                  {/* Détail des 3 niveaux */}
                  <div className="mt-3 flex flex-wrap gap-2">
                    {levels.map((lvl) => {
                      const info = getLevelMastery(state, mod.id, lvl);
                      return (
                        <span
                          key={lvl}
                          className={`rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                            info.status === 'maitrise'
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                              : info.status === 'en-progres'
                                ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                                : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                          }`}
                        >
                          N{lvl} : {info.percent !== null ? `${info.percent}%` : 'Nouveau'}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
          Aucun module actif encore dans ce domaine — découvre les prochains chapitres ci-dessous !
        </div>
      )}

      {/* Prochains chapitres du cursus 5ème */}
      {filteredUpcoming.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Prochains chapitres du cursus 5ème
          </h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {filteredUpcoming.map((up) => {
              const domainMeta = CURRICULUM_DOMAINS.find((d) => d.id === up.domain);
              return (
                <div
                  key={up.id}
                  className="rounded-2xl border border-dashed border-slate-300 bg-white/60 p-4 opacity-85 dark:border-slate-800 dark:bg-slate-900/50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-slate-200/80 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                      {domainMeta ? domainMeta.shortLabel : up.level} • Bientôt
                    </span>
                    <Lock className="h-4 w-4 text-slate-400" />
                  </div>
                  <h3 className="mt-2 text-base font-bold text-slate-700 dark:text-slate-300">
                    {up.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {up.shortDescription}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
