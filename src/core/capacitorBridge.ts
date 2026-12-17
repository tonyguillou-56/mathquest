export const BACK_OVERLAY_EVENT = 'mathquest-back-overlay';

/**
 * Demande aux modales/overlays locaux (ex. MemoModal) de se fermer sur appui « Retour ».
 * Retourne `true` si un overlay a intercepté et traité l’événement.
 */
export function dispatchBackOverlayClose(): boolean {
  if (
    typeof window === 'undefined' ||
    typeof window.dispatchEvent !== 'function' ||
    typeof CustomEvent !== 'function'
  ) {
    return false;
  }
  const event = new CustomEvent(BACK_OVERLAY_EVENT, { cancelable: true });
  return !window.dispatchEvent(event);
}

export interface DoubleBackExitController {
  shouldExit(now?: number): boolean;
  reset(): void;
}

/**
 * Contrôleur de double-appui « Retour » pour quitter proprement l’APK sans sortie accidentelle.
 */
export function createDoubleBackExitController(windowMs = 2000): DoubleBackExitController {
  let lastPressAt: number | null = null;

  return {
    shouldExit(now = Date.now()): boolean {
      if (lastPressAt !== null && now - lastPressAt >= 0 && now - lastPressAt <= windowMs) {
        lastPressAt = null;
        return true;
      }
      lastPressAt = now;
      return false;
    },
    reset(): void {
      lastPressAt = null;
    },
  };
}

export interface NativeBackAdapter {
  isNativePlatform(): boolean | Promise<boolean>;
  addBackListener(
    cb: () => void | Promise<void>,
  ): Promise<{ remove: () => Promise<void> | void }>;
  exitApp(): Promise<void> | void;
}

export function isNativeCapacitorPlatform(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cap = (
      window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }
    ).Capacitor;
    return Boolean(cap?.isNativePlatform?.());
  } catch {
    return false;
  }
}

const defaultNativeAdapter: NativeBackAdapter = {
  async isNativePlatform() {
    if (typeof window === 'undefined') return false;
    try {
      const { Capacitor } = await import('@capacitor/core');
      return Capacitor.isNativePlatform();
    } catch {
      return false;
    }
  },
  async addBackListener(cb) {
    const { App } = await import('@capacitor/app');
    return App.addListener('backButton', () => {
      void cb();
    });
  },
  async exitApp() {
    const { App } = await import('@capacitor/app');
    await App.exitApp();
  },
};

/**
 * Abonne l’application au bouton matériel « Retour » Android sous Capacitor.
 * Si `onBack()` retourne `true`, la navigation interne a géré l’action.
 * Si `onBack()` retourne `false`, l’application se ferme via `App.exitApp()`.
 */
export async function subscribeNativeBackButton(
  onBack: () => boolean | Promise<boolean>,
  adapter: NativeBackAdapter = defaultNativeAdapter,
): Promise<() => void> {
  if (!(await adapter.isNativePlatform())) {
    return () => {};
  }

  let disposed = false;
  let listenerHandle: { remove: () => Promise<void> | void } | null = null;

  try {
    listenerHandle = await adapter.addBackListener(async () => {
      if (disposed) return;
      const handled = await onBack();
      if (!handled && !disposed) {
        await adapter.exitApp();
      }
    });

    if (disposed && listenerHandle) {
      await listenerHandle.remove();
      listenerHandle = null;
    }
  } catch {
    return () => {};
  }

  return () => {
    disposed = true;
    if (listenerHandle) {
      const handleToRemove = listenerHandle;
      listenerHandle = null;
      void Promise.resolve(handleToRemove.remove()).catch(() => {});
    }
  };
}
