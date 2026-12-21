import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import {
  decodeSharedLevel,
  encodeLevelForShare,
  formatShareCode,
  generateShareCode,
  isValidShareCode,
  normalizeShareCode,
  type SharedLevelSummary,
  type SharedVisibility,
} from './shareCode';
import type { LevelData, ZoneId } from './types';

const COLLECTION = 'sharedLevels';

function toSummary(data: Record<string, unknown>): SharedLevelSummary {
  const ts = data.createdAt as Timestamp | undefined;
  const createdAtMs = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
  return {
    code: String(data.code || ''),
    ownerUid: String(data.ownerUid || ''),
    authorName: String(data.authorName || 'Pilote'),
    name: String(data.name || 'Custom Sector'),
    hint: String(data.hint || ''),
    zone: Math.max(0, Math.min(9, Number(data.zone) || 0)) as ZoneId,
    cols: Number(data.cols) || 24,
    rows: Number(data.rows) || 14,
    visibility: data.visibility === 'unlisted' ? 'unlisted' : 'public',
    plays: Number(data.plays) || 0,
    createdAtMs,
  };
}

export async function publishSharedLevel(
  level: LevelData,
  opts: {
    authorName: string;
    visibility: SharedVisibility;
    existingCode?: string;
  }
): Promise<{ code: string; formattedCode: string; visibility: SharedVisibility }> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('AUTH_REQUIRED');
  }
  if (!user.emailVerified) {
    throw new Error('EMAIL_NOT_VERIFIED');
  }

  let code = opts.existingCode ? normalizeShareCode(opts.existingCode) : '';
  if (code && isValidShareCode(code)) {
    const path = `${COLLECTION}/${code}`;
    try {
      const ref = doc(db, COLLECTION, code);
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data().ownerUid === user.uid) {
        const payload = encodeLevelForShare(level, {
          code,
          ownerUid: user.uid,
          authorName: opts.authorName || user.displayName || 'Pilote',
          visibility: opts.visibility,
        });
        await updateDoc(ref, {
          authorName: payload.authorName,
          name: payload.name,
          hint: payload.hint,
          zone: payload.zone,
          cols: payload.cols,
          rows: payload.rows,
          visibility: payload.visibility,
          abilities: payload.abilities,
          tilesRows: payload.tilesRows,
          wiresRows: payload.wiresRows,
          rotationsRows: payload.rotationsRows,
          entities: payload.entities,
          updatedAt: serverTimestamp(),
        });
        return { code, formattedCode: formatShareCode(code), visibility: opts.visibility };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  // Pick a fresh collision-free 6-character code
  code = '';
  for (let attempt = 0; attempt < 6; attempt++) {
    const candidate = generateShareCode();
    const path = `${COLLECTION}/${candidate}`;
    try {
      const snap = await getDoc(doc(db, COLLECTION, candidate));
      if (!snap.exists()) {
        code = candidate;
        break;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }
  if (!code) {
    throw new Error('CODE_GENERATION_FAILED');
  }

  const path = `${COLLECTION}/${code}`;
  const payload = encodeLevelForShare(level, {
    code,
    ownerUid: user.uid,
    authorName: opts.authorName || user.displayName || 'Pilote',
    visibility: opts.visibility,
  });

  try {
    await setDoc(doc(db, COLLECTION, code), {
      ...payload,
      plays: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return { code, formattedCode: formatShareCode(code), visibility: opts.visibility };
}

export async function fetchSharedLevelByCode(
  rawCode: string
): Promise<{ ok: true; level: LevelData; summary: SharedLevelSummary } | { ok: false; error: 'invalid' | 'not_found' | 'corrupted' }> {
  const code = normalizeShareCode(rawCode);
  if (!isValidShareCode(code)) {
    return { ok: false, error: 'invalid' };
  }
  const path = `${COLLECTION}/${code}`;
  let data: Record<string, unknown> | undefined;
  try {
    const snap = await getDoc(doc(db, COLLECTION, code));
    if (!snap.exists()) {
      return { ok: false, error: 'not_found' };
    }
    data = snap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  const decoded = decodeSharedLevel(data);
  if (!decoded.ok) {
    return { ok: false, error: 'corrupted' };
  }

  // Increment plays counter best-effort when signed in with verified account
  const user = auth.currentUser;
  if (user?.emailVerified) {
    const nextPlays = (Number(data.plays) || 0) + 1;
    updateDoc(doc(db, COLLECTION, code), {
      plays: nextPlays,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking telemetry increment
    });
  }

  return { ok: true, level: decoded.level, summary: toSummary(data) };
}

export async function listPublicSharedLevels(maxCount = 20): Promise<SharedLevelSummary[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('visibility', '==', 'public'),
      limit(Math.max(1, Math.min(30, maxCount)))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => toSummary(d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function listMySharedLevels(ownerUid: string): Promise<SharedLevelSummary[]> {
  if (!ownerUid) return [];
  try {
    const q = query(
      collection(db, COLLECTION),
      where('visibility', '==', 'public'),
      where('ownerUid', '==', ownerUid),
      limit(20)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => toSummary(d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function deleteSharedLevel(rawCode: string): Promise<void> {
  const code = normalizeShareCode(rawCode);
  if (!isValidShareCode(code)) return;
  const path = `${COLLECTION}/${code}`;
  try {
    await deleteDoc(doc(db, COLLECTION, code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function describeFirebaseError(err: unknown, fr: boolean): string {
  const raw = err instanceof Error ? err.message : String(err ?? '');
  let detail = raw;
  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string') detail = parsed.error;
  } catch {
    // Plain error message
  }
  const lower = detail.toLowerCase();
  if (raw === 'AUTH_REQUIRED') {
    return fr
      ? 'Connecte-toi avec Google pour publier dans la communauté.'
      : 'Sign in with Google to publish to the community.';
  }
  if (raw === 'EMAIL_NOT_VERIFIED') {
    return fr
      ? 'Ton adresse e-mail Google doit être vérifiée pour publier.'
      : 'Your Google email address must be verified to publish.';
  }
  if (raw === 'WORLD_TOO_MANY_ROOMS') {
    return fr
      ? 'Ce monde dépasse la limite de 120 salles pour le partage cloud.'
      : 'This world exceeds the 120-room cloud sharing limit.';
  }
  if (raw === 'WORLD_EMPTY') {
    return fr ? 'Ce monde ne contient aucune salle.' : 'This world contains no rooms.';
  }
  if (lower.includes('popup-blocked')) {
    return fr
      ? 'Fenêtre Google bloquée par le navigateur. Autorise les pop-ups ou ouvre le jeu dans un nouvel onglet.'
      : 'Google sign-in popup was blocked. Allow pop-ups or open the app in a new tab.';
  }
  if (lower.includes('popup-closed-by-user') || lower.includes('cancelled-popup-request')) {
    return fr ? 'Connexion Google annulée.' : 'Google sign-in cancelled.';
  }
  if (lower.includes('unauthorized-domain')) {
    return fr
      ? 'Domaine non autorisé pour Google Sign-In. Ouvre l’application via son URL officielle.'
      : 'Unauthorized domain for Google Sign-In. Open the app via its official URL.';
  }
  if (lower.includes('failed-precondition') || lower.includes('requires an index')) {
    return fr
      ? 'Index Firestore requis pour cette requête. Actualise la page dans un instant.'
      : 'Firestore index required for this query. Please refresh in a moment.';
  }
  if (lower.includes('permission-denied') || lower.includes('missing or insufficient permissions')) {
    return fr
      ? 'Permission refusée par Firestore. Vérifie que tu es bien connecté avec un compte Google vérifié.'
      : 'Firestore permission denied. Verify you are signed in with a verified Google account.';
  }
  if (lower.includes('quota') || lower.includes('resource-exhausted')) {
    return fr
      ? 'Quota Firestore temporairement atteint. Réessaie plus tard.'
      : 'Firestore quota temporarily reached. Try again later.';
  }
  if (lower.includes('offline') || lower.includes('network')) {
    return fr
      ? 'Impossible de joindre Firestore. Vérifie ta connexion Internet.'
      : 'Could not reach Firestore. Check your Internet connection.';
  }
  return fr
    ? `Échec de l’opération (${detail.slice(0, 120) || 'erreur inconnue'}).`
    : `Operation failed (${detail.slice(0, 120) || 'unknown error'}).`;
}
