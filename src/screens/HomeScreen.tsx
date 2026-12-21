import { Suspense, lazy, useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarCheck2,
  Compass,
  Crown,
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
  LIGHTHOUSE_BAMBOO_BONUS,
  LIGHTHOUSE_XP_BONUS,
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
}

export function HomeScreen({
  state,
  onSelectModule,
  onOpenRewards,
  onStartLighthouse,
  onStartDailyQuest,
}: HomeScreenProps) {
  const [viewMode, setViewMode] = useState<'map' | 'domains'>('map');
  const [selectedDomain, setSelectedDomain] = useState<'all' | CurriculumDomainId>('all');
  const [dailyLength, setDailyLength] = useState<5 | 10>(5);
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
                width: `${overall > 0 ? Math.max(4, overall) : 0}%`,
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
                : info.stars >= info.maxStars || (info.maxStars === 3 && info.stars >= 2)
                  ? `${info.recentAccuracy ?? 0}%`
                  : info.count < info.targetCount
                    ? `${info.count}/${info.targetCount}`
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
                <StarRating stars={info.stars} maxStars={info.maxStars} size="xs" />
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

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Bannière d'accueil allégée (Bambous & Série restent dans le Header) */}
      <section className="mq-hero-gradient rounded-3xl p-4 text-white shadow-lg sm:p-5">
        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={onOpenRewards}
              aria-label={`Personnaliser ${activeMascotName}`}
              title={`Personnaliser ${activeMascotName}`}
              className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-slate-950/20 p-1 shadow-inner transition hover:scale-105 sm:h-18 sm:w-18"
            >
              <MascotAvatar
                species={state.progression.equippedSpecies}
                mood={state.stats.currentStreak >= 3 ? 'excited' : 'happy'}
                accessory={state.progression.equippedAccessory}
                size="md"
              />
            </button>

            <div className="min-w-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/25 px-2.5 py-0.5 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  Nv. {levelInfo.level} • {levelInfo.rankTitle}
                </span>
              </div>
              <h1 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
                Bonjour {state.profile.name} !
              </h1>
              <p className="mt-0.5 line-clamp-2 text-xs text-white/95 sm:text-sm">
                {welcomeMessage}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 sm:min-w-72">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-950/20 px-3 py-1.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-white/95">
                  <Star className="h-3.5 w-3.5 fill-amber-300 text-amber-200" />
                  <span>Étoiles</span>
                </div>
                <div className="text-base font-extrabold leading-tight">
                  {totalStars.earned}/{totalStars.max}
                </div>
              </div>
              <div className="rounded-xl bg-slate-950/20 px-3 py-1.5 text-center">
                <div className="flex items-center justify-center gap-1 text-[11px] font-semibold text-white/95">
                  <Trophy className="h-3.5 w-3.5" />
                  <span>Badges</span>
                </div>
                <div className="text-base font-extrabold leading-tight">
                  {unlockedBadgesCount}/{BADGE_CATALOG.length}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="min-w-0 flex-1 rounded-xl bg-slate-950/20 px-2.5 py-1.5">
                <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                  <span>{state.progression.xp} XP</span>
                  <span>
                    {levelInfo.currentLevelXp}/{levelInfo.nextLevelXp}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-black/25">
                  <div
                    className="h-full rounded-full bg-white transition-all duration-500"
                    style={{
                      width: `${levelInfo.progressPercent > 0 ? Math.max(4, levelInfo.progressPercent) : 0}%`,
                    }}
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={onOpenRewards}
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-slate-950/25 px-3 text-xs font-bold text-white transition hover:bg-slate-950/35"
              >
                <Award className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Trophées</span>
                <span className="sm:hidden">Compagnon</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sélecteur Carte Aventure / Liste par domaines */}
      <section className="flex flex-wrap items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Mode d’affichage des chapitres"
          className="inline-flex rounded-2xl border border-slate-200 bg-white p-1 shadow-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'map'}
            onClick={() => setViewMode('map')}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition sm:text-sm ${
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
            role="tab"
            aria-selected={viewMode === 'domains'}
            onClick={() => setViewMode('domains')}
            className={`inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3.5 text-xs font-bold transition sm:text-sm ${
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
        <div className="space-y-4">
          {/* Carte de l'Archipel immédiatement au-dessus du pli avec bandeau Phares intégré */}
          <ArchipelagoMap
            statuses={islandStatuses}
            selectedIslandId={selectedIslandStatus.island.id}
            activeCompanionIslandId={adventureSummary.activeCompanionIslandId}
            mascotName={activeMascotName}
            equippedSpecies={state.progression.equippedSpecies}
            equippedAccessory={state.progression.equippedAccessory}
            onSelectIsland={(id) => setSelectedIslandId(id)}
            headerSlot={
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3 py-1 text-xs font-extrabold text-white dark:bg-amber-400/20 dark:text-amber-200 dark:ring-1 dark:ring-amber-400/40">
                    {questProgress.isLegendVictory ? (
                      <Crown className="h-3.5 w-3.5 text-amber-400 dark:text-amber-300" />
                    ) : (
                      <Compass className="h-3.5 w-3.5 text-amber-300" />
                    )}
                    <span>{questProgress.questTitle}</span>
                  </span>
                  <span className="rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900 dark:bg-amber-900/75 dark:text-amber-100">
                    🔦 {questProgress.litCount} / {questProgress.totalLighthouses} phares
                  </span>
                  {questProgress.victoryTitle && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      🏆 {questProgress.victoryTitle}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedIslandId(questProgress.nextTargetIslandId)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    <Target className="h-3.5 w-3.5 shrink-0 text-[var(--mq-accent)]" />
                    <span>
                      <strong>Prochain cap :</strong> {questProgress.nextStepLabel}
                    </span>
                  </button>

                  {questProgress.isMainVictory && (
                    <button
                      type="button"
                      onClick={() => setDiplomaOpen(true)}
                      className="mq-accent-btn inline-flex min-h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 text-xs font-extrabold shadow-xs transition hover:brightness-105"
                    >
                      <Trophy className="h-3.5 w-3.5" />
                      <span>Voir mon diplôme</span>
                    </button>
                  )}
                </div>
              </div>
            }
          />

          {/* Quête Quotidienne compacte (1 CTA + sélecteur 5 q. / 10 q.) */}
          <section className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/90 via-orange-50/50 to-white p-4 shadow-sm sm:p-5 dark:border-amber-900/60 dark:from-amber-950/35 dark:via-slate-900 dark:to-slate-900">
            <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-extrabold text-amber-900 dark:bg-amber-900/75 dark:text-amber-100">
                    <CalendarCheck2 className="h-3.5 w-3.5" />
                    <span>Quête du jour</span>
                  </span>
                  {dailyPreview.completedToday ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      ✅ Validée aujourd’hui
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-200 dark:bg-slate-900 dark:text-emerald-300 dark:ring-emerald-800">
                      🎁 +{DAILY_QUEST_REWARDS[dailyLength].bamboos} 🎋 aujourd’hui
                    </span>
                  )}
                </div>

                <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                  {dailyPreview.subtitle}
                </p>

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
                              : 'bg-white/75 text-slate-500 ring-1 ring-slate-200/80 dark:bg-slate-900/70 dark:text-slate-400 dark:ring-slate-800'
                        }`}
                      >
                        {d.dayLabel}
                      </div>
                    ))}
                  </div>
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                    {dailyPreview.daysLast7}/7 j. • {dailyPreview.totalCompleted} quête
                    {dailyPreview.totalCompleted > 1 ? 's' : ''}
                  </span>
                </div>
              </div>

              <div className="flex shrink-0 flex-col gap-2 sm:flex-row sm:items-center">
                <div
                  role="group"
                  aria-label="Durée de la quête du jour"
                  className="inline-flex rounded-xl border border-amber-200 bg-white p-1 dark:border-amber-800/80 dark:bg-slate-900"
                >
                  {([5, 10] as const).map((len) => (
                    <button
                      key={len}
                      type="button"
                      aria-pressed={dailyLength === len}
                      onClick={() => setDailyLength(len)}
                      className={`min-h-10 rounded-lg px-3 text-xs font-extrabold transition ${
                        dailyLength === len
                          ? 'bg-amber-100 text-amber-950 dark:bg-amber-900/80 dark:text-amber-100'
                          : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                      }`}
                    >
                      {len} q.
                      {!dailyPreview.completedToday ? ` (+${DAILY_QUEST_REWARDS[len].bamboos})` : ''}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => onStartDailyQuest(dailyLength)}
                  className="mq-accent-btn flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-extrabold shadow-sm transition active:scale-[0.98]"
                >
                  <span>Lancer la quête</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </section>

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
                        ? `Gardien du Phare • + ${selectedIslandStatus.island.bonusSpeciesNote}`
                        : 'Gardien du Phare'}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Objectif d'île : Phare de l'Île (Niveau 2 complet requis) */}
            <div
              className={`rounded-2xl border p-4 ${
                selectedIslandStatus.lighthouseLit
                  ? 'border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/30'
                  : selectedIslandStatus.lighthouseUnlocked
                    ? 'border-sky-200 bg-sky-50/80 dark:border-sky-900 dark:bg-sky-950/30'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-slate-900 dark:text-white">
                  🔦 Phare de l’Île
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedSpecies && !selectedIslandStatus.lighthouseLit && (
                    <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800 dark:bg-purple-950/70 dark:text-purple-200">
                      🐾 Gardien : {selectedSpecies.label}
                    </span>
                  )}
                  <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold text-amber-700 dark:bg-slate-900 dark:text-amber-300">
                    {selectedIslandStatus.lighthouseLit
                      ? 'Allumé ✨'
                      : `+${LIGHTHOUSE_BAMBOO_BONUS} 🎋 • +${LIGHTHOUSE_XP_BONUS} XP`}
                  </span>
                </div>
              </div>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {selectedIslandStatus.lighthouseLit
                  ? 'Phare allumé ! Tu peux rejouer le défi mixte (10 questions) pour t’entraîner.'
                  : selectedIslandStatus.lighthouseUnlocked
                    ? 'Défi prêt : réussis au moins 8 / 10 questions mélangées sur les chapitres de l’île.'
                    : `Valide le Niveau 2 (⭐⭐) dans chaque chapitre de l’île (${selectedIslandStatus.chaptersReadyForLighthouse}/${selectedIslandStatus.island.moduleIds.length}) pour accéder au Phare.`}
              </p>

              {!selectedIslandStatus.lighthouseUnlocked && selectedIslandStatus.isAccessible && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {selectedIslandStatus.island.moduleIds.map((modId) => {
                    const mod = getModuleById(modId);
                    const n2Ready = getLevelMastery(state, modId, 2).stars >= 2;
                    return (
                      <span
                        key={modId}
                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                          n2Ready
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        <span aria-hidden="true">{n2Ready ? '✅' : '🔒'}</span>
                        <span>{mod?.title ?? modId}</span>
                      </span>
                    );
                  })}
                </div>
              )}

              {selectedIslandStatus.lighthouseUnlocked && (
                <button
                  type="button"
                  onClick={() => onStartLighthouse(selectedIslandStatus.island.id)}
                  className={`mt-2.5 min-h-11 rounded-xl px-4 py-2 text-xs font-bold text-white shadow-xs transition ${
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
          {/* Navigation par les 5 domaines officiels du Collège */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Programme Collège par domaines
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
                className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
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
                    className={`min-h-11 shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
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

          {/* Prochains chapitres du cursus Collège */}
          {filteredUpcoming.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Prochains chapitres du cursus Collège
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
