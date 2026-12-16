import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Loader2,
  Plus,
  RefreshCw,
  Settings,
  Sparkles,
  UserPlus,
} from 'lucide-react';
import { RedPandaMascot } from '../components/RedPandaMascot';
import type { MergedUserEntry } from '../core/driveSync';
import { getLevelInfo } from '../core/progression';
import type { SyncStatus } from '../core/types';

interface ProfileSelectorScreenProps {
  users: MergedUserEntry[];
  driveConfigured: boolean;
  syncStatus: SyncStatus;
  syncMessage: string | null;
  loadingUserId: string | null;
  onSelectUser: (userId: string) => void;
  onCreateUser: (name: string, mascotName: string) => void;
  onRefreshDrive: () => void;
  onOpenSettings: () => void;
}

export function ProfileSelectorScreen({
  users,
  driveConfigured,
  syncStatus,
  syncMessage,
  loadingUserId,
  onSelectUser,
  onCreateUser,
  onRefreshDrive,
  onOpenSettings,
}: ProfileSelectorScreenProps) {
  const [showCreateForm, setShowCreateForm] = useState(users.length === 0);
  const [nameInput, setNameInput] = useState('');
  const [mascotInput, setMascotInput] = useState('Mochi');
  const [formError, setFormError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nameInput.trim();
    if (!cleanName) {
      setFormError('Saisis un prénom pour créer le profil.');
      return;
    }
    setFormError(null);
    onCreateUser(cleanName, mascotInput.trim() || 'Mochi');
    setNameInput('');
    setMascotInput('Mochi');
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Bannière d'accueil */}
      <section className="mq-hero-gradient rounded-3xl p-6 text-white shadow-lg">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-3xl bg-white/20 p-1 shadow-inner backdrop-blur-xs">
              <RedPandaMascot mood="happy" accessory="none" size="lg" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                <Sparkles className="h-3.5 w-3.5" />
                <span>MathQuest 5ème • Espace élèves</span>
              </div>
              <h1 className="mt-2 text-2xl font-extrabold sm:text-3xl">
                Qui s’entraîne aujourd’hui ?
              </h1>
              <p className="mt-1 text-sm text-white/90">
                Choisis ton profil ou crée-en un nouveau pour sauvegarder tes progrès et ton suivi Markdown sur Google Drive.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* État Google Drive */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {driveConfigured ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              {syncStatus === 'syncing' ? (
                <Loader2 className="h-5 w-5 animate-spin text-indigo-600 dark:text-indigo-400" />
              ) : syncStatus === 'error' || syncStatus === 'offline' ? (
                <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
              )}
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  Synchronisation Google Drive active
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  {syncMessage ||
                    'Un fichier <Prenom>.md + sauvegarde JSON sont mis à jour automatiquement.'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRefreshDrive}
                disabled={syncStatus === 'syncing'}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-bold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`}
                />
                <span>Actualiser Drive</span>
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <Settings className="h-3.5 w-3.5" />
                <span>Réglages</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm">
              <CloudOff className="h-5 w-5 text-slate-400" />
              <div>
                <div className="font-bold text-slate-900 dark:text-white">
                  Google Drive non encore configuré
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400">
                  Tu peux jouer dès maintenant en local, ou renseigner ton Google Apps Script dans les Réglages.
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSettings}
              className="flex h-9 items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 text-xs font-bold text-white shadow-xs hover:bg-indigo-700"
            >
              <Cloud className="h-3.5 w-3.5" />
              <span>Configurer Google Drive</span>
            </button>
          </div>
        )}
      </section>

      {/* Liste des profils */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
            Profils disponibles ({users.length})
          </h2>
          {!showCreateForm && (
            <button
              type="button"
              onClick={() => setShowCreateForm(true)}
              className="mq-accent-btn flex h-10 items-center gap-1.5 rounded-xl px-4 text-sm font-bold shadow-xs"
            >
              <Plus className="h-4 w-4" />
              <span>Nouvel utilisateur</span>
            </button>
          )}
        </div>

        {users.length > 0 && (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {users.map((user) => {
              const lvl = getLevelInfo(user.xp);
              const isLoading = loadingUserId === user.id;
              return (
                <button
                  key={user.id}
                  type="button"
                  disabled={loadingUserId !== null}
                  onClick={() => onSelectUser(user.id)}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-orange-300 hover:shadow-md disabled:opacity-60 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-orange-700"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-orange-50 ring-1 ring-orange-200/80 dark:bg-slate-800 dark:ring-slate-700">
                        {isLoading ? (
                          <Loader2 className="h-6 w-6 animate-spin text-orange-600" />
                        ) : (
                          <RedPandaMascot
                            mood="happy"
                            accessory={user.equippedAccessory}
                            size="sm"
                          />
                        )}
                      </div>
                      <div>
                        <div className="text-lg font-extrabold text-slate-900 group-hover:text-orange-600 dark:text-white dark:group-hover:text-orange-400">
                          {user.name}
                        </div>
                        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                          {user.mascotName} • Niv. {lvl.level}
                        </div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        user.source === 'synced'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : user.source === 'drive'
                            ? 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300'
                            : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {user.source === 'synced'
                        ? 'Synchronisé'
                        : user.source === 'drive'
                          ? 'Sur Drive'
                          : 'Local'}
                    </span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-400">
                    <span>{user.xp} XP</span>
                    <span>
                      {user.sessionsCompleted} session{user.sessionsCompleted > 1 ? 's' : ''}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Formulaire création utilisateur */}
        {showCreateForm && (
          <form
            onSubmit={handleSubmit}
            className="rounded-2xl border-2 border-dashed border-orange-300 bg-orange-50/50 p-5 dark:border-orange-800/70 dark:bg-slate-900"
          >
            <div className="flex items-center gap-2 text-base font-extrabold text-slate-900 dark:text-white">
              <UserPlus className="h-5 w-5 text-orange-600 dark:text-orange-400" />
              <span>Créer un nouveau profil élève</span>
            </div>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              Un fichier Markdown dédié (<code>&lt;Prénom&gt;.md</code>) sera généré automatiquement sur Google Drive dès la création.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="new-user-name"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Prénom de l’élève *
                </label>
                <input
                  id="new-user-name"
                  type="text"
                  maxLength={30}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Ex. Jodie, Léo…"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label
                  htmlFor="new-user-mascot"
                  className="block text-xs font-bold text-slate-700 dark:text-slate-300"
                >
                  Nom de son panda roux
                </label>
                <input
                  id="new-user-mascot"
                  type="text"
                  maxLength={24}
                  value={mascotInput}
                  onChange={(e) => setMascotInput(e.target.value)}
                  placeholder="Mochi"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-orange-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            {formError && (
              <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-400">
                {formError}
              </p>
            )}

            <div className="mt-4 flex flex-wrap justify-end gap-2">
              {users.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setShowCreateForm(false);
                    setFormError(null);
                  }}
                  className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  Annuler
                </button>
              )}
              <button
                type="submit"
                className="mq-accent-btn flex items-center gap-1.5 rounded-xl px-5 py-2 text-sm font-bold shadow-xs"
              >
                <Plus className="h-4 w-4" />
                <span>Créer et commencer</span>
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
