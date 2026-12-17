import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  PENDING_SYNC_KEY,
  dequeuePendingSync,
  enqueuePendingSync,
  getPendingSyncItem,
  hasPendingSync,
  loadPendingSyncQueue,
} from '../syncQueue';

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

describe('syncQueue', () => {
  let localStorageMock: Storage;

  beforeEach(() => {
    localStorageMock = createMemoryStorage();
    vi.stubGlobal('window', { localStorage: localStorageMock });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('met en file, déduplique par élève, conserve previousMdFileName et incrémente attempts', () => {
    expect(hasPendingSync()).toBe(false);

    enqueuePendingSync('jodie', {
      previousMdFileName: 'Eleve01.md',
      lastError: 'Hors-ligne',
    });
    expect(hasPendingSync()).toBe(true);
    expect(hasPendingSync('jodie')).toBe(true);
    expect(hasPendingSync('lucas')).toBe(false);

    enqueuePendingSync('jodie', {
      previousMdFileName: 'Autre.md',
      lastError: 'Timeout',
    });
    const queue = loadPendingSyncQueue();
    expect(queue).toHaveLength(1);
    const jodieItem = getPendingSyncItem('jodie');
    expect(jodieItem?.attempts).toBe(2);
    expect(jodieItem?.previousMdFileName).toBe('Eleve01.md');
    expect(jodieItem?.lastError).toBe('Timeout');

    enqueuePendingSync('lucas', { lastError: 'Offline' });
    expect(loadPendingSyncQueue()).toHaveLength(2);

    dequeuePendingSync('jodie');
    expect(hasPendingSync('jodie')).toBe(false);
    expect(hasPendingSync('lucas')).toBe(true);

    dequeuePendingSync('lucas');
    expect(hasPendingSync()).toBe(false);
    expect(localStorageMock.getItem(PENDING_SYNC_KEY)).toBeNull();
  });
});
