import { useState } from 'react';
import {
  ArrowLeft,
  Award,
  Check,
  Lock,
  Palette,
  PawPrint,
  Pencil,
  Shirt,
  Sparkles,
  X,
} from 'lucide-react';
import { MascotAvatar } from '../components/MascotAvatar';
import {
  ACCESSORY_CATALOG,
  BADGE_CATALOG,
  BADGE_TIER_BAMBOOS,
  BADGE_TIER_LABELS,
  PALETTE_CATALOG,
  SPECIES_CATALOG,
  getBadgeById,
  getBadgeProgress,
  getLevelInfo,
  getSpeciesProgress,
} from '../core/progression';
import { getActiveMascotName } from '../core/storage';
import type {
  AppState,
  BadgeId,
  BadgeTier,
  ColorPaletteId,
  MascotAccessoryId,
  MascotSpeciesId,
  PandaMood,
} from '../core/types';

interface RewardsScreenProps {
  state: AppState;
  onSelectAccessory: (id: MascotAccessoryId) => void;
  onSelectPalette: (id: ColorPaletteId) => void;
  onSelectSpecies: (id: MascotSpeciesId) => void;
  onRenameSpecies: (id: MascotSpeciesId, newName: string) => void;
  onSelectFeaturedBadge: (badgeId: BadgeId | null) => void;
  onBack: () => void;
}

type RewardsTab = 'companions' | 'wardrobe' | 'themes' | 'badges';
type BadgeFilter = 'all' | 'unlocked' | BadgeTier;

const MOOD_PREVIEW_OPTIONS: Array<{ mood: PandaMood; label: string }> = [
  { mood: 'idle', label: 'Calme' },
  { mood: 'happy', label: 'Content' },
  { mood: 'excited', label: 'Enjoué' },
  { mood: 'encouraging', label: 'Motivant' },
  { mood: 'celebrate', label: 'Fête' },
];

const TIER_PILL_STYLES: Record<BadgeTier, string> = {
  bronze:
    'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-700',
  silver:
    'bg-slate-200 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
  gold:
    'bg-yellow-100 text-yellow-900 border-yellow-400 dark:bg-yellow-950/70 dark:text-yellow-200 dark:border-yellow-600',
};

export function RewardsScreen({
  state,
  onSelectAccessory,
  onSelectPalette,
  onSelectSpecies,
  onRenameSpecies,
  onSelectFeaturedBadge,
  onBack,
}: RewardsScreenProps) {
  const [tab, setTab] = useState<RewardsTab>('companions');
  const [previewMood, setPreviewMood] = useState<PandaMood>('happy');
  const [badgeFilter, setBadgeFilter] = useState<BadgeFilter>('all');
  const [editingSpecies, setEditingSpecies] = useState<MascotSpeciesId | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const levelInfo = getLevelInfo(state.progression.xp);
  const unlockedBadgeCount = Object.keys(state.progression.unlockedBadges).length;
  const featuredBadge = getBadgeById(state.profile.featuredBadgeId);
  const activeSpecies = state.progression.equippedSpecies ?? 'red-panda';
  const activeSpeciesMeta =
    SPECIES_CATALOG.find((s) => s.id === activeSpecies) ?? SPECIES_CATALOG[0]!;
  const activeMascotName = getActiveMascotName(state);

  const filteredBadges = BADGE_CATALOG.filter((b) => {
    const isUnlocked = Boolean(state.progression.unlockedBadges[b.id]);
    if (badgeFilter === 'unlocked') return isUnlocked;
    if (badgeFilter === 'bronze' || badgeFilter === 'silver' || badgeFilter === 'gold') {
      return b.tier === badgeFilter;
    }
    return true;
  });

  const startRename = (id: MascotSpeciesId, currentName: string) => {
    setEditingSpecies(id);
    setRenameDraft(currentName);
  };

  const commitRename = (id: MascotSpeciesId) => {
    onRenameSpecies(id, renameDraft);
    setEditingSpecies(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-sm font-semibold text-slate-700 shadow-xs hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Accueil</span>
        </button>

        <div className="flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-sm font-extrabold text-emerald-900 ring-1 ring-emerald-300 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-700">
          <span aria-hidden="true">🎋</span>
          <span>{state.progression.bamboos} bambous disponibles</span>
        </div>
      </div>

      {/* Vitrine du compagnon actif */}
      <section className="mq-hero-gradient rounded-3xl p-5 text-white shadow-lg sm:p-6">
        <div className="flex flex-col items-center gap-5 sm:flex-row">
          <div className="flex flex-col items-center gap-2">
            <div className="flex h-34 w-34 items-center justify-center rounded-3xl bg-white/20 p-2 shadow-inner backdrop-blur-xs">
              <MascotAvatar
                species={activeSpecies}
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
                  className={`min-h-9 rounded-full px-3 py-1 text-xs font-bold transition ${
                    previewMood === opt.mood
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'bg-slate-950/25 text-white hover:bg-slate-950/35'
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
              {activeMascotName} & tes trophées
            </h1>
            <p className="text-sm text-white/90">
              Compagnon actif : <strong>{activeSpeciesMeta.label}</strong>. Gagne des bambous 🎋 et des étoiles ⭐ pour habiller {activeMascotName}, personnaliser l’app et débloquer de nouveaux animaux !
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
                  style={{ width: `${levelInfo.progressPercent > 0 ? Math.max(4, levelInfo.progressPercent) : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Onglets */}
      <div
        role="tablist"
        aria-label="Catégories de récompenses"
        className="grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xs sm:grid-cols-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'companions'}
          onClick={() => setTab('companions')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition sm:text-sm ${
            tab === 'companions'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <PawPrint className="h-4 w-4 shrink-0" />
          <span>
            Compagnons ({state.progression.unlockedSpecies.length}/{SPECIES_CATALOG.length})
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'wardrobe'}
          onClick={() => setTab('wardrobe')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition sm:text-sm ${
            tab === 'wardrobe'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Shirt className="h-4 w-4 shrink-0" />
          <span>Garde-robe</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'themes'}
          onClick={() => setTab('themes')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition sm:text-sm ${
            tab === 'themes'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Palette className="h-4 w-4 shrink-0" />
          <span>Thèmes ({PALETTE_CATALOG.length})</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'badges'}
          onClick={() => setTab('badges')}
          className={`flex h-11 items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition sm:text-sm ${
            tab === 'badges'
              ? 'mq-accent-btn shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
          }`}
        >
          <Award className="h-4 w-4 shrink-0" />
          <span>
            Trophées ({unlockedBadgeCount}/{BADGE_CATALOG.length})
          </span>
        </button>
      </div>

      {/* Onglet Compagnons */}
      {tab === 'companions' && (
        <section className="grid gap-3.5 sm:grid-cols-2">
          {SPECIES_CATALOG.map((sp) => {
            const progress = getSpeciesProgress(state, sp.id);
            const isEquipped = activeSpecies === sp.id;
            const customName = state.progression.mascotNames[sp.id] ?? sp.defaultName;
            const isEditing = editingSpecies === sp.id;

            return (
              <div
                key={sp.id}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 transition ${
                  isEquipped
                    ? 'mq-accent-card-active'
                    : progress.unlocked
                      ? 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                      : 'border-slate-200 bg-slate-100/80 opacity-85 dark:border-slate-800 dark:bg-slate-900/60'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-18 w-18 shrink-0 items-center justify-center rounded-2xl ${
                      progress.unlocked
                        ? 'mq-accent-well bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.9),transparent_72%)] shadow-inner dark:bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.12),transparent_72%)]'
                        : 'bg-slate-200 grayscale dark:bg-slate-800'
                    }`}
                  >
                    <MascotAvatar
                      species={sp.id}
                      mood={isEquipped ? 'happy' : 'idle'}
                      accessory={progress.unlocked ? state.progression.equippedAccessory : 'none'}
                      size="md"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                        {sp.label}
                      </span>
                      {!progress.unlocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                    </div>

                    {progress.unlocked ? (
                      isEditing ? (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            commitRename(sp.id);
                          }}
                          className="mt-1 flex items-center gap-1.5"
                        >
                          <input
                            type="text"
                            maxLength={24}
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            aria-label={`Renommer ${sp.label}`}
                            autoFocus
                            className="min-h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-[var(--mq-accent)] focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                          />
                          <button
                            type="submit"
                            aria-label="Valider le nom"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingSpecies(null)}
                            aria-label="Annuler"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </form>
                      ) : (
                        <div className="mt-0.5 flex items-center gap-1">
                          <span className="truncate text-lg font-extrabold text-slate-900 dark:text-white">
                            {customName}
                          </span>
                          <button
                            type="button"
                            onClick={() => startRename(sp.id, customName)}
                            title={`Renommer ${customName}`}
                            aria-label={`Renommer ${customName}`}
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="mt-0.5 text-base font-extrabold text-slate-700 dark:text-slate-300">
                        {sp.defaultName}
                      </div>
                    )}

                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {sp.description}
                    </p>
                  </div>
                </div>

                {progress.unlocked ? (
                  <div className="flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2.5 dark:border-slate-800">
                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      {sp.unlockLabel}
                    </span>
                    {isEquipped ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                        <Check className="h-3.5 w-3.5" />
                        <span>Actif</span>
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectSpecies(sp.id)}
                        className="mq-accent-btn min-h-11 shrink-0 rounded-xl px-4 text-xs font-bold shadow-xs"
                      >
                        Choisir
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1.5 border-t border-slate-200/80 pt-2.5 dark:border-slate-800">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      <span>{progress.hint}</span>
                      <span>{progress.percent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-amber-500 transition-all duration-500"
                        style={{ width: `${progress.percent > 0 ? Math.max(4, progress.percent) : 0}%` }}
                      />
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {sp.unlockLabel}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </section>
      )}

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
                    ? 'mq-accent-card-active'
                    : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
                }`}
              >
                <div className="mq-accent-well flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.9),transparent_72%)] shadow-inner dark:bg-[radial-gradient(circle_at_50%_38%,rgba(255,255,255,0.12),transparent_72%)]">
                  <MascotAvatar
                    species={activeSpecies}
                    mood="idle"
                    accessory={item.id}
                    size="md"
                  />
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
                        className="mq-accent-btn min-h-11 rounded-xl px-4 text-xs font-bold shadow-xs"
                      >
                        Équiper
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canAfford}
                        onClick={() => onSelectAccessory(item.id)}
                        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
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
          {PALETTE_CATALOG.map((palette, idx) => {
            const unlocked = state.progression.unlockedPalettes.includes(palette.id);
            const active = state.settings.colorPalette === palette.id;
            const canAfford = state.progression.bamboos >= palette.cost;
            const spanFull = PALETTE_CATALOG.length % 2 === 1 && idx === 0;

            return (
              <div
                key={palette.id}
                className={`rounded-2xl border p-4 transition ${
                  spanFull ? 'sm:col-span-2' : ''
                } ${
                  active
                    ? 'mq-accent-card-active'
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
                      className="mq-accent-btn min-h-11 rounded-xl px-4 text-xs font-bold shadow-xs"
                    >
                      Activer ce thème
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => onSelectPalette(palette.id)}
                      className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 text-xs font-bold text-white shadow-xs transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500 dark:bg-emerald-600 dark:hover:bg-emerald-500 dark:disabled:bg-slate-800 dark:disabled:text-slate-500"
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

      {/* Collection de badges avec raretés & barres de progrès */}
      {tab === 'badges' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="text-xs">
              <div className="font-bold text-slate-800 dark:text-slate-100">
                Badge affiché sur ma carte de connexion
              </div>
              <div className="mt-0.5 text-slate-500 dark:text-slate-400">
                {featuredBadge ? (
                  <span className="inline-flex items-center gap-1 font-bold text-amber-800 dark:text-amber-300">
                    <span>{featuredBadge.emoji}</span>
                    <span>{featuredBadge.title}</span>
                  </span>
                ) : (
                  'Aucun badge affiché (optionnel — tu peux en choisir un ci-dessous).'
                )}
              </div>
            </div>
            {featuredBadge && (
              <button
                type="button"
                onClick={() => onSelectFeaturedBadge(null)}
                className="min-h-11 rounded-xl border border-slate-200 px-3.5 text-xs font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Retirer de ma carte
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'all', label: `Tous (${BADGE_CATALOG.length})` },
                { id: 'unlocked', label: `Débloqués (${unlockedBadgeCount})` },
                { id: 'bronze', label: 'Bronze (+3 🎋)' },
                { id: 'silver', label: 'Argent (+6 🎋)' },
                { id: 'gold', label: 'Or (+12 🎋)' },
              ] as Array<{ id: BadgeFilter; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setBadgeFilter(f.id)}
                className={`min-h-11 rounded-full px-4 text-xs font-bold transition ${
                  badgeFilter === f.id
                    ? 'mq-accent-btn shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {filteredBadges.map((badge) => {
              const progress = getBadgeProgress(state, badge.id);
              const bambooGain = BADGE_TIER_BAMBOOS[badge.tier];

              return (
                <div
                  key={badge.id}
                  className={`flex items-start gap-3.5 rounded-2xl border p-4 transition ${
                    progress.unlocked
                      ? 'border-amber-300 bg-amber-50/70 dark:border-amber-800 dark:bg-amber-950/30'
                      : 'border-slate-200 bg-white/80 dark:border-slate-800 dark:bg-slate-900/70'
                  }`}
                >
                  <div
                    className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-2xl ${
                      progress.unlocked
                        ? 'bg-white shadow-xs dark:bg-slate-900'
                        : 'bg-slate-200 grayscale dark:bg-slate-800'
                    }`}
                  >
                    {badge.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5">
                        <span className="font-bold text-slate-900 dark:text-white">
                          {badge.title}
                        </span>
                        {!progress.unlocked && <Lock className="h-3.5 w-3.5 text-slate-400" />}
                      </div>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-extrabold uppercase ${TIER_PILL_STYLES[badge.tier]}`}
                      >
                        {BADGE_TIER_LABELS[badge.tier]} • +{bambooGain} 🎋
                      </span>
                    </div>

                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {badge.description}
                    </p>

                    {progress.unlocked ? (
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                          ✓ Débloqué (+{bambooGain} 🎋)
                        </p>
                        {state.profile.featuredBadgeId === badge.id ? (
                          <button
                            type="button"
                            onClick={() => onSelectFeaturedBadge(null)}
                            className="inline-flex items-center gap-1 rounded-lg bg-amber-200/80 px-2 py-0.5 text-[11px] font-bold text-amber-950 hover:bg-amber-300/80 dark:bg-amber-900/60 dark:text-amber-200"
                          >
                            <Check className="h-3 w-3" />
                            <span>Sur ma carte</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onSelectFeaturedBadge(badge.id)}
                            className="rounded-lg border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-bold text-amber-900 hover:bg-amber-50 dark:border-amber-700 dark:bg-slate-900 dark:text-amber-300"
                          >
                            Afficher sur ma carte
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                          <span>Avancement</span>
                          <span>
                            {progress.current} / {progress.target}
                          </span>
                        </div>
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                          <div
                            className="mq-accent-progress h-full rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(progress.current > 0 ? 6 : 0, progress.percent)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
