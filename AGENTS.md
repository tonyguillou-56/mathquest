# AGENTS.md — Architecture & Règles de Développement (MathQuest 5ème)

## 1. Vision & Périmètre
Application web éducative offline-first (PWA installable, pensée pour tablette Android et empaquetable en APK via Capacitor) dédiée au **programme officiel français de mathématiques de 5ème** (**MathQuest 5ème**).
- **Multi-élèves :** Sélection/création de profils élèves (`ProfileSelectorScreen`) avec synchronisation cloud optionnelle sur Google Drive (via Google Apps Script) générant automatiquement un fichier Obsidian `<Prenom>.md` et une sauvegarde JSON par élève.
- **Approche pédagogique :** Pratique active, feedback immédiat et bienveillant, renforcement positif (étoiles, XP, bambous `🎋`, séries, micro-célébrations visuelles/sonores) sans infantiliser l'interface.
- **Couverture complète 5ème :** 14 modules couvrant les 5 domaines officiels, organisés en **Mode Aventure** (Archipel de 6 îles) ou en vue par domaines.

## 2. Stack Technique & Contraintes Build
- **Framework :** React 18.3 + TypeScript strict (`strict`, `noUncheckedIndexedAccess`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`) + Vite 6.
- **Styling & UI :** Tailwind CSS v4 + Lucide React + Canvas Confetti + KaTeX (fractions, expressions et formules mathématiques).
- **PWA, Offline & Android APK :** `vite-plugin-pwa` (Workbox `autoUpdate`, `workbox.globPatterns` incluant `.webp` et polices `.woff2`) + `manifest.webmanifest` adapté portrait/paysage. Packaging APK Android prêt via Capacitor (`capacitor.config.ts`, `npm run build:android` en `--mode capacitor` désactivant le SW en WebView, `cap:sync`, `src/core/capacitorBridge.ts` pour le bouton matériel Retour).
- **Déploiement GitHub Pages :** `base` configurable via `VITE_BASE_PATH` (`.github/workflows/deploy-pages.yml`). **Règle stricte :** toute ressource statique dans `public/` doit être référencée via `` `${import.meta.env.BASE_URL}assets/...` `` (jamais `/assets/...`).
- **Tests :** Vitest 3 (`environment: 'node'`). Tests unitaires obligatoires pour `src/core/` et chaque module de `src/modules/`.

## 3. Architecture Modulaire (Règle d'or)
Chaque chapitre mathématique est un **module isolé** dans `src/modules/<id>/` respectant **`module.id === nom-du-dossier`**, implémentant `MathModule` (`src/core/types.ts`) :
- `id`, `title`, `shortDescription`, `level` (`"5ème"`), `domain` (`CurriculumDomainId`), `modes` (`ModuleModeOption[]`), `defaultMode`, `difficultyDescriptions?`, `modeSectionLabel?`.
- `generateExercise(difficulty: 1 | 2 | 3, options?: { mode?: string }): Exercise`
  - Retourne un `Exercise` déclaratif : `prompt` (`instruction`, `content`, `visual?` rendu par `ExerciseVisualView.tsx`), `inputKind` parmi `'math-editor' | 'word-bricks' | 'choice-cards' | 'multi-select' | 'cascade-steps' | 'number-line' | 'cartesian-grid'`, `inputConfig`, `skillTag`, `skillLabel`, `payload`.
- `validateAnswer(exercise: Exercise, userAnswer: unknown): ValidationResult`
  - Retourne `{ isCorrect, feedback, hint?, expectedDisplay, userDisplay, decomposition? }`.

### Modules actifs (`src/core/registry.ts` — 14 modules / 5 domaines)
- **Nombres et calculs (`nombres-calculs`) :** `vocab-operations`, `priorites-operatoires`, `calcul-reflechi-divisibilite`, `nombres-relatifs`, `fractions-comparaisons`, `puissances-calcul-litteral`.
- **Proportionnalité & fonctions (`proportionnalite-fonctions`) :** `proportionnalite-pourcentages`, `premieres-fonctions`.
- **Données & probabilités (`donnees-probas`) :** `statistiques-probabilites`.
- **Espace et géométrie (`espace-geometrie`) :** `reperage-symetrie-centrale`, `angles-parallelisme`, `triangles-parallelogrammes`, `solides-volumes`.
- **La pensée informatique (`pensee-informatique`) :** `pensee-informatique`.

### Frontières strictes & DAG `src/core/`
- **Ne jamais coder en dur la logique d'un exercice dans `src/components/` ou `src/screens/`.**
- **Aucun import direct** depuis `src/modules/<id>/` dans `src/components/` ou `src/screens/` : passer exclusivement par `src/core/registry.ts` (`ACTIVE_MODULES`, `getModuleById`).
- Chaque module possède sa suite de tests dans `src/modules/<id>/__tests__/`.
- **Graphe acyclique (DAG) dans `src/core/` :**
  `types.ts` ← `xpCurve.ts` ← `storage.ts` ← `adventure.ts` ← `progression.ts` ← `userMarkdown.ts` (zéro dépendance circulaire).
- **Migration sans perte :** toute évolution de `AppState` doit être rétrocompatible via `createDefaultState()` et `sanitizeAppState()` dans `src/core/storage.ts` pour préserver les profils locaux et Google Drive existants.

## 4. Systèmes de Progression, Étoiles & Mode Aventure
- **Étoiles & Maîtrise (`src/core/storage.ts`) :** par module et par niveau (`1 | 2 | 3`), étoiles durables (`Math.max`) sur une fenêtre glissante des **15 dernières réponses** (les révisions d'erreurs ne comptent pas pour les étoiles) :
  - `⭐` (Découverte) : ≥ 8 bonnes réponses cumulées et ≥ 60 % sur la fenêtre récente (`+15 XP`, `+2 🎋`)
  - `⭐⭐` (Niveau validé) : ≥ 15 réponses, fenêtre `15/15` à ≥ 80 %, et diversité (≥ 5 en mixte ou ≥ 2 compétences) (`+30 XP`, `+4 🎋`)
  - `⭐⭐⭐` (Expert) : ≥ 20 réponses, fenêtre `15/15` à ≥ 90 %, ≥ 10 en mixte et ≥ 2–3 compétences maîtrisées (`+50 XP`, `+6 🎋` ; `MAX_STARS_PER_MODULE = 9`, `MAX_TOTAL_STARS = 126`).
- **XP, Bambous, Badges & Compagnons (`src/core/xpCurve.ts`, `src/core/progression.ts`) :**
  - Courbe XP sur 20 niveaux, monnaie bambous `🎋`, **36 badges** (Bronze / Argent / Or).
  - **8 espèces de compagnons** (`red-panda`, `kitten`, `giant-panda`, `wolf`, `arctic-fox`, `owl`, `raccoon`, `dragon`), renommables individuellement, **15 accessoires** (dont micro de chant, cape étoilée, couronne de fleurs…), **7 palettes de couleurs**.
- **Mode Aventure & Archipel (`src/core/adventure.ts`, `src/components/ArchipelagoMap.tsx`) :**
  - 6 îles en losange (`island-1` → voie Nord `island-2n`/`island-3n` & voie Sud `island-2s`/`island-3s` → `island-6`), déblocage progressif par étoiles, compagnons liés aux îles.
  - **Niveaux verrouillés :** `N1` ouvert dès que l'île est accessible ; `N2` et `N3` nécessitent ≥ 1 ⭐ sur le niveau précédent (hors mode accès libre).
  - **Phares :** défi mixte de 10 questions (N1/N2) couvrant les chapitres de l'île (réussite ≥ 8/10 → phare allumé + bonus bambous/XP).
  - **Coffres :** ouverts automatiquement à 75 % des étoiles naturelles de l'île (jamais sous déblocage parent seul, jamais double-crédités).
  - **Espace Parent (`SettingsModal.tsx`) :** code PIN optionnel à 4 chiffres, déblocage révision par île, bascule Mode Aventure / Accès libre.

## 5. UX / UI, Direction Artistique & Ergonomie Tablette
- **Direction artistique (Diorama 3D miniature) :**
  - Îles et océan en `.webp` compressés dans `public/assets/islands/`, mascottes 3D dans `public/assets/mascots/`.
  - `MascotAvatar.tsx` gère les figurines 3D listées dans `AVAILABLE_3D_MASCOTS` avec ancres calibrées (`MASCOT_ANCHORS`) pour les 15 accessoires et fallback SVG automatique (`onError` ou espèce pas encore générée en 3D).
- **Design & Thèmes :** Sobre, lisible, contrastes élevés, thème clair/sombre (`.dark`) + 7 palettes CSS, ergonomie tactile portrait et paysage.
- **Clavier virtuel mathématique dédié (`MathEditor.tsx`) :** Ne jamais dépendre du clavier Android natif pour la saisie mathématique (`0-9`, `,`, `+`, `-`, `×`, `÷`, `(`, `)`, fraction visuelle, `◀`, `▶`, `⌫`, `Effacer`, `Valider`).
- **Feedback & Dopamine :** Barre de progression fluide, streak, palette sonore synthétisée via Web Audio API sans fichier externe (`src/core/sound.ts` : tap, réussite, erreur, palier, étoiles ⭐, coffre 🎁, phare 🗼, niveau XP, quête quotidienne, déblocage récompense ; bouton mute & anti-chevauchement), confettis discrets sur paliers, décomposition étape par étape en cas d'erreur (`DecompositionPanel.tsx`).

## 6. Intégration Obsidian & Synchronisation Google Drive
- **Export de session (`src/core/obsidianExport.ts`) :** Rapport `.md` exportable via Web Share API, téléchargement ou copie :
  - **Frontmatter YAML :** `date`, `type: suivi-maths`, `eleve`, `niveau: 5eme`, `module`, `module_titre`, `difficulte`, `score`, `taux_reussite`, `duree_secondes`, `meilleure_serie`, `tags`.
  - **Corps :** Callout `> [!summary]`, compétences travaillées, erreurs détaillées en `> [!failure]` (LaTeX `$...$`) ou `> [!success]` si sans faute.
- **Synchronisation multi-profils Google Drive (`src/core/driveSync.ts`, `src/core/usersStore.ts`, `src/core/userMarkdown.ts`, `google-apps-script/Code.gs`) :**
  - Met à jour `<Prenom>.md` (suivi global Obsidian : YAML incluant étoiles, îles, phares, coffres ; tableau par domaine ; tableau d'avancement dans l'Archipel ; historique des sessions) et `_sync/<id>.json`.
  - **Contrainte CORS Apps Script :** toujours conserver `Content-Type: text/plain;charset=utf-8` sur les requêtes `POST`.
  - **Sécurité Git :** ne jamais commiter de secrets (`SECRET_TOKEN`, clés admin/session) ni de données personnelles élèves.

## 7. Qualité, Vérifications & Documentation
Après toute modification de code, exécuter systématiquement :
1. `npm test` — suite Vitest complète (`src/core/__tests__/` + `src/modules/*/__tests__/`).
2. `npm run typecheck` — `tsc --noEmit` (0 erreur).
3. `npm run build` — `tsc -b && vite build` (bundle + precache Service Worker).
4. Audit de frontière : vérifier qu'aucun fichier de `src/components/` ni `src/screens/` n'importe depuis `modules/`.

Les spécifications d'évolution et l'état d'avancement sont documentés à la racine du dépôt dans `Roadmap — Prochaines Évolutions MathQuest 5ème.md` et les fichiers `Spec — *.md` : les maintenir synchronisés lors de chaque implémentation.
