import { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  Compass,
  Crown,
  Flame,
  LayoutList,
  Lock,
  Sparkles,
  Star,
  Target,
  Trophy,
  Unlock,
} from 'lucide-react';
import { ArchipelagoMap } from '../components/ArchipelagoMap';
import { MascotAvatar } from '../components/MascotAvatar';
import { StarRating } from '../components/StarRating';
import {
  getAdventureSummary,
  getAllIslandStatuses,
  getIslandForModule,
  getMainQuestProgress,
  isLevelUnlocked,
} from '../core/adventure';

const QuestDiplomaModal = lazy(() =>
  import('../components/QuestDiplomaModal').then((m) => ({ default: m.QuestDiplomaModal })),
);
import { DAILY_QUEST_REWARDS, getDailyQuestPreview } from '../core/dailyQuest';
import { CURRICULUM_DOMAINS } from '../core/domains';
import { BADGE_CATALOG, SPECIES_CATALOG, getLevelInfo } from '../core/progression';
import { ACTIVE_MODULES, UPCOMING_MODULES, getModuleById } from '../core/registry';
import {
  getActiveMascotName,
  getLevelMastery,
  getModuleOverallMastery,
  getModuleStars,
  getTotalStars,
} from '../core/storage';
import type {
  AppState,
  CurriculumDomainId,
  Difficulty,
  IslandId,
  MathModule,
} from '../core/types';

interface HomeScreenProps {
  state: AppState;
  onSelectModule: (module: MathModule) => void;
  onOpenRewards: () => void;
  onStartLighthouse: (islandId: IslandId) => void;
  onStartDailyQuest: (length: 5 | 10) => void;
  onClaimEligibleChests: () => void;
}

export function HomeScreen({
  state,
  onSelectModule,
  onOpenRewards,
  onStartLighthouse,
  onStartDailyQuest,
  onClaimEligibleChests,
}: HomeScreenProps) {
  const [viewMode, setViewMode] = useState<'map' | 'domains'>('map');
  const [selectedDomain, setSelectedDomain] = useState<'all' | CurriculumDomainId>('all');
  const [diplomaOpen, setDiplomaOpen] = useState(false);

  const adventureSummary = getAdventureSummary(state);
  const questProgress = getMainQuestProgress(state);
  const islandStatuses = getAllIslandStatuses(state);
  const [selectedIslandId, setSelectedIslandId] = useState<IslandId>(
    adventureSummary.activeCompanionIslandId,
  );

  useEffect(() => {
    setSelectedIslandId(adventureSummary.activeCompanionIslandId);
  }, [state.profile.name, adventureSummary.activeCompanionIslandId]);

  const selectedIslandStatus =
    islandStatuses.find((s) => s.island.id === selectedIslandId) ?? islandStatuses[0]!;

  const levelInfo = getLevelInfo(state.progression.xp);
  const unlockedBadgesCount = Object.keys(state.progression.unlockedBadges).length;
  const totalStars = getTotalStars(state);
  const activeMascotName = getActiveMascotName(state);
  const dailyPreview = getDailyQuestPreview(state);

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
        ? `Coucou ${state.profile.name} ! ${questProgress.mascotStoryLine}`
        : questProgress.mascotStoryLine;

  const renderModuleCard = (mod: MathModule, islandLockedReason?: string) => {
    const overall = getModuleOverallMastery(state, mod.id);
    const modStars = getModuleStars(state, mod.id);
    const levels: Difficulty[] = [1, 2, 3];
    const domainMeta = CURRICULUM_DOMAINS.find((d) => d.id === mod.domain);
    const lockedByIsland = Boolean(islandLockedReason);

    return (
      <button
        key={mod.id}
        type="button"
        disabled={lockedByIsland}
        onClick={() => !lockedByIsland && onSelectModule(mod)}
        className={`group w-full rounded-2xl border p-5 text-left transition ${
          lockedByIsland
            ? 'cursor-not-allowed border-slate-200/80 bg-slate-50/80 opacity-75 dark:border-slate-800 dark:bg-slate-900/50'
            : 'mq-accent-card-hover border-slate-200/90 bg-white shadow-sm hover:shadow-md dark:border-slate-800 dark:bg-slate-900'
        }`}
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
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                <span>
                  {modStars.earned} / {modStars.max}
                </span>
              </span>
              {lockedByIsland && (
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  <Lock className="h-3 w-3" />
                  <span>{islandLockedReason}</span>
                </span>
              )}
            </div>
            <h3
              className={`text-xl font-extrabold ${
                lockedByIsland
                  ? 'text-slate-600 dark:text-slate-400'
                  : 'text-slate-900 group-hover:text-[var(--mq-accent)] dark:text-white'
              }`}
            >
              {mod.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">{mod.shortDescription}</p>
          </div>

          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition ${
              lockedByIsland
                ? 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                : 'mq-accent-btn group-hover:translate-x-0.5'
            }`}
          >
            {lockedByIsland ? <Lock className="h-5 w-5" /> : <ArrowRight className="h-5 w-5" />}
          </div>
        </div>

        {/* Barre de maîtrise globale */}
        <div className="mt-4">
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${Math.max(4, overall)}%`,
                backgroundImage: 'linear-gradient(90deg, var(--mq-hero-from), #10b981)',
              }}
            />
          </div>
        </div>

        {/* Détail des 3 niveaux */}
        <div className="mt-3 flex flex-wrap gap-2">
          {levels.map((lvl) => {
            const info = getLevelMastery(state, mod.id, lvl);
            const lvlLock = isLevelUnlocked(state, mod.id, lvl);
            const statusLabel =
              info.count === 0
                ? 'Nouveau'
                : info.stars >= 2
                  ? `${info.recentAccuracy ?? 0}%`
                  : info.count < 15
                    ? `${info.count}/15`
                    : `${info.recentAccuracy ?? 0}%`;

            return (
              <span
                key={lvl}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  !lvlLock.unlocked
                    ? 'border-slate-200 bg-slate-100/80 text-slate-500 dark:border-slate-800 dark:bg-slate-800/70 dark:text-slate-400'
                    : info.status === 'maitrise'
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      : info.status === 'en-progres'
                        ? 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
                }`}
              >
                {!lvlLock.unlocked && <Lock className="h-3 w-3" />}
                <span>N{lvl}</span>
                <StarRating stars={info.stars} size="xs" />
                <span className="opacity-85">• {lvlLock.unlocked ? statusLabel : 'Verrouillé'}</span>
              </span>
            );
          })}
        </div>
      </button>
    );
  };

  const selectedSpecies = SPECIES_CATALOG.find(
    (sp) => sp.id === selectedIslandStatus.island.mascotSpeciesId,
  );
  const chestPct = Math.min(
    100,
    Math.round(
      (selectedIslandStatus.starsEarned / selectedIslandStatus.island.chestThreshold) * 100,
    ),
  );

  return (
    <div className="space-y-6">
      {/* Bannière d'accueil cosy avec mascotte & progression XP */}
      <section className="mq-hero-gradient rounded-3xl p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={onOpenRewards}
              title={`Personnaliser ${activeMascotName}`}
              className="flex h-22 w-22 shrink-0 items-center justify-center rounded-3xl bg-white/20 p-1 shadow-inner backdrop-blur-xs transition hover:scale-105"
            >
              <MascotAvatar
                species={state.progression.equippedSpecies}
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

          <div className="flex flex-col gap-2.5 sm:min-w-80">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-2xl bg-white/15 px-2.5 py-2 text-center backdrop-blur-xs">
                <div className="flex items-center justify-center gap-1 text-[11px] text-white/90">
                  <Flame className="h-3.5 w-3.5" />
                  <span>Série</span>
                </div>
                <div className="mt-0.5 text-lg font-extrabold">{state.stats.currentStreak}</div>
              </div>
              <div className="rounded-2xl bg-white/15 px-2.5 py-2 text-center backdrop-blur-xs">
                <div className="flex items-center justify-center gap-1 text-[11px] text-white/90">
                  <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                  <span>Étoiles</span>
                </div>
                <div className="mt-0.5 text-lg font-extrabold">
                  {totalStars.earned}/{totalStars.max}
                </div>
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

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-white/95">
            <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
              🏝️ {adventureSummary.unlockedIslandsCount}/{adventureSummary.totalIslands} îles
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
              🔦 {adventureSummary.litLighthousesCount}/{adventureSummary.totalIslands} phares
            </span>
            <span className="rounded-full bg-white/15 px-3 py-1 backdrop-blur-xs">
              🧰 {adventureSummary.openedChestsCount}/{adventureSummary.totalIslands} coffres
            </span>
          </div>

          <button
            type="button"
            onClick={onOpenRewards}
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/20 px-3.5 py-1.5 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/30"
          >
            <Award className="h-3.5 w-3.5" />
            <span>Compagnon &amp; Trophées</span>
          </button>
        </div>
      </section>

      {/* Quête Quotidienne & Révision Adaptative */}
      <section className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-white p-4 shadow-sm sm:p-5 dark:border-amber-900/60 dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                <CalendarCheck2 className="h-3.5 w-3.5" />
                <span>Quête du jour • Révision adaptative</span>
              </span>
              {dailyPreview.completedToday ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                  ✅ Bonus du jour validé
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 dark:bg-slate-900 dark:text-emerald-300 dark:ring-emerald-800">
                  🎁 +{DAILY_QUEST_REWARDS[5].bamboos} ou +{DAILY_QUEST_REWARDS[10].bamboos} 🎋 aujourd’hui
                </span>
              )}
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                {dailyPreview.subtitle}
              </p>
            </div>

            {dailyPreview.focuses.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {dailyPreview.focuses.map((f) => (
                  <span
                    key={`${f.moduleId}-${f.difficulty}`}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold ${
                      f.signal === 'recent-mistakes'
                        ? 'border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200'
                        : f.signal === 'near-star'
                          ? 'border-amber-200 bg-white text-amber-900 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-200'
                          : 'border-slate-200 bg-white/80 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <Target className="h-3 w-3 shrink-0" />
                    <span>
                      {f.moduleTitle} (N{f.difficulty}) • {f.reasonLabel}
                    </span>
                  </span>
                ))}
              </div>
            )}

            {/* Bande 7 jours bienveillante */}
            <div className="flex flex-wrap items-center gap-3 pt-0.5">
              <div className="flex items-center gap-1" aria-label={`Régularité : ${dailyPreview.daysLast7} jours sur 7`}>
                {dailyPreview.recentDaysMask.map((d) => (
                  <div
                    key={d.dateKey}
                    title={d.dateKey}
                    className={`flex h-7 w-7 flex-col items-center justify-center rounded-lg text-[10px] font-extrabold transition ${
                      d.completed
                        ? 'bg-emerald-500 text-white shadow-xs'
                        : d.isToday
                          ? 'border border-dashed border-amber-400 bg-white text-amber-800 dark:bg-slate-900 dark:text-amber-200'
                          : 'bg-white/75 text-slate-400 ring-1 ring-slate-200/80 dark:bg-slate-900/70 dark:text-slate-500 dark:ring-slate-800'
                    }`}
                  >
                    {d.dayLabel}
                  </div>
                ))}
              </div>
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {dailyPreview.daysLast7}/7 j. cette semaine • {dailyPreview.totalCompleted} quête
                {dailyPreview.totalCompleted > 1 ? 's' : ''} au total
              </span>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2.5 sm:flex-nowrap">
            <button
              type="button"
              onClick={() => onStartDailyQuest(5)}
              className="mq-accent-btn flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-extrabold shadow-sm transition active:scale-[0.98] sm:flex-initial"
            >
              <span>Express (5 q.)</span>
              {!dailyPreview.completedToday && (
                <span className="rounded-full bg-white/20 px-2 py-0.5 text-[11px]">
                  +{DAILY_QUEST_REWARDS[5].bamboos} 🎋
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onStartDailyQuest(10)}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl border border-amber-300 bg-white px-4 text-sm font-extrabold text-amber-900 shadow-xs transition hover:bg-amber-50 active:scale-[0.98] sm:flex-initial dark:border-amber-700 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-slate-800"
            >
              <span>Complète (10 q.)</span>
              {!dailyPreview.completedToday && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                  +{DAILY_QUEST_REWARDS[10].bamboos} 🎋
                </span>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Sélecteur Carte Aventure / Liste par domaines */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setViewMode('map')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              viewMode === 'map'
                ? 'mq-accent-btn shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Compass className="h-4 w-4" />
            <span>Carte Aventure</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('domains')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
              viewMode === 'domains'
                ? 'mq-accent-btn shadow-xs'
                : 'text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <LayoutList className="h-4 w-4" />
            <span>Liste par domaines</span>
          </button>
        </div>

        {state.adventure.freeAccessMode && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">
            <Unlock className="h-3.5 w-3.5" />
            <span>Mode Accès libre actif</span>
          </span>
        )}
      </section>

      {viewMode === 'map' ? (
        <div className="space-y-5">
          {/* Bandeau Quête principale : La Quête des 6 Phares */}
          <section
            className={`rounded-3xl border p-4 shadow-sm sm:p-5 ${
              questProgress.isLegendVictory
                ? 'border-amber-300 bg-gradient-to-r from-amber-50 via-yellow-50/80 to-white dark:border-amber-700 dark:from-amber-950/45 dark:via-slate-900 dark:to-slate-900'
                : questProgress.isMainVictory
                  ? 'border-indigo-300 bg-gradient-to-r from-indigo-50 via-violet-50/70 to-white dark:border-indigo-800 dark:from-indigo-950/45 dark:via-slate-900 dark:to-slate-900'
                  : 'border-sky-200/80 bg-gradient-to-r from-sky-50/90 via-indigo-50/50 to-white dark:border-sky-900/60 dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-900'
            }`}
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-extrabold text-white dark:bg-white dark:text-slate-900">
                    {questProgress.isLegendVictory ? (
                      <Crown className="h-3.5 w-3.5 text-amber-400 dark:text-amber-600" />
                    ) : (
                      <Compass className="h-3.5 w-3.5 text-amber-300 dark:text-sky-600" />
                    )}
                    <span>{questProgress.questTitle}</span>
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900 dark:bg-amber-900/60 dark:text-amber-200">
                    🔦 {questProgress.litCount} / {questProgress.totalLighthouses} phares
                  </span>
                  {questProgress.victoryTitle && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      🏆 {questProgress.victoryTitle}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-slate-600 sm:text-sm dark:text-slate-300">
                  {questProgress.questPremise}
                </p>
              </div>

              {questProgress.isMainVictory && (
                <button
                  type="button"
                  onClick={() => setDiplomaOpen(true)}
                  className="mq-accent-btn flex h-10 shrink-0 items-center justify-center gap-2 rounded-2xl px-4 text-xs font-extrabold shadow-sm transition hover:brightness-105"
                >
                  <Trophy className="h-4 w-4" />
                  <span>Voir mon diplôme</span>
                </button>
              )}
            </div>

            {/* 6 lanternes cliquables + Prochain cap */}
            <div className="mt-3 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Avancement des 6 phares">
                {questProgress.beacons.map((b) => {
                  const isCurrent = selectedIslandStatus.island.id === b.islandId;
                  return (
                    <button
                      key={b.islandId}
                      type="button"
                      onClick={() => setSelectedIslandId(b.islandId)}
                      title={`${b.name} (${b.mathSubtitle}) — ${
                        b.lighthouseLit
                          ? 'Phare allumé'
                          : b.lighthouseUnlocked
                            ? 'Défi du Phare prêt !'
                            : b.accessible
                              ? 'Île ouverte'
                              : 'Île verrouillée'
                      }`}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-bold transition ${
                        b.lighthouseLit
                          ? 'border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-900/60 dark:text-amber-100'
                          : b.lighthouseUnlocked
                            ? 'border-sky-300 bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-900/60 dark:text-sky-100'
                            : b.accessible
                              ? 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              : 'border-slate-200/70 bg-slate-100/70 text-slate-400 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-500'
                      } ${isCurrent ? 'ring-2 ring-[var(--mq-accent)] ring-offset-1 dark:ring-offset-slate-950' : ''}`}
                    >
                      <span aria-hidden="true">
                        {b.lighthouseLit ? '🔦' : b.lighthouseUnlocked ? '✨' : b.accessible ? '🏮' : '🔒'}
                      </span>
                      <span>{b.shortName}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setSelectedIslandId(questProgress.nextTargetIslandId)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white/90 px-3 py-1.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-white dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-900"
              >
                <Target className="h-3.5 w-3.5 shrink-0 text-[var(--mq-accent)]" />
                <span>
                  <strong>Prochain cap :</strong> {questProgress.nextStepLabel}
                </span>
              </button>
            </div>
          </section>

          {/* Carte SVG de l'Archipel */}
          <ArchipelagoMap
            statuses={islandStatuses}
            selectedIslandId={selectedIslandStatus.island.id}
            activeCompanionIslandId={adventureSummary.activeCompanionIslandId}
            mascotName={activeMascotName}
            equippedSpecies={state.progression.equippedSpecies}
            equippedAccessory={state.progression.equippedAccessory}
            onSelectIsland={(id) => setSelectedIslandId(id)}
          />

          {/* Détail de l'île sélectionnée */}
          <section className="space-y-4 rounded-3xl border border-slate-200/90 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div
              className={`flex flex-wrap items-center justify-between gap-4 rounded-2xl border p-4 ${
                selectedIslandStatus.island.route === 'start'
                  ? 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/90 via-teal-50/60 to-white dark:border-emerald-900/60 dark:from-emerald-950/40 dark:via-slate-900 dark:to-slate-900'
                  : selectedIslandStatus.island.route === 'north'
                    ? 'border-sky-200/80 bg-gradient-to-br from-sky-50/90 via-cyan-50/60 to-white dark:border-sky-900/60 dark:from-sky-950/40 dark:via-slate-900 dark:to-slate-900'
                    : selectedIslandStatus.island.route === 'south'
                      ? 'border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-orange-50/60 to-white dark:border-amber-900/60 dark:from-amber-950/40 dark:via-slate-900 dark:to-slate-900'
                      : 'border-violet-200/80 bg-gradient-to-br from-violet-50/90 via-indigo-50/60 to-white dark:border-violet-900/60 dark:from-violet-950/40 dark:via-slate-900 dark:to-slate-900'
              }`}
            >
              <div className="flex flex-1 flex-wrap items-center gap-4">
                <img
                  src={`${import.meta.env.BASE_URL}assets/islands/${selectedIslandStatus.island.id}.webp`}
                  alt={selectedIslandStatus.island.name}
                  draggable={false}
                  className={`h-22 w-auto shrink-0 object-contain drop-shadow-md sm:h-26 ${
                    selectedIslandStatus.isAccessible ? '' : 'opacity-80 grayscale-[75%]'
                  }`}
                />
                <div className="min-w-48 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mq-accent-pill rounded-full px-2.5 py-0.5 text-xs font-extrabold">
                      Île {selectedIslandStatus.island.code} • {selectedIslandStatus.island.routeLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-500" />
                      <span>
                        {selectedIslandStatus.starsEarned} / {selectedIslandStatus.maxStars} ⭐
                      </span>
                    </span>
                    {selectedIslandStatus.isRevisionAccess && (
                      <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
                        Accès révision
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">
                    {selectedIslandStatus.island.name}
                  </h2>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--mq-accent-text)]">
                    Thème : {selectedIslandStatus.island.mathSubtitle}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300">
                    {selectedIslandStatus.island.description}
                  </p>
                </div>
              </div>

              {selectedSpecies && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white/90 px-3 py-2 shadow-xs dark:border-slate-800 dark:bg-slate-950/75">
                  <div className="h-10 w-10 shrink-0">
                    <MascotAvatar species={selectedSpecies.id} mood="happy" size="sm" />
                  </div>
                  <div className="text-xs">
                    <div className="font-bold text-slate-800 dark:text-slate-100">
                      {selectedSpecies.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {selectedIslandStatus.island.bonusSpeciesNote
                        ? `+ ${selectedIslandStatus.island.bonusSpeciesNote}`
                        : 'Compagnon de l’île'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Objectifs d'île : Phare & Coffre 75 % */}
            <div className="grid gap-3 sm:grid-cols-2">
              {/* Coffre 75 % */}
              <div
                className={`rounded-2xl border p-4 ${
                  selectedIslandStatus.chestOpened
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30'
                    : selectedIslandStatus.chestEligible
                      ? 'border-amber-300 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/40'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    🧰 Coffre au trésor (75 %)
                  </div>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:bg-slate-900 dark:text-emerald-300">
                    +{selectedIslandStatus.island.chestBamboos} 🎋
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {selectedIslandStatus.chestOpened
                    ? 'Coffre déjà ouvert ! Tes bambous bonus ont été crédités.'
                    : selectedIslandStatus.chestEligible
                      ? `Palier de ${selectedIslandStatus.island.chestThreshold} ⭐ atteint !`
                      : `Atteins ${selectedIslandStatus.starsEarned} / ${selectedIslandStatus.island.chestThreshold} ⭐ sur cette île pour l’ouvrir.`}
                </p>
                {!selectedIslandStatus.chestOpened && selectedIslandStatus.chestEligible ? (
                  <button
                    type="button"
                    onClick={onClaimEligibleChests}
                    className="mt-2.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-xs hover:bg-amber-700"
                  >
                    Ouvrir le coffre (+{selectedIslandStatus.island.chestBamboos} 🎋)
                  </button>
                ) : (
                  !selectedIslandStatus.chestOpened && (
                    <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${Math.max(4, chestPct)}%` }}
                      />
                    </div>
                  )
                )}
              </div>

              {/* Phare de l'Île */}
              <div
                className={`rounded-2xl border p-4 ${
                  selectedIslandStatus.lighthouseLit
                    ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                    : selectedIslandStatus.lighthouseUnlocked
                      ? 'border-sky-200 bg-sky-50/80 dark:border-sky-900 dark:bg-sky-950/30'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                    🔦 Phare de l’Île
                  </div>
                  <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs font-bold text-amber-700 dark:bg-slate-900 dark:text-amber-300">
                    {selectedIslandStatus.lighthouseLit ? 'Allumé ✨' : '+10 🎋'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                  {selectedIslandStatus.lighthouseLit
                    ? 'Phare allumé ! Tu peux rejouer le défi mixte (10 questions) pour t’entraîner.'
                    : selectedIslandStatus.lighthouseUnlocked
                      ? 'Défi prêt : réussis au moins 8 / 10 questions mélangées sur les chapitres de l’île.'
                      : `Débloque ⭐ dans chacun des ${selectedIslandStatus.island.moduleIds.length} chapitres de l’île (${selectedIslandStatus.chaptersWithAtLeastOneStar}/${selectedIslandStatus.island.moduleIds.length}).`}
                </p>
                {selectedIslandStatus.lighthouseUnlocked && (
                  <button
                    type="button"
                    onClick={() => onStartLighthouse(selectedIslandStatus.island.id)}
                    className={`mt-2.5 rounded-xl px-3.5 py-1.5 text-xs font-bold text-white shadow-xs transition ${
                      selectedIslandStatus.lighthouseLit
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-sky-600 hover:bg-sky-700'
                    }`}
                  >
                    {selectedIslandStatus.lighthouseLit
                      ? 'Rejouer le Défi du Phare (10 q.)'
                      : 'Lancer le Défi du Phare (10 q.)'}
                  </button>
                )}
              </div>
            </div>

            {/* Alerte verrouillage si l'île est fermée */}
            {!selectedIslandStatus.isAccessible && (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center gap-2 text-sm font-extrabold text-slate-800 dark:text-slate-100">
                  <Lock className="h-4 w-4 text-slate-500" />
                  <span>Île verrouillée — Comment la débloquer ?</span>
                </div>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs font-medium text-slate-600 dark:text-slate-300">
                  {selectedIslandStatus.missingReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                  Astuce révision : un parent peut ouvrir ponctuellement cette île dans les Réglages (Espace Parent).
                </p>
              </div>
            )}

            {/* Chapitres de l'île */}
            <div className="space-y-3 pt-1">
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Chapitres de cette île ({selectedIslandStatus.island.moduleIds.length})
              </h3>
              <div className="grid gap-3">
                {selectedIslandStatus.island.moduleIds.map((modId) => {
                  const mod = getModuleById(modId);
                  if (!mod) return null;
                  return renderModuleCard(
                    mod,
                    selectedIslandStatus.isAccessible
                      ? undefined
                      : selectedIslandStatus.missingReasons[0] ?? 'Île verrouillée',
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      ) : (
        <>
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
                  const island = getIslandForModule(mod.id);
                  const islStatus = island
                    ? islandStatuses.find((s) => s.island.id === island.id)
                    : undefined;
                  const lockReason =
                    islStatus && !islStatus.isAccessible
                      ? `${islStatus.island.name} • ${islStatus.missingReasons[0] ?? 'Verrouillée'}`
                      : undefined;
                  return renderModuleCard(mod, lockReason);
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
        </>
      )}

      {diplomaOpen && (
        <Suspense fallback={null}>
          <QuestDiplomaModal
            state={state}
            quest={questProgress}
            onClose={() => setDiplomaOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
}
