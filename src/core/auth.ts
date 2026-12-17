import type { AuthSession, PinValidationResult } from './types';

export const AUTH_SESSION_STORAGE_KEY = 'mathquest-5eme-auth-session-v1';
export const PIN_LENGTH = 6;

const TRIVIAL_SEQUENCES = new Set([
  '012345',
  '123456',
  '234567',
  '345678',
  '456789',
  '567890',
  '987654',
  '876543',
  '765432',
  '654321',
  '543210',
  '098765',
]);

/**
 * Valide le format d'un code PIN à 6 chiffres et rejette les codes triviaux.
 */
export function validatePinFormat(
  pin: string,
  options?: { forbiddenPin?: string; currentPin?: string },
): PinValidationResult {
  if (pin.length !== PIN_LENGTH) {
    return {
      valid: false,
      error: 'length',
      message: 'Le code PIN doit contenir exactement 6 chiffres.',
    };
  }
  if (!/^\d{6}$/.test(pin)) {
    return {
      valid: false,
      error: 'non-digits',
      message: 'Utilise uniquement les chiffres de 0 à 9.',
    };
  }
  if (/^(.)\1{5}$/.test(pin)) {
    return {
      valid: false,
      error: 'all-same',
      message: 'Évite 6 chiffres identiques (comme 111111).',
    };
  }
  if (TRIVIAL_SEQUENCES.has(pin)) {
    return {
      valid: false,
      error: 'sequence',
      message: 'Évite les suites trop simples (comme 123456 ou 654321).',
    };
  }
  if (
    /^(\d{2})\1\1$/.test(pin) ||
    /^(\d{3})\1$/.test(pin) ||
    /^(\d)\1(\d)\2(\d)\3$/.test(pin) ||
    /^(\d)\1\1(\d)\2\2$/.test(pin)
  ) {
    return {
      valid: false,
      error: 'repeated-pattern',
      message: 'Évite les motifs répétés (comme 121212 ou 112233).',
    };
  }
  if (options?.forbiddenPin && pin === options.forbiddenPin) {
    return {
      valid: false,
      error: 'same-as-temporary',
      message: 'Choisis un code différent du code temporaire.',
    };
  }
  if (options?.currentPin && pin === options.currentPin) {
    return {
      valid: false,
      error: 'same-as-current',
      message: 'Choisis un code différent de ton code actuel.',
    };
  }

  return { valid: true };
}

/**
 * Génère aléatoirement un code PIN temporaire non trivial à 6 chiffres.
 */
export function generateTemporaryPin(): string {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    let pin = '';
    for (let i = 0; i < PIN_LENGTH; i += 1) {
      pin += String(Math.floor(Math.random() * 10));
    }
    if (validatePinFormat(pin).valid) {
      return pin;
    }
  }
  return '482915';
}

function getStorage(kind: 'local' | 'session'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage ?? null : window.sessionStorage ?? null;
  } catch {
    return null;
  }
}

export function clearAuthSession(): void {
  try {
    getStorage('session')?.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
  try {
    getStorage('local')?.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function saveAuthSession(session: AuthSession): void {
  clearAuthSession();
  const target = getStorage(session.rememberMe ? 'local' : 'session');
  if (!target) return;
  try {
    target.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // Ignore quota / private browsing errors
  }
}

function parseStoredSession(raw: string | null): AuthSession | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AuthSession>;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.userId !== 'string' ||
      !parsed.userId.trim() ||
      typeof parsed.sessionToken !== 'string' ||
      !parsed.sessionToken.trim() ||
      typeof parsed.expiresAt !== 'number' ||
      !Number.isFinite(parsed.expiresAt) ||
      typeof parsed.rememberMe !== 'boolean'
    ) {
      return null;
    }
    if (parsed.expiresAt <= Date.now()) {
      return null;
    }
    return {
      userId: parsed.userId,
      sessionToken: parsed.sessionToken,
      expiresAt: parsed.expiresAt,
      rememberMe: parsed.rememberMe,
    };
  } catch {
    return null;
  }
}

export function loadAuthSession(): AuthSession | null {
  const sessionStore = getStorage('session');
  if (sessionStore) {
    const raw = sessionStore.getItem(AUTH_SESSION_STORAGE_KEY);
    if (raw !== null) {
      const parsed = parseStoredSession(raw);
      if (parsed) return parsed;
      sessionStore.removeItem(AUTH_SESSION_STORAGE_KEY);
    }
  }

  const localStore = getStorage('local');
  if (localStore) {
    const raw = localStore.getItem(AUTH_SESSION_STORAGE_KEY);
    if (raw !== null) {
      const parsed = parseStoredSession(raw);
      if (parsed) return parsed;
      localStore.removeItem(AUTH_SESSION_STORAGE_KEY);
    }
  }

  return null;
}

export function isSessionValidForUser(
  session: AuthSession | null,
  userId: string,
): boolean {
  return Boolean(session && session.userId === userId && session.expiresAt > Date.now());
}
