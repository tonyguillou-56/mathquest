import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  adminCreateUser,
  adminDeleteUser,
  adminResetPin,
  changeDrivePin,
  completeFirstLogin,
  listDriveUsers,
  loadDriveUser,
  loginWithPin,
  mergeUserSummaries,
  pingDriveSync,
  saveDriveUser,
} from '../driveSync';
import { createDefaultState } from '../storage';
import type { DriveSyncConfig, RemoteUserSummary, UserProfileRecord } from '../types';

const CONFIG: DriveSyncConfig = {
  scriptUrl: 'https://script.google.com/macros/s/demo/exec',
  secretToken: 'tok-abc',
  autoSync: true,
};

describe('driveSync', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('utilise Content-Type text/plain;charset=utf-8 pour éviter le preflight CORS Apps Script', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ ok: true, folderName: 'MathQuest-5eme', userCount: 2 }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const res = await pingDriveSync(CONFIG);
    expect(res).toEqual({ ok: true, folderName: 'MathQuest-5eme', userCount: 2 });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [calledUrl, init] = fetchMock.mock.calls[0]!;
    expect(calledUrl).toBe(CONFIG.scriptUrl);
    expect(init.method).toBe('POST');
    expect(init.headers['Content-Type']).toBe('text/plain;charset=utf-8');
    expect(JSON.parse(init.body)).toEqual({ action: 'ping', token: 'tok-abc' });
  });

  it('liste, charge et sauvegarde un profil utilisateur + fichier Markdown', async () => {
    const state = createDefaultState();
    state.profile.name = 'Jodie';
    const record: UserProfileRecord = {
      id: 'jodie',
      updatedAt: '2026-12-16T17:00:00.000Z',
      state,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          users: [
            {
              id: 'jodie',
              name: 'Jodie',
              mascotName: 'Mochi',
              xp: 120,
              equippedAccessory: 'none',
              colorPalette: 'peche-panda',
              sessionsCompleted: 3,
              updatedAt: '2026-12-16T17:00:00.000Z',
            },
          ],
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true, record }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          updatedAt: '2026-12-16T17:05:00.000Z',
          mdFileName: 'Jodie.md',
          jsonFileName: 'jodie.json',
        }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const listRes = await listDriveUsers(CONFIG);
    expect(listRes.ok).toBe(true);
    if (listRes.ok) {
      expect(listRes.users).toHaveLength(1);
      expect(listRes.users[0]?.name).toBe('Jodie');
    }

    const loadRes = await loadDriveUser(CONFIG, 'jodie', 'sess-tok');
    expect(loadRes.ok).toBe(true);
    if (loadRes.ok) {
      expect(loadRes.record.state.profile.name).toBe('Jodie');
    }
    expect(JSON.parse(fetchMock.mock.calls[1]![1].body).sessionToken).toBe('sess-tok');

    const saveRes = await saveDriveUser(CONFIG, record, '# Jodie', undefined, 'sess-tok');
    expect(saveRes).toEqual({
      ok: true,
      updatedAt: '2026-12-16T17:05:00.000Z',
      mdFileName: 'Jodie.md',
      jsonFileName: 'jodie.json',
    });
    expect(JSON.parse(fetchMock.mock.calls[2]![1].body).sessionToken).toBe('sess-tok');
  });

  it('gère loginWithPin, verrouillage anti-force brute, completeFirstLogin, changePin et actions admin', async () => {
    const state = createDefaultState();
    state.profile.name = 'Lina';
    const record: UserProfileRecord = {
      id: 'lina',
      updatedAt: '2026-12-17T12:00:00.000Z',
      state,
    };

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: false,
          error: 'Trop d’essais',
          errorCode: 'PIN_LOCKED',
          retryAfterSeconds: 120,
          remainingAttempts: 0,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          sessionToken: 'tok-tmp',
          expiresAt: 9999999999999,
          mustChangePin: true,
          allowRenameOnFirstLogin: true,
          record,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          sessionToken: 'tok-final',
          expiresAt: 9999999999999,
          record,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          sessionToken: 'tok-v2',
          expiresAt: 9999999999999,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          ok: true,
          userId: 'lina',
          name: 'Lina',
          mdFileName: 'Lina.md',
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ok: true }),
      });
    vi.stubGlobal('fetch', fetchMock);

    const locked = await loginWithPin(CONFIG, 'lina', '000000');
    expect(locked.ok).toBe(false);
    if (!locked.ok) {
      expect(locked.errorCode).toBe('PIN_LOCKED');
      expect(locked.retryAfterSeconds).toBe(120);
    }

    const first = await loginWithPin(CONFIG, 'lina', '482915');
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.mustChangePin).toBe(true);
      expect(first.allowRenameOnFirstLogin).toBe(true);
    }

    const done = await completeFirstLogin(CONFIG, {
      userId: 'lina',
      sessionToken: 'tok-tmp',
      currentPin: '482915',
      newPin: '739104',
      newName: 'Lina',
    });
    expect(done.ok).toBe(true);

    const changed = await changeDrivePin(CONFIG, {
      userId: 'lina',
      sessionToken: 'tok-final',
      currentPin: '739104',
      newPin: '851926',
    });
    expect(changed.ok).toBe(true);

    const created = await adminCreateUser(CONFIG, 'admin-pass', {
      name: 'Lina',
      mascotName: 'Mochi',
      temporaryPin: '482915',
      allowRenameOnFirstLogin: true,
      record,
      markdown: '# Lina',
    });
    expect(created.ok).toBe(true);

    const reset = await adminResetPin(CONFIG, 'admin-pass', {
      userId: 'lina',
      temporaryPin: '592837',
    });
    expect(reset.ok).toBe(true);

    const deleted = await adminDeleteUser(CONFIG, 'admin-pass', 'lina');
    expect(deleted.ok).toBe(true);
  });

  it('gère proprement les erreurs réseau ou scripts', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('Network down')));
    const res = await pingDriveSync(CONFIG);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toContain('Network down');
    }
  });

  it('fusionne les profils locaux et distants en gardant la version la plus récente', () => {
    const localState = createDefaultState();
    localState.profile.name = 'Jodie';
    localState.progression.xp = 50;

    const localUsers: Record<string, UserProfileRecord> = {
      jodie: {
        id: 'jodie',
        updatedAt: '2026-12-16T10:00:00.000Z',
        state: localState,
      },
    };

    const remote: RemoteUserSummary[] = [
      {
        id: 'jodie',
        name: 'Jodie',
        mascotName: 'Mochi',
        xp: 200,
        equippedAccessory: 'crown',
        featuredBadgeId: 'first-step',
        colorPalette: 'peche-panda',
        sessionsCompleted: 4,
        hasPin: true,
        mustChangePin: false,
        allowRenameOnFirstLogin: false,
        updatedAt: '2026-12-16T12:00:00.000Z',
      },
      {
        id: 'lucas',
        name: 'Lucas',
        mascotName: 'Bambou',
        xp: 90,
        equippedAccessory: 'none',
        colorPalette: 'foret-bambou',
        sessionsCompleted: 1,
        hasPin: false,
        updatedAt: '2026-12-16T11:00:00.000Z',
      },
    ];

    const merged = mergeUserSummaries(localUsers, remote);
    expect(merged).toHaveLength(2);
    expect(merged[0]?.id).toBe('jodie');
    expect(merged[0]?.xp).toBe(200);
    expect(merged[0]?.featuredBadgeId).toBe('first-step');
    expect(merged[0]?.hasPin).toBe(true);
    expect(merged[0]?.hasNewerRemote).toBe(true);
    expect(merged[0]?.source).toBe('synced');

    expect(merged[1]?.id).toBe('lucas');
    expect(merged[1]?.hasPin).toBe(false);
    expect(merged[1]?.source).toBe('drive');
    expect(merged[1]?.hasNewerRemote).toBe(true);
  });
});
