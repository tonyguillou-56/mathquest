import { describe, expect, it, vi } from 'vitest';
import {
  createDoubleBackExitController,
  dispatchBackOverlayClose,
  subscribeNativeBackButton,
  type NativeBackAdapter,
} from '../capacitorBridge';

describe('capacitorBridge', () => {
  it('gère le double appui Retour dans la fenêtre temporelle configurée', () => {
    const ctrl = createDoubleBackExitController(2000);

    expect(ctrl.shouldExit(1000)).toBe(false);
    expect(ctrl.shouldExit(2500)).toBe(true);

    // Réinitialisation après un succès de sortie
    expect(ctrl.shouldExit(2600)).toBe(false);
    // Dépassement de la fenêtre (> 2000 ms) -> redemande un 2e appui
    expect(ctrl.shouldExit(4900)).toBe(false);
    expect(ctrl.shouldExit(5400)).toBe(true);

    // reset() efface l’horodatage précédent
    expect(ctrl.shouldExit(6000)).toBe(false);
    ctrl.reset();
    expect(ctrl.shouldExit(6500)).toBe(false);
  });

  it('n’abonne aucun listener hors plateforme native', async () => {
    const addBackListener = vi.fn();
    const exitApp = vi.fn();
    const adapter: NativeBackAdapter = {
      isNativePlatform: () => false,
      addBackListener,
      exitApp,
    };

    const unsubscribe = await subscribeNativeBackButton(() => true, adapter);
    expect(addBackListener).not.toHaveBeenCalled();
    expect(exitApp).not.toHaveBeenCalled();
    expect(() => unsubscribe()).not.toThrow();
  });

  it('abonne le listener natif, bloque exitApp si géré, et quitte si non géré', async () => {
    let listener: (() => void | Promise<void>) | null = null;
    const remove = vi.fn();
    const exitApp = vi.fn();

    const adapter: NativeBackAdapter = {
      isNativePlatform: () => true,
      async addBackListener(cb) {
        listener = cb;
        return { remove };
      },
      exitApp,
    };

    let shouldHandle = true;
    const unsubscribe = await subscribeNativeBackButton(() => shouldHandle, adapter);
    expect(listener).not.toBeNull();

    await listener!();
    expect(exitApp).not.toHaveBeenCalled();

    shouldHandle = false;
    await listener!();
    expect(exitApp).toHaveBeenCalledTimes(1);

    unsubscribe();
    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('retourne false sans erreur pour dispatchBackOverlayClose hors navigateur', () => {
    expect(dispatchBackOverlayClose()).toBe(false);
  });
});
