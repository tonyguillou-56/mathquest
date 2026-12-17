import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTH_SESSION_STORAGE_KEY,
  clearAuthSession,
  generateTemporaryPin,
  isSessionValidForUser,
  loadAuthSession,
  saveAuthSession,
  validatePinFormat,
} from '../auth';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
}

describe('auth', () => {
  let localStorageMock: Storage;
  let sessionStorageMock: Storage;

  beforeEach(() => {
    localStorageMock = createMemoryStorage();
    sessionStorageMock = createMemoryStorage();
    vi.stubGlobal('window', {
      localStorage: localStorageMock,
      sessionStorage: sessionStorageMock,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('valide correctement les codes PIN à 6 chiffres et rejette les codes triviaux', () => {
    expect(validatePinFormat('482915').valid).toBe(true);
    expect(validatePinFormat('739104').valid).toBe(true);

    expect(validatePinFormat('12345').error).toBe('length');
    expect(validatePinFormat('1234567').error).toBe('length');
    expect(validatePinFormat('48a915').error).toBe('non-digits');

    for (const same of ['000000', '111111', '777777', '999999']) {
      expect(validatePinFormat(same).error).toBe('all-same');
    }
    for (const seq of ['123456', '654321', '012345', '543210']) {
      expect(validatePinFormat(seq).error).toBe('sequence');
    }
    for (const pat of ['121212', '112233', '123123', '000111']) {
      expect(validatePinFormat(pat).error).toBe('repeated-pattern');
    }

    expect(
      validatePinFormat('482915', { forbiddenPin: '482915' }).error,
    ).toBe('same-as-temporary');
    expect(
      validatePinFormat('482915', { currentPin: '482915' }).error,
    ).toBe('same-as-current');
  });

  it('génère des PIN temporaires valides non triviaux', () => {
    for (let i = 0; i < 50; i += 1) {
      const pin = generateTemporaryPin();
      expect(pin).toMatch(/^\d{6}$/);
      expect(validatePinFormat(pin).valid).toBe(true);
    }
  });

  it('gère sessionStorage vs localStorage selon rememberMe, expiration et déconnexion', () => {
    const future = Date.now() + 60_000;

    saveAuthSession({
      userId: 'jodie',
      sessionToken: 'tok-session',
      expiresAt: future,
      rememberMe: false,
    });
    expect(sessionStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeTruthy();
    expect(localStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull();
    expect(loadAuthSession()?.userId).toBe('jodie');
    expect(isSessionValidForUser(loadAuthSession(), 'jodie')).toBe(true);
    expect(isSessionValidForUser(loadAuthSession(), 'autre')).toBe(false);

    saveAuthSession({
      userId: 'lucas',
      sessionToken: 'tok-local',
      expiresAt: future,
      rememberMe: true,
    });
    expect(sessionStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull();
    expect(localStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeTruthy();
    expect(loadAuthSession()?.userId).toBe('lucas');

    // Session expirée -> purgée automatiquement
    saveAuthSession({
      userId: 'lucas',
      sessionToken: 'tok-expired',
      expiresAt: Date.now() - 1000,
      rememberMe: true,
    });
    expect(loadAuthSession()).toBeNull();
    expect(localStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull();

    saveAuthSession({
      userId: 'jodie',
      sessionToken: 'tok-2',
      expiresAt: future,
      rememberMe: true,
    });
    clearAuthSession();
    expect(localStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull();
    expect(sessionStorageMock.getItem(AUTH_SESSION_STORAGE_KEY)).toBeNull();
    expect(loadAuthSession()).toBeNull();
  });
});
