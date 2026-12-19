# Synchronisation Google Drive & Mise en ligne (MathQuest Collège)

Ce guide explique comment :
1. Mettre en place le script Google Apps Script qui crée et met à jour automatiquement un fichier `<Prenom>.md` (Obsidian) + un fichier `_sync/<id>.json` par élève dans votre Google Drive.
2. Mettre l’application en ligne gratuitement en HTTPS (PWA installable sur tablette Android).

---

## Partie 1 — Configurer le dossier Google Drive et Apps Script (2 min)

### 1. Créer le dossier sur Google Drive
1. Ouvrez [Google Drive](https://drive.google.com) et créez un dossier (par exemple `MathQuest-College`).
2. Ouvrez ce dossier et copiez son **ID** dans l’URL du navigateur :
   `https://drive.google.com/drive/folders/1AbCDefGhIjKlMnOpQrStUvWxYz`
   → L’ID est `1AbCDefGhIjKlMnOpQrStUvWxYz`.

### 2. Créer et déployer le Google Apps Script
1. Rendez-vous sur [script.google.com](https://script.google.com) → **Nouveau projet**.
2. Remplacez tout le contenu de `Code.gs` par le code du fichier `google-apps-script/Code.gs` de ce dépôt.
3. Tout en haut du fichier :
   - Remplacez `COLLEZ_ICI_L_ID_DU_DOSSIER_DRIVE` par l’ID de votre dossier Drive.
   - *(Optionnel mais conseillé)* Définissez `SECRET_TOKEN`, par exemple `'famille-2026'`.
4. Enregistrez (**Ctrl + S**), puis cliquez sur **Déployer → Nouveau déploiement** :
   - Type : **Application Web**
   - Exécuter en tant que : **Moi**
   - Qui a accès : **Tout le monde**
5. Autorisez l’accès à votre Google Drive lors de la première exécution, puis copiez l’**URL de l’application Web** (`https://script.google.com/macros/s/.../exec`).

> **Note lors d’une future modification de `Code.gs` :** cliquez sur **Déployer → Gérer les déploiements → Modifier (crayon) → Version : Nouvelle version** pour conserver la même URL.

---

## Partie 2 — Relier l’application MathQuest Collège

1. Ouvrez l’application et cliquez sur l’icône **Réglages** (roue dentée) ou sur **Configurer Google Drive** depuis l’écran d’accueil des profils.
2. Collez l’URL `.../exec` dans **URL du Google Apps Script**.
3. Saisissez votre éventuelle **Clé secrète**.
4. Cliquez sur **Tester la connexion** : le nom de votre dossier Drive s’affiche.
5. Cochez **Enregistrer**.

À partir de là :
- Chaque élève possède son fichier **`<Prenom>.md`** à la racine du dossier Drive (lisible directement dans **Obsidian** avec frontmatter YAML, tableau de maîtrise des 14 chapitres et historique complet des sessions).
- Les données techniques de reprise entre appareils sont enregistrées dans le sous-dossier **`_sync/<id>.json`**.

---

## Partie 3 — Mettre l’application en ligne (PWA installable)

### Option 1 — GitHub Pages (automatique à chaque mise à jour)
Le workflow `.github/workflows/deploy-pages.yml` est déjà prêt dans ce projet.

1. Sur [github.com/new](https://github.com/new), créez un dépôt (par exemple `mathquest-college`, **Public** pour profiter gratuitement de GitHub Pages).
2. Dans un terminal à la racine du projet :
   ```powershell
   git init
   git branch -M main
   git config user.name "Votre Nom"
   git config user.email "votre.email@exemple.com"
   git add .
   git commit -m "Initialisation MathQuest College"
   git remote add origin https://github.com/<votre-pseudo>/<nom-du-depot>.git
   git push -u origin main
   ```
3. Sur GitHub, ouvrez **Settings → Pages** :
   - Sous **Build and deployment → Source**, sélectionnez **GitHub Actions**.
4. Dans l’onglet **Actions**, le workflow s’exécute puis publie le site en HTTPS à l’adresse `https://<votre-pseudo>.github.io/<nom-du-depot>/`.
5. *(Optionnel)* Dans **Settings → Secrets and variables → Actions**, vous pouvez définir `VITE_DRIVE_SYNC_URL` (onglet *Variables*) et `VITE_DRIVE_SYNC_TOKEN` (onglet *Secrets*) pour pré-configurer l’URL Apps Script à la compilation.

### Option 2 — Netlify Drop ou Cloudflare Pages (sans GitHub)
1. Dans le terminal du projet, lancez :
   ```bash
   npm run build
   ```
2. Le dossier prêt à déployer est généré dans `dist/`.
3. Déposez le dossier `dist/` sur [app.netlify.com/drop](https://app.netlify.com/drop) ou via Cloudflare Pages.
4. *(Optionnel)* Pour pré-remplir automatiquement l’URL Drive avant le build local, créez un fichier `.env.local` à la racine avec :
   ```env
   VITE_DRIVE_SYNC_URL=https://script.google.com/macros/s/.../exec
   VITE_DRIVE_SYNC_TOKEN=votre-cle-secrete
   ```

### Installer sur la tablette Android de Jodie
1. Ouvrez l’URL HTTPS de votre application dans **Chrome** sur la tablette.
2. Touchez le menu `⋮` → **Ajouter à l’écran d’accueil** / **Installer l’application**.
3. L’app s’ouvre en plein écran, fonctionne même hors-ligne dans le train/voiture, puis synchronise automatiquement vers Google Drive dès que la connexion revient.
