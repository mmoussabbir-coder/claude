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

import type { CutsceneSequence, LevelData, WorldData, WorldRoom } from './types';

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
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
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

/** Lays the stored edits over a freshly built world (in place) and returns it. */
export function applyRoomEdits(world: WorldData): WorldData {
  const edits = readStore()[world.id];
  if (!edits) return world;
  const removed = new Set(edits.removed ?? []);
  const known = new Set(world.rooms.map((r) => r.level.id));
  world.rooms = world.rooms
    .filter((r) => !removed.has(r.level.id))
    .map((r) => {
      const edit = edits.rooms?.[r.level.id];
      if (!edit?.level) return r;
      // Keep the game's name and hint (they follow the language) unless you rewrote them.
      const room = copy(edit);
      room.level.name = r.level.name;
      room.level.hint = r.level.hint;
      return room;
    });
  for (const [id, edit] of Object.entries(edits.rooms ?? {})) {
    if (!known.has(id) && edit?.level) world.rooms.push(copy(edit));
  }
  if (edits.startRoomId && world.rooms.some((r) => r.level.id === edits.startRoomId)) world.startRoomId = edits.startRoomId;
  return applyTextEdits(world);
}

/**
 * Compares the edited world with the original one and stores what differs (replacing the previous
 * edits of that world). Returns how many things differ, or -1 if the browser refused to store them.
 */
export function storeRoomEdits(original: WorldData, edited: WorldData): number {
  const originals = new Map(original.rooms.map((r) => [r.level.id, r]));
  const editedIds = new Set(edited.rooms.map((r) => r.level.id));
  const rooms: Record<string, WorldRoom> = {};
  const labels: Record<string, RoomLabel> = {};
  for (const room of edited.rooms) {
    const base = originals.get(room.level.id);
    if (!base || roomFingerprint(base) !== roomFingerprint(room)) rooms[room.level.id] = copy(room);
    if (base) {
      const label: RoomLabel = {};
      if (room.level.name !== base.level.name) label.name = room.level.name;
      if ((room.level.hint ?? '') !== (base.level.hint ?? '')) label.hint = room.level.hint;
      if (Object.keys(label).length) labels[room.level.id] = label;
    }
  }
  const removed = original.rooms.map((r) => r.level.id).filter((id) => !editedIds.has(id));

  const baseScenes = new Map(original.cutscenes.map((c) => [c.id, stableJson(c)]));
  const editedSceneIds = new Set(edited.cutscenes.map((c) => c.id));
  const cutscenes: Record<string, CutsceneSequence> = {};
  for (const cs of edited.cutscenes) {
    if (baseScenes.get(cs.id) !== stableJson(cs)) cutscenes[cs.id] = copy(cs);
  }
  const removedCutscenes = original.cutscenes.map((c) => c.id).filter((id) => !editedSceneIds.has(id));
  const startRoomId = edited.startRoomId !== original.startRoomId ? edited.startRoomId : undefined;

  const entry: WorldEdits = { rooms, removed };
  if (Object.keys(labels).length) entry.labels = labels;
  if (Object.keys(cutscenes).length) entry.cutscenes = cutscenes;
  if (removedCutscenes.length) entry.removedCutscenes = removedCutscenes;
  if (startRoomId) entry.startRoomId = startRoomId;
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
