import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Header } from './components/Header';
import { SettingsModal } from './components/SettingsModal';
import {
  listDriveUsers,
  loadDriveUser,
  mergeUserSummaries,
  pingDriveSync,
  saveDriveUser,
  toRemoteSummary,
} from './core/driveSync';
import {
  applyAttemptWithRewards,
  applySessionCompletionRewards,
  getLevelInfo,
  unlockOrEquipAccessory,
  unlockOrSelectPalette,
} from './core/progression';
import { createDefaultState } from './core/storage';
import type {
  AppState,
  ColorPaletteId,
  Difficulty,
  DriveSyncConfig,
  Exercise,
  MascotAccessoryId,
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
  saveDriveConfig,
  saveUsersVault,
  type UsersVault,
} from './core/usersStore';
import { ExerciseScreen } from './screens/ExerciseScreen';
import { HomeScreen } from './screens/HomeScreen';
import { ModuleSetupScreen } from './screens/ModuleSetupScreen';
import { ProfileSelectorScreen } from './screens/ProfileSelectorScreen';
import { RewardsScreen } from './screens/RewardsScreen';
import { SummaryScreen } from './screens/SummaryScreen';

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
      retryQueue?: Exercise[];
    }
  | {
      name: 'summary';
      module: MathModule;
      difficulty: Difficulty;
      mode: string;
      summary: SessionSummary;
      rewardReport: SessionRewardReport;
    };

export default function App() {
  const [vault, setVault] = useState<UsersVault>(() => loadUsersVault());
  const vaultRef = useRef<UsersVault>(vault);
  vaultRef.current = vault;

  const [driveConfig, setDriveConfig] = useState<DriveSyncConfig>(() => loadDriveConfig());
  const [remoteUsers, setRemoteUsers] = useState<RemoteUserSummary[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    loadDriveConfig().scriptUrl ? 'idle' : 'idle',
  );
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [loadingUserId, setLoadingUserId] = useState<string | null>(null);
  const [summaryDriveNotice, setSummaryDriveNotice] = useState<
    { status: SyncStatus; mdFileName?: string; message?: string } | undefined
  >(undefined);

  const [view, setView] = useState<ScreenView>({ name: 'profiles' });
  const [settingsOpen, setSettingsOpen] = useState(false);

  const fallbackState = useMemo(() => createDefaultState(), []);
  const activeRecord =
    vault.activeUserId && vault.users[vault.activeUserId]
      ? vault.users[vault.activeUserId]!
      : null;
  const appState = activeRecord?.state ?? fallbackState;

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
  }, [appState.settings.theme, appState.settings.colorPalette]);

  const refreshRemoteUsers = useCallback(
    async (cfg: DriveSyncConfig) => {
      if (!cfg.scriptUrl.trim()) {
        setRemoteUsers([]);
        setSyncStatus('idle');
        setSyncMessage(null);
        return;
      }
      setSyncStatus('syncing');
      setSyncMessage('Chargement des profils depuis Google Drive…');
      const res = await listDriveUsers(cfg);
      if (res.ok) {
        setRemoteUsers(res.users);
        setSyncStatus('synced');
        setSyncMessage(
          `${res.users.length} profil${res.users.length > 1 ? 's' : ''} trouvé${res.users.length > 1 ? 's' : ''} sur Drive.`,
        );
      } else {
        setSyncStatus('offline');
        setSyncMessage(res.error);
      }
    },
    [],
  );

  useEffect(() => {
    if (driveConfig.scriptUrl.trim()) {
      void refreshRemoteUsers(driveConfig);
    }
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

      const mdFileName = buildSafeMarkdownFilename(record.state.profile.name);
      setSyncStatus('syncing');
      setSyncMessage(`Mise à jour de ${mdFileName} sur Google Drive…`);
      if (options?.trackSummary) {
        setSummaryDriveNotice({ status: 'syncing', mdFileName });
      }

      const markdown = buildUserProfileMarkdown(record);
      const res = await saveDriveUser(cfg, record, markdown, options?.previousMdFileName);

      if (res.ok) {
        const updatedConfig: DriveSyncConfig = {
          ...cfg,
          lastSyncedAt: res.updatedAt,
        };
        setDriveConfig(updatedConfig);
        saveDriveConfig(updatedConfig);

        const summary = toRemoteSummary(record);
        setRemoteUsers((prev) => {
          const filtered = prev.filter((u) => u.id !== summary.id);
          return [...filtered, summary];
        });

        const msg = `${res.mdFileName} et _sync/${res.jsonFileName} enregistrés.`;
        setSyncStatus('synced');
        setSyncMessage(msg);
        if (options?.trackSummary) {
          setSummaryDriveNotice({ status: 'synced', mdFileName: res.mdFileName, message: msg });
        }
        return { ok: true, message: msg };
      }

      setSyncStatus('error');
      setSyncMessage(res.error);
      if (options?.trackSummary) {
        setSummaryDriveNotice({
          status: 'error',
          mdFileName,
          message: res.error,
        });
      }
      return { ok: false, message: res.error };
    },
    [],
  );

  const mergedUsers = useMemo(
    () => mergeUserSummaries(vault.users, remoteUsers),
    [vault.users, remoteUsers],
  );

  const handleSelectUser = async (userId: string) => {
    const entry = mergedUsers.find((u) => u.id === userId);
    const localExists = Boolean(vaultRef.current.users[userId]);

    if (
      driveConfig.scriptUrl.trim() &&
      (!localExists || entry?.hasNewerRemote)
    ) {
      setLoadingUserId(userId);
      const res = await loadDriveUser(driveConfig, userId);
      setLoadingUserId(null);
      if (res.ok) {
        commitVault((v) => ({
          activeUserId: res.record.id,
          users: {
            ...v.users,
            [res.record.id]: res.record,
          },
        }));
        setSyncStatus('synced');
        setView({ name: 'home' });
        return;
      }
      if (!localExists) {
        setSyncStatus('error');
        setSyncMessage(res.error);
        return;
      }
    }

    commitVault((v) => ({
      ...v,
      activeUserId: userId,
    }));
    setView({ name: 'home' });
  };

  const handleCreateUser = async (name: string, mascotName: string) => {
    const existingIds = mergedUsers.map((u) => u.id);
    const newRecord = createUserProfile(name, mascotName, existingIds);

    commitVault((v) => ({
      activeUserId: newRecord.id,
      users: {
        ...v.users,
        [newRecord.id]: newRecord,
      },
    }));
    setView({ name: 'home' });

    if (driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(newRecord, driveConfig);
    }
  };

  const handleSwitchProfile = () => {
    commitVault((v) => ({ ...v, activeUserId: null }));
    setView({ name: 'profiles' });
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
  }) => {
    setDriveConfig(values.driveConfig);
    saveDriveConfig(values.driveConfig);

    if (values.profileValues && activeRecord) {
      const previousMd = buildSafeMarkdownFilename(activeRecord.state.profile.name);
      const updated = updateActiveUserState((prev) => ({
        ...prev,
        profile: {
          ...prev.profile,
          name: values.profileValues!.name,
          mascotName: values.profileValues!.mascotName,
        },
        settings: {
          ...prev.settings,
          timerEnabled: values.profileValues!.timerEnabled,
        },
      }));

      if (updated && values.driveConfig.scriptUrl.trim() && values.driveConfig.autoSync) {
        void syncRecordToDrive(updated, values.driveConfig, {
          previousMdFileName: previousMd,
        });
      }
    }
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
    return syncRecordToDrive(activeRecord, driveConfig);
  };

  const handleResetStats = () => {
    if (!activeRecord) return;
    const updated = updateActiveUserState((prev) => ({
      ...createDefaultState(),
      profile: prev.profile,
      settings: {
        ...createDefaultState().settings,
        theme: prev.settings.theme,
        soundEnabled: prev.settings.soundEnabled,
        timerEnabled: prev.settings.timerEnabled,
      },
      sessionHistory: [],
    }));
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectAccessory = (id: MascotAccessoryId) => {
    const updated = updateActiveUserState((prev) => unlockOrEquipAccessory(prev, id));
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleSelectPalette = (id: ColorPaletteId) => {
    const updated = updateActiveUserState((prev) => unlockOrSelectPalette(prev, id));
    if (updated && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
      void syncRecordToDrive(updated, driveConfig);
    }
  };

  const handleAttemptRecorded = (
    moduleId: string,
    difficulty: Difficulty,
    attempt: SessionAttempt,
  ) => {
    const currentState =
      (vaultRef.current.activeUserId
        ? vaultRef.current.users[vaultRef.current.activeUserId]?.state
        : null) ?? fallbackState;

    const outcome = applyAttemptWithRewards(
      currentState,
      moduleId,
      difficulty,
      attempt.result.isCorrect,
    );
    updateActiveUserState(() => outcome.state);
    return {
      xpDelta: outcome.xpDelta,
      bambooDelta: outcome.bambooDelta,
      newBadges: outcome.newBadges,
    };
  };

  return (
    <div className="mq-page-bg min-h-screen text-slate-900 transition-colors dark:text-slate-100">
      <Header
        studentName={appState.profile.name}
        streak={appState.stats.currentStreak}
        bamboos={appState.progression.bamboos}
        equippedAccessory={appState.progression.equippedAccessory}
        theme={appState.settings.theme}
        soundEnabled={appState.settings.soundEnabled}
        isProfileScreen={view.name === 'profiles' || !activeRecord}
        syncStatus={syncStatus}
        syncMessage={syncMessage}
        onSwitchProfile={activeRecord ? handleSwitchProfile : undefined}
        onToggleTheme={toggleTheme}
        onToggleSound={toggleSound}
        onOpenRewards={() => activeRecord && setView({ name: 'rewards' })}
        onOpenSettings={() => setSettingsOpen(true)}
        onGoHome={() => setView(activeRecord ? { name: 'home' } : { name: 'profiles' })}
      />

      <main className="mx-auto max-w-4xl px-4 py-6 pb-12">
        {view.name === 'profiles' && (
          <ProfileSelectorScreen
            users={mergedUsers}
            driveConfigured={Boolean(driveConfig.scriptUrl.trim())}
            syncStatus={syncStatus}
            syncMessage={syncMessage}
            loadingUserId={loadingUserId}
            onSelectUser={handleSelectUser}
            onCreateUser={handleCreateUser}
            onRefreshDrive={() => void refreshRemoteUsers(driveConfig)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}

        {view.name === 'home' && activeRecord && (
          <HomeScreen
            state={appState}
            onSelectModule={(mod) => setView({ name: 'setup', module: mod })}
            onOpenRewards={() => setView({ name: 'rewards' })}
          />
        )}

        {view.name === 'rewards' && activeRecord && (
          <RewardsScreen
            state={appState}
            onSelectAccessory={handleSelectAccessory}
            onSelectPalette={handleSelectPalette}
            onBack={() => setView({ name: 'home' })}
          />
        )}

        {view.name === 'setup' && activeRecord && (
          <ModuleSetupScreen
            module={view.module}
            state={appState}
            onBack={() => setView({ name: 'home' })}
            onStart={({ difficulty, mode, length }) =>
              setView({
                name: 'exercise',
                sessionKey: Date.now(),
                module: view.module,
                difficulty,
                mode,
                length,
                startedAt: new Date().toISOString(),
                startLevel: getLevelInfo(appState.progression.xp).level,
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
            soundEnabled={appState.settings.soundEnabled}
            timerEnabled={appState.settings.timerEnabled}
            currentStreak={appState.stats.currentStreak}
            mascotName={appState.profile.mascotName}
            equippedAccessory={appState.progression.equippedAccessory}
            onAttemptRecorded={(attempt) =>
              handleAttemptRecorded(view.module.id, view.difficulty, attempt)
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
              const modeObj = view.module.modes.find((m) => m.id === view.mode);
              const summary: SessionSummary = {
                moduleId: view.module.id,
                moduleTitle: view.module.title,
                difficulty: view.difficulty,
                modeLabel: modeObj?.label ?? view.mode,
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
              );

              const stateWithHistory = appendSessionToState(completion.state, summary);
              const savedRecord = updateActiveUserState(() => stateWithHistory);

              const rewardReport: SessionRewardReport = {
                xpEarned: sessionRewards.xpEarned + completion.xpBonus,
                bamboosEarned: sessionRewards.bamboosEarned + completion.bambooBonus,
                previousLevel: view.startLevel,
                newLevel: getLevelInfo(stateWithHistory.progression.xp).level,
                newBadges: Array.from(
                  new Set([...sessionRewards.newBadges, ...completion.newBadges]),
                ),
              };

              if (savedRecord && driveConfig.scriptUrl.trim() && driveConfig.autoSync) {
                void syncRecordToDrive(savedRecord, driveConfig, { trackSummary: true });
              } else {
                setSummaryDriveNotice(undefined);
              }

              setView({
                name: 'summary',
                module: view.module,
                difficulty: view.difficulty,
                mode: view.mode,
                summary,
                rewardReport,
              });
            }}
            onAbort={() => setView({ name: 'setup', module: view.module })}
          />
        )}

        {view.name === 'summary' && activeRecord && (
          <SummaryScreen
            summary={view.summary}
            studentName={appState.profile.name}
            mascotName={appState.profile.mascotName}
            equippedAccessory={appState.progression.equippedAccessory}
            rewardReport={view.rewardReport}
            driveSyncNotice={summaryDriveNotice}
            onOpenRewards={() => setView({ name: 'rewards' })}
            onRetryMistakes={(mistakes) =>
              setView({
                name: 'exercise',
                sessionKey: Date.now(),
                module: view.module,
                difficulty: view.difficulty,
                mode: view.mode,
                length: mistakes.length as SessionLength,
                startedAt: new Date().toISOString(),
                startLevel: getLevelInfo(appState.progression.xp).level,
                retryQueue: mistakes,
              })
            }
            onNewSession={() => setView({ name: 'setup', module: view.module })}
            onGoHome={() => setView({ name: 'home' })}
          />
        )}
      </main>

      {settingsOpen && (
        <SettingsModal
          hasActiveUser={Boolean(activeRecord)}
          studentName={appState.profile.name}
          mascotName={appState.profile.mascotName}
          timerEnabled={appState.settings.timerEnabled}
          driveConfig={driveConfig}
          onSaveSettings={handleSaveSettings}
          onTestDriveConnection={handleTestDriveConnection}
          onManualSyncNow={activeRecord ? handleManualSyncNow : undefined}
          onResetStats={activeRecord ? handleResetStats : undefined}
          onClose={() => setSettingsOpen(false)}
        />
      )}
    </div>
  );
}
