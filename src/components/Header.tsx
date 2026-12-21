import {
  Cloud,
  CloudOff,
  Flame,
  Loader2,
  LogOut,
  Moon,
  Settings,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MascotAccessoryId, MascotSpeciesId, SyncStatus } from '../core/types';
import { MascotAvatar } from './MascotAvatar';

interface HeaderProps {
  studentName: string;
  streak: number;
  bamboos: number;
  equippedAccessory: MascotAccessoryId;
  equippedSpecies?: MascotSpeciesId;
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  isProfileScreen?: boolean;
  syncStatus?: SyncStatus;
  syncMessage?: string | null;
  pendingSyncCount?: number;
  onSwitchProfile?: () => void;
  onToggleTheme: () => void;
  onToggleSound: () => void;
  onOpenRewards: () => void;
  onOpenSettings: () => void;
  onGoHome: () => void;
}

export function Header({
  studentName,
  streak,
  bamboos,
  equippedAccessory,
  equippedSpecies = 'red-panda',
  theme,
  soundEnabled,
  isProfileScreen = false,
  syncStatus = 'idle',
  syncMessage,
  pendingSyncCount = 0,
  onSwitchProfile,
  onToggleTheme,
  onToggleSound,
  onOpenRewards,
  onOpenSettings,
  onGoHome,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[var(--mq-accent-soft)] bg-white/92 pt-[env(safe-area-inset-top)] backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/92">
      <div className="mx-auto flex min-h-15 max-w-4xl items-center justify-between gap-2 px-2.5 sm:px-4">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-w-0 shrink-0 items-center gap-2 text-left transition hover:opacity-85"
        >
          <div className="mq-accent-well flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-[var(--mq-accent-soft)] dark:ring-slate-700">
            <MascotAvatar
              species={equippedSpecies}
              mood="idle"
              accessory={equippedAccessory}
              size="sm"
            />
          </div>
          <div className="min-w-0">
            <span className="block truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base dark:text-white">
              MathQuest
            </span>
            <span className="mq-accent-text hidden text-[11px] font-semibold uppercase tracking-wider sm:block">
              Programme Collège
            </span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!isProfileScreen && onSwitchProfile && (
            <button
              type="button"
              onClick={onSwitchProfile}
              title="Déconnexion / Changer d’élève"
              aria-label={`Changer de profil ou déconnecter ${studentName}`}
              className="flex h-11 min-h-11 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <span className="max-w-16 truncate sm:max-w-24">{studentName}</span>
              <LogOut className="mq-accent-text h-3.5 w-3.5 shrink-0" />
              <span className="hidden text-[11px] text-slate-500 sm:inline dark:text-slate-400">
                Déconnexion
              </span>
            </button>
          )}

          {!isProfileScreen && (
            <>
              <button
                type="button"
                onClick={onOpenRewards}
                title="Ouvrir Compagnon & Trophées"
                aria-label={`Ouvrir Compagnon et Trophées — ${bamboos} bambous`}
                className="flex h-11 min-h-11 items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 text-sm font-bold text-emerald-900 ring-1 ring-emerald-300/80 transition hover:bg-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-700"
              >
                <span aria-hidden="true">🎋</span>
                <span>{bamboos}</span>
              </button>

              <div
                title="Série actuelle de bonnes réponses"
                className={`hidden h-10 items-center gap-1 rounded-full px-2.5 text-sm font-bold transition sm:flex ${
                  streak >= 3
                    ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300 dark:bg-amber-950/70 dark:text-amber-300 dark:ring-amber-700'
                    : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                <Flame className={`h-4 w-4 ${streak >= 3 ? 'fill-amber-500 text-amber-500' : ''}`} />
                <span>{streak}</span>
              </div>
            </>
          )}

          {(syncStatus !== 'idle' || pendingSyncCount > 0) && (
            <div
              title={
                pendingSyncCount > 0
                  ? `${syncMessage ?? 'Mode hors-ligne'} (${pendingSyncCount} sauvegarde${pendingSyncCount > 1 ? 's' : ''} en attente du retour d’Internet)`
                  : (syncMessage ??
                    (syncStatus === 'syncing'
                      ? 'Synchronisation Google Drive en cours…'
                      : syncStatus === 'synced'
                        ? 'Synchronisé avec Google Drive'
                        : 'Mode local / Drive indisponible'))
              }
              className={`relative h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 ${
                pendingSyncCount > 0 ? 'flex' : 'hidden sm:flex'
              }`}
            >
              {syncStatus === 'syncing' ? (
                <Loader2 className="mq-accent-text h-4 w-4 animate-spin" />
              ) : syncStatus === 'synced' && pendingSyncCount === 0 ? (
                <Cloud className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <CloudOff className="h-4 w-4 text-amber-500" />
              )}
              {pendingSyncCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-extrabold text-white shadow-xs">
                  {pendingSyncCount}
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Couper les sons' : 'Activer les sons'}
            title={soundEnabled ? 'Sons activés' : 'Sons coupés'}
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 sm:flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {soundEnabled ? <Volume2 className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
            title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
            className="hidden h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 sm:flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Réglages"
            title="Réglages"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
