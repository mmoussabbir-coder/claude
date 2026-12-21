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
  MAX_SHARED_WORLD_ROOMS,
  decodeSharedWorld,
  encodeWorldMetadataForShare,
  encodeWorldRoomForShare,
  formatWorldCode,
  generateShareCode,
  isValidShareCode,
  makeWorldRoomKey,
  normalizeShareCode,
  type SharedVisibility,
  type SharedWorldSummary,
} from './shareCode';
import type { WorldData, ZoneId } from './types';

const COLLECTION = 'sharedWorlds';
const ROOMS_SUBCOLLECTION = 'rooms';
const WRITE_BATCH_SIZE = 8;

function toWorldSummary(data: Record<string, unknown>): SharedWorldSummary {
  const ts = data.createdAt as Timestamp | undefined;
  const createdAtMs = ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
  return {
    code: String(data.code || ''),
    ownerUid: String(data.ownerUid || ''),
    authorName: String(data.authorName || 'Pilote'),
    name: String(data.name || 'Monde partagé'),
    startRoomId: String(data.startRoomId || ''),
    startZone: Math.max(0, Math.min(9, Number(data.startZone) || 0)) as ZoneId,
    roomCount: Math.max(0, Math.round(Number(data.roomCount) || 0)),
    visibility: data.visibility === 'unlisted' ? 'unlisted' : 'public',
    plays: Number(data.plays) || 0,
    createdAtMs,
  };
}

export async function publishSharedWorld(
  world: WorldData,
  opts: {
    authorName: string;
    visibility: SharedVisibility;
    existingCode?: string;
    onProgress?: (done: number, total: number) => void;
  }
): Promise<{ code: string; formattedCode: string; visibility: SharedVisibility; roomCount: number }> {
  const user = auth.currentUser;
  if (!user) throw new Error('AUTH_REQUIRED');
  if (!user.emailVerified) throw new Error('EMAIL_NOT_VERIFIED');
  if (!world.rooms || world.rooms.length === 0) throw new Error('WORLD_EMPTY');
  if (world.rooms.length > MAX_SHARED_WORLD_ROOMS) throw new Error('WORLD_TOO_MANY_ROOMS');

  const totalRooms = world.rooms.length;
  let code = '';
  let previousRoomCount = 0;
  let isUpdate = false;

  const candidateExisting = opts.existingCode ? normalizeShareCode(opts.existingCode) : '';
  if (candidateExisting && isValidShareCode(candidateExisting)) {
    const path = `${COLLECTION}/${candidateExisting}`;
    try {
      const snap = await getDoc(doc(db, COLLECTION, candidateExisting));
      if (snap.exists() && snap.data().ownerUid === user.uid) {
        code = candidateExisting;
        previousRoomCount = Math.max(0, Math.round(Number(snap.data().roomCount) || 0));
        isUpdate = true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, path);
    }
  }

  if (!code) {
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
  }
  if (!code) throw new Error('CODE_GENERATION_FAILED');

  const meta = encodeWorldMetadataForShare(world, {
    code,
    ownerUid: user.uid,
    authorName: opts.authorName || user.displayName || 'Pilote',
    visibility: opts.visibility,
  });

  const worldRef = doc(db, COLLECTION, code);
  const worldPath = `${COLLECTION}/${code}`;

  if (isUpdate) {
    try {
      await updateDoc(worldRef, {
        authorName: meta.authorName,
        name: meta.name,
        startRoomId: meta.startRoomId,
        startZone: meta.startZone,
        startAbilities: meta.startAbilities,
        roomCount: meta.roomCount,
        cutscenes: meta.cutscenes,
        visibility: meta.visibility,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, worldPath);
    }
  } else {
    try {
      await setDoc(worldRef, {
        ...meta,
        plays: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, worldPath);
    }
  }

  // Write each room document in bounded chunks so large multi-room worlds never hit the 1 MiB doc limit.
  opts.onProgress?.(0, totalRooms);
  for (let start = 0; start < totalRooms; start += WRITE_BATCH_SIZE) {
    const slice = world.rooms.slice(start, start + WRITE_BATCH_SIZE);
    await Promise.all(
      slice.map(async (room, offset) => {
        const idx = start + offset;
        const roomPayload = encodeWorldRoomForShare(room, idx);
        const roomPath = `${COLLECTION}/${code}/${ROOMS_SUBCOLLECTION}/${roomPayload.roomKey}`;
        try {
          await setDoc(doc(db, COLLECTION, code, ROOMS_SUBCOLLECTION, roomPayload.roomKey), {
            ...roomPayload,
            ownerUid: user.uid,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, roomPath);
        }
      })
    );
    opts.onProgress?.(Math.min(totalRooms, start + slice.length), totalRooms);
  }

  // Clean up any leftover room docs if the updated world has fewer rooms than before.
  if (isUpdate && previousRoomCount > totalRooms) {
    for (let idx = totalRooms; idx < previousRoomCount; idx++) {
      const staleKey = makeWorldRoomKey(idx);
      const stalePath = `${COLLECTION}/${code}/${ROOMS_SUBCOLLECTION}/${staleKey}`;
      try {
        await deleteDoc(doc(db, COLLECTION, code, ROOMS_SUBCOLLECTION, staleKey));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, stalePath);
      }
    }
  }

  return {
    code,
    formattedCode: formatWorldCode(code),
    visibility: opts.visibility,
    roomCount: totalRooms,
  };
}

export async function fetchSharedWorldByCode(
  rawCode: string
): Promise<{ ok: true; world: WorldData; summary: SharedWorldSummary } | { ok: false; error: 'invalid' | 'not_found' | 'corrupted' }> {
  const code = normalizeShareCode(rawCode);
  if (!isValidShareCode(code)) return { ok: false, error: 'invalid' };
  const worldPath = `${COLLECTION}/${code}`;
  let meta: Record<string, unknown> | undefined;
  try {
    const snap = await getDoc(doc(db, COLLECTION, code));
    if (!snap.exists()) return { ok: false, error: 'not_found' };
    meta = snap.data() as Record<string, unknown>;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, worldPath);
  }

  let roomDocs: Array<Record<string, unknown>> = [];
  const roomsPath = `${COLLECTION}/${code}/${ROOMS_SUBCOLLECTION}`;
  try {
    const roomsSnap = await getDocs(
      query(collection(db, COLLECTION, code, ROOMS_SUBCOLLECTION), limit(MAX_SHARED_WORLD_ROOMS))
    );
    roomDocs = roomsSnap.docs.map((d) => d.data() as Record<string, unknown>);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, roomsPath);
  }

  const decoded = decodeSharedWorld(meta, roomDocs);
  if (!decoded.ok) return { ok: false, error: 'corrupted' };

  const user = auth.currentUser;
  if (user?.emailVerified) {
    const nextPlays = (Number(meta.plays) || 0) + 1;
    updateDoc(doc(db, COLLECTION, code), {
      plays: nextPlays,
      updatedAt: serverTimestamp(),
    }).catch(() => {
      // Non-blocking play counter increment
    });
  }

  return { ok: true, world: decoded.world, summary: toWorldSummary(meta) };
}

export async function listPublicSharedWorlds(maxCount = 20): Promise<SharedWorldSummary[]> {
  try {
    const q = query(
      collection(db, COLLECTION),
      where('visibility', '==', 'public'),
      limit(Math.max(1, Math.min(30, maxCount)))
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => toWorldSummary(d.data() as Record<string, unknown>))
      .sort((a, b) => b.createdAtMs - a.createdAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, COLLECTION);
  }
}

export async function deleteSharedWorld(rawCode: string): Promise<void> {
  const code = normalizeShareCode(rawCode);
  if (!isValidShareCode(code)) return;
  const roomsPath = `${COLLECTION}/${code}/${ROOMS_SUBCOLLECTION}`;
  try {
    // Delete room subcollection documents while parent still exists (Master Gate rule).
    const roomsSnap = await getDocs(
      query(collection(db, COLLECTION, code, ROOMS_SUBCOLLECTION), limit(MAX_SHARED_WORLD_ROOMS))
    );
    for (let i = 0; i < roomsSnap.docs.length; i += WRITE_BATCH_SIZE) {
      const batch = roomsSnap.docs.slice(i, i + WRITE_BATCH_SIZE);
      await Promise.all(batch.map((d) => deleteDoc(d.ref)));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, roomsPath);
  }
  const worldPath = `${COLLECTION}/${code}`;
  try {
    await deleteDoc(doc(db, COLLECTION, code));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, worldPath);
  }
}
