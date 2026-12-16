// Your own edits to the built-in campaign rooms.
//
// The campaign is rebuilt from code at every launch, so editing it in the studio used to save a
// separate copy that the campaign never saw. Edits are now stored room by room and laid over the
// campaign when it is built: rooms you changed (or added) replace the originals, rooms you deleted
// are left out, and every room you never touched keeps following the game's own version.

import type { LevelData, WorldData, WorldRoom } from './types';

const STORAGE_KEY = 'gravity_protocol_room_edits_v1';

interface WorldEdits {
  /** Edited or added rooms, by room id (insertion order = order of added rooms). */
  rooms: Record<string, WorldRoom>;
  /** Ids of built-in rooms removed in the studio. */
  removed: string[];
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

const copyRoom = (room: WorldRoom): WorldRoom => JSON.parse(JSON.stringify(room)) as WorldRoom;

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
      // Keep the game's name and hint: they follow the language setting.
      const room = copyRoom(edit);
      room.level.name = r.level.name;
      room.level.hint = r.level.hint;
      return room;
    });
  for (const [id, edit] of Object.entries(edits.rooms ?? {})) {
    if (!known.has(id) && edit?.level) world.rooms.push(copyRoom(edit));
  }
  return world;
}

/**
 * Compares the edited world with the original one and stores what differs (replacing the previous
 * edits of that world). Returns how many rooms differ, or -1 if the browser refused to store them.
 */
export function storeRoomEdits(original: WorldData, edited: WorldData): number {
  const originals = new Map(original.rooms.map((r) => [r.level.id, r]));
  const editedIds = new Set(edited.rooms.map((r) => r.level.id));
  const rooms: Record<string, WorldRoom> = {};
  for (const room of edited.rooms) {
    const base = originals.get(room.level.id);
    if (!base || roomFingerprint(base) !== roomFingerprint(room)) rooms[room.level.id] = copyRoom(room);
  }
  const removed = original.rooms.map((r) => r.level.id).filter((id) => !editedIds.has(id));
  const store = readStore();
  const count = Object.keys(rooms).length + removed.length;
  if (count === 0) delete store[original.id];
  else store[original.id] = { rooms, removed };
  return writeStore(store) ? count : -1;
}

/** Ids of the rooms of a world that carry your edits (edited, added or removed). */
export function editedRoomIds(worldId: string): string[] {
  const edits = readStore()[worldId];
  return edits ? [...Object.keys(edits.rooms ?? {}), ...(edits.removed ?? [])] : [];
}

/** Drops your edits of one room (it goes back to the game's version). */
export function discardRoomEdit(worldId: string, roomId: string): void {
  const store = readStore();
  const edits = store[worldId];
  if (!edits) return;
  delete edits.rooms?.[roomId];
  edits.removed = (edits.removed ?? []).filter((id) => id !== roomId);
  if (Object.keys(edits.rooms ?? {}).length === 0 && edits.removed.length === 0) delete store[worldId];
  writeStore(store);
}
