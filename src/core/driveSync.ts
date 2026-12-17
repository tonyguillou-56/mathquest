import { getActiveMascotName, sanitizeAppState } from './storage';
import type {
  AdminUserSummary,
  BadgeId,
  ColorPaletteId,
  DriveSyncConfig,
  IslandId,
  MascotAccessoryId,
  MascotSpeciesId,
  RemoteUserSummary,
  UserProfileRecord,
} from './types';
import { buildSafeMarkdownFilename } from './usersStore';

export type MergedUserEntry = {
  id: string;
  name: string;
  mascotName: string;
  xp?: number;
  equippedAccessory: MascotAccessoryId;
  equippedSpecies?: MascotSpeciesId;
  featuredBadgeId?: BadgeId | null;
  colorPalette: ColorPaletteId;
  sessionsCompleted?: number;
  updatedAt: string;
  hasPin?: boolean;
  mustChangePin?: boolean;
  allowRenameOnFirstLogin?: boolean;
  source: 'local' | 'drive' | 'synced';
  hasNewerRemote: boolean;
};

export type DriveCallError = {
  ok: false;
  error: string;
  errorCode?: string;
  remainingAttempts?: number;
  retryAfterSeconds?: number;
};

type GasResponse<T> =
  | ({ ok: true } & T)
  | {
      ok: false;
      error?: string;
      errorCode?: string;
      remainingAttempts?: number;
      retryAfterSeconds?: number;
    };

async function callAppsScript<T>(
  config: DriveSyncConfig,
  body: Record<string, unknown>,
): Promise<{ ok: true; data: T } | DriveCallError> {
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
      const errObj = parsed && typeof parsed === 'object' ? parsed : undefined;
      return {
        ok: false,
        error:
          errObj && 'error' in errObj && typeof errObj.error === 'string'
            ? errObj.error
            : 'Réponse invalide du script Google Drive.',
        ...(errObj && 'errorCode' in errObj && typeof errObj.errorCode === 'string'
          ? { errorCode: errObj.errorCode }
          : {}),
        ...(errObj &&
        'remainingAttempts' in errObj &&
        typeof errObj.remainingAttempts === 'number'
          ? { remainingAttempts: errObj.remainingAttempts }
          : {}),
        ...(errObj &&
        'retryAfterSeconds' in errObj &&
        typeof errObj.retryAfterSeconds === 'number'
          ? { retryAfterSeconds: errObj.retryAfterSeconds }
          : {}),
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

function sanitizeRecord(raw: UserProfileRecord, fallbackId: string): UserProfileRecord {
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : fallbackId,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : new Date().toISOString(),
    state: sanitizeAppState(raw.state),
  };
}

export async function pingDriveSync(
  config: DriveSyncConfig,
): Promise<
  | {
      ok: true;
      folderName: string;
      userCount: number;
      allowSelfSignup?: boolean;
      authEnabled?: boolean;
    }
  | DriveCallError
> {
  const res = await callAppsScript<{
    folderName: string;
    userCount: number;
    allowSelfSignup?: boolean;
    authEnabled?: boolean;
  }>(config, {
    action: 'ping',
  });
  if (!res.ok) return res;
  return {
    ok: true,
    folderName: res.data.folderName || 'Google Drive',
    userCount: typeof res.data.userCount === 'number' ? res.data.userCount : 0,
    ...(typeof res.data.allowSelfSignup === 'boolean'
      ? { allowSelfSignup: res.data.allowSelfSignup }
      : {}),
    ...(typeof res.data.authEnabled === 'boolean'
      ? { authEnabled: res.data.authEnabled }
      : {}),
  };
}

export async function listDriveUsers(
  config: DriveSyncConfig,
): Promise<
  | { ok: true; users: RemoteUserSummary[]; allowSelfSignup: boolean }
  | DriveCallError
> {
  const res = await callAppsScript<{
    users: RemoteUserSummary[];
    allowSelfSignup?: boolean;
  }>(config, {
    action: 'listUsers',
  });
  if (!res.ok) return res;
  const users = Array.isArray(res.data.users) ? res.data.users : [];
  const allowSelfSignup =
    typeof res.data.allowSelfSignup === 'boolean' ? res.data.allowSelfSignup : false;
  return { ok: true, users, allowSelfSignup };
}

export async function loadDriveUser(
  config: DriveSyncConfig,
  userId: string,
  sessionToken?: string,
): Promise<{ ok: true; record: UserProfileRecord } | DriveCallError> {
  const res = await callAppsScript<{ record: UserProfileRecord }>(config, {
    action: 'loadUser',
    userId,
    ...(sessionToken ? { sessionToken } : {}),
  });
  if (!res.ok) return res;
  const raw = res.data.record;
  if (!raw || typeof raw !== 'object') {
    return { ok: false, error: 'Profil introuvable sur Google Drive.' };
  }
  return {
    ok: true,
    record: sanitizeRecord(raw, userId),
  };
}

export async function saveDriveUser(
  config: DriveSyncConfig,
  record: UserProfileRecord,
  markdown: string,
  previousMdFileName?: string,
  sessionToken?: string,
): Promise<
  | { ok: true; updatedAt: string; mdFileName: string; jsonFileName: string }
  | DriveCallError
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
    ...(sessionToken ? { sessionToken } : {}),
  });

  if (!res.ok) return res;
  return {
    ok: true,
    updatedAt: res.data.updatedAt || record.updatedAt,
    mdFileName: res.data.mdFileName || mdFileName,
    jsonFileName: res.data.jsonFileName || `${record.id}.json`,
  };
}

export async function loginWithPin(
  config: DriveSyncConfig,
  userId: string,
  pin: string,
): Promise<
  | {
      ok: true;
      sessionToken: string;
      expiresAt: number;
      mustChangePin: boolean;
      allowRenameOnFirstLogin: boolean;
      record?: UserProfileRecord;
    }
  | DriveCallError
> {
  const res = await callAppsScript<{
    sessionToken: string;
    expiresAt: number;
    mustChangePin?: boolean;
    allowRenameOnFirstLogin?: boolean;
    record?: UserProfileRecord;
  }>(config, {
    action: 'loginWithPin',
    userId,
    pin,
  });
  if (!res.ok) return res;
  return {
    ok: true,
    sessionToken: res.data.sessionToken,
    expiresAt:
      typeof res.data.expiresAt === 'number'
        ? res.data.expiresAt
        : Date.now() + 14 * 24 * 60 * 60 * 1000,
    mustChangePin: Boolean(res.data.mustChangePin),
    allowRenameOnFirstLogin: Boolean(res.data.allowRenameOnFirstLogin),
    ...(res.data.record && typeof res.data.record === 'object'
      ? { record: sanitizeRecord(res.data.record, userId) }
      : {}),
  };
}

export async function completeFirstLogin(
  config: DriveSyncConfig,
  params: {
    userId: string;
    sessionToken?: string;
    currentPin?: string;
    newPin: string;
    newName?: string;
    newMascotName?: string;
    markdown?: string;
  },
): Promise<
  | {
      ok: true;
      sessionToken: string;
      expiresAt: number;
      record: UserProfileRecord;
    }
  | DriveCallError
> {
  const res = await callAppsScript<{
    sessionToken: string;
    expiresAt: number;
    record: UserProfileRecord;
  }>(config, {
    action: 'completeFirstLogin',
    ...params,
  });
  if (!res.ok) return res;
  if (!res.data.record || typeof res.data.record !== 'object') {
    return { ok: false, error: 'Profil renvoyé invalide après activation.' };
  }
  return {
    ok: true,
    sessionToken: res.data.sessionToken,
    expiresAt:
      typeof res.data.expiresAt === 'number'
        ? res.data.expiresAt
        : Date.now() + 14 * 24 * 60 * 60 * 1000,
    record: sanitizeRecord(res.data.record, params.userId),
  };
}

export async function changeDrivePin(
  config: DriveSyncConfig,
  params: {
    userId: string;
    sessionToken: string;
    currentPin: string;
    newPin: string;
  },
): Promise<
  | { ok: true; sessionToken: string; expiresAt: number }
  | DriveCallError
> {
  const res = await callAppsScript<{
    sessionToken: string;
    expiresAt: number;
  }>(config, {
    action: 'changePin',
    ...params,
  });
  if (!res.ok) return res;
  return {
    ok: true,
    sessionToken: res.data.sessionToken,
    expiresAt:
      typeof res.data.expiresAt === 'number'
        ? res.data.expiresAt
        : Date.now() + 14 * 24 * 60 * 60 * 1000,
  };
}

export async function adminVerify(
  config: DriveSyncConfig,
  adminSecret: string,
): Promise<{ ok: true; folderName: string; userCount: number } | DriveCallError> {
  const res = await callAppsScript<{ folderName: string; userCount: number }>(config, {
    action: 'adminVerify',
    adminSecret,
  });
  if (!res.ok) return res;
  return {
    ok: true,
    folderName: res.data.folderName || 'Google Drive',
    userCount: typeof res.data.userCount === 'number' ? res.data.userCount : 0,
  };
}

export async function adminListUsers(
  config: DriveSyncConfig,
  adminSecret: string,
): Promise<{ ok: true; users: AdminUserSummary[] } | DriveCallError> {
  const res = await callAppsScript<{ users: AdminUserSummary[] }>(config, {
    action: 'adminListUsers',
    adminSecret,
  });
  if (!res.ok) return res;
  return {
    ok: true,
    users: Array.isArray(res.data.users) ? res.data.users : [],
  };
}

export async function adminCreateUser(
  config: DriveSyncConfig,
  adminSecret: string,
  params: {
    name: string;
    mascotName: string;
    temporaryPin: string;
    allowRenameOnFirstLogin: boolean;
    record: UserProfileRecord;
    markdown: string;
  },
): Promise<
  | { ok: true; userId: string; name: string; mdFileName: string }
  | DriveCallError
> {
  const res = await callAppsScript<{
    userId: string;
    name: string;
    mdFileName: string;
  }>(config, {
    action: 'adminCreateUser',
    adminSecret,
    ...params,
    mdFileName: buildSafeMarkdownFilename(params.name),
  });
  if (!res.ok) return res;
  return {
    ok: true,
    userId: res.data.userId || params.record.id,
    name: res.data.name || params.name,
    mdFileName: res.data.mdFileName || buildSafeMarkdownFilename(params.name),
  };
}

export async function adminResetPin(
  config: DriveSyncConfig,
  adminSecret: string,
  params: {
    userId: string;
    temporaryPin: string;
    allowRenameOnFirstLogin?: boolean;
  },
): Promise<{ ok: true } | DriveCallError> {
  const res = await callAppsScript<Record<string, never>>(config, {
    action: 'adminResetPin',
    adminSecret,
    ...params,
  });
  if (!res.ok) return res;
  return { ok: true };
}

export async function adminDeleteUser(
  config: DriveSyncConfig,
  adminSecret: string,
  userId: string,
): Promise<{ ok: true } | DriveCallError> {
  const res = await callAppsScript<Record<string, never>>(config, {
    action: 'adminDeleteUser',
    adminSecret,
    userId,
  });
  if (!res.ok) return res;
  return { ok: true };
}

export async function adminUpdateUserAdventure(
  config: DriveSyncConfig,
  adminSecret: string,
  params: {
    userId: string;
    freeAccessMode: boolean;
    overrideUnlockedIslands: IslandId[];
    markdown?: string;
  },
): Promise<{ ok: true } | DriveCallError> {
  const res = await callAppsScript<Record<string, never>>(config, {
    action: 'adminUpdateUserAdventure',
    adminSecret,
    ...params,
  });
  if (!res.ok) return res;
  return { ok: true };
}

export function toRemoteSummary(record: UserProfileRecord): RemoteUserSummary {
  return {
    id: record.id,
    name: record.state.profile.name,
    mascotName: getActiveMascotName(record.state),
    xp: record.state.progression.xp,
    equippedAccessory: record.state.progression.equippedAccessory,
    equippedSpecies: record.state.progression.equippedSpecies,
    featuredBadgeId: record.state.profile.featuredBadgeId ?? null,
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
    const authFlags = {
      ...(typeof remote.hasPin === 'boolean' ? { hasPin: remote.hasPin } : {}),
      ...(typeof remote.mustChangePin === 'boolean'
        ? { mustChangePin: remote.mustChangePin }
        : {}),
      ...(typeof remote.allowRenameOnFirstLogin === 'boolean'
        ? { allowRenameOnFirstLogin: remote.allowRenameOnFirstLogin }
        : {}),
    };

    if (remoteTs > localTs) {
      map.set(remote.id, {
        ...remote,
        ...authFlags,
        source: 'synced',
        hasNewerRemote: true,
      });
    } else {
      map.set(remote.id, {
        ...local,
        ...authFlags,
        featuredBadgeId:
          remote.featuredBadgeId !== undefined
            ? remote.featuredBadgeId
            : local.featuredBadgeId,
        source: 'synced',
        hasNewerRemote: false,
      });
    }
  }

  return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
