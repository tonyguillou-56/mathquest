import { describe, expect, it } from 'vitest';
import {
  buildHistoryState,
  isHistoryNavState,
  resolveBackTarget,
} from '../navigation';

describe('navigation', () => {
  it('construit et reconnaît les états HistoryNavState', () => {
    const homeState = buildHistoryState('home');
    expect(homeState).toEqual({ mqNav: true, screen: 'home' });
    expect(isHistoryNavState(homeState)).toBe(true);

    const setupState = buildHistoryState('setup', 'fractions-comparaisons');
    expect(setupState).toEqual({
      mqNav: true,
      screen: 'setup',
      moduleId: 'fractions-comparaisons',
    });
    expect(isHistoryNavState(setupState)).toBe(true);

    expect(isHistoryNavState(null)).toBe(false);
    expect(isHistoryNavState({ mqNav: false, screen: 'home' })).toBe(false);
    expect(isHistoryNavState({ mqNav: true, screen: 'unknown' })).toBe(false);
  });

  it('résout correctement la cible du bouton Retour pour chaque écran', () => {
    expect(resolveBackTarget({ screen: 'rewards' })).toEqual({
      target: 'home',
      requiresConfirm: false,
    });
    expect(resolveBackTarget({ screen: 'setup' })).toEqual({
      target: 'home',
      requiresConfirm: false,
    });
    expect(resolveBackTarget({ screen: 'summary' })).toEqual({
      target: 'home',
      requiresConfirm: false,
    });
    expect(resolveBackTarget({ screen: 'exercise', isLighthouse: false })).toEqual({
      target: 'setup',
      requiresConfirm: true,
    });
    expect(resolveBackTarget({ screen: 'exercise', isLighthouse: true })).toEqual({
      target: 'home',
      requiresConfirm: true,
    });
    expect(resolveBackTarget({ screen: 'home' })).toEqual({
      target: 'stay',
      requiresConfirm: false,
    });
    expect(resolveBackTarget({ screen: 'profiles' })).toEqual({
      target: 'stay',
      requiresConfirm: false,
    });
  });
});
