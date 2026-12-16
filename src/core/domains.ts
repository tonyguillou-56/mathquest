import type { CurriculumDomainId } from './types';

export interface CurriculumDomainMeta {
  id: CurriculumDomainId;
  label: string;
  shortLabel: string;
  description: string;
}

export const CURRICULUM_DOMAINS: CurriculumDomainMeta[] = [
  {
    id: 'nombres-calculs',
    label: 'Nombres et calculs',
    shortLabel: 'Nombres & calculs',
    description: 'Opérations, relatifs, fractions, puissances et calcul littéral.',
  },
  {
    id: 'proportionnalite-fonctions',
    label: 'Proportionnalité & fonctions',
    shortLabel: 'Proportionnalité',
    description: 'Tableaux, pourcentages, vitesses, échelles et « en fonction de ».',
  },
  {
    id: 'donnees-probas',
    label: 'Données & probabilités',
    shortLabel: 'Données & probas',
    description: 'Tableaux, diagrammes, moyennes et notions de hasard.',
  },
  {
    id: 'espace-geometrie',
    label: 'Espace et géométrie',
    shortLabel: 'Géométrie',
    description: 'Repérage, symétrie centrale, angles, triangles, parallélogrammes et volumes.',
  },
  {
    id: 'pensee-informatique',
    label: 'La pensée informatique',
    shortLabel: 'Algorithmique',
    description: 'Séquences d’instructions, formules en blocs et boucles Répéter.',
  },
];
