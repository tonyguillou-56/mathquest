/**
 * MathQuest 5ème — Backend de synchronisation Google Drive (Google Apps Script)
 *
 * Ce script gère :
 * - Un fichier technique JSON par élève dans le sous-dossier `_sync/`
 * - Un fichier Markdown Obsidian `<Prenom>.md` mis à jour automatiquement à la racine du dossier Drive
 *
 * Déploiement :
 * 1. Renseignez FOLDER_ID (et optionnellement SECRET_TOKEN) ci-dessous.
 * 2. Déployer > Nouveau déploiement > Application Web
 *    - Exécuter en tant que : Moi
 *    - Qui a accès : Tout le monde
 */

const FOLDER_ID = 'COLLEZ_ICI_L_ID_DU_DOSSIER_DRIVE';
const SECRET_TOKEN = ''; // Optionnel : ex. 'mon-mot-de-passe-famille'
const SYNC_SUBFOLDER_NAME = '_sync';

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'MathQuest 5eme Drive Sync',
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Requête vide.' });
    }

    const body = JSON.parse(e.postData.contents);

    if (SECRET_TOKEN && body.token !== SECRET_TOKEN) {
      return jsonResponse({ ok: false, error: 'Clé secrète invalide.' });
    }

    if (!FOLDER_ID || FOLDER_ID === 'COLLEZ_ICI_L_ID_DU_DOSSIER_DRIVE') {
      return jsonResponse({
        ok: false,
        error: 'FOLDER_ID non configuré dans Code.gs.',
      });
    }

    const rootFolder = DriveApp.getFolderById(FOLDER_ID);
    const syncFolder = getOrCreateSubfolder(rootFolder, SYNC_SUBFOLDER_NAME);

    switch (body.action) {
      case 'ping':
        return handlePing(rootFolder, syncFolder);
      case 'listUsers':
        return handleListUsers(syncFolder);
      case 'loadUser':
        return handleLoadUser(syncFolder, body.userId);
      case 'saveUser':
        return handleSaveUser(rootFolder, syncFolder, body);
      default:
        return jsonResponse({ ok: false, error: 'Action inconnue.' });
    }
  } catch (err) {
    return jsonResponse({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function getOrCreateSubfolder(parentFolder, name) {
  const existing = parentFolder.getFoldersByName(name);
  if (existing.hasNext()) {
    return existing.next();
  }
  return parentFolder.createFolder(name);
}

function sanitizeSafeId(userId) {
  return String(userId || '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, '')
    .slice(0, 48);
}

function sanitizeMdFilename(filename) {
  const cleaned = String(filename || 'Eleve.md')
    .replace(/[/\\:*?"<>|]/g, '-')
    .trim();
  return cleaned.endsWith('.md') ? cleaned : cleaned + '.md';
}

function findFileByName(folder, fileName) {
  const it = folder.getFilesByName(fileName);
  return it.hasNext() ? it.next() : null;
}

function upsertTextFile(folder, fileName, content) {
  const existing = findFileByName(folder, fileName);
  if (existing) {
    existing.setContent(content);
    return existing;
  }
  return folder.createFile(fileName, content, MimeType.PLAIN_TEXT);
}

function handlePing(rootFolder, syncFolder) {
  let count = 0;
  const files = syncFolder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    if (file.getName().endsWith('.json')) {
      count += 1;
    }
  }
  return jsonResponse({
    ok: true,
    folderName: rootFolder.getName(),
    userCount: count,
  });
}

function handleListUsers(syncFolder) {
  const users = [];
  const files = syncFolder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    if (!file.getName().endsWith('.json')) continue;
    try {
      const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      const state = record.state || {};
      const profile = state.profile || {};
      const progression = state.progression || {};
      const settings = state.settings || {};

      users.push({
        id: record.id || file.getName().replace(/\.json$/, ''),
        name: profile.name || 'Élève',
        mascotName: profile.mascotName || 'Mochi',
        xp: typeof progression.xp === 'number' ? progression.xp : 0,
        equippedAccessory: progression.equippedAccessory || 'none',
        colorPalette: settings.colorPalette || 'peche-panda',
        sessionsCompleted:
          typeof progression.sessionsCompleted === 'number'
            ? progression.sessionsCompleted
            : 0,
        updatedAt: record.updatedAt || file.getLastUpdated().toISOString(),
      });
    } catch (ignore) {
      // Ignore malformed JSON file
    }
  }
  return jsonResponse({ ok: true, users: users });
}

function handleLoadUser(syncFolder, rawUserId) {
  const userId = sanitizeSafeId(rawUserId);
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }
  const file = findFileByName(syncFolder, userId + '.json');
  if (!file) {
    return jsonResponse({ ok: false, error: 'Profil introuvable sur Drive.' });
  }
  const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
  return jsonResponse({ ok: true, record: record });
}

function handleSaveUser(rootFolder, syncFolder, body) {
  const userId = sanitizeSafeId(body.userId);
  if (!userId || !body.record) {
    return jsonResponse({ ok: false, error: 'Données utilisateur incomplètes.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const nowIso = new Date().toISOString();
    const recordToStore = {
      id: userId,
      updatedAt: body.record.updatedAt || nowIso,
      state: body.record.state,
    };

    const jsonFileName = userId + '.json';
    upsertTextFile(syncFolder, jsonFileName, JSON.stringify(recordToStore, null, 2));

    const mdFileName = sanitizeMdFilename(body.mdFileName || body.displayName || userId);
    const markdown = String(body.markdown || '');

    if (body.previousMdFileName) {
      const prevName = sanitizeMdFilename(body.previousMdFileName);
      if (prevName !== mdFileName) {
        const prevFile = findFileByName(rootFolder, prevName);
        const targetExists = findFileByName(rootFolder, mdFileName);
        if (prevFile && !targetExists) {
          prevFile.setName(mdFileName);
        }
      }
    }

    upsertTextFile(rootFolder, mdFileName, markdown);

    return jsonResponse({
      ok: true,
      updatedAt: recordToStore.updatedAt,
      mdFileName: mdFileName,
      jsonFileName: jsonFileName,
    });
  } finally {
    lock.releaseLock();
  }
}
