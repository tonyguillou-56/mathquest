import { useEffect } from 'react';
import { Award, Crown, Flame, Sparkles, Star, Trophy, X } from 'lucide-react';
import type { MainQuestProgress } from '../core/adventure';
import { BACK_OVERLAY_EVENT } from '../core/capacitorBridge';
import { BADGE_CATALOG, getLevelInfo } from '../core/progression';
import { getActiveMascotName, getTotalStars } from '../core/storage';
import type { AppState } from '../core/types';
import { MascotAvatar } from './MascotAvatar';

interface QuestDiplomaModalProps {
  state: AppState;
  quest: MainQuestProgress;
  onClose: () => void;
}

export function QuestDiplomaModal({ state, quest, onClose }: QuestDiplomaModalProps) {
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

  const studentName = state.profile.name.trim() || 'Élève';
  const mascotName = getActiveMascotName(state);
  const totalStars = getTotalStars(state);
  const levelInfo = getLevelInfo(state.progression.xp);
  const unlockedBadgesCount = Object.keys(state.progression.unlockedBadges).length;
  const isLegend = quest.isLegendVictory;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quest-diploma-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`animate-pop-in relative flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border-2 bg-white shadow-2xl dark:bg-slate-900 ${
          isLegend
            ? 'border-amber-400 shadow-amber-500/20'
            : 'border-indigo-300 dark:border-indigo-700'
        }`}
      >
        {/* En-tête cérémoniel */}
        <div
          className={`relative px-6 py-5 text-white ${
            isLegend
              ? 'bg-gradient-to-r from-amber-600 via-orange-500 to-yellow-500'
              : 'bg-gradient-to-r from-indigo-700 via-violet-700 to-sky-600'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le diplôme"
            className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-xl bg-white/15 text-white transition hover:bg-white/25"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:text-left sm:gap-5">
            <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-3xl bg-white/20 p-1.5 shadow-inner backdrop-blur-xs">
              <MascotAvatar
                species={state.progression.equippedSpecies}
                mood="celebrate"
                accessory={state.progression.equippedAccessory}
                size="lg"
              />
            </div>
            <div className="mt-3 sm:mt-0">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold uppercase tracking-wider">
                {isLegend ? <Crown className="h-3.5 w-3.5" /> : <Trophy className="h-3.5 w-3.5" />}
                <span>Diplôme de l’Archipel • MathQuest 5ème</span>
              </div>
              <h2 id="quest-diploma-title" className="mt-2 text-2xl font-extrabold sm:text-3xl">
                {quest.victoryTitle ?? 'Maître des Phares'}
              </h2>
              <p className="mt-1 text-sm text-white/95">
                Décerné à <strong>{studentName}</strong> &amp; <strong>{mascotName}</strong>
              </p>
            </div>
          </div>
        </div>

        {/* Corps du diplôme */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5 sm:p-6">
          <div
            className={`rounded-2xl border p-4 text-sm leading-relaxed ${
              isLegend
                ? 'border-amber-200 bg-amber-50/80 text-amber-950 dark:border-amber-800 dark:bg-amber-950/35 dark:text-amber-100'
                : 'border-indigo-200 bg-indigo-50/70 text-indigo-950 dark:border-indigo-900 dark:bg-indigo-950/35 dark:text-indigo-100'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-amber-500" />
              <p>
                {isLegend
                  ? 'Exploit légendaire ! Non seulement les 6 phares illuminent tout l’Archipel et ont réveillé la Citadelle des Étoiles ainsi que le Petit Dragon Céleste, mais les 6 coffres au trésor ont également été ouverts.'
                  : 'La brume est entièrement dissipée ! En rallumant les 6 phares de l’Archipel, tu as réveillé la Citadelle des Étoiles et le Petit Dragon Céleste.'}
              </p>
            </div>
          </div>

          {/* Statistiques clés */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                <span>Étoiles</span>
              </div>
              <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                {totalStars.earned} / {totalStars.max}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                🔦 Phares
              </div>
              <div className="mt-1 text-lg font-extrabold text-amber-600 dark:text-amber-300">
                {quest.litCount} / {quest.totalLighthouses}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                🧰 Coffres
              </div>
              <div className="mt-1 text-lg font-extrabold text-emerald-600 dark:text-emerald-300">
                {quest.openedChestsCount} / {quest.totalChests}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-center dark:border-slate-800 dark:bg-slate-950/50">
              <div className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-500 dark:text-slate-400">
                <Award className="h-3.5 w-3.5 text-indigo-500" />
                <span>Niv. &amp; Badges</span>
              </div>
              <div className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white">
                Niv. {levelInfo.level} • {unlockedBadgesCount}/{BADGE_CATALOG.length}
              </div>
            </div>
          </div>

          {/* Les 6 îles éclairées */}
          <div className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Les 6 étapes de l’Archipel
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              {quest.beacons.map((b) => (
                <div
                  key={b.islandId}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-950/60"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-extrabold text-slate-900 dark:text-white">
                      {b.code} — {b.name}
                    </div>
                    <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                      {b.mathSubtitle}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 text-xs font-bold">
                    <span title="Phare">{b.lighthouseLit ? '🔦' : '🏮'}</span>
                    <span title="Coffre">{b.chestOpened ? '✨' : '🧰'}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Pied de modale */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 px-5 py-3.5 dark:border-slate-800">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-slate-400">
            <Flame className="h-3.5 w-3.5 text-orange-500" />
            <span>Meilleure série : {state.stats.bestStreak}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="mq-accent-btn rounded-xl px-4 py-2 text-sm font-bold shadow-xs"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
