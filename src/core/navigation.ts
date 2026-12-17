export type NavScreenName =
  | 'profiles'
  | 'home'
  | 'rewards'
  | 'setup'
  | 'exercise'
  | 'summary';

export interface HistoryNavState {
  mqNav: true;
  screen: NavScreenName;
  moduleId?: string;
}

export function buildHistoryState(
  screen: NavScreenName,
  moduleId?: string,
): HistoryNavState {
  return moduleId
    ? { mqNav: true, screen, moduleId }
    : { mqNav: true, screen };
}

export function isHistoryNavState(raw: unknown): raw is HistoryNavState {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Partial<HistoryNavState>;
  return (
    candidate.mqNav === true &&
    typeof candidate.screen === 'string' &&
    ['profiles', 'home', 'rewards', 'setup', 'exercise', 'summary'].includes(
      candidate.screen,
    )
  );
}

/**
 * Détermine la cible du bouton/geste « Retour » Android pour chaque écran.
 */
export function resolveBackTarget(current: {
  screen: NavScreenName;
  isLighthouse?: boolean;
}): { target: 'home' | 'setup' | 'stay'; requiresConfirm: boolean } {
  switch (current.screen) {
    case 'rewards':
    case 'setup':
    case 'summary':
      return { target: 'home', requiresConfirm: false };
    case 'exercise':
      return {
        target: current.isLighthouse ? 'home' : 'setup',
        requiresConfirm: true,
      };
    case 'home':
    case 'profiles':
    default:
      return { target: 'stay', requiresConfirm: false };
  }
}
