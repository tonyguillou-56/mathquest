import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Delete, Loader2, ShieldCheck, Sparkles, X } from 'lucide-react';
import { PIN_LENGTH, validatePinFormat } from '../core/auth';
import type { MergedUserEntry } from '../core/driveSync';
import { MascotAvatar } from './MascotAvatar';
import { useDialogA11y } from './useDialogA11y';

interface FirstLoginModalProps {
  user: MergedUserEntry;
  mode: 'first-login' | 'migration';
  allowRename: boolean;
  temporaryPin?: string;
  initialRememberMe: boolean;
  onComplete: (payload: {
    newPin: string;
    newName?: string;
    newMascotName?: string;
    rememberMe: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}

type WizardStep = 'rename' | 'choose-pin' | 'confirm-pin';

const KEYPAD_BUTTONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function FirstLoginModal({
  user,
  mode,
  allowRename,
  temporaryPin,
  initialRememberMe,
  onComplete,
  onClose,
}: FirstLoginModalProps) {
  const [step, setStep] = useState<WizardStep>(allowRename ? 'rename' : 'choose-pin');
  const [nameInput, setNameInput] = useState(user.name);
  const [mascotInput, setMascotInput] = useState(user.mascotName);
  const [firstPin, setFirstPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [rememberMe, setRememberMe] = useState(initialRememberMe);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y({ containerRef: dialogRef, onClose, closeOnEscape: false });

  const activePin = step === 'choose-pin' ? firstPin : confirmPin;

  const handleSubmitFinal = useCallback(
    async (confirmedCode: string) => {
      if (submitting) return;
      if (confirmedCode !== firstPin) {
        setConfirmPin('');
        setErrorMsg('Les deux codes ne correspondent pas. Réessaie.');
        return;
      }
      setSubmitting(true);
      setErrorMsg(null);
      try {
        const res = await onComplete({
          newPin: firstPin,
          ...(allowRename
            ? {
                newName: nameInput.trim() || user.name,
                newMascotName: mascotInput.trim() || user.mascotName,
              }
            : {}),
          rememberMe,
        });
        if (!res.ok) {
          setErrorMsg(res.error || 'Impossible d’enregistrer ton code PIN.');
          if (res.error?.toLowerCase().includes('prénom') && allowRename) {
            setStep('rename');
          }
        }
      } finally {
        setSubmitting(false);
      }
    },
    [allowRename, firstPin, mascotInput, nameInput, onComplete, rememberMe, submitting, user.mascotName, user.name],
  );

  const handleDigit = useCallback(
    (digit: string) => {
      if (submitting) return;
      setErrorMsg(null);
      if (step === 'choose-pin') {
        setFirstPin((prev) => {
          if (prev.length >= PIN_LENGTH) return prev;
          const next = prev + digit;
          if (next.length === PIN_LENGTH) {
            const check = validatePinFormat(next, { forbiddenPin: temporaryPin });
            if (!check.valid) {
              setErrorMsg(check.message ?? 'Choisis un code plus sûr.');
            } else {
              window.setTimeout(() => setStep('confirm-pin'), 140);
            }
          }
          return next;
        });
      } else if (step === 'confirm-pin') {
        setConfirmPin((prev) => {
          if (prev.length >= PIN_LENGTH) return prev;
          const next = prev + digit;
          if (next.length === PIN_LENGTH) {
            void handleSubmitFinal(next);
          }
          return next;
        });
      }
    },
    [handleSubmitFinal, step, submitting, temporaryPin],
  );

  const handleBackspace = useCallback(() => {
    if (submitting) return;
    setErrorMsg(null);
    if (step === 'choose-pin') {
      setFirstPin((prev) => prev.slice(0, -1));
    } else if (step === 'confirm-pin') {
      setConfirmPin((prev) => prev.slice(0, -1));
    }
  }, [step, submitting]);

  const handleClearPin = useCallback(() => {
    if (submitting) return;
    setErrorMsg(null);
    if (step === 'choose-pin') {
      setFirstPin('');
    } else if (step === 'confirm-pin') {
      setConfirmPin('');
    }
  }, [step, submitting]);

  useEffect(() => {
    if (step === 'rename') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleBackspace, handleDigit, onClose, step]);

  const handleRenameNext = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) {
      setErrorMsg('Indique ton prénom pour continuer.');
      return;
    }
    setErrorMsg(null);
    setStep('choose-pin');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="first-login-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-pop-in max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="mq-accent-well flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl">
              <MascotAvatar
                species={user.equippedSpecies ?? 'red-panda'}
                mood="excited"
                accessory={user.equippedAccessory}
                size="sm"
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900 dark:bg-amber-950/70 dark:text-amber-300">
                <Sparkles className="h-3 w-3" />
                <span>
                  {mode === 'migration' ? 'Sécurise ton profil' : 'Première connexion'}
                </span>
              </div>
              <h2
                id="first-login-title"
                className="mt-1 text-lg font-extrabold text-slate-900 dark:text-white"
              >
                {allowRename ? nameInput.trim() || user.name : user.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {step === 'rename' && (
          <form onSubmit={handleRenameNext} className="mt-5 space-y-4">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Bienvenue dans MathQuest Collège ! Tu peux personnaliser ton prénom et celui de ton compagnon avant de choisir ton code secret.
            </p>

            <div>
              <label
                htmlFor="first-login-name"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Ton prénom *
              </label>
              <input
                id="first-login-name"
                type="text"
                maxLength={30}
                value={nameInput}
                onChange={(e) => {
                  setNameInput(e.target.value);
                  setErrorMsg(null);
                }}
                placeholder="Ex. Lina, Maël…"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[var(--mq-accent)] focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label
                htmlFor="first-login-mascot"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Nom de ton compagnon
              </label>
              <input
                id="first-login-mascot"
                type="text"
                maxLength={24}
                value={mascotInput}
                onChange={(e) => setMascotInput(e.target.value)}
                placeholder="Mochi"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-900 focus:border-[var(--mq-accent)] focus-visible:ring-2 focus-visible:ring-[var(--mq-accent)]/40 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="mq-accent-btn flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-bold shadow-xs"
              >
                <span>Choisir mon code PIN</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        )}

        {(step === 'choose-pin' || step === 'confirm-pin') && (
          <div className="mt-4 space-y-4">
            <div className="rounded-2xl bg-slate-50 p-3 text-center dark:bg-slate-800/70">
              <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-800 dark:text-slate-100">
                <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span>
                  {step === 'choose-pin'
                    ? 'Étape 1/2 — Choisis ton code PIN personnel (6 chiffres)'
                    : 'Étape 2/2 — Confirme ton nouveau code PIN'}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                {step === 'choose-pin'
                  ? mode === 'migration'
                    ? 'Toutes tes étoiles, XP et badges existants sont conservés ! Évite 123456 ou 111111.'
                    : 'Choisis un code personnel différent du code temporaire (évite 123456 ou 111111).'
                  : 'Ressaisis exactement les 6 mêmes chiffres pour valider.'}
              </p>
            </div>

            {/* 6 pastilles */}
            <div className="flex items-center justify-center gap-2.5">
              {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
                const filled = idx < activePin.length;
                return (
                  <div
                    key={idx}
                    className={`flex h-11 w-10 items-center justify-center rounded-xl border-2 text-lg font-extrabold transition ${
                      errorMsg
                        ? 'border-rose-400 bg-rose-50 text-rose-600 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                        : filled
                          ? 'mq-accent-card-active'
                          : 'border-slate-200 bg-slate-50 text-slate-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-600'
                    }`}
                  >
                    {filled ? '•' : ''}
                  </div>
                );
              })}
            </div>

            {errorMsg && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
                {errorMsg}
              </p>
            )}

            {/* Pavé numérique tactile */}
            <div className="grid grid-cols-3 gap-2">
              {KEYPAD_BUTTONS.map((digit) => (
                <button
                  key={digit}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleDigit(digit)}
                  className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl font-extrabold text-slate-900 shadow-xs transition active:scale-95 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
                >
                  {digit}
                </button>
              ))}

              <button
                type="button"
                disabled={submitting || activePin.length === 0}
                onClick={handleClearPin}
                className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-600 transition active:scale-95 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
              >
                Effacer
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDigit('0')}
                className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl font-extrabold text-slate-900 shadow-xs transition active:scale-95 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
              >
                0
              </button>

              <button
                type="button"
                disabled={submitting || activePin.length === 0}
                onClick={handleBackspace}
                aria-label="Effacer le dernier chiffre"
                className="flex h-12 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition active:scale-95 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>

            {step === 'confirm-pin' && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-left dark:border-slate-800 dark:bg-slate-800/50">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-100">
                    Rester connecté sur cet appareil (14 jours)
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    Laisse décoché sur une tablette partagée en classe.
                  </div>
                </div>
              </label>
            )}

            <div className="flex items-center justify-between gap-2">
              {step === 'confirm-pin' ? (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    setFirstPin('');
                    setConfirmPin('');
                    setErrorMsg(null);
                    setStep('choose-pin');
                  }}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Modifier le code
                </button>
              ) : allowRename ? (
                <button
                  type="button"
                  onClick={() => {
                    setErrorMsg(null);
                    setStep('rename');
                  }}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Retour au prénom
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                >
                  Annuler
                </button>
              )}

              {step === 'confirm-pin' && (
                <button
                  type="button"
                  disabled={submitting || confirmPin.length !== PIN_LENGTH}
                  onClick={() => void handleSubmitFinal(confirmPin)}
                  className="mq-accent-btn flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold shadow-xs disabled:opacity-45"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Activer mon profil</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
