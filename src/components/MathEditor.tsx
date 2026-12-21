import { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Check, Delete, RotateCcw } from 'lucide-react';
import {
  type CursorPosition,
  type MathToken,
  deleteBackward,
  insertChar,
  insertFraction,
  isTokensEmpty,
  moveLeft,
  moveRight,
  tokensToLatex,
  tokensToPlainDisplay,
} from '../core/mathTokens';
import { MathDisplay } from './MathDisplay';

interface MathEditorProps {
  tokens: MathToken[];
  cursor: CursorPosition;
  onChange: (tokens: MathToken[], cursor: CursorPosition) => void;
  onSubmit: () => void;
  onTapSound?: () => void;
  allowFraction?: boolean;
  allowOperators?: boolean;
  allowParens?: boolean;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  allowVariables?: boolean | string[];
  allowPowers?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

function samePath(a: CursorPosition['path'], b: CursorPosition['path']): boolean {
  if (a.length !== b.length) return false;
  return a.every((seg, i) => seg.fractionId === b[i]?.fractionId && seg.slot === b[i]?.slot);
}

function Caret() {
  return (
    <span
      aria-hidden="true"
      className="animate-cursor-blink mq-accent-caret mx-0.5 inline-block h-6 w-0.5 rounded-full align-middle"
    />
  );
}

function TokenSequence({
  tokens,
  path,
  cursor,
  onSelectCursor,
  disabled,
  placeholder,
  slotLabel,
}: {
  tokens: MathToken[];
  path: CursorPosition['path'];
  cursor: CursorPosition;
  onSelectCursor: (pos: CursorPosition) => void;
  disabled?: boolean;
  placeholder?: string;
  slotLabel?: string;
}) {
  const isActiveList = samePath(path, cursor.path);

  if (tokens.length === 0) {
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={slotLabel ? `Saisir le ${slotLabel.toLowerCase()}` : undefined}
        onClick={(e) => {
          e.stopPropagation();
          onSelectCursor({ path, index: 0 });
        }}
        className={`inline-flex min-h-8 min-w-8 items-center justify-center rounded-md px-1.5 transition ${
          isActiveList
            ? 'bg-[var(--mq-accent-soft)] ring-2 ring-[var(--mq-accent)]'
            : 'bg-slate-200/70 hover:bg-slate-200 dark:bg-slate-700/70 dark:hover:bg-slate-700'
        }`}
      >
        {isActiveList ? (
          <Caret />
        ) : (
          <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
            {placeholder ?? '□'}
          </span>
        )}
      </button>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-0.5">
      {tokens.map((tok, idx) => {
        const showCaretBefore = isActiveList && cursor.index === idx;
        if (tok.type === 'char') {
          const isOp = tok.value === '+' || tok.value === '-' || tok.value === '×' || tok.value === '÷';
          const isVar = tok.value === 'x' || tok.value === 'n';
          const isPow = tok.value === '²' || tok.value === '³';
          return (
            <span key={`c-${idx}`} className="inline-flex items-center">
              {showCaretBefore && <Caret />}
              <button
                type="button"
                disabled={disabled}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectCursor({ path, index: idx + 1 });
                }}
                className={`rounded px-0.5 text-xl font-semibold transition sm:text-2xl ${
                  isOp
                    ? 'mx-1 font-mono text-[var(--mq-accent)]'
                    : isVar
                      ? 'mx-0.5 font-serif italic text-[var(--mq-accent)]'
                      : isPow
                        ? 'font-mono text-[var(--mq-accent)]'
                        : 'font-mono text-slate-900 dark:text-slate-100'
                }`}
              >
                {tok.value}
              </button>
            </span>
          );
        }

        // Token fraction visuel
        return (
          <span key={tok.id} className="inline-flex items-center">
            {showCaretBefore && <Caret />}
            <span className="mx-1.5 inline-flex flex-col items-center rounded-lg border border-slate-200 bg-white/70 px-2 py-1 dark:border-slate-700 dark:bg-slate-800/60">
              <div
                role="group"
                aria-label="Numérateur"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!disabled) {
                    onSelectCursor({
                      path: [...path, { fractionId: tok.id, slot: 'num' }],
                      index: tok.num.length,
                    });
                  }
                }}
                className="flex min-h-8 min-w-10 cursor-text items-center justify-center px-1"
              >
                <TokenSequence
                  tokens={tok.num}
                  path={[...path, { fractionId: tok.id, slot: 'num' }]}
                  cursor={cursor}
                  onSelectCursor={onSelectCursor}
                  disabled={disabled}
                  slotLabel="Numérateur"
                />
              </div>
              <span className="my-1 h-0.5 w-full min-w-12 rounded-full bg-slate-700 dark:bg-slate-200" />
              <div
                role="group"
                aria-label="Dénominateur"
                onClick={(e) => {
                  e.stopPropagation();
                  if (!disabled) {
                    onSelectCursor({
                      path: [...path, { fractionId: tok.id, slot: 'den' }],
                      index: tok.den.length,
                    });
                  }
                }}
                className="flex min-h-8 min-w-10 cursor-text items-center justify-center px-1"
              >
                <TokenSequence
                  tokens={tok.den}
                  path={[...path, { fractionId: tok.id, slot: 'den' }]}
                  cursor={cursor}
                  onSelectCursor={onSelectCursor}
                  disabled={disabled}
                  slotLabel="Dénominateur"
                />
              </div>
            </span>
          </span>
        );
      })}
      {isActiveList && cursor.index === tokens.length && <Caret />}
    </span>
  );
}

export function MathEditor({
  tokens,
  cursor,
  onChange,
  onSubmit,
  onTapSound,
  allowFraction = true,
  allowOperators = true,
  allowParens = true,
  allowDecimal = true,
  allowNegative = false,
  allowVariables = false,
  allowPowers = false,
  placeholder = 'Utilise le clavier ci-dessous pour écrire le calcul',
  disabled = false,
}: MathEditorProps) {
  const variableKeys: string[] =
    allowVariables === true
      ? ['x', 'n']
      : Array.isArray(allowVariables)
        ? allowVariables
        : [];
  const hasAlgebraRow = variableKeys.length > 0 || allowPowers;
  const handleChar = (ch: string) => {
    if (disabled) return;
    onTapSound?.();
    const res = insertChar(tokens, cursor, ch);
    onChange(res.tokens, res.cursor);
  };

  const handleToggleSign = () => {
    if (disabled || !allowNegative) return;
    onTapSound?.();
    const first = tokens[0];
    if (first && first.type === 'char' && first.value === '-') {
      const nextTokens = tokens.slice(1);
      const nextCursor =
        cursor.path.length === 0
          ? { path: [], index: Math.max(0, cursor.index - 1) }
          : cursor;
      onChange(nextTokens, nextCursor);
    } else {
      const nextTokens: MathToken[] = [{ type: 'char', value: '-' }, ...tokens];
      const nextCursor =
        cursor.path.length === 0 ? { path: [], index: cursor.index + 1 } : cursor;
      onChange(nextTokens, nextCursor);
    }
  };

  const handleFraction = () => {
    if (disabled || !allowFraction) return;
    onTapSound?.();
    const res = insertFraction(tokens, cursor);
    onChange(res.tokens, res.cursor);
  };

  const handleBackspace = () => {
    if (disabled) return;
    onTapSound?.();
    const res = deleteBackward(tokens, cursor);
    onChange(res.tokens, res.cursor);
  };

  const handleClear = () => {
    if (disabled) return;
    onTapSound?.();
    onChange([], { path: [], index: 0 });
  };

  const handleMoveLeft = () => {
    if (disabled) return;
    onChange(tokens, moveLeft(tokens, cursor));
  };

  const handleMoveRight = () => {
    if (disabled) return;
    onChange(tokens, moveRight(tokens, cursor));
  };

  useEffect(() => {
    if (disabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleChar(e.key);
      } else if ((e.key === ',' || e.key === '.') && allowDecimal) {
        e.preventDefault();
        handleChar(',');
      } else if (e.key === '+' && allowOperators) {
        e.preventDefault();
        handleChar('+');
      } else if (e.key === '-' && allowOperators) {
        e.preventDefault();
        handleChar('-');
      } else if (e.key === '-' && !allowOperators && allowNegative) {
        e.preventDefault();
        handleToggleSign();
      } else if ((e.key === 'x' || e.key === 'X') && variableKeys.includes('x')) {
        e.preventDefault();
        handleChar('x');
      } else if ((e.key === 'n' || e.key === 'N') && variableKeys.includes('n')) {
        e.preventDefault();
        handleChar('n');
      } else if ((e.key === '*' || e.key === 'x' || e.key === 'X') && allowOperators) {
        e.preventDefault();
        handleChar('×');
      } else if ((e.key === '²' || e.key === '³') && allowPowers) {
        e.preventDefault();
        handleChar(e.key);
      } else if (e.key === '/' && allowFraction && !allowOperators) {
        e.preventDefault();
        handleFraction();
      } else if ((e.key === '/' || e.key === ':') && allowOperators) {
        e.preventDefault();
        handleChar('÷');
      } else if ((e.key === '(' || e.key === ')') && allowParens) {
        e.preventDefault();
        handleChar(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleMoveLeft();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleMoveRight();
      } else if (e.key === 'Enter' && !isTokensEmpty(tokens)) {
        e.preventDefault();
        onSubmit();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const empty = isTokensEmpty(tokens);
  const latexPreview = empty ? '' : tokensToLatex(tokens);

  const digits = ['7', '8', '9', '4', '5', '6', '1', '2', '3'];
  const ops = [
    { label: '+', value: '+', title: 'Addition' },
    { label: '−', value: '-', title: 'Soustraction' },
    { label: '×', value: '×', title: 'Multiplication' },
    { label: '÷', value: '÷', title: 'Division' },
  ];

  return (
    <div className="space-y-2">
      {/* Zone d'affichage interactive (pas d'<input> natif pour bloquer le clavier Android) */}
      <div
        role="textbox"
        tabIndex={0}
        aria-readonly="false"
        aria-label="Zone de saisie mathématique"
        aria-valuetext={empty ? 'Vide' : tokensToPlainDisplay(tokens)}
        onClick={() => {
          if (!disabled) {
            onChange(tokens, { path: [], index: tokens.length });
          }
        }}
        className="min-h-14 cursor-text rounded-2xl border-2 border-[var(--mq-accent-soft)] bg-white px-3 py-2 shadow-inner transition focus-within:border-[var(--mq-accent)] dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex min-h-10 flex-wrap items-center justify-center gap-1">
          {empty ? (
            <span className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
              <Caret />
              <span className="text-sm sm:text-base">{placeholder}</span>
            </span>
          ) : (
            <TokenSequence
              tokens={tokens}
              path={[]}
              cursor={cursor}
              onSelectCursor={(pos) => onChange(tokens, pos)}
              disabled={disabled}
            />
          )}
        </div>
        {!empty && (
          <div className="mt-1.5 flex items-center justify-center border-t border-slate-100 pt-1.5 text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <span className="mr-2 text-xs font-medium uppercase tracking-wider">Aperçu :</span>
            <MathDisplay latex={latexPreview} className="text-base text-slate-800 dark:text-slate-100" />
          </div>
        )}
      </div>

      {/* Clavier virtuel mathématique dédié tablette */}
      <div className="rounded-2xl border border-slate-200 bg-slate-100/90 p-2 sm:p-2.5 dark:border-slate-800 dark:bg-slate-900/90">
        {/* Ligne de navigation et parenthèses/fraction/signe */}
        {(() => {
          const showSignBtn = !allowOperators && allowNegative;
          const topColsClass = allowParens
            ? 'grid-cols-6'
            : allowFraction && showSignBtn
              ? 'grid-cols-5'
              : allowFraction || showSignBtn
                ? 'grid-cols-4'
                : 'grid-cols-3';

          return (
            <div className={`mb-2 grid gap-1.5 sm:gap-2 ${topColsClass}`}>
              {allowParens && (
                <>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleChar('(')}
                    className="h-11 rounded-xl bg-white text-lg font-bold text-slate-800 shadow-sm ring-1 ring-slate-200 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
                  >
                    (
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => handleChar(')')}
                    className="h-11 rounded-xl bg-white text-lg font-bold text-slate-800 shadow-sm ring-1 ring-slate-200 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-100 dark:ring-slate-700"
                  >
                    )
                  </button>
                </>
              )}
              {showSignBtn && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleToggleSign}
                  title="Signe négatif (− / +)"
                  className="mq-accent-key h-11 rounded-xl text-lg font-extrabold shadow-sm active:scale-95 disabled:opacity-50"
                >
                  +/−
                </button>
              )}
              {allowFraction ? (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={handleFraction}
                  title="Insérer une fraction"
                  className="mq-accent-key flex h-11 flex-col items-center justify-center rounded-xl shadow-sm active:scale-95 disabled:opacity-50"
                >
                  <span className="text-[11px] leading-none font-bold">□</span>
                  <span className="my-0.5 h-0.5 w-5 rounded-full bg-current" />
                  <span className="text-[11px] leading-none font-bold">□</span>
                </button>
              ) : (
                allowParens && <div />
              )}
              <button
                type="button"
                disabled={disabled}
                onClick={handleMoveLeft}
                aria-label="Curseur à gauche"
                className="flex h-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleMoveRight}
                aria-label="Curseur à droite"
                className="flex h-11 items-center justify-center rounded-xl bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
              <button
                type="button"
                disabled={disabled}
                onClick={handleBackspace}
                aria-label="Effacer un caractère"
                className="flex h-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700 shadow-sm ring-1 ring-amber-200 active:scale-95 disabled:opacity-50 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-800"
              >
                <Delete className="h-5 w-5" />
              </button>
            </div>
          );
        })()}

        {/* Pavé algébrique (variables x, n et puissances ², ³) */}
        {hasAlgebraRow && (
          <div className="mb-2 flex gap-1.5 sm:gap-2">
            {variableKeys.map((v) => (
              <button
                key={v}
                type="button"
                disabled={disabled}
                onClick={() => handleChar(v)}
                aria-label={`Variable ${v}`}
                title={`Insérer la variable ${v}`}
                className="mq-accent-key flex h-12 flex-1 items-center justify-center rounded-xl font-serif text-xl font-bold italic shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                {v}
              </button>
            ))}
            {allowPowers && (
              <>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleChar('²')}
                  aria-label="Au carré"
                  title="Au carré (²)"
                  className="flex h-12 flex-1 items-center justify-center rounded-xl bg-white font-mono text-lg font-extrabold text-[var(--mq-accent)] shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:ring-slate-700 dark:hover:bg-slate-700"
                >
                  □²
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => handleChar('³')}
                  aria-label="Au cube"
                  title="Au cube (³)"
                  className="flex h-12 flex-1 items-center justify-center rounded-xl bg-white font-mono text-lg font-extrabold text-[var(--mq-accent)] shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:ring-slate-700 dark:hover:bg-slate-700"
                >
                  □³
                </button>
              </>
            )}
          </div>
        )}

        {/* Pavé principal : chiffres (+ opérateurs si activés) */}
        <div className={`grid gap-1.5 sm:gap-2 ${allowOperators ? 'grid-cols-4' : 'grid-cols-3'}`}>
          <div className="col-span-3 grid grid-cols-3 gap-1.5 sm:gap-2">
            {digits.map((d) => (
              <button
                key={d}
                type="button"
                disabled={disabled}
                onClick={() => handleChar(d)}
                className="h-11 sm:h-12 rounded-xl bg-white text-xl font-bold text-slate-900 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:hover:bg-slate-700"
              >
                {d}
              </button>
            ))}
            <button
              type="button"
              disabled={disabled}
              onClick={handleClear}
              title="Tout effacer"
              className="flex h-11 sm:h-12 items-center justify-center gap-1 rounded-xl bg-slate-200/80 text-sm font-semibold text-slate-700 shadow-sm active:scale-95 disabled:opacity-50 dark:bg-slate-800/70 dark:text-slate-300"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Effacer</span>
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => handleChar('0')}
              className={`h-11 sm:h-12 rounded-xl bg-white text-xl font-bold text-slate-900 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:hover:bg-slate-700 ${
                allowDecimal ? '' : 'col-span-2'
              }`}
            >
              0
            </button>
            {allowDecimal && (
              <button
                type="button"
                disabled={disabled}
                onClick={() => handleChar(',')}
                className="h-11 sm:h-12 rounded-xl bg-white text-2xl font-bold text-slate-900 shadow-sm ring-1 ring-slate-200 transition hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:bg-slate-800 dark:text-white dark:ring-slate-700 dark:hover:bg-slate-700"
              >
                ,
              </button>
            )}
          </div>

          {allowOperators && (
            <div className="grid grid-cols-1 gap-1.5 sm:gap-2">
              {ops.map((op) => (
                <button
                  key={op.value}
                  type="button"
                  disabled={disabled}
                  title={op.title}
                  onClick={() => handleChar(op.value)}
                  className="mq-accent-key h-11 sm:h-12 rounded-xl text-2xl font-bold shadow-sm transition active:scale-95 disabled:opacity-50"
                >
                  {op.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Bouton Valider pleine largeur */}
        <button
          type="button"
          disabled={disabled || empty}
          onClick={onSubmit}
          className="mq-accent-btn mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-base font-bold shadow-md transition active:scale-[0.99] disabled:cursor-not-allowed sm:h-12"
        >
          <Check className="h-5 w-5" />
          <span>Valider</span>
        </button>
      </div>
    </div>
  );
}
