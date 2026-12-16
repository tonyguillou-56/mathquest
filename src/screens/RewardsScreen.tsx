import { useState } from 'react';
import { ArrowLeft, Award, Check, Lock, Palette, Shirt, Sparkles } from 'lucide-react';
import { RedPandaMascot } from '../components/RedPandaMascot';
import {
  ACCESSORY_CATALOG,
  BADGE_CATALOG,
  PALETTE_CATALOG,
  getLevelInfo,
} from '../core/progression';
import type {
  AppState,
  ColorPaletteId,
  MascotAccessoryId,
  PandaMood,
} from '../core/types';

interface RewardsScreenProps {
  state: AppState;
  onSelectAccessory: (id: MascotAccessoryId) => void;
  onSelectPalette: (id: ColorPaletteId) => void;
  onBack: () => void;
}

type RewardsTab = 'wardrobe' | 'themes' | 'badges';

const MOOD_PREVIEW_OPTIONS: Array<{ mood: PandaMood; label: string }> = [
  { mood: 'idle', label: 'Calme' },
  { mood: 'happy', label: 'Content' },
  { mood: 'excited', label: 'Enjoué' },
  { mood: 'encouraging', label: 'Motivant' },
  { mood: 'celebrate', label: 'Fête' },
];

export function RewardsScreen({
  state,
  onSelectAccessory,
  onSelectPalette,
  onBack,
}: RewardsScreenProps) {
  const [tab, setTab] = useState<RewardsTab>('wardrobe');
  const [previewMood, setPreviewMood] = useState<PandaMood>('happy');

  const levelInfo = getLevelInfo(state.progression.xp);
  const unlockedBadgeCount = Object.keys(state.progression.unlockedBadges).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-10 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Accueil</span>
        </button>

        <div className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-sm font-extrabold text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-700">
          <span aria-hidden="true">🎋</span>
          <span>{state.progression.bamboos} bambous disponibles</span>
        </div>
      </div>

      {/* Vitrine du compagnon */}
      <section className="mq-hero-gradient rounded-3xl p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-34 w-34 items-center justify-center rounded-3xl bg-white/20 p-2 shadow-inner backdrop-blur-xs">
              <RedPandaMascot
                mood={previewMood}
                accessory={state.progression.equippedAccessory}
                size="xl"
              />
            </div>
            <div className="flex flex-wrap justify-center gap-1">
              {MOOD_PREVIEW_OPTIONS.map((opt) => (
                <button
                  key={opt.mood}
                  type="button"
                  onClick={() => setPreviewMood(opt.mood)}
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold transition ${
                    previewMood === opt.mood
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-white/20 text-white hover:bg-white/30'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full flex-1 space-y-3 text-center sm:text-left">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
              <Sparkles className="h-3.5 w-3.5" />
              <span>
                Niveau {levelInfo.level} • {levelInfo.rankTitle}
              </span>
            </div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">
              {state.profile.mascotName} & tes trophées
            </h1>
            <p className="text-sm text-white/90">
              Gagne des bambous 🎋 à chaque bonne réponse pour habiller {state.profile.mascotName} et débloquer de nouveaux thèmes.
            </p>

            {/* Barre XP */}
            <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-xs">
              <div className="mb-1.5 flex items-center justify-between text-xs font-bold">
                <span>Expérience : {state.progression.xp} XP</span>
                <span>
                  {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP vers Nv.{levelInfo.level + 1}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-black/20">
                <div
                  className="h-full rounded-full bg-white transition-all duration-500"
                  style={{ width: `${Math.max(4, levelInfo.progressPercent)}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Onglets */}
      <div className="grid grid-cols-3 gap-2 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setTab('wardrobe')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition ${
            tab === 'wardrobe'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Shirt className="h-4 w-4" />
          <span>Garde-robe</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('themes')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition ${
            tab === 'themes'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Palette className="h-4 w-4" />
          <span>Thèmes</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('badges')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl text-sm font-bold transition ${
            tab === 'badges'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Award className="h-4 w-4" />
          <span>Badges ({unlockedBadgeCount}/{BADGE_CATALOG.length})</span>
        </button>
      </div>

      {/* Garde-robe */}
      {tab === 'wardrobe' && (
        <section className="grid gap-3 sm:grid-cols-2">
          {ACCESSORY_CATALOG.map((item) => {
            const unlocked = state.progression.unlockedAccessories.includes(item.id);
            const equipped = state.progression.equippedAccessory === item.id;
            const canAfford = state.progression.bamboos >= item.cost;

            return (
              <div
                key={item.id}
                className={`flex items-center gap-3.5 rounded-2xl border p-4 transition ${
                  equipped
                    ? 'border-orange-400 bg-orange-50/70 ring-2 ring-orange-400/25 dark:border-orange-500 dark:bg-orange-950/30'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-orange-50 dark:bg-slate-800">
                  <RedPandaMascot mood="idle" accessory={item.id} size="md" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-slate-900 dark:text-white">{item.label}</div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.description}</p>
                  <div className="mt-2.5">
                    {equipped ? (
                      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        <span>Équipé</span>
                      </span>
                    ) : unlocked ? (
                      <button
                        type="button"
                        onClick={() => onSelectAccessory(item.id)}
                        className="mq-accent-btn rounded-lg px-3 py-1.5 text-xs font-bold shadow-xs"
                      >
                        Équiper
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onSelectAccessory(item.id)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                      >
                        {!canAfford && <Lock className="h-3 w-3" />}
                        <span>Débloquer • 🎋 {item.cost}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Thèmes de couleurs */}
      {tab === 'themes' && (
        <section className="grid gap-3 sm:grid-cols-2">
          {PALETTE_CATALOG.map((palette) => {
            const unlocked = state.progression.unlockedPalettes.includes(palette.id);
            const active = state.settings.colorPalette === palette.id;
            const canAfford = state.progression.bamboos >= palette.cost;

            return (
              <div
                key={palette.id}
                className={`rounded-2xl border p-4 transition ${
                  active
                    ? 'border-orange-400 bg-orange-50/70 ring-2 ring-orange-400/25 dark:border-orange-500 dark:bg-orange-950/30'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{palette.label}</div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {palette.description}
                    </p>
                  </div>
                  <div className="flex -space-x-1.5">
                    {palette.previewColors.map((hex) => (
                      <span
                        key={hex}
                        className="h-7 w-7 rounded-full border-2 border-white shadow-xs dark:border-slate-900"
                        style={{ backgroundColor: hex }}
                      />
                    ))}
                  </div>
                </div>

                <div className="mt-3">
                  {active ? (
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      <Check className="h-3.5 w-3.5" />
                      <span>Thème actif</span>
                    </span>
                  ) : unlocked ? (
                    <button
                      type="button"
                      onClick={() => onSelectPalette(palette.id)}
                      className="mq-accent-btn rounded-lg px-3 py-1.5 text-xs font-bold shadow-xs"
                    >
                      Activer ce thème
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onSelectPalette(palette.id)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
                    >
                      {!canAfford && <Lock className="h-3 w-3" />}
                      <span>Débloquer • 🎋 {palette.cost}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}

      {/* Collection de badges */}
      {tab === 'badges' && (
        <section className="grid gap-3 sm:grid-cols-2">
          {BADGE_CATALOG.map((badge) => {
            const unlockedAt = state.progression.unlockedBadges[badge.id];
            const isUnlocked = Boolean(unlockedAt);

            return (
              <div
                key={badge.id}
                className={`flex items-center gap-3.5 rounded-2xl border p-4 transition ${
                  isUnlocked
                    ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                    : 'border-slate-200 bg-slate-100/70 opacity-75 dark:border-slate-800 dark:bg-slate-900/60'
                }`}
              >
                <div
                  className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                    isUnlocked
                      ? 'bg-white shadow-xs dark:bg-slate-900'
                      : 'bg-slate-200 grayscale dark:bg-slate-800'
                  }`}
                >
                  {badge.emoji}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{badge.title}</span>
                    {!isUnlocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400">{badge.description}</p>
                  {isUnlocked && (
                    <p className="mt-1 text-[11px] font-semibold text-amber-800 dark:text-amber-300">
                      Débloqué (+10 🎋)
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
