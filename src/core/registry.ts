import type { MathModule, UpcomingModule } from './types';
import { vocabOperationsModule } from '../modules/vocab-operations';
import { prioritesOperatoiresModule } from '../modules/priorites-operatoires';
import { calculReflechiDivisibiliteModule } from '../modules/calcul-reflechi-divisibilite';
import { nombresRelatifsModule } from '../modules/nombres-relatifs';
import { fractionsComparaisonsModule } from '../modules/fractions-comparaisons';
import { puissancesCalculLitteralModule } from '../modules/puissances-calcul-litteral';
import { proportionnalitePourcentagesModule } from '../modules/proportionnalite-pourcentages';
import { premieresFonctionsModule } from '../modules/premieres-fonctions';
import { statistiquesProbabilitesModule } from '../modules/statistiques-probabilites';
import { penseeInformatiqueModule } from '../modules/pensee-informatique';
import { reperageSymetrieCentraleModule } from '../modules/reperage-symetrie-centrale';
import { anglesParallelismeModule } from '../modules/angles-parallelisme';
import { trianglesParallelogrammesModule } from '../modules/triangles-parallelogrammes';
import { solidesVolumesModule } from '../modules/solides-volumes';

export const ACTIVE_MODULES: MathModule[] = [
  vocabOperationsModule,
  prioritesOperatoiresModule,
  calculReflechiDivisibiliteModule,
  nombresRelatifsModule,
  fractionsComparaisonsModule,
  puissancesCalculLitteralModule,
  proportionnalitePourcentagesModule,
  premieresFonctionsModule,
  statistiquesProbabilitesModule,
  penseeInformatiqueModule,
  reperageSymetrieCentraleModule,
  anglesParallelismeModule,
  trianglesParallelogrammesModule,
  solidesVolumesModule,
];

export const UPCOMING_MODULES: UpcomingModule[] = [];

export const MAX_STARS_PER_MODULE = 9;
export const MAX_TOTAL_STARS = ACTIVE_MODULES.length * MAX_STARS_PER_MODULE;

export function getModuleById(id: string): MathModule | undefined {
  return ACTIVE_MODULES.find((m) => m.id === id);
}

export function getModuleSubModeCount(moduleId: string): number {
  const mod = getModuleById(moduleId);
  if (!mod) return 0;
  return mod.modes.filter((m) => m.id !== 'mixed').length;
}
