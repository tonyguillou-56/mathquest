import { sanitizeAppState } from './storage';
import type {
  ColorPaletteId,
  DriveSyncConfig,
  MascotAccessoryId,
  RemoteUserSummary,
  UserProfileRecord,
} from './types';
import { buildSafeMarkdownFilename } from './usersStore';

export type MergedUserEntry = {
  id: string;
  name: string;
  mascotName: string;
  xp: number;
  equippedAccessory: MascotAccessoryId;
  colorPalette: ColorPaletteId;
  sessionsCompleted: number;
  updatedAt: string;
  source: 'local' | 'drive' | 'synced';
  hasNewerRemote: boolean;
};

type GasResponse<T> =
  | ({ ok: true } & T)
  | { ok: false; error?: string };

async function callAppsScript<T>(
  config: DriveSyncConfig,
  body: Record<string, unknown>,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const url = config.scriptUrl.trim();
  if (!url) {
    return { ok: false, error: 'URL Google Apps Script non configurée.' };
  }

  try {
    // Content-Type text/plain obligatoire avec Google Apps Script pour éviter le preflight CORS OPTIONS
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        ...body,
        token: config.secretToken,
      }),
    });

    if (!response.ok) {
      return {
        ok: false,
        error: `Erreur HTTP ${response.status} lors de l’appel à Google Drive.`,
      };
    }

    const parsed = (await response.json()) as GasResponse<T>;
    if (!parsed || typeof parsed !== 'object' || !parsed.ok) {
      return {
        ok: false,
        error:
          parsed && 'error' in parsed && typeof parsed.error === 'string'
            ? parsed.error
            : 'Réponse invalide du script Google Drive.',
      };
    }

    return { ok: true, data: parsed };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Connexion Drive impossible : ${err.message}`
          : 'Connexion Drive impossible (hors-ligne ou URL invalide).',
    };
  }
}

export async function pingDriveSync(
  config: DriveSyncConfig,
): Promise<{ ok: true; folderName: string; userCount: number } | { ok: false; error: string }> {
  const res = await callAppsScript<{ folderName: string; userCount: number }>(config, {
    action: 'ping',
  });
  if (!res.ok) return res;
  return {
    ok: true,
    folderName: res.data.folderName || 'Google Drive',
    userCount: typeof res.data.userCount === 'number' ? res.data.userCount : 0,
  };
}

export async function listDriveUsers(
  config: DriveSyncConfig,
): Promise<{ ok: true; users: RemoteUserSummary[] } | { ok: false; error: string }> {
  const res = await callAppsScript<{ users: RemoteUserSummary[] }>(config, {
    action: 'listUsers',
  });
  if (!res.ok) return res;
  const users = Array.isArray(res.data.users) ? res.data.users : [];
  return { ok: true, users };
}

export async function loadDriveUser(
  config: DriveSyncConfig,
  userId: string,
): Promise<{ ok: true; record: UserProfileRecord } | { ok: false; error: string }> {
  const res = await callAppsScript<{ record: UserProfileRecord }>(config, {
    action: 'loadUser',
    userId,
  });
  if (!res.ok) return res;
  const raw = res.data.record;
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Profil introuvable sur Google Drive.' };
  }
  return {
    ok: true,
    record: {
      id: typeof raw.id === 'string' && raw.id ? raw.id : userId,
      updatedAt:
        typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
      state: sanitizeAppState(raw.state),
    },
  };
}

export async function saveDriveUser(
  config: DriveSyncConfig,
  record: UserProfileRecord,
  markdown: string,
  previousMdFileName?: string,
): Promise<
  | { ok: true; updatedAt: string; mdFileName: string; jsonFileName: string }
  | { ok: false; error: string }
> {
  const mdFileName = buildSafeMarkdownFilename(record.state.profile.name);
  const res = await callAppsScript<{
    updatedAt: string;
    mdFileName: string;
    jsonFileName: string;
  }>(config, {
    action: 'saveUser',
    userId: record.id,
    displayName: record.state.profile.name,
    mdFileName,
    previousMdFileName:
      previousMdFileName && previousMdFileName !== mdFileName
        ? previousMdFileName
        : undefined,
    record,
    markdown,
  });

  if (!res.ok) return res;
  return {
    ok: true,
    updatedAt: res.data.updatedAt || record.updatedAt,
    mdFileName: res.data.mdFileName || mdFileName,
    jsonFileName: res.data.jsonFileName || `${record.id}.json`,
  };
}

export function toRemoteSummary(record: UserProfileRecord): RemoteUserSummary {
  return {
    id: record.id,
    name: record.state.profile.name,
    mascotName: record.state.profile.mascotName,
    xp: record.state.progression.xp,
    equippedAccessory: record.state.progression.equippedAccessory,
    colorPalette: record.state.settings.colorPalette,
    sessionsCompleted: record.state.progression.sessionsCompleted,
    updatedAt: record.updatedAt,
  };
}

export function mergeUserSummaries(
  localUsers: Record<string, UserProfileRecord>,
  remoteSummaries: RemoteUserSummary[],
): MergedUserEntry[] {
  const map = new Map<string, MergedUserEntry>();

  for (const record of Object.values(localUsers)) {
    const summary = toRemoteSummary(record);
    map.set(record.id, {
      ...summary,
      source: 'local',
      hasNewerRemote: false,
    });
  }

  for (const remote of remoteSummaries) {
    const local = map.get(remote.id);
    if (!local) {
      map.set(remote.id, {
        ...remote,
        source: 'drive',
        hasNewerRemote: true,
      });
      continue;
    }

    const remoteTs = Date.parse(remote.updatedAt) || 0;
    const localTs = Date.parse(local.updatedAt) || 0;
    if (remoteTs > localTs) {
      map.set(remote.id, {
        ...remote,
        source: 'synced',
        hasNewerRemote: true,
      });
    } else {
      map.set(remote.id, {
        ...local,
        source: 'synced',
        hasNewerRemote: false,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
