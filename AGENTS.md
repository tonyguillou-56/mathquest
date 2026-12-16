# AGENTS.md — Architecture & Règles de Développement (MathQuest 5ème)

## 1. Vision & Objectif
Application web éducative (PWA / empaquetable en APK via Capacitor) destinée à une élève de 5ème (**MathQuest 5ème**, prénom personnalisable dans les réglages, défaut `"Jodie"`).
- **Approche pédagogique :** Apprentissage par la pratique active, feedback immédiat, renforcement positif ("shoot de dopamine" visuel/sonore subtil lors des séries réussies) sans infantiliser l'interface.
- **Évolutivité :** L'application est conçue comme un moteur modulaire capable d'accueillir de nouveaux chapitres du programme de collège (priorités opératoires, fractions, nombres relatifs, géométrie, calcul littéral).

## 2. Stack Technique Imposée
- **Framework :** React 18+ (TypeScript strict) + Vite.
- **Styling :** Tailwind CSS v4 + Lucide React (icônes) + Canvas Confetti (micro-célébrations).
- **Math Rendering :** KaTeX (pour l'affichage propre des fractions et expressions mathématiques).
- **Tests :** Vitest (tests unitaires obligatoires pour chaque module et les utilitaires `core`).
- **Persistance :** `localStorage` via un store structuré (profil, préférences, scores, streaks, maîtrise par niveau en fenêtre glissante) + export Markdown enrichi compatible Obsidian.
- **Mobile / Tablette :** Configuration PWA complète (`manifest.webmanifest`, Service Worker offline-first incluant les polices KaTeX) pensée pour un usage tactile en mode paysage ou portrait sur tablette Android.

## 3. Architecture Modulaire (Règle d'or pour l'évolutivité)
Tout nouveau thème mathématique doit être implémenté sous forme de **Module isolé** dans `src/modules/<id>/` avec la règle stricte **`module.id === nom-du-dossier`** (ex: `src/modules/vocab-operations/` → `id: 'vocab-operations'`).

Chaque module doit implémenter l'interface `MathModule` définie dans `src/core/types.ts` :
- `id`: identifiant unique égal au nom du dossier
- `title`: titre affiché (ex: `"Vocabulaire & Natures de calcul"`)
- `shortDescription`: description concise pour l'accueil
- `level`: niveau scolaire (ex: `"5ème"`)
- `modes`: liste des modes pédagogiques disponibles (`ModuleModeOption[]`)
- `defaultMode`: mode par défaut
- `generateExercise(difficulty: 1 | 2 | 3, options?: { mode?: string }): Exercise`
  - Retourne un `Exercise` déclaratif (`prompt`, `inputKind: 'math-editor' | 'word-bricks' | 'choice-cards' | 'multi-select' | 'cascade-steps' | 'number-line' | 'cartesian-grid'`, `inputConfig`, `skillTag`, `skillLabel`, `payload`).
- `validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult`
  - Retourne `{ isCorrect, feedback, hint?, expectedDisplay, userDisplay, decomposition? }`.

### Frontière stricte
- **Ne jamais coder en dur la logique d'un exercice dans les composants UI globaux (`src/components/`, `src/screens/`).**
- Les composants UI globaux et écrans ne doivent **jamais** importer directement depuis `src/modules/<id>/`. Seul `src/core/registry.ts` enregistre les modules actifs.
- Chaque module doit posséder sa suite de tests unitaires dans `src/modules/<id>/__tests__/`.

## 4. Intégration Obsidian (Export Markdown)
L'application propose un export de session au format Markdown (`.md`) prêt à être déposé dans un coffre Obsidian (partage Android via Web Share API, téléchargement `.md`, ou copie dans le presse-papiers) :
- **Frontmatter YAML :** `date`, `type: suivi-maths`, `eleve`, `niveau: 5eme`, `module`, `module_titre`, `difficulte`, `score`, `taux_reussite`, `duree_secondes`, `meilleure_serie`, `tags`.
- **Corps :** Callout `> [!summary]`, liste des compétences travaillées, et détail des erreurs commises via callouts `> [!failure]` (avec formules LaTeX `$...$`) ou `> [!success]` si sans faute.

## 5. UX / UI & Ergonomie Tablette
- **Design :** Sobre, moderne, contraste élevé (thème clair/sombre via classe `.dark`), typographie lisible.
- **Clavier virtuel dédié :** Ne jamais dépendre du clavier virtuel Android natif pour les mathématiques. Fournir un pavé numérique/symbolique intégré (`0-9`, `,`, `+`, `-`, `×`, `÷`, `(`, `)`, bouton fraction visuel, `◀`, `▶`, `⌫`, `Effacer`, `Valider`).
- **Feedback & Dopamine :** Barre de progression fluide, compteur de série (*streak*), sons doux synthétisés via Web Audio API (avec bouton mute), confettis discrets sur paliers (3, 5, 10, 15...), et arbre de décomposition étape par étape en cas d'erreur.
