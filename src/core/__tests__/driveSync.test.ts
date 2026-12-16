import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  listDriveUsers,
  loadDriveUser,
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

    const loadRes = await loadDriveUser(CONFIG, 'jodie');
    expect(loadRes.ok).toBe(true);
    if (loadRes.ok) {
      expect(loadRes.record.state.profile.name).toBe('Jodie');
    }

    const saveRes = await saveDriveUser(CONFIG, record, '# Jodie');
    expect(saveRes).toEqual({
      ok: true,
      updatedAt: '2026-12-16T17:05:00.000Z',
      mdFileName: 'Jodie.md',
      jsonFileName: 'jodie.json',
    });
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
        colorPalette: 'peche-panda',
        sessionsCompleted: 4,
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
        updatedAt: '2026-12-16T11:00:00.000Z',
      },
    ];

    const merged = mergeUserSummaries(localUsers, remote);
    expect(merged).toHaveLength(2);
    expect(merged[0]?.id).toBe('jodie');
    expect(merged[0]?.xp).toBe(200);
    expect(merged[0]?.hasNewerRemote).toBe(true);
    expect(merged[0]?.source).toBe('synced');

    expect(merged[1]?.id).toBe('lucas');
    expect(merged[1]?.source).toBe('drive');
    expect(merged[1]?.hasNewerRemote).toBe(true);
  });
});
