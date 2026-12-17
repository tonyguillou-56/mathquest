import {
  createDefaultState,
  LEGACY_STORAGE_KEY,
  sanitizeAppState,
} from './storage';
import type { DriveSyncConfig, UserProfileRecord } from './types';

export const LOCAL_USERS_KEY = 'mathquest-5eme-users-v2';
export const DRIVE_CONFIG_KEY = 'mathquest-5eme-drive-config-v1';
export const DEFAULT_DRIVE_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbzu_ELf7r0GrvjGttUwhPxIV2B84w6BKnp5LHvnY-5m5fUW7SEWhzgezYaenHt-m2cv/exec';

export interface UsersVault {
  activeUserId: string | null;
  users: Record<string, UserProfileRecord>;
}

function readViteEnv(key: string): string {
  const env = (import.meta as unknown as { env?: Record<string, unknown> }).env;
  const raw = env?.[key];
  return typeof raw === 'string' ? raw.trim() : '';
}

export function slugifyUserId(name: string): string {
  const cleaned = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || 'eleve';
}

export function buildUniqueUserId(name: string, existingIds: string[]): string {
  const base = slugifyUserId(name);
  const existing = new Set(existingIds);
  if (!existing.has(base)) return base;
  let suffix = 2;
  while (existing.has(`${base}-${suffix}`)) {
    suffix += 1;
  }
  return `${base}-${suffix}`;
}

export function buildSafeMarkdownFilename(name: string): string {
  const cleaned = name
    .trim()
    .replace(/[/\\:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .slice(0, 40)
    .trim();
  return `${cleaned || 'Eleve'}.md`;
}

export function createUserProfile(
  name: string,
  mascotName: string,
  existingIds: string[],
): UserProfileRecord {
  const cleanName = name.trim().slice(0, 30) || 'Élève';
  const cleanMascot = mascotName.trim().slice(0, 24) || 'Mochi';
  const id = buildUniqueUserId(cleanName, existingIds);
  const baseState = createDefaultState();

  return {
    id,
    updatedAt: new Date().toISOString(),
    state: {
      ...baseState,
      profile: {
        name: cleanName,
        mascotName: cleanMascot,
        featuredBadgeId: null,
      },
      progression: {
        ...baseState.progression,
        mascotNames: {
          ...baseState.progression.mascotNames,
          'red-panda': cleanMascot,
        },
      },
      sessionHistory: [],
    },
  };
}

export function loadUsersVault(): UsersVault {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { activeUserId: null, users: {} };
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as {
        activeUserId?: unknown;
        users?: Record<string, unknown>;
      };
      const sanitizedUsers: Record<string, UserProfileRecord> = {};
      if (parsed.users && typeof parsed.users === 'object') {
        for (const [id, entry] of Object.entries(parsed.users)) {
          if (!entry || typeof entry !== 'object') continue;
          const rec = entry as { id?: unknown; updatedAt?: unknown; state?: unknown };
          const safeId =
            typeof rec.id === 'string' && rec.id.trim().length > 0 ? rec.id.trim() : id;
          sanitizedUsers[safeId] = {
            id: safeId,
            updatedAt:
              typeof rec.updatedAt === 'string'
                ? rec.updatedAt
                : new Date().toISOString(),
            state: sanitizeAppState(rec.state),
          };
        }
      }
      const activeId =
        typeof parsed.activeUserId === 'string' && sanitizedUsers[parsed.activeUserId]
          ? parsed.activeUserId
          : null;
      return { activeUserId: activeId, users: sanitizedUsers };
    }

    // Migration douce depuis le stockage mono-utilisateur v1 si présent
    const legacyRaw = window.localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyState = sanitizeAppState(JSON.parse(legacyRaw));
      const migratedId = slugifyUserId(legacyState.profile.name);
      const record: UserProfileRecord = {
        id: migratedId,
        updatedAt: new Date().toISOString(),
        state: legacyState,
      };
      const migratedVault: UsersVault = {
        activeUserId: null,
        users: { [migratedId]: record },
      };
      saveUsersVault(migratedVault);
      return migratedVault;
    }
  } catch {
    // Ignore parse errors
  }

  return { activeUserId: null, users: {} };
}

export function saveUsersVault(vault: UsersVault): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(vault));
  } catch {
    // Ignore quota / private browsing errors
  }
}

export function removeUserFromVault(vault: UsersVault, userId: string): UsersVault {
  if (!vault.users[userId]) {
    return vault.activeUserId === userId ? { ...vault, activeUserId: null } : vault;
  }
  const nextUsers = { ...vault.users };
  delete nextUsers[userId];
  return {
    activeUserId: vault.activeUserId === userId ? null : vault.activeUserId,
    users: nextUsers,
  };
}

export function loadDriveConfig(): DriveSyncConfig {
  const envUrl = readViteEnv('VITE_DRIVE_SYNC_URL') || DEFAULT_DRIVE_SCRIPT_URL;
  const envToken = readViteEnv('VITE_DRIVE_SYNC_TOKEN');

  const defaults: DriveSyncConfig = {
    scriptUrl: envUrl,
    secretToken: envToken,
    autoSync: true,
  };

  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }

  try {
    const raw = window.localStorage.getItem(DRIVE_CONFIG_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<DriveSyncConfig>;
    return {
      scriptUrl:
        typeof parsed.scriptUrl === 'string' ? parsed.scriptUrl.trim() : defaults.scriptUrl,
      secretToken:
        typeof parsed.secretToken === 'string' ? parsed.secretToken : defaults.secretToken,
      autoSync:
        typeof parsed.autoSync === 'boolean' ? parsed.autoSync : defaults.autoSync,
      lastSyncedAt:
        typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : undefined,
    };
  } catch {
    return defaults;
  }
}

export function saveDriveConfig(config: DriveSyncConfig): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(
      DRIVE_CONFIG_KEY,
      JSON.stringify({
        scriptUrl: config.scriptUrl.trim(),
        secretToken: config.secretToken,
        autoSync: config.autoSync,
        lastSyncedAt: config.lastSyncedAt,
      }),
    );
  } catch {
    // Ignore storage errors
  }
}
