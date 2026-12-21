import { useState } from 'react';
import {
  Check,
  Compass,
  Copy,
  KeyRound,
  Loader2,
  Lock,
  Plus,
  RefreshCw,
  Shield,
  Sparkles,
  Trash2,
  UserPlus,
  Wand2,
} from 'lucide-react';
import { ISLANDS_CATALOG } from '../core/adventure';
import { generateTemporaryPin, PIN_LENGTH } from '../core/auth';
import {
  adminCreateUser,
  adminDeleteUser,
  adminListUsers,
  adminResetPin,
  adminUpdateUserAdventure,
  adminVerify,
} from '../core/driveSync';
import type { AdminUserSummary, DriveSyncConfig, IslandId } from '../core/types';
import { buildUserProfileMarkdown } from '../core/userMarkdown';
import { createUserProfile } from '../core/usersStore';
import { MascotAvatar } from './MascotAvatar';

interface AdminUsersPanelProps {
  driveConfig: DriveSyncConfig;
  onUsersChanged: () => void;
  onActiveUserAdventureUpdated?: (
    userId: string,
    adventure: { freeAccessMode: boolean; overrideUnlockedIslands: IslandId[] },
  ) => void;
}

export function AdminUsersPanel({
  driveConfig,
  onUsersChanged,
  onActiveUserAdventureUpdated,
}: AdminUsersPanelProps) {
  const [adminSecret, setAdminSecret] = useState('');
  const [unlocked, setUnlocked] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [users, setUsers] = useState<AdminUserSummary[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  // Formulaire création élève
  const [newName, setNewName] = useState('');
  const [newMascotName, setNewMascotName] = useState('Mochi');
  const [tempPin, setTempPin] = useState(() => generateTemporaryPin());
  const [allowRename, setAllowRename] = useState(true);
  const [creating, setCreating] = useState(false);
  const [lastCredentials, setLastCredentials] = useState<{
    name: string;
    pin: string;
  } | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Actions par élève
  const [resetTargetId, setResetTargetId] = useState<string | null>(null);
  const [resetPinValue, setResetPinValue] = useState(() => generateTemporaryPin());
  const [resetBusy, setResetBusy] = useState(false);

  const [adventureTargetId, setAdventureTargetId] = useState<string | null>(null);
  const [advFreeAccess, setAdvFreeAccess] = useState(false);
  const [advOverrides, setAdvOverrides] = useState<IslandId[]>([]);
  const [advBusy, setAdvBusy] = useState(false);

  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);

  const refreshAdminList = async (secret = adminSecret) => {
    setLoadingUsers(true);
    const res = await adminListUsers(driveConfig, secret);
    setLoadingUsers(false);
    if (res.ok) {
      setUsers(res.users);
    } else {
      setFeedback({ ok: false, text: res.error });
    }
  };

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    const secret = adminSecret.trim();
    if (!secret) {
      setAuthError('Saisis le mot de passe Admin.');
      return;
    }
    setVerifying(true);
    setAuthError(null);
    const res = await adminVerify(driveConfig, secret);
    setVerifying(false);
    if (!res.ok) {
      setAuthError(res.error);
      return;
    }
    setUnlocked(true);
    await refreshAdminList(secret);
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      window.setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = newName.trim();
    if (!cleanName) {
      setFeedback({ ok: false, text: 'Indique un prénom (provisoire ou définitif).' });
      return;
    }
    if (!/^\d{6}$/.test(tempPin)) {
      setFeedback({ ok: false, text: 'Le PIN temporaire doit contenir 6 chiffres.' });
      return;
    }

    setCreating(true);
    setFeedback(null);
    const existingIds = users.map((u) => u.id);
    const record = createUserProfile(
      cleanName,
      newMascotName.trim() || 'Mochi',
      existingIds,
    );
    const markdown = buildUserProfileMarkdown(record);

    const res = await adminCreateUser(driveConfig, adminSecret, {
      name: cleanName,
      mascotName: record.state.profile.mascotName,
      temporaryPin: tempPin,
      allowRenameOnFirstLogin: allowRename,
      record,
      markdown,
    });
    setCreating(false);

    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    setLastCredentials({ name: res.name, pin: tempPin });
    setFeedback({
      ok: true,
      text: `Compte créé pour ${res.name} (${res.mdFileName}). Communique son PIN temporaire : ${tempPin}.`,
    });
    setNewName('');
    setNewMascotName('Mochi');
    setTempPin(generateTemporaryPin());
    await refreshAdminList();
    onUsersChanged();
  };

  const handleResetPinSubmit = async (userId: string) => {
    if (!/^\d{6}$/.test(resetPinValue)) {
      setFeedback({ ok: false, text: 'Le PIN temporaire doit contenir 6 chiffres.' });
      return;
    }
    setResetBusy(true);
    setFeedback(null);
    const res = await adminResetPin(driveConfig, adminSecret, {
      userId,
      temporaryPin: resetPinValue,
    });
    setResetBusy(false);

    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    const user = users.find((u) => u.id === userId);
    setLastCredentials({ name: user?.name ?? userId, pin: resetPinValue });
    setFeedback({
      ok: true,
      text: `PIN réinitialisé pour ${user?.name ?? userId} sans perte de progrès. Nouveau code temporaire : ${resetPinValue}.`,
    });
    setResetTargetId(null);
    await refreshAdminList();
    onUsersChanged();
  };

  const openAdventureEditor = (user: AdminUserSummary) => {
    if (adventureTargetId === user.id) {
      setAdventureTargetId(null);
      return;
    }
    setAdventureTargetId(user.id);
    setAdvFreeAccess(user.adventure.freeAccessMode);
    setAdvOverrides(user.adventure.overrideUnlockedIslands);
  };

  const handleSaveAdventure = async (userId: string) => {
    setAdvBusy(true);
    setFeedback(null);
    const cleanOverrides = advOverrides.filter((id) => id !== 'island-1');
    const res = await adminUpdateUserAdventure(driveConfig, adminSecret, {
      userId,
      freeAccessMode: advFreeAccess,
      overrideUnlockedIslands: cleanOverrides,
    });
    setAdvBusy(false);

    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    onActiveUserAdventureUpdated?.(userId, {
      freeAccessMode: advFreeAccess,
      overrideUnlockedIslands: cleanOverrides,
    });
    setFeedback({ ok: true, text: 'Accès Mode Aventure / Révision mis à jour.' });
    setAdventureTargetId(null);
    await refreshAdminList();
  };

  const handleDelete = async (userId: string) => {
    setDeleteBusy(true);
    setFeedback(null);
    const res = await adminDeleteUser(driveConfig, adminSecret, userId);
    setDeleteBusy(false);

    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    setDeleteTargetId(null);
    setFeedback({ ok: true, text: 'Profil supprimé (placé dans la corbeille Google Drive).' });
    await refreshAdminList();
    onUsersChanged();
  };

  if (!driveConfig.scriptUrl.trim()) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
        Configure d’abord l’URL Google Apps Script dans l’onglet Réglages pour accéder à l’Espace Admin classe.
      </div>
    );
  }

  if (!unlocked) {
    return (
      <form
        onSubmit={(e) => void handleUnlock(e)}
        className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/50"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
          <Shield className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400" />
          <span>Espace Admin / Enseignant</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300">
          Saisis le mot de passe <code>ADMIN_SECRET</code> configuré dans{' '}
          <code>google-apps-script/Code.gs</code> pour créer des élèves, réinitialiser un PIN oublié ou gérer le Mode Révision.
        </p>

        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            type="password"
            value={adminSecret}
            onChange={(e) => {
              setAdminSecret(e.target.value);
              setAuthError(null);
            }}
            placeholder="Mot de passe Admin…"
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="submit"
            disabled={verifying}
            className="mq-accent-btn flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs disabled:opacity-50"
          >
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Lock className="h-4 w-4" />
            )}
            <span>Déverrouiller</span>
          </button>
        </div>

        {authError && (
          <p className="text-xs font-bold text-rose-600 dark:text-rose-400">{authError}</p>
        )}
      </form>
    );
  }

  return (
    <div className="space-y-5">
      {feedback && (
        <div
          className={`rounded-xl px-3 py-2.5 text-xs font-semibold ${
            feedback.ok
              ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300'
              : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-300'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {lastCredentials && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-3 dark:border-indigo-800 dark:bg-indigo-950/30">
          <div className="text-xs text-indigo-950 dark:text-indigo-200">
            <span className="font-bold">Identifiants prêts pour {lastCredentials.name} :</span>{' '}
            code temporaire <code className="font-extrabold">{lastCredentials.pin}</code>
          </div>
          <button
            type="button"
            onClick={() =>
              void copyText(
                'last-creds',
                `MathQuest Collège — Profil : ${lastCredentials.name} | Code PIN temporaire : ${lastCredentials.pin}`,
              )
            }
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-indigo-700"
          >
            {copiedId === 'last-creds' ? (
              <>
                <Check className="h-3.5 w-3.5" />
                <span>Copié</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copier identifiants</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Formulaire de création d'élève */}
      <form
        onSubmit={(e) => void handleCreateStudent(e)}
        className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40"
      >
        <div className="flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
          <UserPlus className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400" />
          <span>Créer un profil élève</span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
          <div>
            <label htmlFor="admin-new-name" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Prénom provisoire ou définitif *
            </label>
            <input
              id="admin-new-name"
              type="text"
              maxLength={30}
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex. Élève 04 ou Lina"
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="admin-new-mascot" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
              Nom de la mascotte initiale
            </label>
            <input
              id="admin-new-mascot"
              type="text"
              maxLength={24}
              value={newMascotName}
              onChange={(e) => setNewMascotName(e.target.value)}
              placeholder="Mochi"
              className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-emerald-500 focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>
        </div>

        <div>
          <label htmlFor="admin-temp-pin" className="block text-[11px] font-bold text-slate-700 dark:text-slate-300">
            Code PIN temporaire (6 chiffres)
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="admin-temp-pin"
              type="text"
              inputMode="numeric"
              maxLength={PIN_LENGTH}
              value={tempPin}
              onChange={(e) => setTempPin(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
              className="min-h-11 w-32 rounded-xl border border-slate-300 bg-white px-3 py-2 text-center font-mono text-sm font-bold tracking-widest text-slate-900 focus-visible:ring-2 focus-visible:ring-emerald-500/40 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
            <button
              type="button"
              onClick={() => setTempPin(generateTemporaryPin())}
              className="inline-flex min-h-11 items-center gap-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <Wand2 className="h-3.5 w-3.5" />
              <span>Générer</span>
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={allowRename}
            onChange={(e) => setAllowRename(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>Autoriser le changement de prénom à la 1ʳᵉ connexion</span>
        </label>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creating}
            className="flex min-h-11 items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-50"
          >
            {creating ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Créer l’élève</span>
          </button>
        </div>
      </form>

      {/* Liste des élèves */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Comptes de la classe ({users.length})
          </h3>
          <button
            type="button"
            disabled={loadingUsers}
            onClick={() => void refreshAdminList()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
          >
            <RefreshCw className={`h-3 w-3 ${loadingUsers ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>
        </div>

        {users.map((u) => (
          <div
            key={u.id}
            className="rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="mq-accent-well flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
                  <MascotAvatar
                    species={u.equippedSpecies}
                    mood="idle"
                    accessory={u.equippedAccessory}
                    size="sm"
                  />
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                      {u.name}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        !u.hasPin
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : u.mustChangePin
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                      }`}
                    >
                      {!u.hasPin ? (
                        'Sans PIN'
                      ) : u.mustChangePin ? (
                        <>
                          <Sparkles className="h-2.5 w-2.5" />
                          <span>1ʳᵉ co.</span>
                        </>
                      ) : (
                        <>
                          <Lock className="h-2.5 w-2.5" />
                          <span>PIN actif</span>
                        </>
                      )}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {u.mascotName} • ID : {u.id}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setResetTargetId((prev) => (prev === u.id ? null : u.id));
                    setResetPinValue(generateTemporaryPin());
                  }}
                  title="Réinitialiser le PIN sans perdre la progression"
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <KeyRound className="h-3 w-3" />
                  <span>Reset PIN</span>
                </button>

                <button
                  type="button"
                  onClick={() => openAdventureEditor(u)}
                  title="Mode Révision & accès îles"
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-bold text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                >
                  <Compass className="h-3 w-3" />
                  <span>Îles</span>
                </button>

                <button
                  type="button"
                  onClick={() => setDeleteTargetId((prev) => (prev === u.id ? null : u.id))}
                  title="Supprimer ce profil"
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            {resetTargetId === u.id && (
              <div className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 dark:border-indigo-800 dark:bg-indigo-950/30">
                <span className="text-[11px] font-bold text-indigo-900 dark:text-indigo-200">
                  Nouveau PIN temporaire :
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={PIN_LENGTH}
                  value={resetPinValue}
                  onChange={(e) =>
                    setResetPinValue(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))
                  }
                  className="w-24 rounded-lg border border-slate-300 bg-white px-2 py-1 text-center font-mono text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
                <button
                  type="button"
                  onClick={() => setResetPinValue(generateTemporaryPin())}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-bold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  Aléatoire
                </button>
                <button
                  type="button"
                  disabled={resetBusy}
                  onClick={() => void handleResetPinSubmit(u.id)}
                  className="rounded-lg bg-indigo-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  {resetBusy ? 'Enregistrement…' : 'Appliquer (0 perte)'}
                </button>
              </div>
            )}

            {adventureTargetId === u.id && (
              <div className="mt-3 space-y-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-800 dark:bg-amber-950/25">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                  <input
                    type="checkbox"
                    checked={advFreeAccess}
                    onChange={(e) => setAdvFreeAccess(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-amber-600"
                  />
                  <span>Accès libre à toutes les îles et niveaux</span>
                </label>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {ISLANDS_CATALOG.filter((isl) => isl.id !== 'island-1').map((isl) => (
                    <label
                      key={isl.id}
                      className="flex cursor-pointer items-center gap-2 rounded-lg border border-amber-200/80 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                    >
                      <input
                        type="checkbox"
                        checked={advOverrides.includes(isl.id)}
                        onChange={() =>
                          setAdvOverrides((prev) =>
                            prev.includes(isl.id)
                              ? prev.filter((id) => id !== isl.id)
                              : [...prev, isl.id],
                          )
                        }
                        className="h-3.5 w-3.5 rounded border-slate-300 text-amber-600"
                      />
                      <span className="truncate">
                        [{isl.code}] {isl.name} — {isl.mathSubtitle}
                      </span>
                    </label>
                  ))}
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setAdventureTargetId(null)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={advBusy}
                    onClick={() => void handleSaveAdventure(u.id)}
                    className="rounded-lg bg-amber-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-amber-700 disabled:opacity-50"
                  >
                    {advBusy ? 'Enregistrement…' : 'Enregistrer les îles'}
                  </button>
                </div>
              </div>
            )}

            {deleteTargetId === u.id && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-300 bg-rose-50 p-2.5 dark:border-rose-800 dark:bg-rose-950/40">
                <span className="text-[11px] font-bold text-rose-900 dark:text-rose-200">
                  Supprimer définitivement le profil de {u.name} ?
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDeleteTargetId(null)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    disabled={deleteBusy}
                    onClick={() => void handleDelete(u.id)}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    {deleteBusy ? 'Suppression…' : 'Oui, supprimer'}
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
