export const PENDING_SYNC_KEY = 'mathquest-5eme-pending-sync-v1';

export interface PendingSyncItem {
  userId: string;
  queuedAt: string;
  previousMdFileName?: string;
  attempts: number;
  lastError?: string;
}

function getStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

export function loadPendingSyncQueue(): PendingSyncItem[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    const raw = storage.getItem(PENDING_SYNC_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: PendingSyncItem[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const rec = item as Partial<PendingSyncItem>;
      if (typeof rec.userId !== 'string' || !rec.userId.trim()) continue;
      if (seen.has(rec.userId)) continue;
      seen.add(rec.userId);
      valid.push({
        userId: rec.userId.trim(),
        queuedAt:
          typeof rec.queuedAt === 'string' ? rec.queuedAt : new Date().toISOString(),
        ...(typeof rec.previousMdFileName === 'string' && rec.previousMdFileName.trim()
          ? { previousMdFileName: rec.previousMdFileName.trim() }
          : {}),
        attempts:
          typeof rec.attempts === 'number' && Number.isFinite(rec.attempts) && rec.attempts >= 1
            ? Math.floor(rec.attempts)
            : 1,
        ...(typeof rec.lastError === 'string' && rec.lastError.trim()
          ? { lastError: rec.lastError.trim().slice(0, 300) }
          : {}),
      });
    }
    return valid;
  } catch {
    return [];
  }
}

export function savePendingSyncQueue(items: PendingSyncItem[]): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (items.length === 0) {
      storage.removeItem(PENDING_SYNC_KEY);
    } else {
      storage.setItem(PENDING_SYNC_KEY, JSON.stringify(items));
    }
  } catch {
    // Ignore quota / private browsing errors
  }
}

export function enqueuePendingSync(
  userId: string,
  options?: { previousMdFileName?: string; lastError?: string },
): PendingSyncItem[] {
  const cleanId = userId.trim();
  const current = loadPendingSyncQueue();
  if (!cleanId) return current;

  const existing = current.find((item) => item.userId === cleanId);
  const rest = current.filter((item) => item.userId !== cleanId);

  const previousMd =
    existing?.previousMdFileName ??
    (options?.previousMdFileName?.trim() || undefined);
  const lastError = options?.lastError?.trim().slice(0, 300);

  const nextItem: PendingSyncItem = {
    userId: cleanId,
    queuedAt: existing?.queuedAt ?? new Date().toISOString(),
    attempts: (existing?.attempts ?? 0) + 1,
    ...(previousMd ? { previousMdFileName: previousMd } : {}),
    ...(lastError ? { lastError } : {}),
  };

  const next = [...rest, nextItem];
  savePendingSyncQueue(next);
  return next;
}

export function dequeuePendingSync(userId: string): PendingSyncItem[] {
  const cleanId = userId.trim();
  const current = loadPendingSyncQueue();
  const next = current.filter((item) => item.userId !== cleanId);
  savePendingSyncQueue(next);
  return next;
}

export function hasPendingSync(userId?: string): boolean {
  const queue = loadPendingSyncQueue();
  if (!userId) return queue.length > 0;
  return queue.some((item) => item.userId === userId.trim());
}

export function getPendingSyncItem(userId: string): PendingSyncItem | undefined {
  const cleanId = userId.trim();
  return loadPendingSyncQueue().find((item) => item.userId === cleanId);
}
