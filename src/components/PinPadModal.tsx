import { useCallback, useEffect, useRef, useState } from 'react';
import { Delete, Loader2, Lock, X } from 'lucide-react';
import { PIN_LENGTH } from '../core/auth';
import type { MergedUserEntry } from '../core/driveSync';
import { MascotAvatar } from './MascotAvatar';
import { useDialogA11y } from './useDialogA11y';

interface PinPadModalProps {
  user: MergedUserEntry;
  onSubmitPin: (
    pin: string,
    rememberMe: boolean,
  ) => Promise<{
    ok: boolean;
    error?: string;
    errorCode?: string;
    retryAfterSeconds?: number;
  }>;
  onClose: () => void;
}

const KEYPAD_BUTTONS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'] as const;

export function PinPadModal({ user, onSubmitPin, onClose }: PinPadModalProps) {
  const [pin, setPin] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lockSeconds, setLockSeconds] = useState(0);

  const submittingRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  useDialogA11y({ containerRef: dialogRef, onClose, closeOnEscape: false });

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const submitCode = useCallback(
    async (codeToSubmit: string) => {
      if (submittingRef.current || lockSeconds > 0) return;
      if (codeToSubmit.length !== PIN_LENGTH) return;
      submittingRef.current = true;
      setSubmitting(true);
      setErrorMsg(null);

      try {
        const res = await onSubmitPin(codeToSubmit, rememberMe);
        if (!res.ok) {
          setPin('');
          setErrorMsg(res.error || 'Code PIN incorrect.');
          if (typeof res.retryAfterSeconds === 'number' && res.retryAfterSeconds > 0) {
            setLockSeconds(res.retryAfterSeconds);
          }
        }
      } finally {
        submittingRef.current = false;
        setSubmitting(false);
      }
    },
    [lockSeconds, onSubmitPin, rememberMe],
  );

  const appendDigit = useCallback(
    (digit: string) => {
      if (submittingRef.current || lockSeconds > 0) return;
      setErrorMsg(null);
      setPin((prev) => {
        if (prev.length >= PIN_LENGTH) return prev;
        const next = prev + digit;
        if (next.length === PIN_LENGTH) {
          void submitCode(next);
        }
        return next;
      });
    },
    [lockSeconds, submitCode],
  );

  const handleBackspace = useCallback(() => {
    if (submittingRef.current) return;
    setErrorMsg(null);
    setPin((prev) => prev.slice(0, -1));
  }, []);

  const handleClear = useCallback(() => {
    if (submittingRef.current) return;
    setErrorMsg(null);
    setPin('');
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        appendDigit(e.key);
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
        return;
      }
      if (e.key === 'Enter' && pin.length === PIN_LENGTH) {
        e.preventDefault();
        void submitCode(pin);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [appendDigit, handleBackspace, onClose, pin, submitCode]);

  const isLocked = lockSeconds > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-modal-title"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="animate-pop-in max-h-[90dvh] w-full max-w-sm overflow-y-auto rounded-3xl border border-slate-200 bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3">
            <div className="mq-accent-well flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl">
              <MascotAvatar
                species={user.equippedSpecies ?? 'red-panda'}
                mood={errorMsg ? 'encouraging' : 'happy'}
                accessory={user.equippedAccessory}
                size="sm"
              />
            </div>
            <div>
              <h2
                id="pin-modal-title"
                className="text-lg font-extrabold text-slate-900 dark:text-white"
              >
                {user.name}
              </h2>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                {user.mascotName}
              </p>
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

        <div className="mt-4 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <Lock className="h-3.5 w-3.5" />
            <span>
              {user.mustChangePin
                ? 'Saisis ton code temporaire (6 chiffres)'
                : 'Saisis ton code PIN à 6 chiffres'}
            </span>
          </div>

          {/* 6 pastilles masquées */}
          <div
            className="mt-4 flex items-center justify-center gap-2.5"
            aria-label={`${pin.length} chiffres saisis sur ${PIN_LENGTH}`}
          >
            {Array.from({ length: PIN_LENGTH }).map((_, idx) => {
              const filled = idx < pin.length;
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

          {(errorMsg || isLocked) && (
            <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300">
              {isLocked
                ? `Trop d’essais incorrects — patiente ${lockSeconds} s.`
                : errorMsg}
            </p>
          )}
        </div>

        {/* Pavé numérique tactile */}
        <div className="mt-4 grid grid-cols-3 gap-2">
          {KEYPAD_BUTTONS.map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={submitting || isLocked}
              onClick={() => appendDigit(digit)}
              className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl font-extrabold text-slate-900 shadow-xs transition active:scale-95 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
            >
              {digit}
            </button>
          ))}

          <button
            type="button"
            disabled={submitting || pin.length === 0}
            onClick={handleClear}
            className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-white text-xs font-bold text-slate-600 transition active:scale-95 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Effacer
          </button>

          <button
            type="button"
            disabled={submitting || isLocked}
            onClick={() => appendDigit('0')}
            className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-xl font-extrabold text-slate-900 shadow-xs transition active:scale-95 hover:bg-slate-100 disabled:opacity-45 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            0
          </button>

          <button
            type="button"
            disabled={submitting || pin.length === 0}
            onClick={handleBackspace}
            aria-label="Effacer le dernier chiffre"
            className="flex h-13 items-center justify-center rounded-2xl border border-slate-200 bg-white text-slate-700 transition active:scale-95 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Delete className="h-5 w-5" />
          </button>
        </div>

        {/* Case Rester connecté (décochée par défaut pour appareil partagé) */}
        <label className="mt-4 flex cursor-pointer items-start gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 text-left dark:border-slate-800 dark:bg-slate-800/50">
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

        <div className="mt-4 flex gap-2">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-xl border border-slate-300 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={submitting || isLocked || pin.length !== PIN_LENGTH}
            onClick={() => void submitCode(pin)}
            className="mq-accent-btn flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-bold shadow-xs disabled:opacity-45"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>Valider</span>
          </button>
        </div>
      </div>
    </div>
  );
}
