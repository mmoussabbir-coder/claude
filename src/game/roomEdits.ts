// Your own edits to the built-in campaign (the game's world).
//
// The campaign is rebuilt from code at every launch, so editing it in the studio used to save a
// separate copy that the campaign never saw. Edits are now stored piece by piece and laid over the
// campaign when it is built:
// - rooms you changed (content or place) or added replace the originals, rooms you deleted are left
//   out, and every room you never touched keeps following the game's own version;
// - a room name or hint you rewrote replaces the game's text (in every language);
// - cutscenes you changed or added replace the game's, cutscenes you deleted are left out;
// - the start room, if you moved it.

import { isCritter } from './simulation/critters';
import type { CutsceneSequence, LevelData, PlacedEntity, WorldCodeBase, WorldData, WorldRoom } from './types';
import { mirrorSaveToPlatform } from './platform';

const STORAGE_KEY = 'gravity_protocol_room_edits_v1';

interface RoomLabel {
  name?: string;
  hint?: string;
}

interface WorldEdits {
  /** Edited or added rooms, by room id (insertion order = order of added rooms). */
  rooms: Record<string, WorldRoom>;
  /** Ids of built-in rooms removed in the studio. */
  removed: string[];
  /** Room names / hints you rewrote, by room id. */
  labels?: Record<string, RoomLabel>;
  /** Edited or added cutscenes, by id. */
  cutscenes?: Record<string, CutsceneSequence>;
  /** Ids of built-in cutscenes removed in the studio. */
  removedCutscenes?: string[];
  /** Start room, when you changed it. */
  startRoomId?: string;
  /** Where the game had each stored room when you edited it ([col, row]): if the game moves it later, your copy moves with it. */
  basePos?: Record<string, [number, number]>;
}

type EditStore = Record<string, WorldEdits>;

function readStore(): EditStore {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as EditStore) : {};
  } catch {
    return {};
  }
}

function writeStore(store: EditStore): boolean {
  try {
    const json = JSON.stringify(store);
    localStorage.setItem(STORAGE_KEY, json);
    mirrorSaveToPlatform(STORAGE_KEY, json);
    return true;
  } catch {
    return false;
  }
}

const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

/** JSON with object keys sorted: the studio copies rooms with their fields in another order. */
function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, v: unknown) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v
  );
}

/** What counts as a change: the room's content and place, not its (translated) name or timestamps. */
function roomFingerprint(room: WorldRoom): string {
  const { name: _name, hint: _hint, updatedAt: _updatedAt, ...content } = room.level as LevelData & { updatedAt?: number };
  return stableJson({ content, col: room.worldCol, row: room.worldRow });
}

/** Short hash of a text (FNV-1a), to keep fingerprints small. */
function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + ':' + text.length.toString(36);
}

/** Fingerprints of the game's own version of a world (built from code, before your edits). */
export function codeBaseOf(world: WorldData): WorldCodeBase {
  return {
    rooms: Object.fromEntries(world.rooms.map((r) => [r.level.id, hashText(roomFingerprint(r))])),
    cutscenes: Object.fromEntries(world.cutscenes.map((c) => [c.id, hashText(stableJson(c))])),
    startRoomId: world.startRoomId,
    pos: Object.fromEntries(world.rooms.map((r) => [r.level.id, [r.worldCol, r.worldRow] as [number, number]])),
  };
}

/** A world's rooms as text (content and place), to tell whether anything changed since a save. */
export function worldContentPrint(world: WorldData): string {
  return world.rooms.map(roomFingerprint).join('\n');
}

/** Lays your rewritten room names / hints and cutscenes over the world (in place). */
export function applyTextEdits(world: WorldData): WorldData {
  const edits = readStore()[world.id];
  if (!edits) return world;
  for (const room of world.rooms) {
    const label = edits.labels?.[room.level.id];
    if (label?.name !== undefined) room.level.name = label.name;
    if (label?.hint !== undefined) room.level.hint = label.hint;
  }
  if (edits.cutscenes || edits.removedCutscenes) {
    const removed = new Set(edits.removedCutscenes ?? []);
    const known = new Set(world.cutscenes.map((c) => c.id));
    world.cutscenes = world.cutscenes
      .filter((c) => !removed.has(c.id))
      .map((c) => (edits.cutscenes?.[c.id] ? copy(edits.cutscenes[c.id]) : c));
    for (const [id, cs] of Object.entries(edits.cutscenes ?? {})) {
      if (!known.has(id)) world.cutscenes.push(copy(cs));
    }
  }
  return world;
}

/** Rooms whose stored copy no longer fitted the game's plan at the last build, by world id (see applyRoomEdits). */
const staleRoomEdits = new Map<string, string[]>();

/** Edited rooms set aside at the last build of that world because they overlapped other rooms. */
export function staleRoomEditsOf(worldId: string): string[] {
  return staleRoomEdits.get(worldId) ?? [];
}

const overlaps = (a: WorldRoom, b: WorldRoom): boolean =>
  a.worldCol < b.worldCol + b.level.cols &&
  a.worldCol + a.level.cols > b.worldCol &&
  a.worldRow < b.worldRow + b.level.rows &&
  a.worldRow + a.level.rows > b.worldRow;

/**
 * Lays the stored edits over a freshly built world (in place) and returns it.
 *
 * - A stored room follows the game when the game moves it (it keeps its offset from where the game
 *   had it when you edited it).
 * - A stored copy that overlaps another room, where the game's own rooms do not overlap, no longer
 *   fits the game's plan (the game was rebuilt around it, or it is a leftover of an old version).
 *   Overlapping rooms lose walls and floors, so that copy is set aside and the game's room is used;
 *   staleRoomEditsOf() names them for the studio.
 */
export function applyRoomEdits(world: WorldData): WorldData {
  const edits = readStore()[world.id];
  staleRoomEdits.delete(world.id);
  if (!edits) return world;
  const removed = new Set(edits.removed ?? []);
  const gameRooms = new Map(world.rooms.map((r) => [r.level.id, r]));
  const edited = new Set<string>();
  const place = (room: WorldRoom, id: string): WorldRoom => {
    const base = edits.basePos?.[id];
    const game = gameRooms.get(id);
    if (base && game) {
      room.worldCol += game.worldCol - base[0];
      room.worldRow += game.worldRow - base[1];
    }
    return room;
  };
  world.rooms = world.rooms
    .filter((r) => !removed.has(r.level.id))
    .map((r) => {
      const edit = edits.rooms?.[r.level.id];
      if (!edit?.level) return r;
      // Keep the game's name and hint (they follow the language) unless you rewrote them.
      const room = place(copy(edit), r.level.id);
      room.level.name = r.level.name;
      room.level.hint = r.level.hint;
      edited.add(r.level.id);
      return room;
    });
  for (const [id, edit] of Object.entries(edits.rooms ?? {})) {
    if (!gameRooms.has(id) && edit?.level) {
      world.rooms.push(copy(edit));
      edited.add(id);
    }
  }

  // Overlap guard: set aside stored copies of game rooms that now overlap a room they did not overlap
  // in the game's own plan, until none is left.
  const stale: string[] = [];
  for (let pass = 0; pass < world.rooms.length; pass++) {
    let changed = false;
    for (let i = 0; i < world.rooms.length; i++) {
      const room = world.rooms[i];
      const id = room.level.id;
      const game = gameRooms.get(id);
      if (!edited.has(id) || !game) continue;
      const clash = world.rooms.some((other) => {
        if (other === room || !overlaps(room, other)) return false;
        const otherGame = gameRooms.get(other.level.id);
        return !otherGame || !overlaps(game, otherGame);
      });
      if (!clash) continue;
      const back = { ...game, level: { ...game.level } };
      world.rooms[i] = back;
      edited.delete(id);
      stale.push(id);
      changed = true;
    }
    if (!changed) break;
  }
  if (stale.length) staleRoomEdits.set(world.id, stale);

  if (edits.startRoomId && world.rooms.some((r) => r.level.id === edits.startRoomId)) world.startRoomId = edits.startRoomId;
  return applyTextEdits(world);
}

/**
 * Rooms you had redrawn in an earlier campaign and that this one uses again under the same id: your drawing is kept
 * (walls, traps, objects), with the story and the tickets of this campaign on top. Only when the room still has its
 * size and its ways in and out. A room you have redrawn in this campaign since then goes first.
 */
export function carryRoomEdits(world: WorldData, from: readonly string[]): WorldData {
  const store = readStore();
  const own = store[world.id]?.rooms ?? {};
  world.rooms = world.rooms.map((game) => {
    const id = game.level.id;
    const mine = own[id] ? undefined : from.map((w) => store[w]?.rooms?.[id]).find((r) => r?.level?.tiles);
    if (!mine || mine.level.cols !== game.level.cols || mine.level.rows !== game.level.rows) return game;
    const edges = (l: LevelData) => l.tiles.map((row) => [row[0] === 0, row[l.cols - 1] === 0].join()).join('|');
    if (edges(mine.level) !== edges(game.level)) return game;
    const old = copy(mine.level);
    const kept = old.entities.filter((e) => e.kind !== 'story_trigger' && e.kind !== 'spawn');
    const free = (e: PlacedEntity) => old.tiles[e.row]?.[e.col] === 0 && !kept.some((k) => k.col === e.col && k.row === e.row);
    const added = game.level.entities.filter((e) => e.kind === 'story_trigger' || e.kind === 'spawn' || ((e.kind === 'shard' || isCritter(e.kind)) && free(e)));
    const { name, hint, zone, style, abilities, precision } = game.level;
    return { ...game, level: { ...old, name, hint, zone, style, abilities, precision, entities: [...kept, ...added] } };
  });
  return world;
}

/**
 * Compares the edited world with the game's version and stores what differs (replacing the previous
 * edits of that world). Returns how many things differ, or -1 if the browser refused to store them.
 *
 * The game's version is the one the edited copy was built from (its codeBase), not the game as it is
 * now: if the game is updated while the studio is open, its new or changed rooms and scenes are not
 * yours, so they are neither stored as your edits nor counted as deleted. `original` (the game now)
 * is only used for copies made before fingerprints existed.
 */
export function storeRoomEdits(original: WorldData, edited: WorldData): number {
  const base = edited.codeBase ?? codeBaseOf(original);
  const editedIds = new Set(edited.rooms.map((r) => r.level.id));
  const originalLabels = new Map(original.rooms.map((r) => [r.level.id, r.level]));
  const rooms: Record<string, WorldRoom> = {};
  const basePos: Record<string, [number, number]> = {};
  const labels: Record<string, RoomLabel> = {};
  for (const room of edited.rooms) {
    const print = base.rooms[room.level.id];
    if (!print || print !== hashText(roomFingerprint(room))) {
      rooms[room.level.id] = copy(room);
      const at = base.pos?.[room.level.id];
      if (at) basePos[room.level.id] = at;
    }
    // Names and hints follow the language: compare with the game's current text in that language.
    const gameLevel = originalLabels.get(room.level.id);
    if (print && gameLevel) {
      const label: RoomLabel = {};
      if (room.level.name !== gameLevel.name) label.name = room.level.name;
      if ((room.level.hint ?? '') !== (gameLevel.hint ?? '')) label.hint = room.level.hint;
      if (Object.keys(label).length) labels[room.level.id] = label;
    }
  }
  const removed = Object.keys(base.rooms).filter((id) => !editedIds.has(id));

  const editedSceneIds = new Set(edited.cutscenes.map((c) => c.id));
  const cutscenes: Record<string, CutsceneSequence> = {};
  for (const cs of edited.cutscenes) {
    if (base.cutscenes[cs.id] !== hashText(stableJson(cs))) cutscenes[cs.id] = copy(cs);
  }
  const removedCutscenes = Object.keys(base.cutscenes).filter((id) => !editedSceneIds.has(id));
  const startRoomId = edited.startRoomId !== base.startRoomId ? edited.startRoomId : undefined;

  const entry: WorldEdits = { rooms, removed };
  if (Object.keys(labels).length) entry.labels = labels;
  if (Object.keys(cutscenes).length) entry.cutscenes = cutscenes;
  if (removedCutscenes.length) entry.removedCutscenes = removedCutscenes;
  if (startRoomId) entry.startRoomId = startRoomId;
  if (Object.keys(basePos).length) entry.basePos = basePos;
  const count =
    Object.keys(rooms).length +
    removed.length +
    Object.keys(labels).length +
    Object.keys(cutscenes).length +
    removedCutscenes.length +
    (startRoomId ? 1 : 0);

  const store = readStore();
  if (count === 0) delete store[original.id];
  else store[original.id] = entry;
  return writeStore(store) ? count : -1;
}

/** Ids of the rooms of a world that carry your edits (changed, renamed, added or removed). */
export function editedRoomIds(worldId: string): string[] {
  const edits = readStore()[worldId];
  if (!edits) return [];
  return [...new Set([...Object.keys(edits.rooms ?? {}), ...Object.keys(edits.labels ?? {}), ...(edits.removed ?? [])])];
}

/** Drops your edits of one room (it goes back to the game's version). */
export function discardRoomEdit(worldId: string, roomId: string): void {
  const store = readStore();
  const edits = store[worldId];
  if (!edits) return;
  delete edits.rooms?.[roomId];
  delete edits.basePos?.[roomId];
  delete edits.labels?.[roomId];
  edits.removed = (edits.removed ?? []).filter((id) => id !== roomId);
  const empty =
    Object.keys(edits.rooms ?? {}).length === 0 &&
    edits.removed.length === 0 &&
    Object.keys(edits.labels ?? {}).length === 0 &&
    Object.keys(edits.cutscenes ?? {}).length === 0 &&
    (edits.removedCutscenes ?? []).length === 0 &&
    !edits.startRoomId;
  if (empty) delete store[worldId];
  writeStore(store);
}
