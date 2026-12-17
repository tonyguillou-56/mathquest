import type { ModuleMemo } from './types';

export const MODULE_MEMOS: Record<string, ModuleMemo> = {
  'vocab-operations': {
    moduleId: 'vocab-operations',
    title: 'Mémo Éclair — Vocabulaire & Natures de calcul',
    subtitle: 'Traduire entre français et écriture mathématique sans se tromper de priorité.',
    cards: [
      {
        title: 'Les 4 mots des opérations',
        badge: 'Vocabulaire',
        explanation:
          'Le nom du calcul dépend de la DERNIÈRE opération effectuée (l’opération principale).',
        formulaLatex:
          'a + b : \\text{somme} \\quad|\\quad a - b : \\text{différence} \\quad|\\quad a \\times b : \\text{produit} \\quad|\\quad \\frac{a}{b} : \\text{quotient}',
        tip: 'Les nombres d’une somme ou d’une différence sont des termes ; ceux d’un produit sont des facteurs.',
      },
      {
        title: 'L’ordre compte pour − et ÷',
        badge: 'Piège',
        explanation:
          '« La différence de A et de B » s’écrit A − B. « Le quotient de A par B » s’écrit A ÷ B.',
        exampleLatex: '\\text{« Le quotient de 18 par 3 »} \\longrightarrow 18 \\div 3 = \\frac{18}{3}',
        tip: 'Pour + et ×, l’ordre ne change pas le résultat ; pour − et ÷, si !',
      },
      {
        title: 'Quand faut-il des parenthèses ?',
        badge: 'Règle clé',
        explanation:
          'Si une somme ou une différence doit être faite AVANT × ou ÷, on l’entoure de parenthèses.',
        exampleLatex:
          '\\text{« Le produit de 5 par la somme de 3 et de 4 »} \\longrightarrow 5 \\times (3 + 4)',
      },
      {
        title: 'Barre de fraction = parenthèses',
        badge: 'Astuce',
        explanation:
          'Une grande barre de fraction regroupe automatiquement le numérateur et le dénominateur.',
        formulaLatex: '\\frac{18 + 6}{8 - 2} = (18 + 6) \\div (8 - 2)',
        tip: 'C’est un quotient, même s’il y a un « + » en haut et un « − » en bas !',
      },
    ],
  },

  'priorites-operatoires': {
    moduleId: 'priorites-operatoires',
    title: 'Mémo Éclair — Priorités opératoires',
    subtitle: 'Calculer une expression en cascade dans le bon ordre.',
    cards: [
      {
        title: 'L’ordre des priorités',
        badge: 'Règle clé',
        explanation:
          '1. D’abord les parenthèses (les plus intérieures en premier). 2. Ensuite × et ÷. 3. Enfin + et −.',
        exampleLatex: '15 + 4 \\times (7 - 2) = 15 + 4 \\times 5 = 15 + 20 = 35',
      },
      {
        title: 'À priorité égale : gauche → droite',
        badge: 'Piège',
        explanation:
          'Quand il ne reste que des + et − (ou que des × et ÷), on calcule toujours de gauche à droite.',
        exampleLatex: '18 - 7 + 3 = 11 + 3 = 14 \\quad (\\text{et surtout pas } 18 - 10 !)',
        tip: 'Pour 24 ÷ 4 × 2, on fait d’abord 24 ÷ 4 = 6, puis 6 × 2 = 12.',
      },
      {
        title: 'Quotients écrits en fraction',
        badge: 'Astuce',
        explanation:
          'Calcule séparément le haut (numérateur) et le bas (dénominateur) avant de diviser.',
        formulaLatex: '\\frac{12 + 8}{2 \\times 5} = \\frac{20}{10} = 2',
      },
      {
        title: 'Programme de calcul en expression',
        badge: 'Méthode',
        explanation:
          'À chaque étape, si on multiplie ou divise tout le résultat précédent, on met ce résultat entre parenthèses.',
        exampleText: '« Choisir 5, ajouter 4, multiplier par 3 » → (5 + 4) × 3 = 27.',
      },
    ],
  },

  'calcul-reflechi-divisibilite': {
    moduleId: 'calcul-reflechi-divisibilite',
    title: 'Mémo Éclair — Calcul réfléchi & Divisibilité',
    subtitle: 'Astuces de calcul mental, distributivité et critères de divisibilité.',
    cards: [
      {
        title: 'Distributivité simple (calcul malin)',
        badge: 'Formule',
        explanation:
          'Décomposer un nombre proche de 10, 100 ou factoriser un facteur commun simplifie énormément le calcul.',
        formulaLatex:
          'k \\times (a + b) = k \\times a + k \\times b \\qquad k \\times (a - b) = k \\times a - k \\times b',
        exampleLatex: '17 \\times 102 = 17 \\times (100 + 2) = 1\\,700 + 34 = 1\\,734',
      },
      {
        title: 'Diviser par un décimal',
        badge: 'Méthode',
        explanation:
          'Multiplie le numérateur et le dénominateur par 10, 100… pour rendre le diviseur entier.',
        formulaLatex: '\\frac{4{,}5}{0{,}15} = \\frac{4{,}5 \\times 100}{0{,}15 \\times 100} = \\frac{450}{15} = 30',
      },
      {
        title: 'Critères de divisibilité (2, 3, 5, 9, 10)',
        badge: 'Règle clé',
        explanation:
          '• Par 2 : finit par 0, 2, 4, 6 ou 8. • Par 5 : finit par 0 ou 5. • Par 10 : finit par 0.',
        tip: 'Pour 3 et 9, additionne les chiffres ! Si la somme est dans la table de 3 (ou de 9), le nombre est divisible par 3 (ou 9).',
      },
      {
        title: 'Ordre de grandeur & Division euclidienne',
        badge: 'Astuce',
        explanation:
          'Arrondis les facteurs pour vérifier la vraisemblance. En division euclidienne : dividende = diviseur × quotient + reste.',
        formulaLatex: 'a = b \\times q + r \\quad \\text{avec } 0 \\le r < b',
      },
    ],
  },

  'nombres-relatifs': {
    moduleId: 'nombres-relatifs',
    title: 'Mémo Éclair — Nombres relatifs',
    subtitle: 'Se repérer avec les nombres positifs et négatifs et calculer avec eux.',
    cards: [
      {
        title: 'Distance à zéro & Opposé',
        badge: 'Vocabulaire',
        explanation:
          'Un nombre relatif a un signe (+ ou −) et une distance à zéro. Deux nombres opposés ont la même distance à zéro mais des signes contraires.',
        exampleLatex: '\\text{L’opposé de } -4{,}5 \\text{ est } +4{,}5 \\text{ ; } (-4{,}5) + (+4{,}5) = 0',
      },
      {
        title: 'Comparer deux nombres relatifs',
        badge: 'Piège',
        explanation:
          'Sur une droite graduée horizontale, le plus grand est toujours celui qui est le plus à droite.',
        exampleLatex: '-3 > -8 \\quad \\text{(car } -3 \\text{ est moins froid que } -8\\text{)}',
        tip: 'Un nombre positif est toujours plus grand qu’un nombre négatif.',
      },
      {
        title: 'Additionner deux relatifs',
        badge: 'Règle clé',
        explanation:
          '• Mêmes signes : on garde le signe et on additionne les distances à zéro. • Signes contraires : on garde le signe du plus « fort » et on soustrait les distances à zéro.',
        exampleLatex: '(-7) + (-3) = -10 \\qquad (-9) + (+4) = -5',
      },
      {
        title: 'Soustraire = Ajouter l’opposé',
        badge: 'Formule',
        explanation:
          'Soustraire un nombre relatif revient à ajouter son opposé. Deux signes « − » qui se suivent deviennent « + ».',
        formulaLatex: 'a - b = a + (-b) \\qquad 6 - (-4) = 6 + 4 = 10',
      },
    ],
  },

  'fractions-comparaisons': {
    moduleId: 'fractions-comparaisons',
    title: 'Mémo Éclair — Fractions & Proportions',
    subtitle: 'Simplifier, comparer et additionner des écritures fractionnaires.',
    cards: [
      {
        title: 'Fractions égales & Simplification',
        badge: 'Formule',
        explanation:
          'On ne change pas la valeur d’une fraction en multipliant ou en divisant le haut et le bas par un même nombre non nul.',
        formulaLatex: '\\frac{a}{b} = \\frac{a \\times k}{b \\times k} = \\frac{a \\div k}{b \\div k}',
        exampleLatex: '\\frac{18}{24} = \\frac{18 \\div 6}{24 \\div 6} = \\frac{3}{4}',
      },
      {
        title: 'Comparer des fractions',
        badge: 'Méthode',
        explanation:
          'Mets les fractions au même dénominateur (ou compare à 1 : si numérateur < dénominateur, la fraction est < 1).',
        exampleLatex: '\\frac{3}{4} = \\frac{9}{12} > \\frac{7}{12}',
      },
      {
        title: 'Additionner ou soustraire',
        badge: 'Piège',
        explanation:
          'Il faut OBLIGATOIREMENT le même dénominateur. On garde ce dénominateur commun et on additionne/soustrait uniquement les numérateurs.',
        formulaLatex: '\\frac{a}{d} + \\frac{b}{d} = \\frac{a + b}{d}',
        tip: 'Ne jamais additionner les dénominateurs entre eux !',
      },
      {
        title: 'Prendre une fraction d’une quantité',
        badge: 'Astuce',
        explanation:
          'Pour calculer a/b d’un nombre N, on multiplie N par a puis on divise par b (ou on divise d’abord N par b).',
        exampleLatex: '\\frac{3}{4} \\text{ de } 20 = (20 \\div 4) \\times 3 = 5 \\times 3 = 15',
      },
    ],
  },

  'puissances-calcul-litteral': {
    moduleId: 'puissances-calcul-litteral',
    title: 'Mémo Éclair — Puissances & Calcul littéral',
    subtitle: 'Écrire des expressions avec une lettre, substituer et tester une égalité.',
    cards: [
      {
        title: 'Carré et cube',
        badge: 'Piège',
        explanation:
          'a² signifie a × a (a multiplié par lui-même), et a³ signifie a × a × a. Attention : ce n’est pas × 2 ou × 3 !',
        formulaLatex: '5^2 = 5 \\times 5 = 25 \\qquad 2^3 = 2 \\times 2 \\times 2 = 8',
      },
      {
        title: 'Simplifier l’écriture littérale',
        badge: 'Convention',
        explanation:
          'On peut supprimer le signe × devant une lettre ou une parenthèse, et placer le nombre avant la lettre.',
        exampleLatex: '3 \\times x + 4 = 3x + 4 \\qquad 1 \\times x = x \\qquad x \\times x = x^2',
      },
      {
        title: 'Substituer (remplacer la lettre)',
        badge: 'Méthode',
        explanation:
          'Remplace chaque lettre par sa valeur en n’oubliant pas de remettre les signes × cachés.',
        exampleLatex: '\\text{Pour } x = 4 : \\quad 3x + 2 = 3 \\times 4 + 2 = 14',
      },
      {
        title: 'Tester une égalité',
        badge: 'Règle clé',
        explanation:
          'Calcule séparément le membre de gauche puis le membre de droite avec le nombre proposé : si tu obtiens le même résultat, l’égalité est vraie.',
        tip: 'Toujours calculer les deux côtés séparément sans supposer dès le départ qu’ils sont égaux.',
      },
    ],
  },

  'proportionnalite-pourcentages': {
    moduleId: 'proportionnalite-pourcentages',
    title: 'Mémo Éclair — Proportionnalité & Pourcentages',
    subtitle: 'Reconnaître une situation proportionnelle, calculer une 4ᵉ valeur ou un pourcentage.',
    cards: [
      {
        title: 'Reconnaître la proportionnalité',
        badge: 'Règle clé',
        explanation:
          'Deux grandeurs sont proportionnelles si l’on passe de l’une à l’autre en multipliant toujours par un même nombre : le coefficient de proportionnalité.',
        tip: 'Vérifie TOUTES les colonnes d’un tableau : une seule colonne différente suffit pour que ce ne soit pas proportionnel.',
      },
      {
        title: 'Passage à l’unité & Produit en croix',
        badge: 'Méthode',
        explanation:
          'Divise d’abord pour trouver la valeur pour 1 unité, puis multiplie. Tu peux aussi utiliser l’addition/multiplication de colonnes.',
        exampleText: 'Si 4 cahiers coûtent 6 €, 1 cahier coûte 1,50 €, donc 6 cahiers coûtent 9 €.',
      },
      {
        title: 'Appliquer un pourcentage',
        badge: 'Formule',
        explanation:
          'Prendre p % d’une quantité Q revient à la multiplier par p/100 (astuces rapides : 50 % = ÷ 2, 25 % = ÷ 4, 10 % = ÷ 10).',
        formulaLatex: 'p\\,\\% \\text{ de } Q = \\frac{p}{100} \\times Q',
      },
      {
        title: 'Calculer un pourcentage & Échelle',
        badge: 'Formule',
        explanation:
          'Pour trouver la part en %, forme le quotient (partie / total) puis ramène sur 100. Pour une échelle 1 : e, multiplie la mesure sur le plan par e (même unité !).',
        formulaLatex: '\\text{Pourcentage} = \\frac{\\text{effectif}}{\\text{total}} \\times 100',
      },
    ],
  },

  'premieres-fonctions': {
    moduleId: 'premieres-fonctions',
    title: 'Mémo Éclair — Premières fonctions',
    subtitle: 'Relier tableau de valeurs, formule de calcul et graphique.',
    cards: [
      {
        title: 'Antécédent et Image',
        badge: 'Vocabulaire',
        explanation:
          'Une fonction associe à un nombre de départ x (l’antécédent) un unique résultat f(x) (l’image).',
        exampleLatex: '\\text{Si } f(x) = 2x + 3, \\text{ l’image de } 5 \\text{ est } f(5) = 2 \\times 5 + 3 = 13',
      },
      {
        title: 'Lire un graphique',
        badge: 'Méthode',
        explanation:
          'L’axe horizontal (abscisses) donne x ; l’axe vertical (ordonnées) donne la valeur de sortie f(x).',
        tip: 'Pour lire f(3), pars de 3 sur l’axe horizontal, monte jusqu’à la courbe, puis lis sur l’axe vertical.',
      },
      {
        title: 'Lire un tableau de valeurs',
        badge: 'Astuce',
        explanation:
          'La 1ʳᵉ ligne contient les nombres d’entrée (x) et la 2ᵉ ligne les résultats correspondants.',
        exampleText: 'Dans une colonne (x = 4 ; sortie = 11), 4 a pour image 11.',
      },
      {
        title: 'Placer un point (x ; y)',
        badge: 'Règle clé',
        explanation:
          'Le point de la courbe d’abscisse x a pour coordonnées (x ; f(x)) : toujours horizontal d’abord, vertical ensuite.',
      },
    ],
  },

  'statistiques-probabilites': {
    moduleId: 'statistiques-probabilites',
    title: 'Mémo Éclair — Statistiques & Probabilités',
    subtitle: 'Résumer une série de données et mesurer les chances d’un événement.',
    cards: [
      {
        title: 'Moyenne d’une série',
        badge: 'Formule',
        explanation:
          'On additionne toutes les valeurs puis on divise par l’effectif total (le nombre de valeurs).',
        formulaLatex: '\\text{Moyenne} = \\frac{\\text{somme des valeurs}}{\\text{effectif total}}',
        tip: 'Si des valeurs ont des effectifs (tableau), pense à multiplier chaque valeur par son effectif !',
      },
      {
        title: 'Fréquence',
        badge: 'Formule',
        explanation:
          'La fréquence d’une valeur est le quotient de son effectif par l’effectif total (entre 0 et 1, ou en %).',
        formulaLatex: '\\text{Fréquence} = \\frac{\\text{effectif de la valeur}}{\\text{effectif total}}',
      },
      {
        title: 'Étendue & Médiane',
        badge: 'Vocabulaire',
        explanation:
          'L’étendue est l’écart (max − min). La médiane est la valeur du milieu quand la série est rangée dans l’ordre croissant.',
        exampleText: 'Pour [4 ; 7 ; 9 ; 12 ; 15], l’étendue est 15 − 4 = 11 et la médiane est 9.',
      },
      {
        title: 'Probabilité (équiprobabilité)',
        badge: 'Règle clé',
        explanation:
          'Une probabilité est toujours comprise entre 0 (impossible) et 1 (certain). Si toutes les issues ont la même chance :',
        formulaLatex: 'P(A) = \\frac{\\text{nombre d’issues favorables}}{\\text{nombre total d’issues}}',
      },
    ],
  },

  'pensee-informatique': {
    moduleId: 'pensee-informatique',
    title: 'Mémo Éclair — Pensée informatique',
    subtitle: 'Suivre pas à pas des variables, conditions et boucles type Scratch.',
    cards: [
      {
        title: 'Variable : une boîte qui mémorise',
        badge: 'Concept',
        explanation:
          '« Mettre N à 10 » remplace l’ancienne valeur par 10. « Ajouter 3 à N » prend la valeur actuelle et lui ajoute 3.',
        tip: 'Note la valeur de chaque variable ligne par ligne : une affectation écrase la précédente.',
      },
      {
        title: 'Condition Si … Alors … Sinon',
        badge: 'Logique',
        explanation:
          'Si le test est VRAI, on exécute le bloc « Alors » et on saute « Sinon ». S’il est FAUX, on exécute uniquement le bloc « Sinon ».',
      },
      {
        title: 'Boucle « Répéter k fois »',
        badge: 'Boucle',
        explanation:
          'Les instructions à l’intérieur du bloc s’exécutent k fois de suite dans l’ordre.',
        exampleText: 'Mettre S à 0, puis répéter 4 fois « ajouter 3 à S » → S vaut 12.',
      },
      {
        title: 'Ordre des instructions (Séquence)',
        badge: 'Piège',
        explanation:
          'L’ordinateur exécute les blocs strictement de haut en bas : inverser deux lignes change souvent le résultat !',
      },
    ],
  },

  'reperage-symetrie-centrale': {
    moduleId: 'reperage-symetrie-centrale',
    title: 'Mémo Éclair — Repérage & Symétrie centrale',
    subtitle: 'Lire/placer des coordonnées (x ; y) et construire un symétrique par demi-tour.',
    cards: [
      {
        title: 'Coordonnées (abscisse ; ordonnée)',
        badge: 'Règle clé',
        explanation:
          'Dans (x ; y), le 1ᵉʳ nombre x se lit sur l’axe horizontal (abscisse) et le 2ᵉ nombre y sur l’axe vertical (ordonnée).',
        tip: 'Moyen mnémotechnique : Abscisse puis Ordonnée → ordre alphabétique (x avant y) !',
      },
      {
        title: 'Symétrie centrale = Demi-tour (180°)',
        badge: 'Définition',
        explanation:
          'A’ est le symétrique de A par rapport à O signifie que O est le MILIEU du segment [AA’].',
        diagram: {
          kind: 'geometry-svg',
          width: 220,
          height: 92,
          ariaLabel: 'Schéma de symétrie centrale : O est le milieu du segment AA’',
          primitives: [
            { kind: 'line', x1: 28, y1: 64, x2: 192, y2: 28, stroke: 'indigo', strokeWidth: 2, dashed: true },
            { kind: 'line', x1: 68, y1: 49, x2: 74, y2: 59, stroke: 'emerald', strokeWidth: 2 },
            { kind: 'line', x1: 146, y1: 33, x2: 152, y2: 43, stroke: 'emerald', strokeWidth: 2 },
            { kind: 'dot', cx: 28, cy: 64, r: 4, color: 'indigo' },
            { kind: 'dot', cx: 110, cy: 46, r: 4, color: 'rose' },
            { kind: 'dot', cx: 192, cy: 28, r: 4, color: 'indigo' },
            { kind: 'text', x: 22, y: 82, text: 'A', color: 'indigo', size: 13, bold: true },
            { kind: 'text', x: 105, y: 34, text: 'O (milieu)', color: 'rose', size: 12, bold: true, anchor: 'middle' },
            { kind: 'text', x: 196, y: 46, text: "A'", color: 'indigo', size: 13, bold: true },
          ],
        },
      },
      {
        title: 'Calculer avec les coordonnées',
        badge: 'Formule',
        explanation:
          'Pour passer de A à O puis de O à A’, on reproduit le même déplacement. O est la moyenne de A et A’.',
        formulaLatex: 'x_O = \\frac{x_A + x_{A’}}{2} \\qquad y_O = \\frac{y_A + y_{A’}}{2}',
      },
      {
        title: 'Ce que la symétrie conserve',
        badge: 'Propriété',
        explanation:
          'La symétrie centrale conserve les longueurs, les mesures d’angles, les aires et l’alignement. L’image d’une droite est une droite parallèle !',
      },
    ],
  },

  'angles-parallelisme': {
    moduleId: 'angles-parallelisme',
    title: 'Mémo Éclair — Angles & Parallélisme',
    subtitle: 'Reconnaître les paires d’angles et prouver que deux droites sont parallèles.',
    cards: [
      {
        title: 'Angles particuliers & Sommes',
        badge: 'Vocabulaire',
        explanation:
          '• Complémentaires : somme = 90° (angle droit). • Supplémentaires : somme = 180° (angle plat). • Opposés par le sommet : toujours égaux !',
      },
      {
        title: 'Alternes-internes & Correspondants',
        badge: 'Schéma',
        explanation:
          'Avec deux droites coupées par une sécante : les angles alternes-internes sont de part et d’autre de la sécante, entre les deux droites.',
        diagram: {
          kind: 'geometry-svg',
          width: 220,
          height: 112,
          ariaLabel: 'Deux droites parallèles coupées par une sécante formant deux angles alternes-internes égaux',
          primitives: [
            { kind: 'line', x1: 20, y1: 30, x2: 200, y2: 30, stroke: 'slate', strokeWidth: 2 },
            { kind: 'line', x1: 20, y1: 84, x2: 200, y2: 84, stroke: 'slate', strokeWidth: 2 },
            { kind: 'line', x1: 72, y1: 8, x2: 148, y2: 104, stroke: 'indigo', strokeWidth: 2 },
            { kind: 'arc', d: 'M 74 30 A 18 18 0 0 0 101 44', fill: 'amber-soft', stroke: 'amber', strokeWidth: 2 },
            { kind: 'arc', d: 'M 146 84 A 18 18 0 0 0 119 70', fill: 'amber-soft', stroke: 'amber', strokeWidth: 2 },
            { kind: 'text', x: 74, y: 52, text: 'α', color: 'amber', size: 13, bold: true },
            { kind: 'text', x: 138, y: 74, text: 'α', color: 'amber', size: 13, bold: true },
            { kind: 'text', x: 185, y: 24, text: '(d₁)', color: 'slate', size: 11 },
            { kind: 'text', x: 185, y: 78, text: '(d₂)', color: 'slate', size: 11 },
          ],
        },
      },
      {
        title: 'Si les droites sont parallèles…',
        badge: 'Propriété',
        explanation:
          'Alors deux angles alternes-internes ont la MÊME mesure, et deux angles correspondants ont la MÊME mesure.',
      },
      {
        title: 'Prouver que deux droites sont parallèles',
        badge: 'Réciproque',
        explanation:
          'Si deux angles alternes-internes (ou correspondants) ont la même mesure, alors les deux droites sont parallèles ! Sinon, elles sont sécantes.',
      },
    ],
  },

  'triangles-parallelogrammes': {
    moduleId: 'triangles-parallelogrammes',
    title: 'Mémo Éclair — Triangles, Parallélogrammes & Aires',
    subtitle: 'Inégalité triangulaire, somme des angles, parallélogrammes et calculs d’aires.',
    cards: [
      {
        title: 'Angles & Inégalité dans un triangle',
        badge: 'Règle clé',
        explanation:
          'La somme des 3 angles d’un triangle vaut toujours 180°. Un triangle existe si le plus grand côté est strictement inférieur à la somme des deux autres.',
        formulaLatex: '\\widehat{A} + \\widehat{B} + \\widehat{C} = 180^\\circ',
      },
      {
        title: 'Parallélogramme : propriétés clés',
        badge: 'Propriété',
        explanation:
          'Ses côtés opposés sont parallèles et égaux ; ses diagonales se coupent en leur milieu ; ses angles opposés sont égaux et deux angles consécutifs font 180°.',
        tip: 'Diagonales perpendiculaires → losange. Diagonales égales → rectangle. Les deux à la fois → carré !',
      },
      {
        title: 'Aire du triangle & du parallélogramme',
        badge: 'Formule',
        explanation:
          'La hauteur est toujours PERPENDICULAIRE à la base choisie ! Pour le triangle, on divise par 2.',
        diagram: {
          kind: 'geometry-svg',
          width: 220,
          height: 98,
          ariaLabel: 'Triangle avec base b et hauteur h perpendiculaire',
          primitives: [
            { kind: 'polygon', points: '30,80 186,80 124,18', fill: 'indigo-soft', stroke: 'indigo', strokeWidth: 2 },
            { kind: 'line', x1: 124, y1: 18, x2: 124, y2: 80, stroke: 'rose', strokeWidth: 2, dashed: true },
            { kind: 'rect', x: 124, y: 70, width: 10, height: 10, fill: 'none', stroke: 'rose', strokeWidth: 1.5 },
            { kind: 'text', x: 108, y: 94, text: 'base b', color: 'indigo', size: 12, bold: true, anchor: 'middle' },
            { kind: 'text', x: 132, y: 50, text: 'h', color: 'rose', size: 13, bold: true },
          ],
        },
        formulaLatex:
          '\\mathcal{A}_{\\text{triangle}} = \\frac{b \\times h}{2} \\qquad \\mathcal{A}_{\\text{parallél.}} = b \\times h',
      },
      {
        title: 'Conversions d’aires (× 100 !)',
        badge: 'Piège',
        explanation:
          'Pour les aires, il y a 2 chiffres par colonne : chaque changement d’unité multiplie ou divise par 100.',
        formulaLatex: '1\\text{ m}^2 = 100\\text{ dm}^2 = 10\\,000\\text{ cm}^2',
      },
    ],
  },

  'solides-volumes': {
    moduleId: 'solides-volumes',
    title: 'Mémo Éclair — Disque, Solides & Volumes',
    subtitle: 'Aire du disque, patrons et volumes de prismes et cylindres.',
    cards: [
      {
        title: 'Aire du disque : rayon r, pas diamètre !',
        badge: 'Piège',
        explanation:
          'Si l’énoncé donne le diamètre d, commence toujours par calculer le rayon r = d ÷ 2.',
        diagram: {
          kind: 'geometry-svg',
          width: 220,
          height: 92,
          ariaLabel: 'Disque montrant le centre O et le rayon r',
          primitives: [
            { kind: 'circle', cx: 110, cy: 46, r: 34, fill: 'emerald-soft', stroke: 'emerald', strokeWidth: 2 },
            { kind: 'line', x1: 110, y1: 46, x2: 144, y2: 46, stroke: 'rose', strokeWidth: 2 },
            { kind: 'dot', cx: 110, cy: 46, r: 3.5, color: 'slate' },
            { kind: 'text', x: 127, y: 40, text: 'r', color: 'rose', size: 13, bold: true, anchor: 'middle' },
          ],
        },
        formulaLatex: '\\mathcal{A}_{\\text{disque}} = \\pi \\times r \\times r = \\pi r^2',
      },
      {
        title: 'Volumes : Prisme droit & Cylindre',
        badge: 'Formule',
        explanation:
          'Pour tous les solides droits (pavé, prisme à base triangulaire, cylindre), on multiplie l’aire de la base par la hauteur.',
        formulaLatex:
          '\\mathcal{V} = \\mathcal{A}_{\\text{base}} \\times h \\qquad \\mathcal{V}_{\\text{cylindre}} = \\pi \\times r^2 \\times h',
      },
      {
        title: 'Patrons : visualiser le pliage',
        badge: 'Astuce',
        explanation:
          '• Prisme triangulaire : 2 bases triangles identiques de part et d’autre de 3 rectangles. • Cylindre : 2 disques placés de part et d’autre du rectangle.',
      },
      {
        title: 'Volumes & Contenances (× 1 000 !)',
        badge: 'Règle clé',
        explanation:
          'Pour les volumes, chaque unité vaut 1 000 fois la suivante (3 chiffres par colonne).',
        formulaLatex: '1\\text{ dm}^3 = 1\\text{ L} \\qquad 1\\text{ m}^3 = 1\\,000\\text{ L} \\qquad 1\\text{ cm}^3 = 1\\text{ mL}',
      },
    ],
  },
};

export function getModuleMemo(moduleId: string): ModuleMemo | undefined {
  return MODULE_MEMOS[moduleId];
}
