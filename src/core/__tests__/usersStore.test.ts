import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDefaultState, LEGACY_STORAGE_KEY } from '../storage';
import {
  buildSafeMarkdownFilename,
  buildUniqueUserId,
  createUserProfile,
  DEFAULT_DRIVE_SCRIPT_URL,
  DRIVE_CONFIG_KEY,
  loadDriveConfig,
  loadUsersVault,
  LOCAL_USERS_KEY,
  removeUserFromVault,
  saveDriveConfig,
  saveUsersVault,
  slugifyUserId,
} from '../usersStore';

function createMemoryStorage() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
  };
}

describe('usersStore', () => {
  beforeEach(() => {
    const localStorage = createMemoryStorage();
    vi.stubGlobal('window', { localStorage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('normalise les identifiants et les noms de fichiers Markdown', () => {
    expect(slugifyUserId('Jodie')).toBe('jodie');
    expect(slugifyUserId('Éléonore-Marie !')).toBe('eleonore-marie');
    expect(slugifyUserId('   ')).toBe('eleve');

    expect(buildUniqueUserId('Jodie', [])).toBe('jodie');
    expect(buildUniqueUserId('Jodie', ['jodie'])).toBe('jodie-2');
    expect(buildUniqueUserId('Jodie', ['jodie', 'jodie-2'])).toBe('jodie-3');

    expect(buildSafeMarkdownFilename('Jodie')).toBe('Jodie.md');
    expect(buildSafeMarkdownFilename('  Léo / 5e ')).toBe('Léo - 5e.md');
  });

  it('crée, sauvegarde et recharge plusieurs profils utilisateurs', () => {
    const u1 = createUserProfile('Jodie', 'Mochi', []);
    const u2 = createUserProfile('Lucas', 'Bambou', [u1.id]);

    saveUsersVault({
      activeUserId: u2.id,
      users: { [u1.id]: u1, [u2.id]: u2 },
    });

    const loaded = loadUsersVault();
    expect(loaded.activeUserId).toBe('lucas');
    expect(Object.keys(loaded.users)).toEqual(['jodie', 'lucas']);
    expect(loaded.users.jodie?.state.profile.name).toBe('Jodie');
    expect(loaded.users.lucas?.state.profile.mascotName).toBe('Bambou');
    expect(window.localStorage.getItem(LOCAL_USERS_KEY)).toBeTruthy();
  });

  it('migre automatiquement un ancien profil mono-utilisateur v1', () => {
    const legacy = createDefaultState();
    legacy.profile.name = 'Camille';
    legacy.progression.xp = 180;
    window.localStorage.setItem(LEGACY_STORAGE_KEY, JSON.stringify(legacy));

    const loaded = loadUsersVault();
    expect(loaded.users.camille).toBeDefined();
    expect(loaded.users.camille?.state.profile.name).toBe('Camille');
    expect(loaded.users.camille?.state.progression.xp).toBe(180);
  });

  it('sauvegarde et recharge la configuration Google Drive', () => {
    const initialCfg = loadDriveConfig();
    expect(initialCfg.scriptUrl).toBe(DEFAULT_DRIVE_SCRIPT_URL);
    expect(initialCfg.secretToken).toBe('');

    saveDriveConfig({
      scriptUrl: ' https://script.google.com/macros/s/test/exec ',
      secretToken: 'secret-123',
      autoSync: false,
      lastSyncedAt: '2026-12-16T17:00:00.000Z',
    });

    const cfg = loadDriveConfig();
    expect(cfg.scriptUrl).toBe('https://script.google.com/macros/s/test/exec');
    expect(cfg.secretToken).toBe('secret-123');
    expect(cfg.autoSync).toBe(false);
    expect(window.localStorage.getItem(DRIVE_CONFIG_KEY)).toBeTruthy();
  });

  it('supprime proprement un profil du coffre local à la déconnexion sur appareil partagé', () => {
    const u1 = createUserProfile('Jodie', 'Mochi', []);
    const u2 = createUserProfile('Lucas', 'Bambou', [u1.id]);
    const vault = {
      activeUserId: u2.id,
      users: { [u1.id]: u1, [u2.id]: u2 },
    };
    const next = removeUserFromVault(vault, u2.id);
    expect(next.activeUserId).toBeNull();
    expect(Object.keys(next.users)).toEqual(['jodie']);
  });
});
