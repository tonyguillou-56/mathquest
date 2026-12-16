import { useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import type { DriveSyncConfig } from '../core/types';

interface SettingsModalProps {
  hasActiveUser: boolean;
  studentName: string;
  mascotName: string;
  timerEnabled: boolean;
  driveConfig: DriveSyncConfig;
  onSaveSettings: (values: {
    profileValues?: {
      name: string;
      mascotName: string;
      timerEnabled: boolean;
    };
    driveConfig: DriveSyncConfig;
  }) => void;
  onTestDriveConnection: (config: DriveSyncConfig) => Promise<{ ok: boolean; message: string }>;
  onManualSyncNow?: () => Promise<{ ok: boolean; message: string }>;
  onResetStats?: () => void;
  onClose: () => void;
}

export function SettingsModal({
  hasActiveUser,
  studentName,
  mascotName,
  timerEnabled,
  driveConfig,
  onSaveSettings,
  onTestDriveConnection,
  onManualSyncNow,
  onResetStats,
  onClose,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(studentName);
  const [mascotInput, setMascotInput] = useState(mascotName);
  const [timerInput, setTimerInput] = useState(timerEnabled);

  const [scriptUrlInput, setScriptUrlInput] = useState(driveConfig.scriptUrl);
  const [secretTokenInput, setSecretTokenInput] = useState(driveConfig.secretToken);
  const [autoSyncInput, setAutoSyncInput] = useState(driveConfig.autoSync);
  const [showToken, setShowToken] = useState(false);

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

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSettings({
      profileValues: hasActiveUser
        ? {
            name: nameInput.trim() || 'Élève',
            mascotName: mascotInput.trim() || 'Mochi',
            timerEnabled: timerInput,
          }
        : undefined,
      driveConfig: buildCurrentDriveConfig(),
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
            name: nameInput.trim() || 'Élève',
            mascotName: mascotInput.trim() || 'Mochi',
            timerEnabled: timerInput,
          }
        : undefined,
      driveConfig: buildCurrentDriveConfig(),
    });
    const res = await onManualSyncNow();
    setDriveFeedback(res);
    setSyncingNow(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
      <div className="animate-pop-in max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">Réglages</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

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
                  onChange={(e) => setNameInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="mascot-name-input"
                  className="block text-sm font-semibold text-slate-700 dark:text-slate-300"
                >
                  Prénom du panda roux
                </label>
                <input
                  id="mascot-name-input"
                  type="text"
                  maxLength={24}
                  value={mascotInput}
                  onChange={(e) => setMascotInput(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-base text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <button
                type="button"
                onClick={() => setTimerInput((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3.5 py-3 text-left transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <div className="flex items-center gap-2.5 pr-3">
                  <Timer className="h-4.5 w-4.5 shrink-0 text-orange-600 dark:text-orange-400" />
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

          {/* Section Synchronisation Google Drive */}
          <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2">
              <Cloud className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Synchronisation Google Drive (Apps Script)
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Déploie le fichier <code>google-apps-script/Code.gs</code> en Application Web puis colle son URL <code>.../exec</code> ci-dessous. Chaque profil écrit un fichier <code>&lt;Prénom&gt;.md</code> et un JSON de synchronisation.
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

            <div>
              <label
                htmlFor="drive-token-input"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Clé secrète (optionnelle)
              </label>
              <div className="relative mt-1">
                <input
                  id="drive-token-input"
                  type={showToken ? 'text' : 'password'}
                  value={secretTokenInput}
                  onChange={(e) => setSecretTokenInput(e.target.value)}
                  placeholder="Identique à SECRET_TOKEN dans Code.gs"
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

        {hasActiveUser && onResetStats && (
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
