import { ensureRotationsGrid, MAX_COLS, MAX_ROWS, MIN_COLS, MIN_ROWS, nextEntityId, parseLevelJson } from './levelSchema';
import { isGameStyle } from './style';
import { CutsceneSequence, LevelAbilities, LevelData, PlacedEntity, Rotation, WorldData, WorldRoom, ZoneId } from './types';

// Excludes ambiguous characters (0, O, 1, I) so codes are easy to read aloud and type.
export const SHARE_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const SHARE_CODE_REGEX = /^[A-HJ-NP-Z2-9]{6}$/;
export const MAX_SHARED_ENTITIES = 200;
export const MAX_SHARED_WORLD_ROOMS = 120;
export const MAX_SHARED_WORLD_CUTSCENES = 16;
export const MAX_SHARED_CUTSCENE_STEPS = 30;

/**
 * The look of a room travels among its entities: the online rules accept no field they do not know, and a game
 * that has never heard of looks skips an entity it cannot place.
 */
const STYLE_NOTE = 'room_style';

export type SharedVisibility = 'public' | 'unlisted';

export interface SharedLevelPayload {
  code: string;
  ownerUid: string;
  authorName: string;
  name: string;
  hint: string;
  zone: number;
  cols: number;
  rows: number;
  visibility: SharedVisibility;
  abilities: LevelAbilities;
  tilesRows: string[];
  wiresRows: string[];
  rotationsRows: string[];
  entities: Array<Record<string, unknown>>;
}

export interface SharedLevelSummary {
  code: string;
  ownerUid: string;
  authorName: string;
  name: string;
  hint: string;
  zone: ZoneId;
  cols: number;
  rows: number;
  visibility: SharedVisibility;
  plays: number;
  createdAtMs: number;
}

export interface SharedWorldSummary {
  code: string;
  ownerUid: string;
  authorName: string;
  name: string;
  startRoomId: string;
  startZone: ZoneId;
  roomCount: number;
  visibility: SharedVisibility;
  plays: number;
  createdAtMs: number;
}

export interface SharedWorldMetadataPayload {
  code: string;
  ownerUid: string;
  authorName: string;
  name: string;
  startRoomId: string;
  startZone: number;
  startAbilities: LevelAbilities;
  roomCount: number;
  cutscenes: CutsceneSequence[];
  visibility: SharedVisibility;
}

export interface SharedWorldRoomPayload {
  roomKey: string;
  roomId: string;
  name: string;
  hint: string;
  zone: number;
  cols: number;
  rows: number;
  worldCol: number;
  worldRow: number;
  abilities: LevelAbilities;
  tilesRows: string[];
  wiresRows: string[];
  rotationsRows: string[];
  entities: Array<Record<string, unknown>>;
}

/**
 * The 6 letters of a code, without its GP- / GW- prefix. The prefix is only taken off when it is one:
 * a code drawn at random can itself start with GP or GW (GWFGU3), and must stay whole.
 */
export function normalizeShareCode(raw: string): string {
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  return clean.length > 6 && /^(?:GP|GW)/.test(clean) ? clean.slice(2) : clean;
}

export function detectShareCodeKind(raw: string): 'level' | 'world' | 'unknown' {
  const clean = raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length <= 6) return 'unknown';
  if (clean.startsWith('GW')) return 'world';
  if (clean.startsWith('GP')) return 'level';
  return 'unknown';
}

export function formatShareCode(code: string): string {
  const clean = normalizeShareCode(code);
  return clean.length === 6 ? `GP-${clean}` : clean;
}

export function formatWorldCode(code: string): string {
  const clean = normalizeShareCode(code);
  return clean.length === 6 ? `GW-${clean}` : clean;
}

export function isValidShareCode(code: string): boolean {
  return SHARE_CODE_REGEX.test(code);
}

export function generateShareCode(): string {
  let out = '';
  const len = SHARE_CODE_ALPHABET.length;
  for (let i = 0; i < 6; i++) {
    let idx = Math.floor(Math.random() * len);
    if (typeof globalThis.crypto?.getRandomValues === 'function') {
      const buf = new Uint32Array(1);
      globalThis.crypto.getRandomValues(buf);
      idx = buf[0] % len;
    }
    out += SHARE_CODE_ALPHABET[idx];
  }
  return out;
}

function encodeTileId(v: number): string {
  const id = Math.max(0, Math.min(61, Math.round(Number(v) || 0)));
  // One character per block: 0-9, a-z, then A-Z from 36 on.
  return id < 36 ? id.toString(36) : String.fromCharCode(65 + id - 36);
}

function decodeTileChar(ch: string): number {
  if (ch >= 'A' && ch <= 'Z') return ch.charCodeAt(0) - 65 + 36;
  const parsed = parseInt(ch, 36);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 35 ? parsed : 0;
}

function sanitizeEntityForCloud(e: PlacedEntity, cols: number, rows: number): Record<string, unknown> {
  const clean: Record<string, unknown> = {
    id: String(e.id || nextEntityId('sh')).slice(0, 64),
    kind: e.kind,
    col: Math.max(0, Math.min(cols - 1, Math.round(Number(e.col) || 0))),
    row: Math.max(0, Math.min(rows - 1, Math.round(Number(e.row) || 0))),
    rotation: ((((Number(e.rotation) || 0) % 4) + 4) % 4) as Rotation,
  };
  if (typeof e.targetRoomId === 'string' && e.targetRoomId) clean.targetRoomId = e.targetRoomId.slice(0, 64);
  if (typeof e.targetDoorId === 'string' && e.targetDoorId) clean.targetDoorId = e.targetDoorId.slice(0, 64);
  if (typeof e.doorLabel === 'string' && e.doorLabel) clean.doorLabel = e.doorLabel.slice(0, 40);
  if (typeof e.abilityKey === 'string' && e.abilityKey) clean.abilityKey = e.abilityKey;
  if (typeof e.cutsceneId === 'string' && e.cutsceneId) clean.cutsceneId = e.cutsceneId.slice(0, 64);
  if (typeof e.moveDist === 'number' && Number.isFinite(e.moveDist)) {
    clean.moveDist = Math.max(0.2, Math.min(12, Math.round(e.moveDist * 100) / 100));
  }
  if (e.craft === 'balloon' || e.craft === 'trapeze') clean.craft = e.craft;
  if (typeof e.phase === 'number' && Number.isFinite(e.phase)) clean.phase = Math.max(0, Math.min(6.3, Math.round(e.phase * 100) / 100));
  if (typeof e.moveSpeed === 'number' && Number.isFinite(e.moveSpeed)) {
    clean.moveSpeed = Math.max(0.1, Math.min(6, Math.round(e.moveSpeed * 100) / 100));
  }
  if (typeof e.arcDeg === 'number' && Number.isFinite(e.arcDeg)) {
    clean.arcDeg = Math.max(15, Math.min(360, Math.round(e.arcDeg)));
  }
  if (typeof e.arcRadius === 'number' && Number.isFinite(e.arcRadius)) {
    clean.arcRadius = Math.max(0.4, Math.min(10, Math.round(e.arcRadius * 100) / 100));
  }
  if (typeof e.playerSlot === 'number' && Number.isFinite(e.playerSlot)) {
    clean.playerSlot = Math.max(2, Math.min(8, Math.round(e.playerSlot)));
  }
  if (e.side === 0 || e.side === 1) clean.side = e.side;
  return clean;
}

export function encodeLevelForShare(
  level: LevelData,
  meta: {
    code: string;
    ownerUid: string;
    authorName: string;
    visibility: SharedVisibility;
  }
): SharedLevelPayload {
  const cols = Math.max(MIN_COLS, Math.min(MAX_COLS, Math.round(level.cols)));
  const rows = Math.max(MIN_ROWS, Math.min(MAX_ROWS, Math.round(level.rows)));
  const rots = ensureRotationsGrid(level);

  const tilesRows: string[] = [];
  const wiresRows: string[] = [];
  const rotationsRows: string[] = [];

  for (let r = 0; r < rows; r++) {
    let tStr = '';
    let wStr = '';
    const rVals: number[] = [];
    for (let c = 0; c < cols; c++) {
      tStr += encodeTileId(level.tiles[r]?.[c] ?? 0);
      const wVal = Math.max(0, Math.min(9, Math.round(Number(level.wires[r]?.[c] ?? 0) || 0)));
      wStr += String(wVal);
      rVals.push(Math.max(0, Math.round(Number(rots[r]?.[c] ?? 0) || 0)));
    }
    tilesRows.push(tStr);
    wiresRows.push(wStr);
    rotationsRows.push(rVals.join(','));
  }

  return {
    code: meta.code,
    ownerUid: meta.ownerUid,
    authorName: (meta.authorName.trim() || 'Pilote').slice(0, 40),
    name: (level.name.trim() || 'Custom Sector').slice(0, 42),
    hint: (level.hint || '').slice(0, 180),
    zone: Math.max(0, Math.min(9, Math.round(Number(level.zone) || 0))),
    cols,
    rows,
    visibility: meta.visibility,
    abilities: {
      gravityFlip: level.abilities.gravityFlip !== false,
      dash: level.abilities.dash !== false,
      freeze: level.abilities.freeze !== false,
      slowTime: Boolean(level.abilities.slowTime),
      magnet: Boolean(level.abilities.magnet),
      doubleJump: Boolean(level.abilities.doubleJump),
      hacking: Boolean(level.abilities.hacking),
      ...(level.abilities.envers ? { envers: true } : {}),
    },
    tilesRows,
    wiresRows,
    rotationsRows,
    entities: [
      ...(isGameStyle(level.style) ? [{ id: 'style', kind: STYLE_NOTE, col: 0, row: 0, rotation: 0, style: level.style }] : []),
      ...level.entities.map((e) => sanitizeEntityForCloud(e, cols, rows)),
    ].slice(0, MAX_SHARED_ENTITIES),
  };
}

export function decodeSharedLevel(data: Record<string, unknown>): { ok: true; level: LevelData } | { ok: false; error: string } {
  const cols = Number(data.cols);
  const rows = Number(data.rows);
  if (!Number.isInteger(cols) || cols < MIN_COLS || cols > MAX_COLS) {
    return { ok: false, error: 'Invalid shared level width.' };
  }
  if (!Number.isInteger(rows) || rows < MIN_ROWS || rows > MAX_ROWS) {
    return { ok: false, error: 'Invalid shared level height.' };
  }
  const tilesRows = data.tilesRows;
  const wiresRows = data.wiresRows;
  const rotationsRows = data.rotationsRows;
  if (
    !Array.isArray(tilesRows) ||
    tilesRows.length !== rows ||
    !Array.isArray(wiresRows) ||
    wiresRows.length !== rows ||
    !Array.isArray(rotationsRows) ||
    rotationsRows.length !== rows
  ) {
    return { ok: false, error: 'Shared level grid rows are corrupted.' };
  }

  const tiles: number[][] = [];
  const wires: number[][] = [];
  const rotations: number[][] = [];
  for (let r = 0; r < rows; r++) {
    const tStr = typeof tilesRows[r] === 'string' ? tilesRows[r] : '';
    const wStr = typeof wiresRows[r] === 'string' ? wiresRows[r] : '';
    const rParts = (typeof rotationsRows[r] === 'string' ? rotationsRows[r] : '').split(',');
    const tRow: number[] = [];
    const wRow: number[] = [];
    const rRow: number[] = [];
    for (let c = 0; c < cols; c++) {
      tRow.push(decodeTileChar(tStr[c] ?? '0'));
      const wv = parseInt(wStr[c] ?? '0', 10);
      wRow.push(Number.isFinite(wv) && wv >= 0 && wv <= 9 ? wv : 0);
      const rv = parseInt(rParts[c] ?? '0', 10);
      rRow.push(Number.isFinite(rv) && rv >= 0 ? rv : 0);
    }
    tiles.push(tRow);
    wires.push(wRow);
    rotations.push(rRow);
  }

  const code = typeof data.code === 'string' ? data.code : 'SHARED';
  return parseLevelJson(
    JSON.stringify({
      id: `shared_${code}`,
      name: typeof data.name === 'string' ? data.name : `Shared ${code}`,
      zone: data.zone,
      style: Array.isArray(data.entities) ? data.entities.find((e) => e?.kind === STYLE_NOTE)?.style : undefined,
      cols,
      rows,
      abilities: data.abilities,
      hint: typeof data.hint === 'string' ? data.hint : '',
      tiles,
      wires,
      rotations,
      entities: Array.isArray(data.entities) ? data.entities : [],
    })
  );
}

export function sanitizeAbilitiesForCloud(a?: Partial<LevelAbilities> | null): LevelAbilities {
  return {
    gravityFlip: a?.gravityFlip !== false,
    dash: a?.dash !== false,
    freeze: a?.freeze !== false,
    slowTime: Boolean(a?.slowTime),
    magnet: Boolean(a?.magnet),
    doubleJump: Boolean(a?.doubleJump),
    hacking: Boolean(a?.hacking),
    ...(a?.envers ? { envers: true } : {}),
  };
}

/** Recursively removes undefined values from plain objects and arrays so Firestore setDoc/updateDoc never throws. */
export function stripUndefinedDeep<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedDeep(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      out[k] = stripUndefinedDeep(v);
    }
    return out as T;
  }
  return value;
}

function sanitizeCutscenesForCloud(cutscenes: CutsceneSequence[] | undefined): CutsceneSequence[] {
  if (!Array.isArray(cutscenes)) return [];
  const out: CutsceneSequence[] = [];
  for (const seq of cutscenes.slice(0, MAX_SHARED_WORLD_CUTSCENES)) {
    if (!seq || typeof seq.id !== 'string' || !seq.id.trim()) continue;
    const steps: CutsceneSequence['steps'] = [];
    if (Array.isArray(seq.steps)) {
      for (const st of seq.steps.slice(0, MAX_SHARED_CUTSCENE_STEPS)) {
        if (!st || typeof st !== 'object') continue;
        const id = String(st.id || `st_${steps.length}`).slice(0, 40);
        if (st.type === 'dialogue') {
          steps.push({
            id,
            type: 'dialogue',
            speaker: st.speaker,
            name: String(st.name ?? '').slice(0, 40),
            text: String(st.text ?? '').slice(0, 260),
            ...(st.mood ? { mood: st.mood } : {}),
            ...(typeof st.accent === 'string' && st.accent ? { accent: st.accent.slice(0, 20) } : {}),
          });
        } else if (st.type === 'camera') {
          steps.push({
            id,
            type: 'camera',
            col: Number(st.col) || 0,
            row: Number(st.row) || 0,
            ...(typeof st.zoom === 'number' && Number.isFinite(st.zoom) ? { zoom: st.zoom } : {}),
            ...(typeof st.durationSec === 'number' && Number.isFinite(st.durationSec) ? { durationSec: st.durationSec } : {}),
            ...(typeof st.holdSec === 'number' && Number.isFinite(st.holdSec) ? { holdSec: st.holdSec } : {}),
          });
        } else if (st.type === 'wait') {
          steps.push({
            id,
            type: 'wait',
            durationSec: Math.max(0.1, Math.min(30, Number(st.durationSec) || 1)),
          });
        } else if (st.type === 'title_card') {
          steps.push({
            id,
            type: 'title_card',
            title: String(st.title ?? '').slice(0, 80),
            ...(st.kicker ? { kicker: String(st.kicker).slice(0, 40) } : {}),
            ...(st.subtitle ? { subtitle: String(st.subtitle).slice(0, 120) } : {}),
            ...(typeof st.zone === 'number' ? { zone: Math.max(0, Math.min(9, Math.round(st.zone))) as ZoneId } : {}),
            ...(typeof st.durationSec === 'number' && Number.isFinite(st.durationSec) ? { durationSec: st.durationSec } : {}),
          });
        } else if (st.type === 'cg_card') {
          steps.push({
            id,
            type: 'cg_card',
            title: String(st.title ?? '').slice(0, 80),
            subtitle: String(st.subtitle ?? '').slice(0, 140),
            ...(typeof st.zone === 'number' ? { zone: Math.max(0, Math.min(9, Math.round(st.zone))) as ZoneId } : {}),
            ...(typeof st.durationSec === 'number' && Number.isFinite(st.durationSec) ? { durationSec: st.durationSec } : {}),
          });
        } else if (st.type === 'fx') {
          steps.push(
            stripUndefinedDeep({
              id,
              type: 'fx',
              effect: st.effect,
              ...(typeof st.col === 'number' && Number.isFinite(st.col) ? { col: st.col } : {}),
              ...(typeof st.row === 'number' && Number.isFinite(st.row) ? { row: st.row } : {}),
              ...(typeof st.color === 'string' && st.color ? { color: st.color.slice(0, 24) } : {}),
              ...(typeof st.durationSec === 'number' && Number.isFinite(st.durationSec) ? { durationSec: st.durationSec } : {}),
            })
          );
        } else if (st.type === 'actor') {
          steps.push(
            stripUndefinedDeep({
              id,
              type: 'actor',
              ...(st.action ? { action: st.action } : {}),
              ...(typeof st.targetCol === 'number' && Number.isFinite(st.targetCol) ? { targetCol: st.targetCol } : {}),
              ...(st.facing === 1 || st.facing === -1 ? { facing: st.facing } : {}),
              ...(typeof st.moveDx === 'number' && Number.isFinite(st.moveDx) ? { moveDx: st.moveDx } : {}),
              ...(typeof st.durationSec === 'number' && Number.isFinite(st.durationSec) ? { durationSec: st.durationSec } : {}),
            })
          );
        } else if (st.type === 'media_video') {
          steps.push(
            stripUndefinedDeep({
              id,
              type: 'media_video',
              ...(typeof st.title === 'string' && st.title ? { title: st.title.slice(0, 64) } : {}),
              ...(typeof st.mediaId === 'string' && st.mediaId ? { mediaId: st.mediaId.slice(0, 80) } : {}),
              ...(typeof st.url === 'string' && st.url ? { url: st.url.slice(0, 500) } : {}),
              ...(typeof st.caption === 'string' && st.caption ? { caption: st.caption.slice(0, 220) } : {}),
              ...(typeof st.muted === 'boolean' ? { muted: st.muted } : {}),
            })
          );
        } else if (st.type === 'media_image') {
          steps.push(
            stripUndefinedDeep({
              id,
              type: 'media_image',
              ...(typeof st.title === 'string' && st.title ? { title: st.title.slice(0, 64) } : {}),
              ...(typeof st.mediaId === 'string' && st.mediaId ? { mediaId: st.mediaId.slice(0, 80) } : {}),
              ...(typeof st.url === 'string' && st.url ? { url: st.url.slice(0, 500) } : {}),
              ...(typeof st.audioMediaId === 'string' && st.audioMediaId ? { audioMediaId: st.audioMediaId.slice(0, 80) } : {}),
              ...(typeof st.durationSec === 'number' && Number.isFinite(st.durationSec) ? { durationSec: st.durationSec } : {}),
              ...(typeof st.caption === 'string' && st.caption ? { caption: st.caption.slice(0, 220) } : {}),
              ...(st.pan ? { pan: st.pan } : {}),
            })
          );
        }
      }
    }
    out.push({
      id: seq.id.trim().slice(0, 64),
      title: String(seq.title ?? 'Cutscene').slice(0, 60),
      steps,
    });
  }
  return stripUndefinedDeep(out);
}

export function makeWorldRoomKey(index: number): string {
  return `r${String(index).padStart(3, '0')}`;
}

export function encodeWorldRoomForShare(room: WorldRoom, index: number): SharedWorldRoomPayload {
  const encoded = encodeLevelForShare(room.level, {
    code: 'AAAAAA',
    ownerUid: 'tmp',
    authorName: 'tmp',
    visibility: 'public',
  });
  return stripUndefinedDeep({
    roomKey: makeWorldRoomKey(index),
    roomId: String(room.level.id || `room_${index}`).slice(0, 64),
    name: encoded.name,
    hint: encoded.hint,
    zone: encoded.zone,
    cols: encoded.cols,
    rows: encoded.rows,
    worldCol: Math.max(-5000, Math.min(5000, Math.round(Number(room.worldCol) || 0))),
    worldRow: Math.max(-5000, Math.min(5000, Math.round(Number(room.worldRow) || 0))),
    abilities: encoded.abilities,
    tilesRows: encoded.tilesRows,
    wiresRows: encoded.wiresRows,
    rotationsRows: encoded.rotationsRows,
    entities: encoded.entities,
  });
}

export function encodeWorldMetadataForShare(
  world: WorldData,
  meta: {
    code: string;
    ownerUid: string;
    authorName: string;
    visibility: SharedVisibility;
  }
): SharedWorldMetadataPayload {
  const boundedRooms = world.rooms.slice(0, MAX_SHARED_WORLD_ROOMS);
  const startRoom = boundedRooms.find((r) => r.level.id === world.startRoomId) ?? boundedRooms[0];
  return stripUndefinedDeep({
    code: meta.code,
    ownerUid: meta.ownerUid,
    authorName: (meta.authorName.trim() || 'Pilote').slice(0, 40),
    name: (world.name.trim() || 'Monde partagé').slice(0, 44),
    startRoomId: String(startRoom?.level.id || world.startRoomId || 'room_0').slice(0, 64),
    startZone: Math.max(0, Math.min(9, Math.round(Number(startRoom?.level.zone) || 0))),
    startAbilities: sanitizeAbilitiesForCloud(world.startAbilities),
    roomCount: boundedRooms.length,
    cutscenes: sanitizeCutscenesForCloud(world.cutscenes),
    visibility: meta.visibility,
  });
}

export function decodeSharedWorld(
  meta: Record<string, unknown>,
  roomDocs: Array<Record<string, unknown>>
): { ok: true; world: WorldData } | { ok: false; error: string } {
  if (!Array.isArray(roomDocs) || roomDocs.length === 0) {
    return { ok: false, error: 'Shared world contains no rooms.' };
  }
  const sorted = [...roomDocs].sort((a, b) => String(a.roomKey ?? '').localeCompare(String(b.roomKey ?? '')));
  const rooms: WorldRoom[] = [];
  for (const docData of sorted) {
    const decoded = decodeSharedLevel({
      ...docData,
      code: typeof docData.roomId === 'string' && docData.roomId ? docData.roomId : String(docData.roomKey ?? 'room'),
    });
    if (!decoded.ok) {
      return { ok: false, error: decoded.error };
    }
    const level: LevelData = {
      ...decoded.level,
      id: typeof docData.roomId === 'string' && docData.roomId ? docData.roomId : decoded.level.id,
    };
    rooms.push({
      level,
      worldCol: Number.isFinite(Number(docData.worldCol)) ? Math.round(Number(docData.worldCol)) : 0,
      worldRow: Number.isFinite(Number(docData.worldRow)) ? Math.round(Number(docData.worldRow)) : 0,
    });
  }
  const code = typeof meta.code === 'string' ? meta.code : 'WORLD';
  const requestedStart = typeof meta.startRoomId === 'string' ? meta.startRoomId : '';
  const startRoomId = rooms.some((r) => r.level.id === requestedStart) ? requestedStart : rooms[0].level.id;
  const cutscenes = sanitizeCutscenesForCloud(meta.cutscenes as CutsceneSequence[] | undefined);
  return {
    ok: true,
    world: {
      id: `shared_world_${code}`,
      name: typeof meta.name === 'string' && meta.name.trim() ? meta.name.trim() : `World ${code}`,
      startRoomId,
      startAbilities: sanitizeAbilitiesForCloud(meta.startAbilities as Partial<LevelAbilities> | undefined),
      rooms,
      cutscenes,
      isBuiltIn: false,
      updatedAt: Date.now(),
    },
  };
}

