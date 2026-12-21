import { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Moon,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Sun,
  Timer,
  Trash2,
  Unlock,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ISLANDS_CATALOG, getIslandStatus } from '../core/adventure';
import { PIN_LENGTH, validatePinFormat } from '../core/auth';
import type { AdventureState, AppState, DriveSyncConfig, IslandId } from '../core/types';
import { AdminUsersPanel } from './AdminUsersPanel';
import { useDialogA11y } from './useDialogA11y';

interface SettingsModalProps {
  hasActiveUser: boolean;
  driveAuthActive: boolean;
  studentName: string;
  mascotName: string;
  mascotSpeciesLabel?: string;
  timerEnabled: boolean;
  theme?: 'light' | 'dark';
  soundEnabled?: boolean;
  onToggleTheme?: () => void;
  onToggleSound?: () => void;
  driveConfig: DriveSyncConfig;
  activeState?: AppState;
  adventure?: AdventureState;
  onSaveSettings: (values: {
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
  }) => void;
  onTestDriveConnection: (config: DriveSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onManualSyncNow?: () => Promise<{ ok: boolean; message: string }>;
  onChangePin?: (
    currentPin: string,
    newPin: string,
  ) => Promise<{ ok: boolean; error?: string }>;
  onAdminUsersChanged?: () => void;
  onActiveUserAdventureUpdated?: (
    userId: string,
    adventure: { freeAccessMode: boolean; overrideUnlockedIslands: IslandId[] },
  ) => void;
  onResetStats?: () => void;
  onClose: () => void;
}

type SettingsTab = 'general' | 'admin';

export function SettingsModal({
  hasActiveUser,
  driveAuthActive,
  studentName,
  mascotName,
  mascotSpeciesLabel = 'compagnon',
  timerEnabled,
  theme = 'light',
  soundEnabled = true,
  onToggleTheme,
  onToggleSound,
  driveConfig,
  activeState,
  adventure,
  onSaveSettings,
  onTestDriveConnection,
  onManualSyncNow,
  onChangePin,
  onAdminUsersChanged,
  onActiveUserAdventureUpdated,
  onResetStats,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('general');

  const [nameInput, setNameInput] = useState(studentName);
  const [mascotInput, setMascotInput] = useState(mascotName);
  const [timerInput, setTimerInput] = useState(timerEnabled);

  const [scriptUrlInput, setScriptUrlInput] = useState(driveConfig.scriptUrl);
  const [secretTokenInput, setSecretTokenInput] = useState(driveConfig.secretToken);
  const [autoSyncInput, setAutoSyncInput] = useState(driveConfig.autoSync);
  const [showToken, setShowToken] = useState(false);

  // Changement de PIN élève
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [newPinInput, setNewPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');
  const [changingPin, setChangingPin] = useState(false);
  const [pinChangeFeedback, setPinChangeFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  // Mode local uniquement : Espace Parent 4 chiffres
  const [parentUnlocked, setParentUnlocked] = useState(() => !adventure?.parentPin);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [freeAccessInput, setFreeAccessInput] = useState(() => Boolean(adventure?.freeAccessMode));
  const [overridesInput, setOverridesInput] = useState<IslandId[]>(
    () => adventure?.overrideUnlockedIslands ?? [],
  );
  const [parentPinInput, setParentPinInput] = useState(() => adventure?.parentPin ?? '');
  const [showParentPin, setShowParentPin] = useState(false);

  const [testingDrive, setTestingDrive] = useState(false);
  const [syncingNow, setSyncingNow] = useState(false);
  const [driveFeedback, setDriveFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);

  const [confirmReset, setConfirmReset] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);

  useDialogA11y({
    containerRef: dialogRef,
    onClose,
    closeOnEscape: true,
    closeOnBackOverlay: true,
  });

  const buildCurrentDriveConfig = (): DriveSyncConfig => ({
    ...driveConfig,
    scriptUrl: scriptUrlInput.trim(),
    secretToken: secretTokenInput,
    autoSync: autoSyncInput,
  });

  const buildAdventureValues = () => {
    if (!hasActiveUser || !adventure || !parentUnlocked || driveAuthActive) return undefined;
    const cleanPin = parentPinInput.trim();
    if (cleanPin.length > 0 && !/^\d{4}$/.test(cleanPin)) {
      return undefined;
    }
    return {
      freeAccessMode: freeAccessInput,
      overrideUnlockedIslands: overridesInput.filter((id) => id !== 'island-1'),
      parentPin: cleanPin.length === 4 ? cleanPin : undefined,
    };
  };

  const handleUnlockParent = () => {
    if (!adventure?.parentPin || pinAttempt.trim() === adventure.parentPin) {
      setParentUnlocked(true);
      setPinError(null);
      return;
    }
    setPinError('Code PIN incorrect.');
  };

  const toggleOverrideIsland = (islandId: IslandId) => {
    setOverridesInput((prev) =>
      prev.includes(islandId) ? prev.filter((id) => id !== islandId) : [...prev, islandId],
    );
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = parentPinInput.trim();
    if (!driveAuthActive && parentUnlocked && cleanPin.length > 0 && !/^\d{4}$/.test(cleanPin)) {
      setPinError('Le code PIN parent doit comporter exactement 4 chiffres (ou rester vide).');
      return;
    }
    onSaveSettings({
      profileValues: hasActiveUser
        ? {
            name: driveAuthActive ? studentName : nameInput.trim() || 'Élève',
            mascotName: mascotInput.trim() || 'Mochi',
            timerEnabled: timerInput,
          }
        : undefined,
      driveConfig: buildCurrentDriveConfig(),
      adventureValues: buildAdventureValues(),
    });
    onClose();
  };

  const handleTest = async () => {
    setTestingDrive(true);
    setDriveFeedback(null);
    const res = await onTestDriveConnection(buildCurrentDriveConfig());
    setDriveFeedback(res);
    setTestingDrive(false);
  };

  const handleManualSync = async () => {
    if (!onManualSyncNow) return;
    setSyncingNow(true);
    setDriveFeedback(null);
    onSaveSettings({
      profileValues: hasActiveUser
        ? {
            name: driveAuthActive ? studentName : nameInput.trim() || 'Élève',
            mascotName: mascotInput.trim() || 'Mochi',
            timerEnabled: timerInput,
          }
        : undefined,
      driveConfig: buildCurrentDriveConfig(),
      adventureValues: buildAdventureValues(),
    });
    const res = await onManualSyncNow();
    setDriveFeedback(res);
    setSyncingNow(false);
  };

  const handleChangePinSubmit = async () => {
    if (!onChangePin) return;
    setPinChangeFeedback(null);
    if (!/^\d{6}$/.test(currentPinInput)) {
      setPinChangeFeedback({ ok: false, message: 'Saisis ton code PIN actuel à 6 chiffres.' });
      return;
    }
    const check = validatePinFormat(newPinInput, { currentPin: currentPinInput });
    if (!check.valid) {
      setPinChangeFeedback({
        ok: false,
        message: check.message || 'Nouveau code PIN invalide.',
      });
      return;
    }
    if (newPinInput !== confirmPinInput) {
      setPinChangeFeedback({
        ok: false,
        message: 'La confirmation du nouveau code PIN ne correspond pas.',
      });
      return;
    }

    setChangingPin(true);
    const res = await onChangePin(currentPinInput, newPinInput);
    setChangingPin(false);

    if (!res.ok) {
      setPinChangeFeedback({ ok: false, message: res.error || 'Échec du changement de PIN.' });
      return;
    }

    setCurrentPinInput('');
    setNewPinInput('');
    setConfirmPinInput('');
    setPinChangeFeedback({
      ok: true,
      message: 'Ton code PIN à 6 chiffres a bien été modifié !',
    });
  };

  const showAdminTab = Boolean(scriptUrlInput.trim());

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 sm:p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-pop-in flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 px-5 py-3.5 dark:border-slate-800">
          <h2 id="settings-modal-title" className="text-lg font-bold text-slate-900 dark:text-white">
            Réglages
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les réglages"
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {showAdminTab && (
          <div
            role="tablist"
            aria-label="Sections des réglages"
            className="mx-5 mt-3 grid shrink-0 grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-800/60"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'general'}
              onClick={() => setActiveTab('general')}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                activeTab === 'general'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Réglages</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'admin'}
              onClick={() => setActiveTab('admin')}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                activeTab === 'admin'
                  ? 'mq-accent-text bg-white shadow-xs dark:bg-slate-900'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Espace Admin / Classe</span>
            </button>
          </div>
        )}

        {activeTab === 'admin' && showAdminTab ? (
          <div className="flex-1 overflow-y-auto px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
            <AdminUsersPanel
              driveConfig={buildCurrentDriveConfig()}
              onUsersChanged={() => onAdminUsersChanged?.()}
              onActiveUserAdventureUpdated={onActiveUserAdventureUpdated}
            />
          </div>
        ) : (
          <form onSubmit={handleSave} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 space-y-5 overflow-y-auto px-5 py-4">
              {/* Préférences d'affichage & audio (accessibles sur mobile) */}
              {(onToggleTheme || onToggleSound) && (
                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Confort &amp; Audio
                  </h3>
                  {onToggleTheme && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={theme === 'dark'}
                      onClick={onToggleTheme}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {theme === 'dark' ? (
                          <Sun className="h-4.5 w-4.5 text-amber-500" />
                        ) : (
                          <Moon className="mq-accent-text h-4.5 w-4.5" />
                        )}
                        <span>Thème sombre</span>
                      </span>
                      <span
                        className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                          theme === 'dark' ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 rounded-full bg-white shadow-xs transition ${
                            theme === 'dark' ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>
                  )}
                  {onToggleSound && (
                    <button
                      type="button"
                      role="switch"
                      aria-checked={soundEnabled}
                      onClick={onToggleSound}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-2.5 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                    >
                      <span className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {soundEnabled ? (
                          <Volume2 className="mq-accent-text h-4.5 w-4.5" />
                        ) : (
                          <VolumeX className="h-4.5 w-4.5 text-slate-500" />
                        )}
                        <span>Effets sonores</span>
                      </span>
                      <span
                        className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                          soundEnabled ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`h-5 w-5 rounded-full bg-white shadow-xs transition ${
                            soundEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>
                  )}
                </div>
              )}
            {hasActiveUser && (
              <div className="space-y-3.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Profil actif
                </h3>

                <div>
                  <label
                    htmlFor="student-name-input"
                    className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Prénom affiché
                  </label>
                  <input
                    id="student-name-input"
                    type="text"
                    maxLength={30}
                    value={nameInput}
                    readOnly={driveAuthActive}
                    onChange={(e) => setNameInput(e.target.value)}
                    className={`mt-1.5 min-h-11 w-full rounded-xl border px-3.5 py-2.5 text-base focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 ${
                      driveAuthActive
                        ? 'cursor-not-allowed border-slate-200 bg-slate-100 text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400'
                        : 'border-slate-300 bg-white text-slate-900 focus:border-[var(--mq-accent)] dark:border-slate-700 dark:bg-slate-800 dark:text-white'
                    }`}
                  />
                  {driveAuthActive && (
                    <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                      En mode classe, le prénom est fixé après la 1ʳᵉ connexion (voir Espace Admin).
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="mascot-name-input"
                    className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Prénom du compagnon actif ({mascotSpeciesLabel})
                  </label>
                  <input
                    id="mascot-name-input"
                    type="text"
                    maxLength={24}
                    value={mascotInput}
                    onChange={(e) => setMascotInput(e.target.value)}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[var(--mq-accent)] focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={timerInput}
                  onClick={() => setTimerInput((v) => !v)}
                  className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                >
                  <div className="flex items-center gap-2.5 pr-3">
                    <Timer className="mq-accent-text h-4.5 w-4.5 shrink-0" />
                    <div>
                      <div className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                        Chrono bienveillant sur les défis rapides
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Barre indicative de 10 s (sans couper la saisie).
                      </div>
                    </div>
                  </div>
                  <span
                    className={`inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition ${
                      timerInput ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-white shadow-xs transition ${
                        timerInput ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </button>
              </div>
            )}

            {/* Sécurité élève : Changer mon code PIN (mode Drive classe) */}
            {hasActiveUser && driveAuthActive && onChangePin && (
              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-2">
                  <KeyRound className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Sécurité — Changer mon code PIN
                  </h3>
                </div>

                <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <div>
                      <label htmlFor="student-current-pin" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        PIN actuel
                      </label>
                      <input
                        id="student-current-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={PIN_LENGTH}
                        value={currentPinInput}
                        onChange={(e) => {
                          setCurrentPinInput(
                            e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH),
                          );
                          setPinChangeFeedback(null);
                        }}
                        placeholder="••••••"
                        className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="student-new-pin" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Nouveau PIN
                      </label>
                      <input
                        id="student-new-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={PIN_LENGTH}
                        value={newPinInput}
                        onChange={(e) => {
                          setNewPinInput(
                            e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH),
                          );
                          setPinChangeFeedback(null);
                        }}
                        placeholder="••••••"
                        className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label htmlFor="student-confirm-pin" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Confirmer
                      </label>
                      <input
                        id="student-confirm-pin"
                        type="password"
                        inputMode="numeric"
                        maxLength={PIN_LENGTH}
                        value={confirmPinInput}
                        onChange={(e) => {
                          setConfirmPinInput(
                            e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH),
                          );
                          setPinChangeFeedback(null);
                        }}
                        placeholder="••••••"
                        className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {pinChangeFeedback && (
                    <p
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        pinChangeFeedback.ok
                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                          : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                      }`}
                    >
                      {pinChangeFeedback.message}
                    </p>
                  )}

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={changingPin}
                      onClick={() => void handleChangePinSubmit()}
                      className="mq-accent-btn flex min-h-11 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                    >
                      {changingPin && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      <span>Modifier mon code PIN</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Espace Parent — Mode Aventure & Révision */}
            {hasActiveUser && adventure && (
              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Compass className="h-4.5 w-4.5 text-amber-600 dark:text-amber-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                      Mode Aventure & Révision
                    </h3>
                  </div>
                  {!driveAuthActive && adventure.parentPin && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                      {parentUnlocked ? <Unlock className="h-3 w-3" /> : <Lock className="h-3 w-3" />}
                      <span>{parentUnlocked ? 'Déverrouillé' : 'Protégé par PIN'}</span>
                    </span>
                  )}
                </div>

                {driveAuthActive ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
                    <span>
                      En mode classe, le déblocage d’îles (<em>Mode Révision</em>) et l’<em>Accès libre</em> sont pilotés depuis l’<strong>Espace Admin / Classe</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('admin')}
                      className="min-h-10 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800"
                    >
                      Ouvrir l’Espace Admin
                    </button>
                  </div>
                ) : !parentUnlocked ? (
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      Saisis le code PIN parent à 4 chiffres pour gérer le Mode Révision ou l’Accès libre.
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="password"
                        inputMode="numeric"
                        maxLength={4}
                        aria-label="Code PIN parent à 4 chiffres"
                        value={pinAttempt}
                        onChange={(e) => {
                          setPinAttempt(e.target.value.replace(/\D/g, '').slice(0, 4));
                          setPinError(null);
                        }}
                        placeholder="••••"
                        className="min-h-11 w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-bold tracking-widest text-slate-900 focus:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleUnlockParent}
                        className="min-h-11 rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800"
                      >
                        Déverrouiller
                      </button>
                    </div>
                    {pinError && (
                      <p className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                        {pinError}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={freeAccessInput}
                      onClick={() => setFreeAccessInput((v) => !v)}
                      className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
                    >
                      <div className="pr-3">
                        <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                          Accès libre (désactiver tous les cadenas)
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Permet d’accéder librement à toutes les îles et à tous les niveaux (N1–N3).
                        </div>
                      </div>
                      <span
                        className={`inline-flex h-5.5 w-10 shrink-0 items-center rounded-full p-0.5 transition ${
                          freeAccessInput ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                        }`}
                      >
                        <span
                          className={`h-4.5 w-4.5 rounded-full bg-white shadow-xs transition ${
                            freeAccessInput ? 'translate-x-4.5' : 'translate-x-0'
                          }`}
                        />
                      </span>
                    </button>

                    <div className="space-y-1.5">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200">
                        Déblocage ciblé d’îles (Mode Révision avant un contrôle)
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Ouvre les chapitres d’une île pour réviser sans attendre les étoiles. Les compagnons gardiens et les phares restent liés aux vraies étoiles gagnées.
                      </p>
                      <div className="grid grid-cols-1 gap-1.5 pt-1">
                        {ISLANDS_CATALOG.filter((isl) => isl.id !== 'island-1').map((isl) => {
                          const status = activeState
                            ? getIslandStatus(activeState, isl.id)
                            : null;
                          const naturallyOpen = Boolean(status?.naturallyUnlocked);
                          const checked = naturallyOpen || overridesInput.includes(isl.id);
                          return (
                            <label
                              key={isl.id}
                              className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold ${
                                naturallyOpen
                                  ? 'border-emerald-200 bg-emerald-50/70 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300'
                                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200'
                              }`}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={naturallyOpen}
                                onChange={() => !naturallyOpen && toggleOverrideIsland(isl.id)}
                                className="h-4 w-4 shrink-0 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                              />
                              <span className="leading-snug">
                                [{isl.code}] {isl.name} — {isl.mathSubtitle}
                              </span>
                              {naturallyOpen && (
                                <span className="ml-auto shrink-0 text-[10px] font-bold">⭐ OK</span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="parent-pin-input"
                        className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-300"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Code PIN parent (4 chiffres, optionnel)</span>
                      </label>
                      <div className="relative mt-1">
                        <input
                          id="parent-pin-input"
                          type={showParentPin ? 'text' : 'password'}
                          inputMode="numeric"
                          maxLength={4}
                          value={parentPinInput}
                          onChange={(e) => {
                            setParentPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                            setPinError(null);
                          }}
                          placeholder="Laisser vide pour aucun code"
                          className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-12 text-xs text-slate-900 focus:border-amber-500 focus-visible:ring-2 focus-visible:ring-amber-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowParentPin((s) => !s)}
                          aria-label={showParentPin ? 'Masquer le PIN' : 'Afficher le PIN'}
                          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                        >
                          {showParentPin ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                      {pinError && (
                        <p className="mt-1 text-xs font-semibold text-rose-600 dark:text-rose-400">
                          {pinError}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Section Synchronisation Google Drive */}
            <details className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800" open={Boolean(scriptUrlInput.trim())}>
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                <span className="flex items-center gap-2">
                  <Cloud className="mq-accent-text h-4.5 w-4.5" />
                  <span>Synchronisation Google Drive (Parent / Classe)</span>
                </span>
                <span className="text-[11px] font-semibold normal-case text-slate-500 dark:text-slate-400">
                  {scriptUrlInput.trim() ? 'Configuré' : 'Optionnel'}
                </span>
              </summary>
              <div className="mt-2 space-y-3">
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connecte un script Google Apps Script déployé pour sauvegarder automatiquement la progression et les fiches Markdown sur Drive.
              </p>

              <div>
                <label
                  htmlFor="drive-url-input"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  URL du Google Apps Script
                </label>
                <input
                  id="drive-url-input"
                  type="url"
                  value={scriptUrlInput}
                  onChange={(e) => setScriptUrlInput(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-[var(--mq-accent)] focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <details className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40">
                <summary className="flex min-h-9 cursor-pointer items-center text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Configuration avancée (clé globale héritée)
                </summary>
                <div className="mt-2">
                  <div className="relative">
                    <input
                      id="drive-token-input"
                      type={showToken ? 'text' : 'password'}
                      aria-label="Clé globale héritée SECRET_TOKEN"
                      value={secretTokenInput}
                      onChange={(e) => setSecretTokenInput(e.target.value)}
                      placeholder="Laisser vide en mode classe"
                      className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-12 text-xs text-slate-900 focus:border-[var(--mq-accent)] focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((s) => !s)}
                      aria-label={showToken ? 'Masquer la clé' : 'Afficher la clé'}
                      className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </details>

              <button
                type="button"
                role="switch"
                aria-checked={autoSyncInput}
                onClick={() => setAutoSyncInput((v) => !v)}
                className="flex min-h-11 w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">
                  Synchronisation automatique après chaque session
                </span>
                <span
                  className={`inline-flex h-5.5 w-10 shrink-0 items-center rounded-full p-0.5 transition ${
                    autoSyncInput ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`h-4.5 w-4.5 rounded-full bg-white shadow-xs transition ${
                      autoSyncInput ? 'translate-x-4.5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </button>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleTest}
                  disabled={testingDrive || !scriptUrlInput.trim()}
                  className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-bold text-slate-800 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  {testingDrive ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>Tester la connexion</span>
                </button>

                {hasActiveUser && onManualSyncNow && (
                  <button
                    type="button"
                    onClick={handleManualSync}
                    disabled={syncingNow || !scriptUrlInput.trim()}
                    className="flex min-h-11 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${syncingNow ? 'animate-spin' : ''}`} />
                    <span>Synchroniser maintenant</span>
                  </button>
                )}
              </div>

              {driveFeedback && (
                <div
                  className={`rounded-xl px-3 py-2 text-xs font-semibold ${
                    driveFeedback.ok
                      ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
                  }`}
                >
                  {driveFeedback.message}
                </div>
              )}
              </div>
            </details>

            {hasActiveUser && onResetStats && (
              <details className="border-t border-slate-200 pt-3 dark:border-slate-800">
                <summary className="flex min-h-11 cursor-pointer items-center gap-2 text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                  <span>Zone de danger — Réinitialiser la progression</span>
                </summary>
                <div className="mt-2">
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>Réinitialiser les scores, XP et badges</span>
                    </button>
                  ) : (
                    <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 dark:border-rose-800 dark:bg-rose-950/50">
                      <p className="text-sm font-medium text-rose-900 dark:text-rose-200">
                        Effacer toutes les statistiques, XP, bambous et badges de {studentName} ?
                      </p>
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResetStats();
                            setConfirmReset(false);
                            onClose();
                          }}
                          className="min-h-11 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800"
                        >
                          Oui, tout effacer
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          Annuler
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </details>
            )}
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 bg-white px-5 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={onClose}
                className="min-h-11 rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="mq-accent-btn min-h-11 rounded-xl px-5 py-2 text-sm font-bold shadow-xs"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
