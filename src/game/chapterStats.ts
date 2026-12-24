// Chapters of a world and the player's numbers per chapter: deaths and time per room, shards,
// best-run records, and a CSV export for playtest sessions.
// A chapter is a run of consecutive rooms (in world order) that share a zone.

import type { EntityKind, LevelAbilities, LevelData, MetroidvaniaSaveState, RoomDeltaState, WorldData, ZoneId } from './types';
import { TILE_SIZE, TileType } from './types';
import { mirrorSaveToPlatform } from './platform';
import { sideOfTile } from './simulation/sides';

export interface ChapterInfo {
  /** 1-based chapter number. */
  index: number;
  zone: ZoneId;
  roomIds: string[];
  firstRoomId: string;
  /** Chapter name taken from the room names ("LA CHUTE — Éveil" → "LA CHUTE"), '' when absent. */
  title: string;
}

export interface RoomStat {
  deaths: number;
  time: number;
}

export interface ChapterRecord {
  bestTime: number;
  bestDeaths: number;
  clears: number;
}

/** Test versions open every chapter at once (a line in their page sets this); friends have a button for it. */
export function openEveryChapter(): void {
  try {
    localStorage.setItem('la_doublure_all_chapters', '1');
  } catch {
    /* storage unavailable */
  }
}

export function everyChapterOpen(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem('la_doublure_all_chapters') === '1';
  } catch {
    return false;
  }
}

/** What she has been given in the rooms before this one, in the order of the world. */
export function abilitiesBefore(world: WorldData, roomId: string): Partial<LevelAbilities> {
  const got: Partial<LevelAbilities> = {};
  for (const { level } of world.rooms) {
    if (level.id === roomId) break;
    for (const e of level.entities) if (e.kind === 'ability_pickup' && e.abilityKey) got[e.abilityKey] = true;
  }
  return got;
}

/** Blocks or spikes that stand on one side only, in rooms where nothing turns the set: neither a curtain nor the power itself. */
function needsTurning(levels: readonly LevelData[]): boolean {
  let sided = false;
  for (const l of levels) {
    if (l.entities.some((e) => e.kind === 'ability_pickup' && e.abilityKey === 'envers')) return false;
    for (const row of l.tiles)
      for (const t of row) {
        if (t === TileType.CURTAIN) return false;
        sided ||= sideOfTile(t) !== null;
      }
  }
  return sided;
}

/** What the player can do on coming into this room: the world's starting powers, and those found in the rooms before it. */
export function powersAt(world: WorldData, roomId: string): LevelAbilities {
  const got: LevelAbilities = { ...world.startAbilities, ...abilitiesBefore(world, roomId) };
  if (!got.envers && needsTurning(world.rooms.map((r) => r.level))) got.envers = true;
  return got;
}

/** What the player can do in a room tried alone: its own powers, and those of its place in the world it belongs to. */
export function powersToTry(level: LevelData, world: WorldData | null): LevelAbilities {
  const got = { ...level.abilities };
  if (world?.rooms.some((r) => r.level.id === level.id)) {
    const there = powersAt(world, level.id);
    for (const k of Object.keys(there) as Array<keyof LevelAbilities>) if (there[k]) got[k] = true;
  }
  if (!got.envers && needsTurning([level])) got.envers = true;
  return got;
}

export interface ChapterSummary {
  chapter: ChapterInfo;
  unlocked: boolean;
  cleared: boolean;
  deaths: number;
  time: number;
  shards: number;
  shardsTotal: number;
  roomsSeen: number;
  record: ChapterRecord | null;
}

/** Shown for a few seconds when the player leaves one chapter for the next. */
export interface ChapterClearInfo {
  index: number;
  zone: ZoneId;
  title: string;
  time: number;
  deaths: number;
  shards: number;
  shardsTotal: number;
  bestTime: number | null;
  newBest: boolean;
}

export function groupChapters(world: WorldData): ChapterInfo[] {
  const chapters: ChapterInfo[] = [];
  for (const room of world.rooms) {
    const last = chapters[chapters.length - 1];
    if (last && last.zone === room.level.zone) {
      last.roomIds.push(room.level.id);
    } else {
      const title = room.level.name.includes('—') ? room.level.name.split('—')[0].trim() : '';
      chapters.push({ index: chapters.length + 1, zone: room.level.zone, roomIds: [room.level.id], firstRoomId: room.level.id, title });
    }
  }
  return chapters;
}

const chapterCache = new WeakMap<WorldData, ChapterInfo[]>();
/** groupChapters, cached per world object. */
export function chaptersOf(world: WorldData): ChapterInfo[] {
  let list = chapterCache.get(world);
  if (!list) {
    list = groupChapters(world);
    chapterCache.set(world, list);
  }
  return list;
}

export function chapterOfRoom(chapters: ChapterInfo[], roomId: string): ChapterInfo | null {
  return chapters.find((c) => c.roomIds.includes(roomId)) ?? null;
}

/**
 * Closes the time and deaths spent in the room the player is leaving and opens the next one.
 * Returns the new roomStats / roomEnter; the save itself is not changed.
 */
export function accumulateRoomStats(
  save: MetroidvaniaSaveState,
  elapsedTime: number,
  deaths: number,
  nextRoomId: string
): Pick<MetroidvaniaSaveState, 'roomStats' | 'roomEnter'> {
  const enter = save.roomEnter ?? { roomId: save.currentRoomId, time: elapsedTime, deaths };
  const stats = { ...(save.roomStats ?? {}) };
  const prev = stats[enter.roomId] ?? { deaths: 0, time: 0 };
  stats[enter.roomId] = {
    deaths: prev.deaths + Math.max(0, deaths - enter.deaths),
    time: prev.time + Math.max(0, elapsedTime - enter.time),
  };
  return { roomStats: stats, roomEnter: { roomId: nextRoomId, time: elapsedTime, deaths } };
}

/** Shards collected / present in the given rooms, according to the saved room deltas. */
export function countShards(world: WorldData, roomDeltas: Record<string, RoomDeltaState>, roomIds: string[]): { got: number; total: number } {
  let got = 0;
  let total = 0;
  for (const id of roomIds) {
    const room = world.rooms.find((r) => r.level.id === id);
    if (!room) continue;
    const collected = new Set(roomDeltas[id]?.collectedEntityIds ?? []);
    for (const e of room.level.entities) {
      if (e.kind !== 'shard') continue;
      total++;
      if (collected.has(e.id)) got++;
    }
  }
  return { got, total };
}

/** Cards from S. found: the big pieces, one hidden in each performance. */
export function countCards(world: WorldData, roomDeltas: Record<string, RoomDeltaState>): number {
  return world.rooms.reduce((n, r) => {
    const got = new Set(roomDeltas[r.level.id]?.collectedEntityIds ?? []);
    return n + r.level.entities.filter((e) => e.kind === 'mega_shard' && got.has(e.id)).length;
  }, 0);
}

const shardTotalCache = new WeakMap<object, number>();
/** Number of shards in a chapter (or the whole world when chapter is null), cached. */
export function shardTotal(world: WorldData, chapter: ChapterInfo | null): number {
  const key = chapter ?? world;
  let n = shardTotalCache.get(key);
  if (n === undefined) {
    n = countShards(world, {}, chapter ? chapter.roomIds : world.rooms.map((r) => r.level.id)).total;
    shardTotalCache.set(key, n);
  }
  return n;
}

const roomSetCache = new WeakMap<ChapterInfo, Set<string>>();
export function chapterRoomSet(chapter: ChapterInfo): Set<string> {
  let set = roomSetCache.get(chapter);
  if (!set) {
    set = new Set(chapter.roomIds);
    roomSetCache.set(chapter, set);
  }
  return set;
}

/** Everything the chapter select screen shows. */
export function summarizeChapters(
  world: WorldData,
  save: MetroidvaniaSaveState | null,
  records: Record<number, ChapterRecord>
): ChapterSummary[] {
  const chapters = groupChapters(world);
  const visited = new Set(save?.visitedRoomIds ?? []);
  return chapters.map((chapter, i) => {
    let deaths = 0;
    let time = 0;
    for (const id of chapter.roomIds) {
      const st = save?.roomStats?.[id];
      if (st) {
        deaths += st.deaths;
        time += st.time;
      }
    }
    const next = chapters[i + 1];
    const shards = save ? countShards(world, save.roomDeltas, chapter.roomIds) : { got: 0, total: countShards(world, {}, chapter.roomIds).total };
    return {
      chapter,
      unlocked: i === 0 || everyChapterOpen() || chapter.roomIds.some((id) => visited.has(id)) || !!records[chapter.index] || !!records[chapter.index - 1],
      cleared: !!records[chapter.index] || (next ? next.roomIds.some((id) => visited.has(id)) : false),
      deaths,
      time,
      shards: shards.got,
      shardsTotal: shards.total,
      roomsSeen: chapter.roomIds.filter((id) => visited.has(id)).length,
      record: records[chapter.index] ?? null,
    };
  });
}

/* ------------------------------------------------------------ records */

const RECORDS_KEY = 'gravity_protocol_chapter_records_v1';

export function loadChapterRecords(): Record<number, ChapterRecord> {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

/** Records one finished chapter run; newBestTime is true when it beats (or sets) the best time. */
export function recordChapterClear(index: number, time: number, deaths: number): { records: Record<number, ChapterRecord>; newBestTime: boolean } {
  const records = loadChapterRecords();
  const prev = records[index];
  const newBestTime = !prev || time < prev.bestTime;
  records[index] = {
    bestTime: prev ? Math.min(prev.bestTime, time) : time,
    bestDeaths: prev ? Math.min(prev.bestDeaths, deaths) : deaths,
    clears: (prev?.clears ?? 0) + 1,
  };
  try {
    const json = JSON.stringify(records);
    localStorage.setItem(RECORDS_KEY, json);
    mirrorSaveToPlatform(RECORDS_KEY, json);
  } catch {
    /* storage unavailable */
  }
  return { records, newBestTime };
}

/**
 * Builds the end-of-chapter card. While a timed run of this chapter is open (chapterRun), its time
 * and deaths are used and recorded; otherwise the room totals are shown and nothing is recorded.
 */
export function buildChapterClear(
  world: WorldData,
  chapter: ChapterInfo,
  save: MetroidvaniaSaveState,
  elapsedTime: number,
  deaths: number,
  roomDeltas: Record<string, RoomDeltaState>
): ChapterClearInfo {
  const run = save.chapterRun?.index === chapter.index ? save.chapterRun : null;
  let time = 0;
  let runDeaths = 0;
  if (run) {
    time = elapsedTime - run.startTime;
    runDeaths = deaths - run.startDeaths;
  } else {
    for (const id of chapter.roomIds) {
      time += save.roomStats?.[id]?.time ?? 0;
      runDeaths += save.roomStats?.[id]?.deaths ?? 0;
    }
  }
  const rec = run ? recordChapterClear(chapter.index, time, runDeaths) : null;
  const shards = countShards(world, roomDeltas, chapter.roomIds);
  return {
    index: chapter.index,
    zone: chapter.zone,
    title: chapter.title,
    time,
    deaths: runDeaths,
    shards: shards.got,
    shardsTotal: shards.total,
    bestTime: rec ? rec.records[chapter.index].bestTime : null,
    // "New record" only once there was a previous clear to beat.
    newBest: !!(rec?.newBestTime && rec.records[chapter.index].clears > 1),
  };
}

/* -------------------------------------------------------------- misc */

/** m:ss, or h:mm:ss past an hour. */
export function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`;
}

/** Deaths and seconds per room as CSV (semicolon-separated, for playtest analysis in a spreadsheet). */
export function exportRoomStatsCsv(world: WorldData, save: MetroidvaniaSaveState): string {
  const lines = ['chapitre;ecran;id;morts;secondes'];
  for (const chapter of groupChapters(world)) {
    for (const id of chapter.roomIds) {
      const st = save.roomStats?.[id];
      if (!st) continue;
      const room = world.rooms.find((r) => r.level.id === id);
      const name = (room?.level.name ?? id).replace(/;/g, ',');
      lines.push(`${chapter.index};${name};${id};${st.deaths};${Math.round(st.time)}`);
    }
  }
  return lines.join('\n');
}

/** Floors Nova can safely stand on when she appears (no hazards, nothing that crumbles, toggles or launches). */
const SAFE_FLOORS = new Set<TileType>([
  TileType.SOLID,
  TileType.ONEWAY,
  TileType.ICE,
  TileType.STICKY,
  TileType.CONVEY_L,
  TileType.CONVEY_R,
  TileType.CRACK,
  TileType.BRIDGE,
  TileType.BRIDGE_DECK,
  TileType.THIN_SOLID,
  TileType.GLASS,
  TileType.KINETIC_MEM,
]);

/** Entities Nova must not appear on top of. */
const UNSAFE_ENTITIES = new Set<EntityKind>([
  'sentinel', 'drone', 'turret', 'jumper', 'shield', 'blinker', 'shooter', 'parasite', 'alarm', 'magnet', 'manta', 'cutter',
  'lens', 'coil', 'tether', 'lattice', 'horizon', 'pendulum', 'glaive', 'dredge', 'boss', 'crate', 'float_crate',
]);

/**
 * Where Nova starts in a room: its spawn marker; else the room's entrance (the lowest safe spot just
 * inside an opening on the left edge, where the corridor comes in); else its first checkpoint; else
 * the safe spot nearest the left. A safe spot is two free cells above a solid, harmless floor.
 */
export function roomSpawnPoint(level: LevelData): { x: number; y: number } {
  const at = (col: number, row: number) => ({ x: (col + 0.5) * TILE_SIZE, y: (row + 1) * TILE_SIZE - 23 - 1 });
  const sp = level.entities.find((e) => e.kind === 'spawn');
  if (sp) return at(sp.col, sp.row);

  const tile = (c: number, r: number) => level.tiles[r]?.[c] ?? TileType.SOLID;
  const occupied = new Set(level.entities.filter((e) => UNSAFE_ENTITIES.has(e.kind)).map((e) => `${e.col},${e.row}`));
  const safe = (c: number, r: number) =>
    r >= 1 &&
    tile(c, r) === TileType.AIR &&
    tile(c, r - 1) === TileType.AIR &&
    SAFE_FLOORS.has(tile(c, r + 1)) &&
    !occupied.has(`${c},${r}`) &&
    !occupied.has(`${c},${r - 1}`);

  // Entrance: an opening in the left wall, then the first safe spot just inside it.
  for (let r = level.rows - 2; r >= 1; r--) {
    if (tile(0, r) !== TileType.AIR) continue;
    for (let c = 1; c <= 3; c++) {
      if (tile(c, r) !== TileType.AIR) break;
      if (safe(c, r)) return at(c, r);
    }
  }
  const cp = level.entities.find((e) => e.kind === 'checkpoint' && safe(e.col, e.row));
  if (cp) return at(cp.col, cp.row);
  for (let c = 1; c < level.cols - 1; c++) {
    for (let r = level.rows - 2; r >= 1; r--) if (safe(c, r)) return at(c, r);
  }
  return { x: 160, y: (level.rows - 3) * TILE_SIZE };
}

/**
 * Testing one room of a world on its own: rooms entered from a neighbour have no spawn marker, so
 * Nova starts at the room's entrance (as when the world is played) instead of a default spot that
 * can be inside a wall. Returns a copy; the room itself is not changed.
 */
export function withEntranceSpawn(level: LevelData): LevelData {
  if (level.entities.some((e) => e.kind === 'spawn')) return level;
  const at = roomSpawnPoint(level);
  const copy: LevelData = JSON.parse(JSON.stringify(level));
  copy.entities.push({ id: 'playtest_spawn', kind: 'spawn', col: Math.floor(at.x / TILE_SIZE), row: Math.floor(at.y / TILE_SIZE) });
  return copy;
}
