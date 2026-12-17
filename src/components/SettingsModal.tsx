import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Compass,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  RefreshCw,
  Shield,
  SlidersHorizontal,
  Timer,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { ISLANDS_CATALOG, getIslandStatus } from '../core/adventure';
import { PIN_LENGTH, validatePinFormat } from '../core/auth';
import type { AdventureState, AppState, DriveSyncConfig, IslandId } from '../core/types';
import { AdminUsersPanel } from './AdminUsersPanel';

interface SettingsModalProps {
  hasActiveUser: boolean;
  driveAuthActive: boolean;
  studentName: string;
  mascotName: string;
  mascotSpeciesLabel?: string;
  timerEnabled: boolean;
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="animate-pop-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Réglages</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer les réglages"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {showAdminTab && (
          <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-800/60">
            <button
              type="button"
              onClick={() => setActiveTab('general')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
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
              onClick={() => setActiveTab('admin')}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition ${
                activeTab === 'admin'
                  ? 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-indigo-300'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Shield className="h-3.5 w-3.5" />
              <span>Espace Admin / Classe</span>
            </button>
          </div>
        )}

        {activeTab === 'admin' && showAdminTab ? (
          <div className="mt-4">
            <AdminUsersPanel
              driveConfig={buildCurrentDriveConfig()}
              onUsersChanged={() => onAdminUsersChanged?.()}
              onActiveUserAdventureUpdated={onActiveUserAdventureUpdated}
            />
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-4 space-y-5">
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
                    Prénom affiché (et nom du fichier .md sur Drive)
                  </label>
                  <input
                    id="student-name-input"
                    type="text"
                    maxLength={30}
                    value={nameInput}
                    readOnly={driveAuthActive}
                    onChange={(e) => setNameInput(e.target.value)}
                    className={`mt-1.5 w-full rounded-xl border px-3.5 py-2.5 text-base focus:outline-none ${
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
                    className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-[var(--mq-accent)] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => setTimerInput((v) => !v)}
                  className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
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
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        PIN actuel
                      </label>
                      <input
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
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Nouveau PIN
                      </label>
                      <input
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
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
                        Confirmer
                      </label>
                      <input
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
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                      className="flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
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
                      En mode classe, le déblocage d’îles (*Mode Révision*) et l’*Accès libre* sont pilotés depuis l’**Espace Admin / Classe**.
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('admin')}
                      className="rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-700"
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
                        value={pinAttempt}
                        onChange={(e) => {
                          setPinAttempt(e.target.value.replace(/\D/g, '').slice(0, 4));
                          setPinError(null);
                        }}
                        placeholder="••••"
                        className="w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center text-sm font-bold tracking-widest text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={handleUnlockParent}
                        className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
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
                      onClick={() => setFreeAccessInput((v) => !v)}
                      className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-left transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800"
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
                        Ouvre les chapitres d’une île pour réviser sans attendre les étoiles. Les mascottes et coffres restent liés aux vraies étoiles gagnées.
                      </p>
                      <div className="grid gap-1.5 pt-1 sm:grid-cols-2">
                        {ISLANDS_CATALOG.filter((isl) => isl.id !== 'island-1').map((isl) => {
                          const status = activeState
                            ? getIslandStatus(activeState, isl.id)
                            : null;
                          const naturallyOpen = Boolean(status?.naturallyUnlocked);
                          const checked = naturallyOpen || overridesInput.includes(isl.id);
                          return (
                            <label
                              key={isl.id}
                              className={`flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold ${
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
                                className="h-4 w-4 rounded border-slate-300 text-amber-600 focus:ring-amber-500"
                              />
                              <span className="truncate">
                                [{isl.code}] {isl.name} — {isl.mathSubtitle}
                              </span>
                              {naturallyOpen && (
                                <span className="ml-auto text-[10px] font-bold">⭐ OK</span>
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
                          className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 text-xs text-slate-900 focus:border-amber-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        />
                        <button
                          type="button"
                          onClick={() => setShowParentPin((s) => !s)}
                          aria-label={showParentPin ? 'Masquer le PIN' : 'Afficher le PIN'}
                          className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-600"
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
            <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Cloud className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Synchronisation Google Drive (Apps Script)
                </h3>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Déploie le fichier <code>google-apps-script/Code.gs</code> en Application Web puis renseigne son URL <code>.../exec</code>. Aucun code secret global n’est nécessaire côté élève.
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
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <details className="rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/40">
                <summary className="cursor-pointer text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Option avancée (clé globale héritée SECRET_TOKEN)
                </summary>
                <div className="mt-2">
                  <div className="relative">
                    <input
                      id="drive-token-input"
                      type={showToken ? 'text' : 'password'}
                      value={secretTokenInput}
                      onChange={(e) => setSecretTokenInput(e.target.value)}
                      placeholder="Laisser vide en mode classe"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 pr-10 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                    />
                    <button
                      type="button"
                      onClick={() => setShowToken((s) => !s)}
                      aria-label={showToken ? 'Masquer la clé' : 'Afficher la clé'}
                      className="absolute inset-y-0 right-2 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      {showToken ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              </details>

              <button
                type="button"
                onClick={() => setAutoSyncInput((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2.5 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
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
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 text-xs font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300"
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
                    className="flex h-9 items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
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

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="mq-accent-btn rounded-xl px-4 py-2 text-sm font-bold shadow-xs"
              >
                Enregistrer
              </button>
            </div>
          </form>
        )}

        {activeTab === 'general' && hasActiveUser && onResetStats && (
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Progression du profil
            </h3>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="mt-2 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                <Trash2 className="h-4 w-4" />
                <span>Réinitialiser les scores, XP et badges</span>
              </button>
            ) : (
              <div className="mt-2 rounded-xl border border-rose-300 bg-rose-50 p-3 dark:border-rose-800 dark:bg-rose-950/50">
                <p className="text-sm font-medium text-rose-900 dark:text-rose-200">
                  Effacer toutes les statistiques, XP, bambous et badges de {studentName} ?
                </p>
                <div className="mt-2.5 flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onResetStats();
                      setConfirmReset(false);
                      onClose();
                    }}
                    className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                  >
                    Oui, tout effacer
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
