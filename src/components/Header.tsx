import {
  Cloud,
  CloudOff,
  Flame,
  Loader2,
  Moon,
  Settings,
  Sun,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { MascotAccessoryId, SyncStatus } from '../core/types';
import { RedPandaMascot } from './RedPandaMascot';

interface HeaderProps {
  studentName: string;
  streak: number;
  bamboos: number;
  equippedAccessory: MascotAccessoryId;
  theme: 'light' | 'dark';
  soundEnabled: boolean;
  isProfileScreen?: boolean;
  syncStatus?: SyncStatus;
  syncMessage?: string | null;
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
  theme,
  soundEnabled,
  isProfileScreen = false,
  syncStatus = 'idle',
  syncMessage,
  onSwitchProfile,
  onToggleTheme,
  onToggleSound,
  onOpenRewards,
  onOpenSettings,
  onGoHome,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-orange-200/60 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-950/90">
      <div className="mx-auto flex h-15 max-w-4xl items-center justify-between px-4">
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2 text-left transition hover:opacity-85"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 ring-1 ring-orange-200/80 dark:bg-slate-900 dark:ring-slate-700">
            <RedPandaMascot mood="idle" accessory={equippedAccessory} size="sm" />
          </div>
          <div>
            <span className="block text-base font-extrabold tracking-tight text-slate-900 dark:text-white">
              MathQuest
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Programme 5ème
            </span>
          </div>
        </button>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {!isProfileScreen && onSwitchProfile && (
            <button
              type="button"
              onClick={onSwitchProfile}
              title="Changer d’utilisateur"
              className="flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Users className="h-3.5 w-3.5 text-orange-500" />
              <span className="max-w-20 truncate">{studentName}</span>
            </button>
          )}

          {!isProfileScreen && (
            <>
              <button
                type="button"
                onClick={onOpenRewards}
                title="Ouvrir Compagnon & Trophées"
                className="flex items-center gap-1 rounded-full bg-emerald-100/90 px-2.5 py-1 text-sm font-bold text-emerald-900 ring-1 ring-emerald-300/80 transition hover:bg-emerald-200/80 dark:bg-emerald-950/70 dark:text-emerald-300 dark:ring-emerald-700"
              >
                <span aria-hidden="true">🎋</span>
                <span>{bamboos}</span>
              </button>

              <div
                title="Série actuelle de bonnes réponses"
                className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-sm font-bold transition ${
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

          {syncStatus !== 'idle' && (
            <div
              title={
                syncMessage ??
                (syncStatus === 'syncing'
                  ? 'Synchronisation Google Drive en cours…'
                  : syncStatus === 'synced'
                    ? 'Synchronisé avec Google Drive'
                    : 'Mode local / Drive indisponible')
              }
              className="hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white sm:flex dark:border-slate-800 dark:bg-slate-900"
            >
              {syncStatus === 'syncing' ? (
                <Loader2 className="h-4 w-4 animate-spin text-indigo-500" />
              ) : syncStatus === 'synced' ? (
                <Cloud className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <CloudOff className="h-4 w-4 text-amber-500" />
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Couper les sons' : 'Activer les sons'}
            title={soundEnabled ? 'Sons activés' : 'Sons coupés'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {soundEnabled ? <Volume2 className="h-4.5 w-4.5" /> : <VolumeX className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Passer au thème clair' : 'Passer au thème sombre'}
            title={theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4.5 w-4.5" /> : <Moon className="h-4.5 w-4.5" />}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Réglages"
            title="Réglages"
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Settings className="h-4.5 w-4.5" />
          </button>
        </div>
      </div>
    </header>
  );
}
