/**
 * MathQuest Collège — Backend Google Drive & Authentification Classe (Google Apps Script)
 *
 * Ce script gère :
 * - Un fichier isolé `_sync/_auth.json` contenant les empreintes salées SHA-256 des codes PIN (6 chiffres)
 * - Des jetons de session signés HMAC-SHA256 (durée 14 jours) + protection anti-force brute (CacheService)
 * - Un fichier technique JSON par élève dans `_sync/<userId>.json`
 * - Un fichier Markdown Obsidian `<Prenom>.md` mis à jour automatiquement à la racine du dossier Drive
 * - Un Espace Admin protégé par `ADMIN_SECRET` (création de comptes, reset PIN, suppression, Mode Révision)
 *
 * Déploiement :
 * 1. Renseignez `FOLDER_ID` et `ADMIN_SECRET` ci-dessous (ne jamais commiter de vrai secret sur GitHub).
 * 2. Déployer > Nouveau déploiement (ou Gérer les déploiements > Nouvelle version) > Application Web
 *    - Exécuter en tant que : Moi
 *    - Qui a accès : Tout le monde
 */

const FOLDER_ID = 'COLLEZ_ICI_L_ID_DU_DOSSIER_DRIVE';
const ADMIN_SECRET = ''; // Mot de passe enseignant/parent requis pour toutes les actions admin*
const ALLOW_SELF_SIGNUP = false; // false en mode classe : seuls les comptes créés par l'Admin existent
const SECRET_TOKEN = ''; // Laisser vide en mode classe (l'authentification passe par PIN + jeton HMAC)

const SYNC_SUBFOLDER_NAME = '_sync';
const AUTH_FILE_NAME = '_auth.json';
const SESSION_SECRET_PROP = 'MATHQUEST_SESSION_SECRET';
const SESSION_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 jours
const MAX_PIN_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 120;
const HASH_ITERATIONS = 500;

const TRIVIAL_PIN_SEQUENCES = {
  '012345': true,
  '123456': true,
  '234567': true,
  '345678': true,
  '456789': true,
  '567890': true,
  '987654': true,
  '876543': true,
  '765432': true,
  '654321': true,
  '543210': true,
  '098765': true,
};

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'MathQuest College Drive Sync & Auth',
    authEnabled: true,
    allowSelfSignup: ALLOW_SELF_SIGNUP,
  });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, error: 'Requête vide.' });
    }

    const body = JSON.parse(e.postData.contents);

    if (SECRET_TOKEN && !timingSafeEqual(String(body.token || ''), SECRET_TOKEN)) {
      return jsonResponse({ ok: false, error: 'Clé secrète invalide.', errorCode: 'UNAUTHORIZED' });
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
      case 'loginWithPin':
        return handleLoginWithPin(syncFolder, body);
      case 'completeFirstLogin':
        return handleCompleteFirstLogin(rootFolder, syncFolder, body);
      case 'changePin':
        return handleChangePin(syncFolder, body);
      case 'loadUser':
        return handleLoadUser(syncFolder, body);
      case 'saveUser':
        return handleSaveUser(rootFolder, syncFolder, body);
      case 'adminVerify':
        return handleAdminVerify(rootFolder, syncFolder, body);
      case 'adminListUsers':
        return handleAdminListUsers(syncFolder, body);
      case 'adminCreateUser':
        return handleAdminCreateUser(rootFolder, syncFolder, body);
      case 'adminResetPin':
        return handleAdminResetPin(syncFolder, body);
      case 'adminDeleteUser':
        return handleAdminDeleteUser(rootFolder, syncFolder, body);
      case 'adminUpdateUserAdventure':
        return handleAdminUpdateUserAdventure(rootFolder, syncFolder, body);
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

/* -------------------------------------------------------------------------- */
/* Utilitaires Drive & Crypto                                                 */
/* -------------------------------------------------------------------------- */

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

function slugifyUserIdServer(name) {
  const cleaned = String(name || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
  return cleaned || 'eleve';
}

function sanitizeMdFilename(filename) {
  const cleaned = String(filename || 'Eleve.md')
    .replace(/[/\\:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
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

function bytesToHex(bytes) {
  return bytes
    .map(function (b) {
      const v = b < 0 ? b + 256 : b;
      return ('0' + v.toString(16)).slice(-2);
    })
    .join('');
}

function timingSafeEqual(a, b) {
  const strA = String(a || '');
  const strB = String(b || '');
  const len = Math.max(strA.length, strB.length);
  let diff = strA.length ^ strB.length;
  for (let i = 0; i < len; i += 1) {
    const codeA = i < strA.length ? strA.charCodeAt(i) : 0;
    const codeB = i < strB.length ? strB.charCodeAt(i) : 0;
    diff |= codeA ^ codeB;
  }
  return diff === 0;
}

function getOrCreateSessionSecret() {
  const props = PropertiesService.getScriptProperties();
  let secret = props.getProperty(SESSION_SECRET_PROP);
  if (!secret || secret.length < 32) {
    secret =
      Utilities.getUuid().replace(/-/g, '') +
      Utilities.getUuid().replace(/-/g, '');
    props.setProperty(SESSION_SECRET_PROP, secret);
  }
  return secret;
}

function generateSalt() {
  return Utilities.getUuid().replace(/-/g, '').slice(0, 32);
}

function hashPin(pin, salt) {
  let digest = Utilities.computeDigest(
    Utilities.DigestAlgorithm.SHA_256,
    salt + ':' + pin,
    Utilities.Charset.UTF_8,
  );
  for (let i = 1; i < HASH_ITERATIONS; i += 1) {
    digest = Utilities.computeDigest(
      Utilities.DigestAlgorithm.SHA_256,
      bytesToHex(digest) + ':' + salt + ':' + pin,
      Utilities.Charset.UTF_8,
    );
  }
  return bytesToHex(digest);
}

function validatePinServer(pin, rejectTrivial) {
  const str = String(pin || '');
  if (!/^\d{6}$/.test(str)) {
    return {
      ok: false,
      error: 'Le code PIN doit comporter exactement 6 chiffres.',
      errorCode: 'INVALID_PIN_FORMAT',
    };
  }
  if (!rejectTrivial) {
    return { ok: true };
  }
  if (/^(.)\1{5}$/.test(str)) {
    return {
      ok: false,
      error: 'Évite 6 chiffres identiques (comme 111111).',
      errorCode: 'TRIVIAL_PIN',
    };
  }
  if (TRIVIAL_PIN_SEQUENCES[str]) {
    return {
      ok: false,
      error: 'Évite les suites évidentes (comme 123456).',
      errorCode: 'TRIVIAL_PIN',
    };
  }
  if (
    /^(\d{2})\1\1$/.test(str) ||
    /^(\d{3})\1$/.test(str) ||
    /^(\d)\1(\d)\2(\d)\3$/.test(str) ||
    /^(\d)\1\1(\d)\2\2$/.test(str)
  ) {
    return {
      ok: false,
      error: 'Évite les motifs répétés (comme 121212 ou 112233).',
      errorCode: 'TRIVIAL_PIN',
    };
  }
  return { ok: true };
}

function signSessionToken(userId, pinVersion) {
  const secret = getOrCreateSessionSecret();
  const expiresAt = Date.now() + SESSION_DURATION_MS;
  const payload = {
    userId: userId,
    pinVersion: pinVersion,
    exp: expiresAt,
  };
  const payloadB64 = Utilities.base64EncodeWebSafe(
    JSON.stringify(payload),
    Utilities.Charset.UTF_8,
  ).replace(/=+$/, '');
  const sigBytes = Utilities.computeHmacSha256Signature(payloadB64, secret);
  const sigB64 = Utilities.base64EncodeWebSafe(sigBytes).replace(/=+$/, '');
  return {
    token: payloadB64 + '.' + sigB64,
    expiresAt: expiresAt,
  };
}

function verifySessionToken(token, expectedUserId, authMap) {
  if (!token || typeof token !== 'string') {
    return {
      ok: false,
      error: 'Session manquante. Reconnecte-toi avec ton code PIN.',
      errorCode: 'TOKEN_INVALID',
    };
  }
  const parts = token.split('.');
  if (parts.length !== 2) {
    return {
      ok: false,
      error: 'Jeton de session invalide.',
      errorCode: 'TOKEN_INVALID',
    };
  }
  const payloadB64 = parts[0];
  const sigB64 = parts[1];
  const secret = getOrCreateSessionSecret();
  const expectedSigBytes = Utilities.computeHmacSha256Signature(payloadB64, secret);
  const expectedSigB64 = Utilities.base64EncodeWebSafe(expectedSigBytes).replace(/=+$/, '');
  if (!timingSafeEqual(sigB64, expectedSigB64)) {
    return {
      ok: false,
      error: 'Jeton de session invalide.',
      errorCode: 'TOKEN_INVALID',
    };
  }

  try {
    const padded = payloadB64 + '==='.slice((payloadB64.length + 3) % 4);
    const decodedBytes = Utilities.base64DecodeWebSafe(padded);
    const payloadJson = Utilities.newBlob(decodedBytes).getDataAsString('UTF-8');
    const payload = JSON.parse(payloadJson);

    if (!payload || payload.userId !== expectedUserId) {
      return {
        ok: false,
        error: 'Ce jeton ne correspond pas à ce profil élève.',
        errorCode: 'TOKEN_INVALID',
      };
    }
    if (typeof payload.exp !== 'number' || payload.exp <= Date.now()) {
      return {
        ok: false,
        error: 'Ta session a expiré. Reconnecte-toi avec ton code PIN.',
        errorCode: 'TOKEN_EXPIRED',
      };
    }

    const authEntry = authMap[expectedUserId];
    if (!authEntry || payload.pinVersion !== authEntry.pinVersion) {
      return {
        ok: false,
        error: 'Ton code PIN a été modifié. Reconnecte-toi.',
        errorCode: 'TOKEN_INVALID',
      };
    }

    return { ok: true, payload: payload };
  } catch (err) {
    return {
      ok: false,
      error: 'Jeton de session illisible.',
      errorCode: 'TOKEN_INVALID',
    };
  }
}

/* -------------------------------------------------------------------------- */
/* Anti-force brute (CacheService)                                            */
/* -------------------------------------------------------------------------- */

function getAttemptCacheKey(userId) {
  return 'mq_pin_fail_' + userId;
}

function getLockCacheKey(userId) {
  return 'mq_pin_lock_' + userId;
}

function checkPinLockout(userId) {
  const cache = CacheService.getScriptCache();
  const lockedUntilRaw = cache.get(getLockCacheKey(userId));
  if (!lockedUntilRaw) return { locked: false, remainingSeconds: 0 };
  const lockedUntil = Number(lockedUntilRaw);
  const now = Date.now();
  if (!isNaN(lockedUntil) && lockedUntil > now) {
    const remainingSeconds = Math.max(1, Math.ceil((lockedUntil - now) / 1000));
    return { locked: true, remainingSeconds: remainingSeconds };
  }
  return { locked: false, remainingSeconds: 0 };
}

function recordPinFailure(userId) {
  const cache = CacheService.getScriptCache();
  const failKey = getAttemptCacheKey(userId);
  const current = Number(cache.get(failKey) || '0') + 1;
  if (current >= MAX_PIN_ATTEMPTS) {
    const lockedUntil = Date.now() + LOCKOUT_SECONDS * 1000;
    cache.put(getLockCacheKey(userId), String(lockedUntil), LOCKOUT_SECONDS);
    cache.remove(failKey);
    return {
      locked: true,
      remainingAttempts: 0,
      retryAfterSeconds: LOCKOUT_SECONDS,
    };
  }
  cache.put(failKey, String(current), 600);
  return {
    locked: false,
    remainingAttempts: MAX_PIN_ATTEMPTS - current,
    retryAfterSeconds: 0,
  };
}

function clearPinFailures(userId) {
  const cache = CacheService.getScriptCache();
  cache.remove(getAttemptCacheKey(userId));
  cache.remove(getLockCacheKey(userId));
}

/* -------------------------------------------------------------------------- */
/* Lecture / Écriture `_sync/_auth.json` & profils                            */
/* -------------------------------------------------------------------------- */

function readAuthMap(syncFolder) {
  const file = findFileByName(syncFolder, AUTH_FILE_NAME);
  if (!file) return {};
  try {
    const parsed = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (ignore) {
    return {};
  }
}

function writeAuthMap(syncFolder, authMap) {
  upsertTextFile(syncFolder, AUTH_FILE_NAME, JSON.stringify(authMap, null, 2));
}

function isStudentJsonFile(file) {
  const name = file.getName();
  return name.endsWith('.json') && !name.startsWith('_');
}

function resolveMascotNameFromRecord(state) {
  const prog = (state && state.progression) || {};
  const profile = (state && state.profile) || {};
  const species = prog.equippedSpecies || 'red-panda';
  const customMap = prog.mascotNames || {};
  if (typeof customMap[species] === 'string' && customMap[species].trim()) {
    return customMap[species].trim();
  }
  return profile.mascotName || 'Mochi';
}

function resolveFeaturedBadgeFromRecord(state) {
  const profile = (state && state.profile) || {};
  const prog = (state && state.progression) || {};
  const unlocked = prog.unlockedBadges || {};
  const candidate = profile.featuredBadgeId;
  if (typeof candidate === 'string' && typeof unlocked[candidate] === 'string') {
    return candidate;
  }
  return null;
}

function isMarkdownNameTakenByOther(rootFolder, syncFolder, targetMdName, currentUserId) {
  const normalizedTarget = targetMdName.toLowerCase();
  const files = syncFolder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    if (!isStudentJsonFile(file)) continue;
    try {
      const rec = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      const recId = rec.id || file.getName().replace(/\.json$/, '');
      if (recId === currentUserId) continue;
      const otherName = (rec.state && rec.state.profile && rec.state.profile.name) || '';
      const otherMd = sanitizeMdFilename(otherName).toLowerCase();
      if (otherMd === normalizedTarget) {
        return true;
      }
    } catch (ignore) {
      // Ignore malformed JSON
    }
  }
  return Boolean(findFileByName(rootFolder, targetMdName)) &&
    sanitizeMdFilename(currentUserId).toLowerCase() !== normalizedTarget;
}

function requireAdmin(body) {
  if (!ADMIN_SECRET) {
    return {
      ok: false,
      error: 'ADMIN_SECRET non configuré dans google-apps-script/Code.gs.',
      errorCode: 'ADMIN_NOT_CONFIGURED',
    };
  }
  if (!body || !timingSafeEqual(String(body.adminSecret || ''), ADMIN_SECRET)) {
    return {
      ok: false,
      error: 'Mot de passe Admin incorrect.',
      errorCode: 'ADMIN_UNAUTHORIZED',
    };
  }
  return { ok: true };
}

/* -------------------------------------------------------------------------- */
/* Handlers Élèves & Synchronisation                                          */
/* -------------------------------------------------------------------------- */

function handlePing(rootFolder, syncFolder) {
  let count = 0;
  const files = syncFolder.getFiles();
  while (files.hasNext()) {
    const file = files.next();
    if (isStudentJsonFile(file)) {
      count += 1;
    }
  }
  return jsonResponse({
    ok: true,
    folderName: rootFolder.getName(),
    userCount: count,
    allowSelfSignup: ALLOW_SELF_SIGNUP,
    authEnabled: true,
  });
}

function handleListUsers(syncFolder) {
  const authMap = readAuthMap(syncFolder);
  const users = [];
  const files = syncFolder.getFiles();

  while (files.hasNext()) {
    const file = files.next();
    if (!isStudentJsonFile(file)) continue;
    try {
      const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      const id = record.id || file.getName().replace(/\.json$/, '');
      const state = record.state || {};
      const profile = state.profile || {};
      const progression = state.progression || {};
      const settings = state.settings || {};
      const auth = authMap[id];

      // Confidentialité classe : ne jamais renvoyer xp, niveau ni sessionsCompleted ici
      users.push({
        id: id,
        name: profile.name || 'Élève',
        mascotName: resolveMascotNameFromRecord(state),
        equippedAccessory: progression.equippedAccessory || 'none',
        equippedSpecies: progression.equippedSpecies || 'red-panda',
        featuredBadgeId: resolveFeaturedBadgeFromRecord(state),
        colorPalette: settings.colorPalette || 'peche-panda',
        updatedAt: record.updatedAt || file.getLastUpdated().toISOString(),
        hasPin: Boolean(auth && auth.pinHash),
        mustChangePin: Boolean(auth && auth.mustChangePin),
        allowRenameOnFirstLogin: Boolean(auth && auth.allowRenameOnFirstLogin),
      });
    } catch (ignore) {
      // Ignore malformed JSON file
    }
  }

  return jsonResponse({
    ok: true,
    users: users,
    allowSelfSignup: ALLOW_SELF_SIGNUP,
  });
}

function handleLoginWithPin(syncFolder, body) {
  const userId = sanitizeSafeId(body.userId);
  const pin = String(body.pin || '');
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const lockState = checkPinLockout(userId);
  if (lockState.locked) {
    return jsonResponse({
      ok: false,
      error:
        'Trop d’essais incorrects. Patiente ' +
        lockState.remainingSeconds +
        ' secondes avant de réessayer.',
      errorCode: 'PIN_LOCKED',
      retryAfterSeconds: lockState.remainingSeconds,
    });
  }

  const pinFormat = validatePinServer(pin, false);
  if (!pinFormat.ok) {
    return jsonResponse(pinFormat);
  }

  const authMap = readAuthMap(syncFolder);
  const auth = authMap[userId];
  if (!auth || !auth.pinHash || !auth.salt) {
    return jsonResponse({
      ok: false,
      error: 'Ce profil n’a pas encore de code PIN configuré.',
      errorCode: 'NO_PIN_SET',
    });
  }

  const computedHash = hashPin(pin, auth.salt);
  if (!timingSafeEqual(computedHash, auth.pinHash)) {
    const failInfo = recordPinFailure(userId);
    if (failInfo.locked) {
      return jsonResponse({
        ok: false,
        error: 'Trop d’essais incorrects. Patiente 2 minutes avant de réessayer.',
        errorCode: 'PIN_LOCKED',
        retryAfterSeconds: failInfo.retryAfterSeconds,
        remainingAttempts: 0,
      });
    }
    return jsonResponse({
      ok: false,
      error:
        'Code incorrect — il te reste ' +
        failInfo.remainingAttempts +
        ' essai' +
        (failInfo.remainingAttempts > 1 ? 's' : '') +
        '.',
      errorCode: 'INVALID_PIN',
      remainingAttempts: failInfo.remainingAttempts,
    });
  }

  clearPinFailures(userId);

  const file = findFileByName(syncFolder, userId + '.json');
  if (!file) {
    return jsonResponse({ ok: false, error: 'Profil introuvable sur Google Drive.' });
  }
  const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
  const signed = signSessionToken(userId, auth.pinVersion || 1);

  return jsonResponse({
    ok: true,
    sessionToken: signed.token,
    expiresAt: signed.expiresAt,
    mustChangePin: Boolean(auth.mustChangePin),
    allowRenameOnFirstLogin: Boolean(auth.allowRenameOnFirstLogin),
    record: record,
  });
}

function handleCompleteFirstLogin(rootFolder, syncFolder, body) {
  const userId = sanitizeSafeId(body.userId);
  const newPin = String(body.newPin || '');
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const file = findFileByName(syncFolder, userId + '.json');
    if (!file) {
      return jsonResponse({ ok: false, error: 'Profil introuvable sur Google Drive.' });
    }

    const authMap = readAuthMap(syncFolder);
    const existingAuth = authMap[userId];
    const isMigration = !existingAuth || !existingAuth.pinHash;

    if (!isMigration) {
      // Compte créé par Admin avec PIN temporaire : vérifie le sessionToken obtenu via loginWithPin
      const tokenCheck = verifySessionToken(body.sessionToken, userId, authMap);
      if (!tokenCheck.ok) {
        return jsonResponse(tokenCheck);
      }
      if (!existingAuth.mustChangePin) {
        return jsonResponse({
          ok: false,
          error: 'Ce profil a déjà terminé sa première connexion.',
        });
      }
      if (body.currentPin) {
        const currentHash = hashPin(String(body.currentPin), existingAuth.salt);
        if (timingSafeEqual(hashPin(newPin, existingAuth.salt), existingAuth.pinHash) ||
            String(body.currentPin) === newPin ||
            !timingSafeEqual(currentHash, existingAuth.pinHash)) {
          if (!timingSafeEqual(currentHash, existingAuth.pinHash)) {
            return jsonResponse({ ok: false, error: 'Code temporaire invalide.' });
          }
          return jsonResponse({
            ok: false,
            error: 'Choisis un code personnel différent du code temporaire.',
            errorCode: 'TRIVIAL_PIN',
          });
        }
      } else if (timingSafeEqual(hashPin(newPin, existingAuth.salt), existingAuth.pinHash)) {
        return jsonResponse({
          ok: false,
          error: 'Choisis un code personnel différent du code temporaire.',
          errorCode: 'TRIVIAL_PIN',
        });
      }
    }

    const pinCheck = validatePinServer(newPin, true);
    if (!pinCheck.ok) {
      return jsonResponse(pinCheck);
    }

    const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    if (!record.state) record.state = {};
    if (!record.state.profile) record.state.profile = {};
    if (!record.state.progression) record.state.progression = {};

    const oldName = record.state.profile.name || 'Élève';
    const oldMdName = sanitizeMdFilename(oldName);
    let updatedName = oldName;

    const canRename = !isMigration && Boolean(existingAuth.allowRenameOnFirstLogin);
    if (canRename && typeof body.newName === 'string' && body.newName.trim()) {
      const candidateName = body.newName.trim().slice(0, 30);
      const candidateMdName = sanitizeMdFilename(candidateName);
      if (candidateMdName.toLowerCase() !== oldMdName.toLowerCase()) {
        if (isMarkdownNameTakenByOther(rootFolder, syncFolder, candidateMdName, userId)) {
          return jsonResponse({
            ok: false,
            error: 'Ce prénom est déjà utilisé par un autre élève.',
            errorCode: 'NAME_CONFLICT',
          });
        }
        const prevMdFile = findFileByName(rootFolder, oldMdName);
        if (prevMdFile && !findFileByName(rootFolder, candidateMdName)) {
          prevMdFile.setName(candidateMdName);
        }
      }
      updatedName = candidateName;
      record.state.profile.name = candidateName;
    }

    if (canRename && typeof body.newMascotName === 'string' && body.newMascotName.trim()) {
      const cleanMascot = body.newMascotName.trim().slice(0, 24);
      const species = record.state.progression.equippedSpecies || 'red-panda';
      if (!record.state.progression.mascotNames) {
        record.state.progression.mascotNames = {};
      }
      record.state.progression.mascotNames[species] = cleanMascot;
      record.state.profile.mascotName = cleanMascot;
    }

    const nowIso = new Date().toISOString();
    const nextPinVersion = existingAuth && existingAuth.pinVersion ? existingAuth.pinVersion + 1 : 1;
    const salt = generateSalt();

    authMap[userId] = {
      salt: salt,
      pinHash: hashPin(newPin, salt),
      pinVersion: nextPinVersion,
      mustChangePin: false,
      allowRenameOnFirstLogin: false,
      createdAt: (existingAuth && existingAuth.createdAt) || nowIso,
      updatedAt: nowIso,
    };
    writeAuthMap(syncFolder, authMap);

    record.id = userId;
    record.updatedAt = nowIso;
    upsertTextFile(syncFolder, userId + '.json', JSON.stringify(record, null, 2));

    if (typeof body.markdown === 'string' && body.markdown.trim()) {
      upsertTextFile(rootFolder, sanitizeMdFilename(updatedName), body.markdown);
    }

    clearPinFailures(userId);
    const signed = signSessionToken(userId, nextPinVersion);

    return jsonResponse({
      ok: true,
      sessionToken: signed.token,
      expiresAt: signed.expiresAt,
      record: record,
    });
  } finally {
    lock.releaseLock();
  }
}

function handleChangePin(syncFolder, body) {
  const userId = sanitizeSafeId(body.userId);
  const currentPin = String(body.currentPin || '');
  const newPin = String(body.newPin || '');
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const authMap = readAuthMap(syncFolder);
    const tokenCheck = verifySessionToken(body.sessionToken, userId, authMap);
    if (!tokenCheck.ok) {
      return jsonResponse(tokenCheck);
    }

    const auth = authMap[userId];
    if (!auth || !auth.pinHash) {
      return jsonResponse({ ok: false, error: 'Compte introuvable.' });
    }

    const currentHash = hashPin(currentPin, auth.salt);
    if (!timingSafeEqual(currentHash, auth.pinHash)) {
      return jsonResponse({
        ok: false,
        error: 'Ton code PIN actuel est incorrect.',
        errorCode: 'INVALID_PIN',
      });
    }

    if (currentPin === newPin) {
      return jsonResponse({
        ok: false,
        error: 'Choisis un code différent de ton code actuel.',
        errorCode: 'TRIVIAL_PIN',
      });
    }

    const pinCheck = validatePinServer(newPin, true);
    if (!pinCheck.ok) {
      return jsonResponse(pinCheck);
    }

    const nowIso = new Date().toISOString();
    const nextPinVersion = (auth.pinVersion || 1) + 1;
    const salt = generateSalt();

    authMap[userId] = {
      salt: salt,
      pinHash: hashPin(newPin, salt),
      pinVersion: nextPinVersion,
      mustChangePin: false,
      allowRenameOnFirstLogin: false,
      createdAt: auth.createdAt || nowIso,
      updatedAt: nowIso,
    };
    writeAuthMap(syncFolder, authMap);

    const signed = signSessionToken(userId, nextPinVersion);
    return jsonResponse({
      ok: true,
      sessionToken: signed.token,
      expiresAt: signed.expiresAt,
    });
  } finally {
    lock.releaseLock();
  }
}

function handleLoadUser(syncFolder, body) {
  const userId = sanitizeSafeId(body.userId);
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const authMap = readAuthMap(syncFolder);
  const tokenCheck = verifySessionToken(body.sessionToken, userId, authMap);
  if (!tokenCheck.ok) {
    return jsonResponse(tokenCheck);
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
    const authMap = readAuthMap(syncFolder);
    const tokenCheck = verifySessionToken(body.sessionToken, userId, authMap);
    if (!tokenCheck.ok) {
      return jsonResponse(tokenCheck);
    }

    const nowIso = new Date().toISOString();
    const jsonFileName = userId + '.json';
    const existingFile = findFileByName(syncFolder, jsonFileName);

    let stateToStore = body.record.state || {};
    if (existingFile) {
      // Préserver côté serveur les droits d'accès Mode Aventure gérés par l'Admin
      try {
        const existingRecord = JSON.parse(existingFile.getBlob().getDataAsString('UTF-8'));
        const existingAdv = existingRecord && existingRecord.state && existingRecord.state.adventure;
        if (existingAdv) {
          if (!stateToStore.adventure) stateToStore.adventure = {};
          stateToStore.adventure.freeAccessMode = Boolean(existingAdv.freeAccessMode);
          stateToStore.adventure.overrideUnlockedIslands = Array.isArray(
            existingAdv.overrideUnlockedIslands,
          )
            ? existingAdv.overrideUnlockedIslands
            : [];
        }
      } catch (ignore) {
        // Ignore parse error on existing file
      }
    }

    const recordToStore = {
      id: userId,
      updatedAt: body.record.updatedAt || nowIso,
      state: stateToStore,
    };

    const mdFileName = sanitizeMdFilename(body.mdFileName || body.displayName || userId);
    const markdown = String(body.markdown || '');

    if (body.previousMdFileName) {
      const prevName = sanitizeMdFilename(body.previousMdFileName);
      if (prevName !== mdFileName) {
        if (isMarkdownNameTakenByOther(rootFolder, syncFolder, mdFileName, userId)) {
          return jsonResponse({
            ok: false,
            error: 'Ce nom de fichier Markdown est déjà utilisé par un autre élève.',
            errorCode: 'NAME_CONFLICT',
          });
        }
        const prevFile = findFileByName(rootFolder, prevName);
        const targetExists = findFileByName(rootFolder, mdFileName);
        if (prevFile && !targetExists) {
          prevFile.setName(mdFileName);
        }
      }
    }

    upsertTextFile(syncFolder, jsonFileName, JSON.stringify(recordToStore, null, 2));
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

/* -------------------------------------------------------------------------- */
/* Handlers Espace Admin / Classe                                             */
/* -------------------------------------------------------------------------- */

function handleAdminVerify(rootFolder, syncFolder, body) {
  const authRes = requireAdmin(body);
  if (!authRes.ok) return jsonResponse(authRes);

  let count = 0;
  const files = syncFolder.getFiles();
  while (files.hasNext()) {
    if (isStudentJsonFile(files.next())) count += 1;
  }
  return jsonResponse({
    ok: true,
    folderName: rootFolder.getName(),
    userCount: count,
  });
}

function handleAdminListUsers(syncFolder, body) {
  const authRes = requireAdmin(body);
  if (!authRes.ok) return jsonResponse(authRes);

  const authMap = readAuthMap(syncFolder);
  const users = [];
  const files = syncFolder.getFiles();

  while (files.hasNext()) {
    const file = files.next();
    if (!isStudentJsonFile(file)) continue;
    try {
      const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
      const id = record.id || file.getName().replace(/\.json$/, '');
      const state = record.state || {};
      const profile = state.profile || {};
      const progression = state.progression || {};
      const adventure = state.adventure || {};
      const auth = authMap[id];

      users.push({
        id: id,
        name: profile.name || 'Élève',
        mascotName: resolveMascotNameFromRecord(state),
        equippedSpecies: progression.equippedSpecies || 'red-panda',
        equippedAccessory: progression.equippedAccessory || 'none',
        featuredBadgeId: resolveFeaturedBadgeFromRecord(state),
        hasPin: Boolean(auth && auth.pinHash),
        mustChangePin: Boolean(auth && auth.mustChangePin),
        allowRenameOnFirstLogin: Boolean(auth && auth.allowRenameOnFirstLogin),
        updatedAt: record.updatedAt || file.getLastUpdated().toISOString(),
        adventure: {
          freeAccessMode: Boolean(adventure.freeAccessMode),
          overrideUnlockedIslands: Array.isArray(adventure.overrideUnlockedIslands)
            ? adventure.overrideUnlockedIslands
            : [],
        },
      });
    } catch (ignore) {
      // Ignore malformed file
    }
  }

  users.sort(function (a, b) {
    return String(a.name).localeCompare(String(b.name), 'fr');
  });

  return jsonResponse({ ok: true, users: users });
}

function handleAdminCreateUser(rootFolder, syncFolder, body) {
  const authRes = requireAdmin(body);
  if (!authRes.ok) return jsonResponse(authRes);

  const name = String(body.name || '').trim().slice(0, 30);
  const temporaryPin = String(body.temporaryPin || '');
  if (!name) {
    return jsonResponse({ ok: false, error: 'Le prénom de l’élève est obligatoire.' });
  }

  const pinCheck = validatePinServer(temporaryPin, false);
  if (!pinCheck.ok) {
    return jsonResponse(pinCheck);
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let baseId = sanitizeSafeId(
      (body.record && body.record.id) || slugifyUserIdServer(name),
    );
    if (!baseId) baseId = 'eleve';

    let userId = baseId;
    let suffix = 2;
    while (findFileByName(syncFolder, userId + '.json')) {
      userId = baseId + '-' + suffix;
      suffix += 1;
    }

    const mdFileName = sanitizeMdFilename(body.mdFileName || name);
    if (isMarkdownNameTakenByOther(rootFolder, syncFolder, mdFileName, userId)) {
      return jsonResponse({
        ok: false,
        error: 'Un fichier "' + mdFileName + '" existe déjà pour un autre élève.',
        errorCode: 'NAME_CONFLICT',
      });
    }

    const nowIso = new Date().toISOString();
    const recordToStore = body.record
      ? {
          id: userId,
          updatedAt: nowIso,
          state: body.record.state || {},
        }
      : {
          id: userId,
          updatedAt: nowIso,
          state: {
            profile: {
              name: name,
              mascotName: String(body.mascotName || 'Mochi').trim().slice(0, 24) || 'Mochi',
            },
          },
        };

    const authMap = readAuthMap(syncFolder);
    const salt = generateSalt();
    authMap[userId] = {
      salt: salt,
      pinHash: hashPin(temporaryPin, salt),
      pinVersion: 1,
      mustChangePin: true,
      allowRenameOnFirstLogin: Boolean(body.allowRenameOnFirstLogin),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    writeAuthMap(syncFolder, authMap);

    upsertTextFile(syncFolder, userId + '.json', JSON.stringify(recordToStore, null, 2));
    if (typeof body.markdown === 'string') {
      upsertTextFile(rootFolder, mdFileName, body.markdown);
    }

    return jsonResponse({
      ok: true,
      userId: userId,
      name: name,
      mdFileName: mdFileName,
    });
  } finally {
    lock.releaseLock();
  }
}

function handleAdminResetPin(syncFolder, body) {
  const authRes = requireAdmin(body);
  if (!authRes.ok) return jsonResponse(authRes);

  const userId = sanitizeSafeId(body.userId);
  const temporaryPin = String(body.temporaryPin || '');
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const pinCheck = validatePinServer(temporaryPin, false);
  if (!pinCheck.ok) {
    return jsonResponse(pinCheck);
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const file = findFileByName(syncFolder, userId + '.json');
    if (!file) {
      return jsonResponse({ ok: false, error: 'Profil élève introuvable.' });
    }

    const authMap = readAuthMap(syncFolder);
    const prev = authMap[userId];
    const nowIso = new Date().toISOString();
    const salt = generateSalt();

    authMap[userId] = {
      salt: salt,
      pinHash: hashPin(temporaryPin, salt),
      pinVersion: prev && prev.pinVersion ? prev.pinVersion + 1 : 1,
      mustChangePin: true,
      allowRenameOnFirstLogin:
        typeof body.allowRenameOnFirstLogin === 'boolean'
          ? body.allowRenameOnFirstLogin
          : Boolean(prev && prev.allowRenameOnFirstLogin),
      createdAt: (prev && prev.createdAt) || nowIso,
      updatedAt: nowIso,
    };
    writeAuthMap(syncFolder, authMap);
    clearPinFailures(userId);

    return jsonResponse({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function handleAdminDeleteUser(rootFolder, syncFolder, body) {
  const authRes = requireAdmin(body);
  if (!authRes.ok) return jsonResponse(authRes);

  const userId = sanitizeSafeId(body.userId);
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const jsonFile = findFileByName(syncFolder, userId + '.json');
    if (jsonFile) {
      try {
        const record = JSON.parse(jsonFile.getBlob().getDataAsString('UTF-8'));
        const studentName = record && record.state && record.state.profile && record.state.profile.name;
        if (studentName) {
          const mdFile = findFileByName(rootFolder, sanitizeMdFilename(studentName));
          if (mdFile) {
            mdFile.setTrashed(true);
          }
        }
      } catch (ignore) {
        // Ignore malformed file
      }
      jsonFile.setTrashed(true);
    }

    const authMap = readAuthMap(syncFolder);
    if (authMap[userId]) {
      delete authMap[userId];
      writeAuthMap(syncFolder, authMap);
    }
    clearPinFailures(userId);

    return jsonResponse({ ok: true });
  } finally {
    lock.releaseLock();
  }
}

function handleAdminUpdateUserAdventure(rootFolder, syncFolder, body) {
  const authRes = requireAdmin(body);
  if (!authRes.ok) return jsonResponse(authRes);

  const userId = sanitizeSafeId(body.userId);
  if (!userId) {
    return jsonResponse({ ok: false, error: 'Identifiant élève manquant.' });
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const file = findFileByName(syncFolder, userId + '.json');
    if (!file) {
      return jsonResponse({ ok: false, error: 'Profil élève introuvable.' });
    }

    const record = JSON.parse(file.getBlob().getDataAsString('UTF-8'));
    if (!record.state) record.state = {};
    if (!record.state.adventure) record.state.adventure = {};

    record.state.adventure.freeAccessMode = Boolean(body.freeAccessMode);
    record.state.adventure.overrideUnlockedIslands = Array.isArray(body.overrideUnlockedIslands)
      ? body.overrideUnlockedIslands.filter(function (id) {
          return typeof id === 'string' && id !== 'island-1';
        })
      : [];
    record.updatedAt = new Date().toISOString();

    upsertTextFile(syncFolder, userId + '.json', JSON.stringify(record, null, 2));

    if (typeof body.markdown === 'string' && body.markdown.trim() && record.state.profile && record.state.profile.name) {
      upsertTextFile(
        rootFolder,
        sanitizeMdFilename(record.state.profile.name),
        body.markdown,
      );
    }

    return jsonResponse({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
