import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Options as ConfettiOptions } from 'canvas-confetti';
import { Header } from './components/Header';
import { useDialogA11y } from './components/useDialogA11y';
import {
  buildLighthouseExercises,
  getAllIslandStatuses,
  getIslandById,
  getIslandForModule,
  getMainQuestProgress,
  isLevelUnlocked,
  setLastVisitedIsland,
} from './core/adventure';
import {
  clearAuthSession,
  isSessionValidForUser,
  loadAuthSession,
  saveAuthSession,
} from './core/auth';
import {
  createDoubleBackExitController,
  dispatchBackOverlayClose,
  subscribeNativeBackButton,
} from './core/capacitorBridge';
import { buildDailyQuestExercises } from './core/dailyQuest';
import {
  changeDrivePin,
  completeFirstLogin,
  listDriveUsers,
  loadDriveUser,
  loginWithPin,
  mergeUserSummaries,
  pingDriveSync,
  saveDriveUser,
  toRemoteSummary,
  type MergedUserEntry,
} from './core/driveSync';
import { buildHistoryState, resolveBackTarget } from './core/navigation';
import {
  SPECIES_CATALOG,
  applyAttemptWithRewards,
  applySessionCompletionRewards,
  getLevelInfo,
  renameMascotSpecies,
  selectMascotSpecies,
  setFeaturedBadge,
  unlockOrEquipAccessory,
  unlockOrSelectPalette,
} from './core/progression';
import { ACTIVE_MODULES, getModuleById } from './core/registry';
import {
  playDailyQuestCompleted,
  playLevelUp,
  playLighthouseLit,
  playRewardUnlocked,
  playTap,
} from './core/sound';
import { mergeUserRecords } from './core/stateMerge';
import {
  createDefaultAdventure,
  createDefaultState,
  getActiveMascotName,
} from './core/storage';
import {
  dequeuePendingSync,
  enqueuePendingSync,
  getPendingSyncItem,
  hasPendingSync,
  loadPendingSyncQueue,
} from './core/syncQueue';
import type {
  AppState,
  AuthSession,
  BadgeId,
  ColorPaletteId,
  Difficulty,
  DriveSyncConfig,
  Exercise,
  IslandId,
  MascotAccessoryId,
  MascotSpeciesId,
  MathModule,
  RemoteUserSummary,
  SessionAttempt,
  SessionLength,
  SessionRewardReport,
  SessionSummary,
  SyncStatus,
  UserProfileRecord,
} from './core/types';
import { appendSessionToState, buildUserProfileMarkdown } from './core/userMarkdown';
import {
  buildSafeMarkdownFilename,
  createUserProfile,
  loadDriveConfig,
  loadUsersVault,
  removeUserFromVault,
  saveDriveConfig,
  saveUsersVault,
  type UsersVault,
} from './core/usersStore';
import { HomeScreen } from './screens/HomeScreen';
import { ProfileSelectorScreen } from './screens/ProfileSelectorScreen';

const THEME_COLOR_HEX: Record<ColorPaletteId, { light: string; dark: string }> = {
  'peche-panda': { light: '#c2410c', dark: '#171112' },
  'lavande-douce': { light: '#6d28d9', dark: '#110f1d' },
  'foret-bambou': { light: '#047857', dark: '#0c1714' },
  'nuit-etoilee': { light: '#0369a1', dark: '#09121e' },
  'cerisier-sakura': { light: '#be123c', dark: '#1a0e14' },
  'aurore-boreale': { light: '#0f766e', dark: '#081519' },
  'miel-soleil': { light: '#b45309', dark: '#18130a' },
};

function ExitConfirmDialog({
  onCancel,
  onConfirm,
}: {
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y({ containerRef: dialogRef, onClose: onCancel, closeOnEscape: true });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-session-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-pop-in w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="exit-session-title"
          className="text-lg font-extrabold text-slate-900 dark:text-white"
        >
          Quitter la session en cours ?
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Les réponses déjà validées sont conservées, mais la série en cours sera interrompue.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="mq-accent-btn min-h-11 rounded-xl px-4 py-2 text-sm font-bold shadow-xs"
          >
            Continuer l’exercice
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            Quitter la session
          </button>
        </div>
      </div>
    </div>
  );
}

const ExerciseScreen = lazy(() =>
  import('./screens/ExerciseScreen').then((m) => ({ default: m.ExerciseScreen })),
);
const SummaryScreen = lazy(() =>
  import('./screens/SummaryScreen').then((m) => ({ default: m.SummaryScreen })),
);
const RewardsScreen = lazy(() =>
  import('./screens/RewardsScreen').then((m) => ({ default: m.RewardsScreen })),
);
const ModuleSetupScreen = lazy(() =>
  import('./screens/ModuleSetupScreen').then((m) => ({ default: m.ModuleSetupScreen })),
);
const SettingsModal = lazy(() =>
  import('./components/SettingsModal').then((m) => ({ default: m.SettingsModal })),
);
const PinPadModal = lazy(() =>
  import('./components/PinPadModal').then((m) => ({ default: m.PinPadModal })),
);
const FirstLoginModal = lazy(() =>
  import('./components/FirstLoginModal').then((m) => ({ default: m.FirstLoginModal })),
);

function fireConfetti(options: ConfettiOptions) {
  void import('canvas-confetti')
    .then((m) => m.default(options))
    .catch(() => {
      // Ignore confetti load failure offline
    });
}

function LazyScreenFallback() {
  return (
    <div className="flex min-h-48 items-center justify-center rounded-3xl border border-slate-200/80 bg-white/80 p-8 text-sm font-semibold text-slate-500 shadow-xs dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
      Chargement…
    </div>
  );
}

function getNaturallyUnlockedIslandIds(state: AppState): IslandId[] {
  return getAllIslandStatuses(state)
    .filter((s) => s.naturallyUnlocked)
    .map((s) => s.island.id);
}

type ScreenView =
  | { name: 'profiles' }
  | { name: 'home' }
  | { name: 'rewards' }
  | { name: 'setup'; module: MathModule }
  | {
      name: 'exercise';
      sessionKey: number;
      module: MathModule;
      difficulty: Difficulty;
      mode: string;
      length: SessionLength;
      startedAt: string;
      startLevel: number;
      startUnlockedIslandIds: IslandId[];
      retryQueue?: Exercise[];
      exerciseQueue?: Exercise[];
      lighthouseIslandId?: IslandId;
      dailyQuestLength?: 5 | 10;
    }
  | {
      name: 'summary';
      module: MathModule;
      difficulty: Difficulty;
      mode: string;
      summary: SessionSummary;
      rewardReport: SessionRewardReport;
      lighthouseIslandId?: IslandId;
      dailyQuestLength?: 5 | 10;
      newlyUnlockedIslandIds?: IslandId[];
    };

interface FirstLoginContext {
  user: MergedUserEntry;
  mode: 'first-login' | 'migration';
  allowRename: boolean;
  sessionToken?: string;
  temporaryPin?: string;
  rememberMe: boolean;
}

export default function App() {
  const [driveConfig, setDriveConfig] = useState<DriveSyncConfig>(() => loadDriveConfig());
  const driveConfigRef = useRef<DriveSyncConfig>(driveConfig);
  driveConfigRef.current = driveConfig;
  const driveConfigured = Boolean(driveConfig.scriptUrl.trim());

  const [authSession, setAuthSession] = useState<AuthSession | null>(() => loadAuthSession());
  const authSessionRef = useRef<AuthSession | null>(authSession);
  authSessionRef.current = authSession;

  const [vault, setVault] = useState<UsersVault>(() => {
    const loaded = loadUsersVault();
    const initialDrive = Boolean(loadDriveConfig().scriptUrl.trim());
    const initialAuth = loadAuthSession();
    if (initialDrive) {
      if (
        initialAuth &&
        isSessionValidForUser(initialAuth, initialAuth.userId) &&
        loaded.users[initialAuth.userId]
      ) {
        return { ...loaded, activeUserId: initialAuth.userId };
      }
      return { ...loaded, activeUserId: null };
    }
    return loaded;
  });
  const vaultRef = useRef<UsersVault>(vault);
  vaultRef.current = vault;

  const [remoteUsers, setRemoteUsers] = useState<RemoteUserSummary[]>([]);
  const [allowSelfSignup, setAllowSelfSignup] = useState<boolean>(
    () => !loadDriveConfig().scriptUrl.trim(),
  );
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [pendingSyncCount, setPendingSyncCount] = useState<number>(
    () => loadPendingSyncQueue().length,
  );
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null);
  const [summaryDriveNotice, setSummaryDriveNotice] = useState<
    { status: SyncStatus; mdFileName?: string; message?: string } | undefined
  >(undefined);

  const [pinModalUser, setPinModalUser] = useState<MergedUserEntry | null>(null);
  const [firstLoginContext, setFirstLoginContext] = useState<FirstLoginContext | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [exitExerciseConfirmOpen, setExitExerciseConfirmOpen] = useState(false);
  const [backExitToast, setBackExitToast] = useState(false);
  const doubleBackRef = useRef(createDoubleBackExitController(2000));
  const backExitTimerRef = useRef<number | null>(null);

  const [view, setView] = useState<ScreenView>(() => {
    const initialDrive = Boolean(loadDriveConfig().scriptUrl.trim());
    const initialAuth = loadAuthSession();
    const initialVault = loadUsersVault();
    if (
      initialDrive &&
      initialAuth &&
      isSessionValidForUser(initialAuth, initialAuth.userId) &&
      initialVault.users[initialAuth.userId]
    ) {
      return { name: 'home' };
    }
    return { name: 'profiles' };
  });

  const viewRef = useRef<ScreenView>(view);
  viewRef.current = view;
  const settingsOpenRef = useRef(settingsOpen);
  settingsOpenRef.current = settingsOpen;
  const pinModalRef = useRef(pinModalUser);
  pinModalRef.current = pinModalUser;
  const firstLoginRef = useRef(firstLoginContext);
  firstLoginRef.current = firstLoginContext;
  const exitConfirmRef = useRef(exitExerciseConfirmOpen);
  exitConfirmRef.current = exitExerciseConfirmOpen;

  const navigateView = useCallback(
    (nextView: ScreenView, mode: 'push' | 'replace' = 'push') => {
      doubleBackRef.current.reset();
      if (backExitTimerRef.current !== null) {
        window.clearTimeout(backExitTimerRef.current);
        backExitTimerRef.current = null;
      }
      setBackExitToast(false);
      setView(nextView);
      if (typeof window === 'undefined' || !window.history) return;
      const moduleId = 'module' in nextView ? nextView.module.id : undefined;
      const navState = buildHistoryState(nextView.name, moduleId);
      if (mode === 'replace') {
        window.history.replaceState(navState, '');
      } else {
        window.history.pushState(navState, '');
      }
    },
    [],
  );

  // Gestion unifiée du bouton / geste « Retour » Android (History API + Capacitor)
  useEffect(() => {
    if (typeof window === 'undefined' || !window.history) return;
    const initModId = 'module' in viewRef.current ? viewRef.current.module.id : undefined;
    window.history.replaceState(buildHistoryState(viewRef.current.name, initModId), '');

    const pushCurrentScreenBack = () => {
      const current = viewRef.current;
      const curModId = 'module' in current ? current.module.id : undefined;
      window.history.pushState(buildHistoryState(current.name, curModId), '');
    };

    const handleBackAction = (source: 'popstate' | 'capacitor'): boolean => {
      if (dispatchBackOverlayClose()) {
        if (source === 'popstate') {
          pushCurrentScreenBack();
        }
        return true;
      }
      if (exitConfirmRef.current) {
        setExitExerciseConfirmOpen(false);
        if (source === 'popstate') pushCurrentScreenBack();
        return true;
      }
      if (settingsOpenRef.current) {
        setSettingsOpen(false);
        if (source === 'popstate') pushCurrentScreenBack();
        return true;
      }
      if (pinModalRef.current) {
        setPinModalUser(null);
        if (source === 'popstate') pushCurrentScreenBack();
        return true;
      }
      if (firstLoginRef.current) {
        setFirstLoginContext(null);
        if (source === 'popstate') pushCurrentScreenBack();
        return true;
      }

      const current = viewRef.current;
      const isSpecialRun =
        current.name === 'exercise'
          ? Boolean(current.lighthouseIslandId || current.dailyQuestLength)
          : false;
      const resolution = resolveBackTarget({ screen: current.name, isLighthouse: isSpecialRun });

      if (resolution.requiresConfirm && current.name === 'exercise') {
        if (source === 'popstate') {
          window.history.pushState(buildHistoryState('exercise', current.module.id), '');
        }
        setExitExerciseConfirmOpen(true);
        return true;
      }

      if (resolution.target === 'home') {
        doubleBackRef.current.reset();
        setBackExitToast(false);
        setView({ name: 'home' });
        window.history.replaceState(buildHistoryState('home'), '');
        return true;
      }

      if (source === 'popstate') {
        const curModId = 'module' in current ? current.module.id : undefined;
        window.history.replaceState(buildHistoryState(current.name, curModId), '');
        return true;
      }

      // Bouton Retour matériel sur écran racine (home / profiles) : double appui pour quitter
      if (doubleBackRef.current.shouldExit()) {
        if (backExitTimerRef.current !== null) {
          window.clearTimeout(backExitTimerRef.current);
          backExitTimerRef.current = null;
        }
        setBackExitToast(false);
        return false;
      }

      setBackExitToast(true);
      if (backExitTimerRef.current !== null) {
        window.clearTimeout(backExitTimerRef.current);
      }
      backExitTimerRef.current = window.setTimeout(() => {
        setBackExitToast(false);
        backExitTimerRef.current = null;
      }, 2200);
      return true;
    };

    const onPopState = () => {
      handleBackAction('popstate');
    };

    window.addEventListener('popstate', onPopState);

    let disposed = false;
    let unsubscribeNative: (() => void) | undefined;
    void subscribeNativeBackButton(() => handleBackAction('capacitor')).then((unsub) => {
      if (disposed) {
        unsub();
      } else {
        unsubscribeNative = unsub;
      }
    });

    return () => {
      disposed = true;
      window.removeEventListener('popstate', onPopState);
      unsubscribeNative?.();
      if (backExitTimerRef.current !== null) {
        window.clearTimeout(backExitTimerRef.current);
        backExitTimerRef.current = null;
      }
    };
  }, []);

  const refreshPendingCount = useCallback(() => {
    setPendingSyncCount(loadPendingSyncQueue().length);
  }, []);

  const fallbackState = useMemo(() => createDefaultState(), []);
  const activeRecord =
    vault.activeUserId && vault.users[vault.activeUserId]
      ? vault.users[vault.activeUserId]!
      : null;
  const appState = activeRecord?.state ?? fallbackState;

  const activeMascotName = getActiveMascotName(appState);
  const activeSpecies = appState.progression.equippedSpecies ?? 'red-panda';
  const activeSpeciesLabel =
    SPECIES_CATALOG.find((s) => s.id === activeSpecies)?.label ?? 'Panda roux';

  const commitVault = useCallback((updater: (prev: UsersVault) => UsersVault): UsersVault => {
    const next = updater(vaultRef.current);
    vaultRef.current = next;
    setVault(next);
    saveUsersVault(next);
    return next;
  }, []);

  const updateActiveUserState = useCallback(
    (updater: (prev: AppState) => AppState): UserProfileRecord | null => {
      const current = vaultRef.current;
      const activeId = current.activeUserId;
      if (!activeId || !current.users[activeId]) return null;
      const prevRecord = current.users[activeId]!;
      const nextState = updater(prevRecord.state);
      const nextRecord: UserProfileRecord = {
        id: prevRecord.id,
        updatedAt: new Date().toISOString(),
        state: nextState,
      };
      commitVault((v) => ({
        ...v,
        users: {
          ...v.users,
          [activeId]: nextRecord,
        },
      }));
      return nextRecord;
    },
    [commitVault],
  );

  // Thème & palette de l'élève actif
  useEffect(() => {
    const root = document.documentElement;
    if (appState.settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.dataset.palette = appState.settings.colorPalette;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      const hex = THEME_COLOR_HEX[appState.settings.colorPalette] ?? THEME_COLOR_HEX['peche-panda'];
      metaTheme.setAttribute('content', appState.settings.theme === 'dark' ? hex.dark : hex.light);
    }
  }, [appState.settings.theme, appState.settings.colorPalette]);

  const handleSessionExpired = useCallback(
    (message?: string) => {
      const prevSession = authSessionRef.current;
      const activeId = vaultRef.current.activeUserId;
      clearAuthSession();
      authSessionRef.current = null;
      setAuthSession(null);

      commitVault((v) => {
        if (activeId && !prevSession?.rememberMe) {
          return removeUserFromVault(v, activeId);
        }
        return { ...v, activeUserId: null };
      });
      navigateView({ name: 'profiles' }, 'replace');
      setAuthNotice(
        message ||
          'Ta session a expiré ou a été réinitialisée. Reconnecte-toi avec ton code PIN.',
      );
    },
    [commitVault, navigateView],
  );

  const refreshRemoteUsers = useCallback(async (cfg: DriveSyncConfig) => {
    if (!cfg.scriptUrl.trim()) {
      setRemoteUsers([]);
      setAllowSelfSignup(true);
      setSyncStatus('idle');
      setSyncMessage(null);
      return;
    }
    setSyncStatus('syncing');
    setSyncMessage('Chargement des profils depuis Google Drive…');
    const res = await listDriveUsers(cfg);
    if (res.ok) {
      setRemoteUsers(res.users);
      setAllowSelfSignup(res.allowSelfSignup);
      setSyncStatus('synced');
      setSyncMessage(
        `${res.users.length} profil${res.users.length > 1 ? 's' : ''} trouvé${res.users.length > 1 ? 's' : ''} sur Drive.`,
      );
    } else {
      setSyncStatus('offline');
      setSyncMessage(res.error);
    }
  }, []);

  useEffect(() => {
    void refreshRemoteUsers(driveConfig);
  }, [driveConfig.scriptUrl, driveConfig.secretToken, refreshRemoteUsers]);

  const syncRecordToDrive = useCallback(
    async (
      record: UserProfileRecord,
      cfg: DriveSyncConfig,
      options?: { previousMdFileName?: string; trackSummary?: boolean },
    ): Promise<{ ok: boolean; message: string }> => {
      if (!cfg.scriptUrl.trim()) {
        return { ok: false, message: 'URL Google Apps Script non configurée.' };
      }

      const token = authSessionRef.current?.sessionToken;
      const mdFileName = buildSafeMarkdownFilename(record.state.profile.name);
      setSyncStatus('syncing');
      setSyncMessage(`Mise à jour de ${mdFileName} sur Google Drive…`);
      if (options?.trackSummary) {
        setSummaryDriveNotice({ status: 'syncing', mdFileName });
      }

      const markdown = buildUserProfileMarkdown(record);
      const res = await saveDriveUser(
        cfg,
        record,
        markdown,
        options?.previousMdFileName,
        token,
      );

      if (res.ok) {
        dequeuePendingSync(record.id);
        refreshPendingCount();

        const updatedConfig: DriveSyncConfig = {
          ...cfg,
          lastSyncedAt: res.updatedAt,
        };
        setDriveConfig(updatedConfig);
        saveDriveConfig(updatedConfig);

        const summary = toRemoteSummary(record);
        setRemoteUsers((prev) => {
          const filtered = prev.filter((u) => u.id !== summary.id);
          return [...filtered, { ...summary, hasPin: true, mustChangePin: false }];
        });

        const msg = `${res.mdFileName} et _sync/${res.jsonFileName} enregistrés.`;
        setSyncStatus('synced');
        setSyncMessage(msg);
        if (options?.trackSummary) {
          setSummaryDriveNotice({ status: 'synced', mdFileName: res.mdFileName, message: msg });
        }
        return { ok: true, message: msg };
      }

      if (res.errorCode === 'TOKEN_EXPIRED' || res.errorCode === 'TOKEN_INVALID') {
        handleSessionExpired(res.error);
        if (options?.trackSummary) {
          setSummaryDriveNotice({
            status: 'error',
            mdFileName,
            message: res.error,
          });
        }
        return { ok: false, message: res.error };
      }

      // Échec réseau/serveur : mise en file d'attente locale pour renvoi automatique
      enqueuePendingSync(record.id, {
        previousMdFileName: options?.previousMdFileName,
        lastError: res.error,
      });
      refreshPendingCount();

      const offlineMsg =
        'Enregistré en local — synchronisation automatique dès le retour d’Internet.';
      setSyncStatus('offline');
      setSyncMessage(offlineMsg);
      if (options?.trackSummary) {
        setSummaryDriveNotice({
          status: 'offline',
          mdFileName,
          message: offlineMsg,
        });
      }
      return { ok: false, message: offlineMsg };
    },
    [handleSessionExpired, refreshPendingCount],
  );

  const flushPendingSyncForActiveUser = useCallback(async () => {
    const cfg = driveConfigRef.current;
    const activeId = vaultRef.current.activeUserId;
    if (!cfg.scriptUrl.trim() || !activeId) return;

    const localRecord = vaultRef.current.users[activeId];
    const pending = getPendingSyncItem(activeId);
    if (!localRecord || !pending) return;

    const session = authSessionRef.current;
    if (!isSessionValidForUser(session, activeId)) return;

    let recordToSync = localRecord;
    const remoteRes = await loadDriveUser(cfg, activeId, session?.sessionToken);
    if (remoteRes.ok) {
      recordToSync = mergeUserRecords(localRecord, remoteRes.record, {
        trustRemoteAdventurePolicy: true,
      });
      commitVault((v) => ({
        ...v,
        users: {
          ...v.users,
          [recordToSync.id]: recordToSync,
        },
      }));
    } else if (
      remoteRes.errorCode === 'TOKEN_EXPIRED' ||
      remoteRes.errorCode === 'TOKEN_INVALID'
    ) {
      handleSessionExpired(remoteRes.error);
      return;
    }

    await syncRecordToDrive(recordToSync, cfg, {
      previousMdFileName: pending.previousMdFileName,
    });
  }, [commitVault, handleSessionExpired, syncRecordToDrive]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onOnline = () => {
      void flushPendingSyncForActiveUser();
      if (driveConfigRef.current.scriptUrl.trim()) {
        void refreshRemoteUsers(driveConfigRef.current);
      }
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [flushPendingSyncForActiveUser, refreshRemoteUsers]);

  // Rafraîchissement + fusion monotone au démarrage si une session "Rester connecté" existe
  const didStartupRefreshRef = useRef(false);
  useEffect(() => {
    if (didStartupRefreshRef.current) return;
    didStartupRefreshRef.current = true;
    const cfg = driveConfig;
    const session = authSessionRef.current;
    if (!cfg.scriptUrl.trim() || !session || !isSessionValidForUser(session, session.userId)) {
      return;
    }
    void (async () => {
      const localRecord = vaultRef.current.users[session.userId];
      const res = await loadDriveUser(cfg, session.userId, session.sessionToken);
      if (res.ok) {
        const merged = localRecord
          ? mergeUserRecords(localRecord, res.record, { trustRemoteAdventurePolicy: true })
          : res.record;
        commitVault((v) => ({
          ...v,
          activeUserId: merged.id,
          users: {
            ...v.users,
            [merged.id]: merged,
          },
        }));
        if (hasPendingSync(merged.id)) {
          const pending = getPendingSyncItem(merged.id);
          void syncRecordToDrive(merged, cfg, {
            previousMdFileName: pending?.previousMdFileName,
          });
        }
      } else if (res.errorCode === 'TOKEN_EXPIRED' || res.errorCode === 'TOKEN_INVALID') {
        handleSessionExpired(res.error);
      }
    })();
  }, [commitVault, driveConfig, handleSessionExpired, syncRecordToDrive]);

  const mergedUsers = useMemo(
    () => mergeUserSummaries(vault.users, remoteUsers),
    [vault.users, remoteUsers],
  );

  const handleSelectUser = async (userId: string) => {
    setAuthNotice(null);
    const entry = mergedUsers.find((u) => u.id === userId);
    const localRecord = vaultRef.current.users[userId];
    const localExists = Boolean(localRecord);

    // Mode local sans Google Drive
    if (!driveConfigured) {
      commitVault((v) => ({
        ...v,
        activeUserId: userId,
      }));
      navigateView({ name: 'home' });
      return;
    }

    // Session déjà valide sur cet appareil pour cet élève
    const currentSession = authSessionRef.current;
    if (currentSession && isSessionValidForUser(currentSession, userId)) {
      if (!localExists || entry?.hasNewerRemote || hasPendingSync(userId)) {
        setLoadingUserId(userId);
        const res = await loadDriveUser(driveConfig, userId, currentSession.sessionToken);
        setLoadingUserId(null);
        if (res.ok) {
          const merged = localRecord
            ? mergeUserRecords(localRecord, res.record, { trustRemoteAdventurePolicy: true })
            : res.record;
          commitVault((v) => ({
            activeUserId: merged.id,
            users: {
              ...v.users,
              [merged.id]: merged,
            },
          }));
          setSyncStatus('synced');
          navigateView({ name: 'home' });
          if (hasPendingSync(merged.id)) {
            const pending = getPendingSyncItem(merged.id);
            void syncRecordToDrive(merged, driveConfig, {
              previousMdFileName: pending?.previousMdFileName,
            });
          }
          return;
        }
        if (res.errorCode === 'TOKEN_EXPIRED' || res.errorCode === 'TOKEN_INVALID') {
          clearAuthSession();
          authSessionRef.current = null;
          setAuthSession(null);
        } else if (localExists) {
          commitVault((v) => ({ ...v, activeUserId: userId }));
          navigateView({ name: 'home' });
          return;
        } else {
          setSyncStatus('error');
          setSyncMessage(res.error);
          return;
        }
      } else if (localExists) {
        commitVault((v) => ({ ...v, activeUserId: userId }));
        navigateView({ name: 'home' });
        return;
      }
    }

    // Migration douce des anciens comptes (Jodie, TOny) sans PIN configuré
    if (entry && entry.hasPin === false) {
      setFirstLoginContext({
        user: entry,
        mode: 'migration',
        allowRename: Boolean(entry.allowRenameOnFirstLogin),
        rememberMe: false,
      });
      return;
    }

    // Sinon : ouverture du pavé PIN 6 chiffres
    if (entry) {
      setPinModalUser(entry);
    }
  };

  const handleSubmitPin = async (pin: string, rememberMe: boolean) => {
    if (!pinModalUser) {
      return { ok: false, error: 'Aucun profil sélectionné.' };
    }

    const res = await loginWithPin(driveConfig, pinModalUser.id, pin);
    if (!res.ok) {
      if (res.errorCode === 'NO_PIN_SET') {
        const target = pinModalUser;
        setPinModalUser(null);
        setFirstLoginContext({
          user: target,
          mode: 'migration',
          allowRename: Boolean(target.allowRenameOnFirstLogin),
          rememberMe,
        });
        return { ok: true };
      }
      return {
        ok: false,
        error: res.error,
        errorCode: res.errorCode,
        retryAfterSeconds: res.retryAfterSeconds,
      };
    }

    if (res.mustChangePin) {
      const target = pinModalUser;
      setPinModalUser(null);
      setFirstLoginContext({
        user: target,
        mode: 'first-login',
        allowRename: res.allowRenameOnFirstLogin,
        sessionToken: res.sessionToken,
        temporaryPin: pin,
        rememberMe,
      });
      return { ok: true };
    }

    const nextSession: AuthSession = {
      userId: pinModalUser.id,
      sessionToken: res.sessionToken,
      expiresAt: res.expiresAt,
      rememberMe,
    };
    saveAuthSession(nextSession);
    authSessionRef.current = nextSession;
    setAuthSession(nextSession);

    let loadedRecord = res.record;
    if (!loadedRecord) {
      const loadRes = await loadDriveUser(driveConfig, pinModalUser.id, res.sessionToken);
      if (!loadRes.ok) {
        return { ok: false, error: loadRes.error };
      }
      loadedRecord = loadRes.record;
    }

    const existingLocal = vaultRef.current.users[loadedRecord.id];
    const finalRecord = existingLocal
      ? mergeUserRecords(existingLocal, loadedRecord, { trustRemoteAdventurePolicy: true })
      : loadedRecord;

    commitVault((v) => ({
      activeUserId: finalRecord.id,
      users: {
        ...v.users,
        [finalRecord.id]: finalRecord,
      },
    }));
    setPinModalUser(null);
    setSyncStatus('synced');
    navigateView({ name: 'home' });

    if (hasPendingSync(finalRecord.id)) {
      const pending = getPendingSyncItem(finalRecord.id);
      void syncRecordToDrive(finalRecord, driveConfig, {
        previousMdFileName: pending?.previousMdFileName,
      });
    }
    return { ok: true };
  };

  const handleCompleteFirstLogin = async (payload: {
    newPin: string;
    newName?: string;
    newMascotName?: string;
    rememberMe: boolean;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (!firstLoginContext) {
      return { ok: false, error: 'Contexte de connexion expiré.' };
    }

    const previousMd = buildSafeMarkdownFilename(firstLoginContext.user.name);
    const res = await completeFirstLogin(driveConfig, {
      userId: firstLoginContext.user.id,
      sessionToken: firstLoginContext.sessionToken,
      currentPin: firstLoginContext.temporaryPin,
      newPin: payload.newPin,
      newName: payload.newName,
      newMascotName: payload.newMascotName,
    });

    if (!res.ok) {
      return { ok: false, error: res.error };
    }

    const nextSession: AuthSession = {
      userId: res.record.id,
      sessionToken: res.sessionToken,
      expiresAt: res.expiresAt,
      rememberMe: payload.rememberMe,
    };
    saveAuthSession(nextSession);
    authSessionRef.current = nextSession;
    setAuthSession(nextSession);

    commitVault((v) => ({
      activeUserId: res.record.id,
      users: {
        ...v.users,
        [res.record.id]: res.record,
      },
    }));

    setFirstLoginContext(null);
    navigateView({ name: 'home' });

    if (driveConfig.scriptUrl.trim()) {
      void syncRecordToDrive(res.record, driveConfig, {
        previousMdFileName: previousMd,
      });
    }

    return { ok: true };
  };

  const handleCreateUser = async (name: string, mascotName: string) => {
    if (driveConfigured && !allowSelfSignup) return;
    const existingIds = mergedUsers.map((u) => u.id);
    const newRecord = createUserProfile(name, mascotName, existingIds);

    commitVault((v) => ({
      activeUserId: newRecord.id,
      users: {
        ...v.users,
        [newRecord.id]: newRecord,
      },
    }));
    navigateView({ name: 'home' });

    if (driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(newRecord, driveConfig);
    }
  };

  const handleLogout = () => {
    const activeId = vaultRef.current.activeUserId;
    const shouldPurgeLocal =
      driveConfigured && Boolean(activeId) && !authSessionRef.current?.rememberMe;

    clearAuthSession();
    authSessionRef.current = null;
    setAuthSession(null);
    setPinModalUser(null);
    setFirstLoginContext(null);
    setExitExerciseConfirmOpen(false);
    setAuthNotice(null);

    commitVault((v) => {
      if (shouldPurgeLocal && activeId) {
        dequeuePendingSync(activeId);
        return removeUserFromVault(v, activeId);
      }
      return { ...v, activeUserId: null };
    });
    refreshPendingCount();

    navigateView({ name: 'profiles' }, 'replace');
    if (driveConfig.scriptUrl.trim()) {
      void refreshRemoteUsers(driveConfig);
    }
  };

  const toggleTheme = () => {
    if (!activeRecord) return;
    updateActiveUserState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        theme: prev.settings.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const toggleSound = () => {
    if (!activeRecord) return;
    const nextEnabled = !activeRecord.state.settings.soundEnabled;
    if (nextEnabled) {
      playTap(true);
    }
    updateActiveUserState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  };

  const handleSaveSettings = (values: {
    profileValues?: {
      name: string;
      mascotName: string;
      timerEnabled: boolean;
    };
    driveConfig: DriveSyncConfig;
    adventureValues?: {
      freeAccessMode: boolean;
      overrideUnlockedIslands: IslandId[];
      parentPin?: string;
    };
  }) => {
    setDriveConfig(values.driveConfig);
    saveDriveConfig(values.driveConfig);

    if ((values.profileValues || values.adventureValues) && activeRecord) {
      const previousMd = buildSafeMarkdownFilename(activeRecord.state.profile.name);
      const updated = updateActiveUserState((prev) => {
        let nextState = prev;
        if (values.profileValues) {
          const currentSpecies = prev.progression.equippedSpecies ?? 'red-panda';
          const renamed = renameMascotSpecies(
            prev,
            currentSpecies,
            values.profileValues.mascotName,
          );
          nextState = {
            ...renamed,
            profile: {
              ...renamed.profile,
              name: driveConfigured ? prev.profile.name : values.profileValues.name,
            },
            settings: {
              ...renamed.settings,
              timerEnabled: values.profileValues.timerEnabled,
            },
          };
        }
        if (values.adventureValues && !driveConfigured) {
          const nextAdv = {
            ...nextState.adventure,
            freeAccessMode: values.adventureValues.freeAccessMode,
            overrideUnlockedIslands: values.adventureValues.overrideUnlockedIslands,
          };
          if (values.adventureValues.parentPin) {
            nextAdv.parentPin = values.adventureValues.parentPin;
          } else {
            delete nextAdv.parentPin;
          }
          nextState = {
            ...nextState,
            adventure: nextAdv,
          };
        }
        return nextState;
      });

      if (updated && values.driveConfig.scriptUrl.trim() && values.driveConfig.autoSync) {
        void syncRecordToDrive(updated, values.driveConfig, {
          previousMdFileName: previousMd,
        });
      }
    }
  };

  const handleChangePin = async (
    currentPin: string,
    newPin: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const session = authSessionRef.current;
    if (!activeRecord || !session) {
      return { ok: false, error: 'Session expirée. Reconnecte-toi pour modifier ton PIN.' };
    }
    const res = await changeDrivePin(driveConfig, {
      userId: activeRecord.id,
      sessionToken: session.sessionToken,
      currentPin,
      newPin,
    });
    if (!res.ok) {
      if (res.errorCode === 'TOKEN_EXPIRED' || res.errorCode === 'TOKEN_INVALID') {
        handleSessionExpired(res.error);
      }
      return { ok: false, error: res.error };
    }

    const updatedSession: AuthSession = {
      userId: activeRecord.id,
      sessionToken: res.sessionToken,
      expiresAt: res.expiresAt,
      rememberMe: session.rememberMe,
    };
    saveAuthSession(updatedSession);
    authSessionRef.current = updatedSession;
    setAuthSession(updatedSession);
    return { ok: true };
  };

  const handleActiveUserAdventureUpdated = (
    userId: string,
    adventurePatch: { freeAccessMode: boolean; overrideUnlockedIslands: IslandId[] },
  ) => {
    if (!activeRecord || activeRecord.id !== userId) return;
    updateActiveUserState((prev) => ({
      ...prev,
      adventure: {
        ...prev.adventure,
        freeAccessMode: adventurePatch.freeAccessMode,
        overrideUnlockedIslands: adventurePatch.overrideUnlockedIslands,
      },
    }));
  };

  const handleTestDriveConnection = async (cfg: DriveSyncConfig) => {
    const res = await pingDriveSync(cfg);
    if (res.ok) {
      return {
        ok: true,
        message: `Connecté au dossier « ${res.folderName} » (${res.userCount} profil${res.userCount > 1 ? 's' : ''}).`,
      };
    }
    return { ok: false, message: res.error };
  };

  const handleManualSyncNow = async () => {
    if (!activeRecord) {
      return { ok: false, message: 'Aucun profil actif à synchroniser.' };
    }
    const pending = getPendingSyncItem(activeRecord.id);
    return syncRecordToDrive(activeRecord, driveConfig, {
      previousMdFileName: pending?.previousMdFileName,
    });
  };

  const handleResetStats = () => {
    if (!activeRecord) return;
    const updated = updateActiveUserState((prev) => {
      const nextAdventure = createDefaultAdventure();
      if (prev.adventure.parentPin) {
        nextAdventure.parentPin = prev.adventure.parentPin;
      }
      return {
        ...createDefaultState(),
        profile: {
          ...prev.profile,
          featuredBadgeId: null,
        },
        settings: {
          ...createDefaultState().settings,
          theme: prev.settings.theme,
          soundEnabled: prev.settings.soundEnabled,
          timerEnabled: prev.settings.timerEnabled,
        },
        adventure: nextAdventure,
        sessionHistory: [],
      };
    });
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectAccessory = (id: MascotAccessoryId) => {
    let newlyUnlocked = false;
    const updated = updateActiveUserState((prev) => {
      const next = unlockOrEquipAccessory(prev, id);
      newlyUnlocked =
        next.progression.unlockedAccessories.length > prev.progression.unlockedAccessories.length;
      return next;
    });
    if (newlyUnlocked) {
      playRewardUnlocked(appState.settings.soundEnabled);
    }
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectPalette = (id: ColorPaletteId) => {
    let newlyUnlocked = false;
    const updated = updateActiveUserState((prev) => {
      const next = unlockOrSelectPalette(prev, id);
      newlyUnlocked =
        next.progression.unlockedPalettes.length > prev.progression.unlockedPalettes.length;
      return next;
    });
    if (newlyUnlocked) {
      playRewardUnlocked(appState.settings.soundEnabled);
    }
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectSpecies = (id: MascotSpeciesId) => {
    const updated = updateActiveUserState((prev) => selectMascotSpecies(prev, id));
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleRenameSpecies = (id: MascotSpeciesId, newName: string) => {
    const updated = updateActiveUserState((prev) => renameMascotSpecies(prev, id, newName));
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectFeaturedBadge = (badgeId: BadgeId | null) => {
    const updated = updateActiveUserState((prev) => setFeaturedBadge(prev, badgeId));
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectModule = (mod: MathModule) => {
    const island = getIslandForModule(mod.id);
    if (island && activeRecord) {
      updateActiveUserState((prev) => setLastVisitedIsland(prev, island.id));
    }
    navigateView({ name: 'setup', module: mod });
  };

  const handleStartLighthouse = (islandId: IslandId) => {
    if (!activeRecord) return;
    const queue = buildLighthouseExercises(islandId);
    if (queue.length === 0) return;

    updateActiveUserState((prev) => setLastVisitedIsland(prev, islandId));
    const leadModule = getModuleById(queue[0]!.moduleId) ?? ACTIVE_MODULES[0]!;

    navigateView({
      name: 'exercise',
      sessionKey: Date.now(),
      module: leadModule,
      difficulty: 2,
      mode: 'mixed',
      length: queue.length as SessionLength,
      startedAt: new Date().toISOString(),
      startLevel: getLevelInfo(appState.progression.xp).level,
      startUnlockedIslandIds: getNaturallyUnlockedIslandIds(appState),
      exerciseQueue: queue,
      lighthouseIslandId: islandId,
    });
  };

  const handleStartDailyQuest = (length: 5 | 10) => {
    if (!activeRecord) return;
    const { exercises } = buildDailyQuestExercises(appState, length);
    if (exercises.length === 0) return;
    const leadModule = getModuleById(exercises[0]!.moduleId) ?? ACTIVE_MODULES[0]!;

    navigateView({
      name: 'exercise',
      sessionKey: Date.now(),
      module: leadModule,
      difficulty: exercises[0]!.difficulty,
      mode: 'mixed',
      length: exercises.length as SessionLength,
      startedAt: new Date().toISOString(),
      startLevel: getLevelInfo(appState.progression.xp).level,
      startUnlockedIslandIds: getNaturallyUnlockedIslandIds(appState),
      exerciseQueue: exercises,
      dailyQuestLength: length,
    });
  };

  const handleAttemptRecorded = (
    attempt: SessionAttempt,
    isRetrySession: boolean,
    sessionMode: string,
  ) => {
    const currentState =
      (vaultRef.current.activeUserId
        ? vaultRef.current.users[vaultRef.current.activeUserId]?.state
        : null) ?? fallbackState;

    const outcome = applyAttemptWithRewards(
      currentState,
      attempt.exercise.moduleId,
      attempt.exercise.difficulty,
      attempt.result.isCorrect,
      {
        mode: sessionMode === 'mixed' ? 'mixed' : attempt.exercise.mode,
        skillTag: attempt.exercise.skillTag,
        isRetrySession,
        hintUsed: attempt.hintUsed,
        hintLevel: attempt.hintLevel,
      },
    );
    const prevLevel = getLevelInfo(currentState.progression.xp).level;
    const nextLevel = getLevelInfo(outcome.state.progression.xp).level;
    updateActiveUserState(() => outcome.state);
    return {
      xpDelta: outcome.xpDelta,
      bambooDelta: outcome.bambooDelta,
      newBadges: outcome.newBadges,
      starGain: outcome.starGain,
      newSpecies: outcome.newSpecies,
      leveledUp: nextLevel > prevLevel,
    };
  };

  const confirmLeaveExercise = () => {
    setExitExerciseConfirmOpen(false);
    if (view.name !== 'exercise') return;
    if (view.lighthouseIslandId || view.dailyQuestLength) {
      navigateView({ name: 'home' }, 'replace');
    } else {
      navigateView({ name: 'setup', module: view.module }, 'replace');
    }
  };

  return (
    <div className="mq-page-bg min-h-dvh overflow-x-clip text-slate-900 transition-colors dark:text-slate-100">
      <Header
        studentName={appState.profile.name}
        streak={appState.stats.currentStreak}
        bamboos={appState.progression.bamboos}
        equippedAccessory={appState.progression.equippedAccessory}
        equippedSpecies={activeSpecies}
        theme={appState.settings.theme}
        soundEnabled={appState.settings.soundEnabled}
        isProfileScreen={view.name === 'profiles' || !activeRecord}
        syncStatus={syncStatus}
        syncMessage={syncMessage}
        pendingSyncCount={pendingSyncCount}
        onSwitchProfile={activeRecord ? handleLogout : undefined}
        onToggleTheme={toggleTheme}
        onToggleSound={toggleSound}
        onOpenRewards={() => activeRecord && navigateView({ name: 'rewards' })}
        onOpenSettings={() => setSettingsOpen(true)}
        onGoHome={() =>
          navigateView(activeRecord ? { name: 'home' } : { name: 'profiles' }, 'replace')
        }
      />

      <main className="mx-auto max-w-4xl px-3.5 py-4 pb-[calc(3rem+env(safe-area-inset-bottom))] sm:px-4 sm:py-6">
        {view.name === 'profiles' && (
          <ProfileSelectorScreen
            users={mergedUsers}
            driveConfigured={driveConfigured}
            allowSelfSignup={allowSelfSignup}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            authNotice={authNotice}
            loadingUserId={loadingUserId}
            onSelectUser={handleSelectUser}
            onCreateUser={handleCreateUser}
            onRefreshDrive={() => void refreshRemoteUsers(driveConfig)}
            onOpenSettings={() => setSettingsOpen(true)}
            onDismissAuthNotice={() => setAuthNotice(null)}
          />
        )}

        {view.name === 'home' && activeRecord && (
          <HomeScreen
            state={appState}
            onSelectModule={handleSelectModule}
            onOpenRewards={() => navigateView({ name: 'rewards' })}
            onStartLighthouse={handleStartLighthouse}
            onStartDailyQuest={handleStartDailyQuest}
          />
        )}

        <Suspense fallback={<LazyScreenFallback />}>
          {view.name === 'rewards' && activeRecord && (
            <RewardsScreen
              state={appState}
              onSelectAccessory={handleSelectAccessory}
              onSelectPalette={handleSelectPalette}
              onSelectSpecies={handleSelectSpecies}
              onRenameSpecies={handleRenameSpecies}
              onSelectFeaturedBadge={handleSelectFeaturedBadge}
              onBack={() => navigateView({ name: 'home' }, 'replace')}
            />
          )}

          {view.name === 'setup' && activeRecord && (
            <ModuleSetupScreen
              module={view.module}
              state={appState}
              onBack={() => navigateView({ name: 'home' }, 'replace')}
              onStart={({ difficulty, mode, length }) =>
                navigateView({
                  name: 'exercise',
                  sessionKey: Date.now(),
                  module: view.module,
                  difficulty,
                  mode,
                  length,
                  startedAt: new Date().toISOString(),
                  startLevel: getLevelInfo(appState.progression.xp).level,
                  startUnlockedIslandIds: getNaturallyUnlockedIslandIds(appState),
                })
              }
            />
          )}

          {view.name === 'exercise' && activeRecord && (
            <ExerciseScreen
              key={view.sessionKey}
              module={view.module}
              difficulty={view.difficulty}
              mode={view.mode}
              length={view.length}
              retryQueue={view.retryQueue}
              exerciseQueue={view.exerciseQueue}
              lighthouseIslandId={view.lighthouseIslandId}
              lighthouseIslandName={
                view.lighthouseIslandId ? getIslandById(view.lighthouseIslandId).name : undefined
              }
              isDailyQuest={Boolean(view.dailyQuestLength)}
              soundEnabled={appState.settings.soundEnabled}
              timerEnabled={appState.settings.timerEnabled}
              currentStreak={appState.stats.currentStreak}
              mascotName={activeMascotName}
              equippedAccessory={appState.progression.equippedAccessory}
              equippedSpecies={activeSpecies}
              onAttemptRecorded={(attempt) =>
                handleAttemptRecorded(
                  attempt,
                  Boolean(view.retryQueue && view.retryQueue.length > 0),
                  view.mode,
                )
              }
              onFinishSession={(attempts, bestStreakInSession, sessionRewards) => {
                const endedAt = new Date().toISOString();
                const durationSeconds = Math.max(
                  1,
                  Math.round(
                    (new Date(endedAt).getTime() - new Date(view.startedAt).getTime()) /
                      1000,
                  ),
                );
                const lighthouseIsland = view.lighthouseIslandId
                  ? getIslandById(view.lighthouseIslandId)
                  : undefined;
                const modeObj = view.module.modes.find((m) => m.id === view.mode);
                const summary: SessionSummary = {
                  moduleId: lighthouseIsland
                    ? `lighthouse-${lighthouseIsland.id}`
                    : view.dailyQuestLength
                      ? 'daily-quest'
                      : view.module.id,
                  moduleTitle: lighthouseIsland
                    ? `Phare — ${lighthouseIsland.name}`
                    : view.dailyQuestLength
                      ? 'Quête du jour'
                      : view.module.title,
                  difficulty: view.difficulty,
                  modeLabel: lighthouseIsland
                    ? 'Défi du Phare (10 q.)'
                    : view.dailyQuestLength
                      ? `Révision adaptative (${view.dailyQuestLength} q.)`
                      : modeObj?.label ?? view.mode,
                  startedAt: view.startedAt,
                  endedAt,
                  durationSeconds,
                  attempts,
                  bestStreakInSession,
                };

                const latestState =
                  (vaultRef.current.activeUserId
                    ? vaultRef.current.users[vaultRef.current.activeUserId]?.state
                    : null) ?? appState;

                const completion = applySessionCompletionRewards(
                  latestState,
                  summary,
                  Boolean(view.retryQueue && view.retryQueue.length > 0),
                  view.lighthouseIslandId
                    ? { lighthouseIslandId: view.lighthouseIslandId }
                    : view.dailyQuestLength
                      ? { dailyQuestLength: view.dailyQuestLength }
                      : undefined,
                );

                const stateWithHistory = appendSessionToState(completion.state, summary);
                const savedRecord = updateActiveUserState(() => stateWithHistory);

                const beforeUnlocked = new Set(view.startUnlockedIslandIds);
                const newlyUnlockedIslandIds = getAllIslandStatuses(stateWithHistory)
                  .filter((s) => s.naturallyUnlocked && !beforeUnlocked.has(s.island.id))
                  .map((s) => s.island.id);

                const levelBeforeFinish = getLevelInfo(latestState.progression.xp).level;
                const levelAfterFinish = getLevelInfo(stateWithHistory.progression.xp).level;
                const finishSoundEnabled = latestState.settings.soundEnabled;

                if (completion.lighthouseOutcome?.newlyLit) {
                  playLighthouseLit(finishSoundEnabled);
                } else if (completion.dailyQuestOutcome?.newlyCompletedToday) {
                  playDailyQuestCompleted(finishSoundEnabled);
                } else if (levelAfterFinish > levelBeforeFinish) {
                  playLevelUp(finishSoundEnabled);
                } else if (newlyUnlockedIslandIds.length > 0) {
                  playRewardUnlocked(finishSoundEnabled);
                }

                if (
                  completion.lighthouseOutcome?.newlyLit ||
                  completion.dailyQuestOutcome?.newlyCompletedToday ||
                  newlyUnlockedIslandIds.length > 0
                ) {
                  fireConfetti({
                    particleCount: 90,
                    spread: 85,
                    origin: { y: 0.65 },
                    disableForReducedMotion: true,
                  });
                }

                const rewardReport: SessionRewardReport = {
                  xpEarned: sessionRewards.xpEarned + completion.xpBonus,
                  bamboosEarned: sessionRewards.bamboosEarned + completion.bambooBonus,
                  previousLevel: view.startLevel,
                  newLevel: getLevelInfo(stateWithHistory.progression.xp).level,
                  newBadges: Array.from(
                    new Set([...sessionRewards.newBadges, ...completion.newBadges]),
                  ),
                  starsGained: sessionRewards.starsGained,
                  newSpecies: Array.from(
                    new Set([...sessionRewards.newSpecies, ...completion.newSpecies]),
                  ),
                  ...(completion.lighthouseOutcome
                    ? { lighthouseOutcome: completion.lighthouseOutcome }
                    : {}),
                  ...(completion.dailyQuestOutcome
                    ? { dailyQuestOutcome: completion.dailyQuestOutcome }
                    : {}),
                };

                if (savedRecord && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
                  void syncRecordToDrive(savedRecord, driveConfig, { trackSummary: true });
                } else {
                  setSummaryDriveNotice(undefined);
                }

                navigateView(
                  {
                    name: 'summary',
                    module: view.module,
                    difficulty: view.difficulty,
                    mode: view.mode,
                    summary,
                    rewardReport,
                    lighthouseIslandId: view.lighthouseIslandId,
                    dailyQuestLength: view.dailyQuestLength,
                    ...(newlyUnlockedIslandIds.length > 0 ? { newlyUnlockedIslandIds } : {}),
                  },
                  'replace',
                );
              }}
              onAbort={() => setExitExerciseConfirmOpen(true)}
            />
          )}

          {view.name === 'summary' && activeRecord && (() => {
            const candidateNextDiff =
              !view.lighthouseIslandId && !view.dailyQuestLength && view.difficulty < 3
                ? ((view.difficulty + 1) as 2 | 3)
                : undefined;
            const nextLevelDifficulty =
              candidateNextDiff &&
              isLevelUnlocked(appState, view.module.id, candidateNextDiff).unlocked
                ? candidateNextDiff
                : undefined;

            return (
              <SummaryScreen
                summary={view.summary}
                studentName={appState.profile.name}
                mascotName={activeMascotName}
                equippedAccessory={appState.progression.equippedAccessory}
                equippedSpecies={activeSpecies}
                rewardReport={view.rewardReport}
                appState={appState}
                questProgress={getMainQuestProgress(appState)}
                newlyUnlockedIslandIds={view.newlyUnlockedIslandIds}
                isLighthouse={Boolean(view.lighthouseIslandId)}
                isDailyQuest={Boolean(view.dailyQuestLength)}
                driveSyncNotice={summaryDriveNotice}
                nextLevelDifficulty={nextLevelDifficulty}
                onStartNextLevel={
                  nextLevelDifficulty
                    ? () =>
                        navigateView(
                          {
                            name: 'exercise',
                            sessionKey: Date.now(),
                            module: view.module,
                            difficulty: nextLevelDifficulty,
                            mode: view.mode,
                            length: 5,
                            startedAt: new Date().toISOString(),
                            startLevel: getLevelInfo(appState.progression.xp).level,
                            startUnlockedIslandIds: getNaturallyUnlockedIslandIds(appState),
                          },
                          'replace',
                        )
                    : undefined
                }
                onOpenRewards={() => navigateView({ name: 'rewards' })}
                onRetryMistakes={(mistakes) =>
                  navigateView({
                    name: 'exercise',
                    sessionKey: Date.now(),
                    module: view.module,
                    difficulty: view.difficulty,
                    mode: view.mode,
                    length: mistakes.length as SessionLength,
                    startedAt: new Date().toISOString(),
                    startLevel: getLevelInfo(appState.progression.xp).level,
                    startUnlockedIslandIds: getNaturallyUnlockedIslandIds(appState),
                    retryQueue: mistakes,
                  })
                }
                onRetryLighthouse={
                  view.lighthouseIslandId
                    ? () => handleStartLighthouse(view.lighthouseIslandId!)
                    : undefined
                }
                onRetryDailyQuest={
                  view.dailyQuestLength
                    ? () => handleStartDailyQuest(view.dailyQuestLength!)
                    : undefined
                }
                onNewSession={() =>
                  navigateView({ name: 'setup', module: view.module }, 'replace')
                }
                onGoHome={() => navigateView({ name: 'home' }, 'replace')}
              />
            );
          })()}
        </Suspense>
      </main>

      <Suspense fallback={null}>
        {pinModalUser && (
          <PinPadModal
            user={pinModalUser}
            onSubmitPin={handleSubmitPin}
            onClose={() => setPinModalUser(null)}
          />
        )}

        {firstLoginContext && (
          <FirstLoginModal
            user={firstLoginContext.user}
            mode={firstLoginContext.mode}
            allowRename={firstLoginContext.allowRename}
            temporaryPin={firstLoginContext.temporaryPin}
            initialRememberMe={firstLoginContext.rememberMe}
            onComplete={handleCompleteFirstLogin}
            onClose={() => setFirstLoginContext(null)}
          />
        )}

        {settingsOpen && (
          <SettingsModal
            hasActiveUser={Boolean(activeRecord)}
            driveAuthActive={driveConfigured}
            studentName={appState.profile.name}
            mascotName={activeMascotName}
            mascotSpeciesLabel={activeSpeciesLabel}
            timerEnabled={appState.settings.timerEnabled}
            theme={appState.settings.theme}
            soundEnabled={appState.settings.soundEnabled}
            onToggleTheme={toggleTheme}
            onToggleSound={toggleSound}
            driveConfig={driveConfig}
            activeState={activeRecord ? appState : undefined}
            adventure={activeRecord ? appState.adventure : undefined}
            onSaveSettings={handleSaveSettings}
            onTestDriveConnection={handleTestDriveConnection}
            onManualSyncNow={activeRecord ? handleManualSyncNow : undefined}
            onChangePin={activeRecord && driveConfigured ? handleChangePin : undefined}
            onAdminUsersChanged={() => void refreshRemoteUsers(driveConfig)}
            onActiveUserAdventureUpdated={handleActiveUserAdventureUpdated}
            onResetStats={activeRecord ? handleResetStats : undefined}
            onClose={() => setSettingsOpen(false)}
          />
        )}
      </Suspense>

      {exitExerciseConfirmOpen && (
        <ExitConfirmDialog
          onCancel={() => setExitExerciseConfirmOpen(false)}
          onConfirm={confirmLeaveExercise}
        />
      )}
      {backExitToast && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-[calc(1.25rem+env(safe-area-inset-bottom))] z-50 flex justify-center px-4"
        >
          <div className="animate-pop-in rounded-full bg-slate-900/90 px-4 py-2 text-xs font-semibold text-white shadow-lg backdrop-blur-xs dark:bg-slate-100/95 dark:text-slate-900">
            Appuie encore une fois sur Retour pour quitter
          </div>
        </div>
      )}
    </div>
  );
}
