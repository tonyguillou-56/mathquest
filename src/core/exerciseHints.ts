import { getModuleMemo } from './moduleMemos';
import type { Exercise } from './types';

interface HintRule {
  match: (skillTag: string) => boolean;
  hints: [string, string];
}

const SKILL_HINT_RULES: HintRule[] = [
  // Vocabulaire & opérations
  {
    match: (t) => t.startsWith('vocab-n3-fraction'),
    hints: [
      'Une barre de fraction regroupe automatiquement tout le numérateur et tout le dénominateur.',
      'Le calcul principal est le quotient : commence par identifier l’expression du haut, puis celle du bas.',
    ],
  },
  {
    match: (t) => t.startsWith('vocab-n3-priorite'),
    hints: [
      'Repère l’opération qui se fait EN DERNIER : c’est elle qui donne le nom principal de la phrase.',
      'S’il y a une multiplication ou une division sans parenthèses, elle s’effectue avant l’addition ou la soustraction.',
    ],
  },
  {
    match: (t) => t.startsWith('vocab-'),
    hints: [
      'Somme (+), différence (−), produit (×), quotient (÷) : la dernière opération effectuée nomme tout le calcul.',
      'Si une addition ou une soustraction doit être faite avant × ou ÷, entoure-la de parenthèses.',
    ],
  },

  // Priorités opératoires
  {
    match: (t) => t.includes('programme'),
    hints: [
      'Suis le programme instruction par instruction dans l’ordre où elles sont écrites.',
      'Pour écrire l’expression finale en une ligne, mets entre parenthèses tout calcul fait avant une multiplication ou division.',
    ],
  },
  {
    match: (t) => t.startsWith('priorites-'),
    hints: [
      'Ordre des priorités : d’abord les parenthèses, puis × et ÷, et enfin + et −.',
      'À priorité égale (par ex. − puis + ou ÷ puis ×), calcule toujours de gauche à droite.',
    ],
  },

  // Calcul réfléchi & divisibilité
  {
    match: (t) => t.includes('distrib') || t.includes('calcul-malin'),
    hints: [
      'Observe s’il y a un facteur commun à mettre devant ou un nombre proche de 10, 100 ou 1 000 à décomposer.',
      'Rappel : k × (a + b) = k × a + k × b et k × (a − b) = k × a − k × b.',
    ],
  },
  {
    match: (t) => t.includes('quotient-'),
    hints: [
      'Multiplie le numérateur et le dénominateur par 10, 100 ou 1 000 pour supprimer la virgule au dénominateur.',
      'Multiplier le haut et le bas par le même nombre ne change pas la valeur du quotient.',
    ],
  },
  {
    match: (t) => t.includes('diviseurs'),
    hints: [
      'Regarde le chiffre des unités pour tester 2, 5 et 10.',
      'Additionne tous les chiffres du nombre pour tester s’il est dans la table de 3 ou de 9.',
    ],
  },
  {
    match: (t) => t.includes('euclide'),
    hints: [
      'Cherche le plus grand multiple du diviseur qui reste inférieur ou égal au dividende.',
      'Vérifie que dividende = diviseur × quotient + reste avec un reste strictement inférieur au diviseur.',
    ],
  },
  {
    match: (t) => t.includes('ordre-grandeur') || t.includes('choix-operation'),
    hints: [
      'Arrondis chaque nombre à un entier simple pour estimer mentalement le résultat.',
      'Compare ton estimation rapide aux propositions pour repérer la seule valeur vraisemblable.',
    ],
  },

  // Nombres relatifs
  {
    match: (t) => t.startsWith('relatifs-') && (t.includes('lire') || t.includes('placer')),
    hints: [
      'Compte d’abord combien d’intervalles séparent deux graduations entières pour trouver la valeur d’un pas.',
      'À gauche de 0 les nombres sont négatifs (−), à droite de 0 ils sont positifs (+).',
    ],
  },
  {
    match: (t) => t.startsWith('relatifs-') && (t.includes('comparer') || t.includes('ranger')),
    hints: [
      'Un nombre positif est toujours plus grand qu’un nombre négatif.',
      'Entre deux nombres négatifs, le plus grand est celui qui est le plus proche de 0 (le plus à droite).',
    ],
  },
  {
    match: (t) => t.startsWith('relatifs-'),
    hints: [
      'Pour additionner : mêmes signes → on additionne les distances à zéro ; signes contraires → on soustrait et on garde le signe du plus fort.',
      'Soustraire un nombre relatif revient à ajouter son opposé (deux « − » qui se suivent font « + »).',
    ],
  },

  // Fractions & comparaisons
  {
    match: (t) => t.startsWith('fractions-') && t.includes('simplifier'),
    hints: [
      'Cherche un diviseur commun au numérateur et au dénominateur (teste 2, 3, 5, 10…).',
      'Divise exactement le haut et le bas par ce même nombre jusqu’à ce qu’il n’y ait plus de diviseur commun > 1.',
    ],
  },
  {
    match: (t) => t.startsWith('fractions-') && t.includes('operations'),
    hints: [
      'Il faut le même dénominateur avant d’additionner ou de soustraire deux fractions.',
      'Une fois le dénominateur commun trouvé, garde-le et additionne ou soustrais uniquement les numérateurs.',
    ],
  },
  {
    match: (t) => t.startsWith('fractions-') && (t.includes('comparer') || t.includes('egalite')),
    hints: [
      'Compare d’abord à 1 (numérateur < dénominateur ?) ou mets les fractions au même dénominateur.',
      'Multiplie haut et bas par le même nombre pour obtenir le dénominateur commun.',
    ],
  },
  {
    match: (t) => t.startsWith('fractions-'),
    hints: [
      'Une fraction a/b représente a parts quand l’unité est découpée en b parts égales.',
      'Pour calculer une fraction d’une quantité, divise d’abord par le dénominateur puis multiplie par le numérateur.',
    ],
  },

  // Puissances & calcul littéral
  {
    match: (t) => t.includes('puissance'),
    hints: [
      'Attention : a² = a × a et a³ = a × a × a (ce n’est pas a × 2 ni a × 3 !).',
      'La puissance est prioritaire sur la multiplication, l’addition et la soustraction.',
    ],
  },
  {
    match: (t) => t.startsWith('litteral-'),
    hints: [
      'Dans une expression littérale, le signe × est souvent caché entre un nombre et une lettre (3x = 3 × x).',
      'Remplace la lettre par sa valeur numérique en rétablissant les signes × cachés, puis respecte les priorités.',
    ],
  },

  // Proportionnalité & pourcentages
  {
    match: (t) => t.startsWith('prop-') && t.includes('pct'),
    hints: [
      'Un pourcentage p % signifie la fraction p / 100.',
      'Astuces utiles : 50 % = ÷ 2, 25 % = ÷ 4, 10 % = ÷ 10 ; sinon calcule (p ÷ 100) × quantité.',
    ],
  },
  {
    match: (t) => t.startsWith('prop-'),
    hints: [
      'Cherche le coefficient multiplicateur pour passer de la 1ʳᵉ ligne à la 2ᵉ ligne (ou passe par l’unité).',
      'Vérifie que ce même rapport reste valable pour toutes les colonnes du tableau.',
    ],
  },

  // Premières fonctions
  {
    match: (t) => t.startsWith('fonctions-'),
    hints: [
      'Le nombre de départ x se lit sur l’axe horizontal (ou la 1ʳᵉ ligne du tableau), et son image sur l’axe vertical.',
      'Pour calculer f(x) à partir d’une formule, remplace x par la valeur donnée et respecte les priorités.',
    ],
  },

  // Statistiques & probabilités
  {
    match: (t) => t.startsWith('stats-'),
    hints: [
      'Relis bien les valeurs (et leurs effectifs s’il y a un tableau) avant de calculer.',
      'Moyenne = somme de toutes les valeurs ÷ effectif total ; Médiane = valeur du milieu après classement croissant.',
    ],
  },
  {
    match: (t) => t.startsWith('probas-'),
    hints: [
      'Compte d’abord le nombre TOTAL d’issues possibles dans l’expérience.',
      'Probabilité = (nombre d’issues favorables) ÷ (nombre total d’issues), comprise entre 0 et 1.',
    ],
  },

  // Pensée informatique
  {
    match: (t) => t.startsWith('algo-'),
    hints: [
      'Note la valeur de chaque variable étape par étape de haut en bas.',
      'Dans une boucle « Répéter k fois », applique tout le contenu du bloc à la suite k fois ; une condition n’exécute qu’une seule branche.',
    ],
  },

  // Repérage & symétrie centrale
  {
    match: (t) => t.startsWith('reperage-'),
    hints: [
      'Dans (x ; y), le premier nombre est l’abscisse (horizontal) et le second est l’ordonnée (vertical).',
      'Pars toujours de l’origine O(0 ; 0) : d’abord droite/gauche, puis haut/bas.',
    ],
  },
  {
    match: (t) => t.startsWith('symetrie-'),
    hints: [
      'A’ est le symétrique de A par rapport à O signifie que O est le milieu du segment [AA’].',
      'Le déplacement de O à A’ est exactement le même que celui de A à O ; la symétrie conserve longueurs, angles et parallélisme.',
    ],
  },

  // Angles & parallélisme
  {
    match: (t) => t.startsWith('angles-'),
    hints: [
      'Repère si les angles sont complémentaires (90°), supplémentaires/alignés (180°) ou opposés par le sommet (égaux).',
      'Avec deux droites parallèles et une sécante, les angles alternes-internes ou correspondants ont la même mesure (et réciproquement).',
    ],
  },

  // Triangles, parallélogrammes & aires
  {
    match: (t) => t.startsWith('triangle-') || t.startsWith('quad-') || t.startsWith('parallelogramme-'),
    hints: [
      'Dans tout triangle, la somme des 3 angles vaut 180° et le plus grand côté doit être < à la somme des deux autres.',
      'Dans un parallélogramme, côtés et angles opposés sont égaux, et les diagonales se coupent en leur milieu.',
    ],
  },
  {
    match: (t) => t.startsWith('aire-') || t.startsWith('aires-'),
    hints: [
      'Repère la base et la hauteur qui lui est perpendiculaire (sans oublier les conversions : 1 m² = 100 dm² = 10 000 cm²).',
      'Aire du triangle = (base × hauteur) ÷ 2 ; aire du parallélogramme = base × hauteur.',
    ],
  },

  // Solides & volumes
  {
    match: (t) => t.startsWith('solides-') || t.startsWith('volume') || t.startsWith('volumes-'),
    hints: [
      'Identifie d’abord la forme de la base (carré, rectangle, triangle ou disque de rayon r = diamètre ÷ 2).',
      'Pour un prisme droit ou un cylindre : Volume = Aire de la base × hauteur ; pour les unités : 1 dm³ = 1 L et 1 m³ = 1 000 L.',
    ],
  },
];

function pushUnique(target: string[], candidate: string | undefined): void {
  if (!candidate) return;
  const cleaned = candidate.trim();
  if (!cleaned) return;
  if (!target.includes(cleaned)) {
    target.push(cleaned);
  }
}

function extractPayloadHint(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const candidate = (payload as { hint?: unknown }).hint;
  return typeof candidate === 'string' && candidate.trim().length > 0
    ? candidate.trim()
    : undefined;
}

/**
 * Retourne 1 à 2 indices progressifs et non vides pour guider l'élève avant validation,
 * sans jamais révéler la réponse finale.
 */
export function getProgressiveHints(exercise: Exercise): string[] {
  const hints: string[] = [];

  if (Array.isArray(exercise.hints)) {
    for (const h of exercise.hints) {
      pushUnique(hints, h);
      if (hints.length >= 2) return hints;
    }
  }

  const payloadHint = extractPayloadHint(exercise.payload);
  const cascadeHint = exercise.inputConfig?.cascadeSteps?.[0]?.ruleHint;
  const rule = SKILL_HINT_RULES.find((r) => r.match(exercise.skillTag));

  if (rule) {
    // Garde une progression douce : d'abord la piste générale (ou cascade), puis l'indice précis du cas
    pushUnique(hints, cascadeHint ?? rule.hints[0]);
    pushUnique(hints, payloadHint ?? rule.hints[1]);
    if (hints.length < 2) {
      pushUnique(hints, rule.hints[1]);
    }
    if (hints.length < 2) {
      pushUnique(hints, rule.hints[0]);
    }
  } else {
    pushUnique(hints, cascadeHint);
    pushUnique(hints, payloadHint);
  }

  if (hints.length < 2) {
    const memo = getModuleMemo(exercise.moduleId);
    if (memo) {
      for (const card of memo.cards) {
        pushUnique(hints, card.tip ?? card.explanation);
        if (hints.length >= 2) break;
      }
    }
  }

  if (hints.length === 0) {
    pushUnique(hints, 'Relis attentivement chaque donnée de l’énoncé avant de valider.');
  }

  return hints.slice(0, 2);
}
