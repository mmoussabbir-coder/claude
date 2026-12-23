// The Atlas's rules, without any drawing: how rooms are grouped, named, placed and joined.

import { chaptersOf } from '../../game/chapterStats';
import { getPortalSeams } from '../../game/portalSeams';
import type { AbilityKey, EdgeDirection, LevelData, WorldData, WorldRoom, ZoneId } from '../../game/types';
import { PALETTE_ITEMS, TILE_SIZE, TileType, ZONES } from '../../game/types';
import { closeOrphanedBorders, compileWorldToContinuousPlayfield, roomsOverlap, syncWorldBordersDetailed, type SeamlessConnectionSpan } from '../../game/worldSchema';

/* ------------------------------------------------------------- names */

/** "LA CHUTE" → "La chute": chapter names are written in capitals in the room names. */
export function softCase(text: string): string {
  if (text !== text.toUpperCase()) return text;
  const low = text.toLowerCase();
  return low.charAt(0).toUpperCase() + low.slice(1);
}

/** The room's own name, without the chapter it already stands in ("LA CHUTE — Éveil" → "Éveil"). */
export function shortRoomName(name: string): string {
  const short = name.replace(/^[^—]+—\s*/, '').trim();
  return short || name || 'Sans nom';
}

/** A room's full name is "CHAPTER — Name"; the Atlas shows and edits the two apart. */
export function splitRoomName(name: string): { chapter: string; short: string } {
  const cut = name.indexOf('—');
  return cut < 0 ? { chapter: '', short: name } : { chapter: name.slice(0, cut).trim(), short: name.slice(cut + 1).trimStart() };
}

export const ROOM_NAME_MAX = 40;

export const joinRoomName = (chapter: string, short: string): string => (chapter.trim() ? `${chapter.trim()} — ${short}` : short).slice(0, ROOM_NAME_MAX);

/** The settings in the words of this screen, which is in French whatever the language of the game. */
const ZONE_NAMES: Record<ZoneId, string> = {
  0: 'La chute',
  1: 'Labo de gravité',
  2: 'L’abîme',
  3: 'Noyau magnétique',
  4: 'Point zéro',
  5: 'Fonderie profonde',
  6: 'La centrale',
  7: 'Les archives',
  8: 'Cathédrale solaire',
  9: 'Bio-abysse',
  10: 'Viaduc néon',
  11: 'Ruines astrales',
};

export const zoneName = (zone: ZoneId): string => ZONE_NAMES[zone];

export const ABILITY_NAMES: Record<AbilityKey, string> = {
  gravityFlip: 'Inverser la gravité',
  dash: 'Dash',
  doubleJump: 'Double saut',
  magnet: 'Aimant',
  freeze: 'Gel',
  slowTime: 'Ralentir le temps',
  hacking: 'Pirater',
  envers: 'Envers du décor',
};

export const ABILITY_ORDER: readonly AbilityKey[] = ['gravityFlip', 'dash', 'doubleJump', 'magnet', 'freeze', 'slowTime', 'hacking', 'envers'];

/* ---------------------------------------------------------- chapters */

export interface RoomGroup {
  key: string;
  /** Chapter number, as in the game. */
  index: number;
  title: string;
  /** False when the title is only the name of its setting. */
  named: boolean;
  color: string;
  rooms: WorldRoom[];
}

/**
 * The world's rooms by chapter. A room added next to a chapter is stored at the end of the world: it
 * joins the chapter with the same name and place, so it is listed where it stands on the map.
 */
export function groupRooms(world: WorldData): RoomGroup[] {
  const byId = new Map(world.rooms.map((r) => [r.level.id, r]));
  const groups: RoomGroup[] = [];
  const known = new Map<string, RoomGroup>();
  for (const ch of chaptersOf(world)) {
    const rooms = ch.roomIds.map((id) => byId.get(id)).filter((r): r is WorldRoom => Boolean(r));
    const key = `${ch.zone}|${ch.title}`;
    const same = known.get(key);
    if (same) {
      same.rooms.push(...rooms);
      continue;
    }
    const group: RoomGroup = {
      key,
      index: groups.length + 1,
      title: ch.title ? softCase(ch.title) : zoneName(ch.zone),
      named: ch.title !== '',
      color: ZONES[ch.zone].accent,
      rooms,
    };
    known.set(key, group);
    groups.push(group);
  }
  return groups;
}

/** Chapters are shown once at least two have a name; a room with another setting is not a chapter. */
export const hasChapters = (groups: RoomGroup[]): boolean => groups.filter((g) => g.named).length > 1;

export interface Box {
  col0: number;
  row0: number;
  col1: number;
  row1: number;
}

export function boxOf(rooms: readonly WorldRoom[]): Box {
  const box: Box = { col0: Infinity, row0: Infinity, col1: -Infinity, row1: -Infinity };
  for (const r of rooms) {
    box.col0 = Math.min(box.col0, r.worldCol);
    box.row0 = Math.min(box.row0, r.worldRow);
    box.col1 = Math.max(box.col1, r.worldCol + r.level.cols);
    box.row1 = Math.max(box.row1, r.worldRow + r.level.rows);
  }
  return rooms.length ? box : { col0: 0, row0: 0, col1: 40, row1: 20 };
}

/** Lower case, no accents: "abime" finds "L’Abîme". */
export const searchKey = (text: string): string =>
  text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/* ------------------------------------------------------ adding rooms */

export type RoomShapeId = 'corridor' | 'medium' | 'shaft' | 'cavern';

export interface RoomShape {
  id: RoomShapeId;
  label: string;
  cols: number;
  rows: number;
}

export const ROOM_SHAPES: readonly RoomShape[] = [
  { id: 'corridor', label: 'Couloir', cols: 42, rows: 14 },
  { id: 'medium', label: 'Salle moyenne', cols: 28, rows: 22 },
  { id: 'shaft', label: 'Puits', cols: 26, rows: 26 },
  { id: 'cavern', label: 'Grande salle', cols: 56, rows: 22 },
];

export const SIDES: readonly EdgeDirection[] = ['top', 'right', 'bottom', 'left'];

/** Where createAdjacentConnectedRoom puts a new room of that shape. */
export function placeBeside(src: WorldRoom, side: EdgeDirection, shape: { cols: number; rows: number }): { worldCol: number; worldRow: number } {
  const bottom = src.worldRow + src.level.rows - shape.rows;
  const middle = src.worldCol + Math.floor((src.level.cols - shape.cols) / 2);
  if (side === 'right') return { worldCol: src.worldCol + src.level.cols, worldRow: bottom };
  if (side === 'left') return { worldCol: src.worldCol - shape.cols, worldRow: bottom };
  if (side === 'bottom') return { worldCol: middle, worldRow: src.worldRow + src.level.rows };
  return { worldCol: middle, worldRow: src.worldRow - shape.rows };
}

export const isFree = (rooms: readonly WorldRoom[], at: { worldCol: number; worldRow: number }, size: { cols: number; rows: number }): boolean =>
  !rooms.some((r) => roomsOverlap(r, { ...at, level: size }));

/** The shapes that fit on that side without covering another room. */
export const shapesThatFit = (rooms: readonly WorldRoom[], src: WorldRoom, side: EdgeDirection): RoomShape[] =>
  ROOM_SHAPES.filter((s) => isFree(rooms, placeBeside(src, side, s), s));

/** "LA CHUTE — Salle 16" beside "LA CHUTE — Éveil", "Salle 4" in a world without chapters. */
export function newRoomName(world: WorldData, beside: WorldRoom | null): string {
  const chapter = beside?.level.name.includes('—') ? `${beside.level.name.split('—')[0].trim()} — ` : '';
  const taken = new Set(world.rooms.map((r) => r.level.name));
  let n = world.rooms.length + 1;
  while (taken.has(`${chapter}Salle ${n}`)) n++;
  return `${chapter}Salle ${n}`.slice(0, ROOM_NAME_MAX);
}

/** "Salle 1 (copie)", then "Salle 1 (copie 2)": a copy of a copy does not pile up the word. */
export function copyName(world: WorldData, name: string): string {
  const base = name.replace(/ \(copie( \d+)?\)$/, '').slice(0, ROOM_NAME_MAX - 11);
  const taken = new Set(world.rooms.map((r) => r.level.name));
  let n = 1;
  while (taken.has(`${base} (copie${n > 1 ? ` ${n}` : ''})`)) n++;
  return `${base} (copie${n > 1 ? ` ${n}` : ''})`;
}

/* ------------------------------------------------------ moving rooms */

const SNAP = 3;

/** Moves a room to the nearest cell, stuck to the edges of the rooms around when it comes close. */
export function snapRoom(rooms: readonly WorldRoom[], room: WorldRoom, candCol: number, candRow: number): { col: number; row: number } {
  let col = Math.round(candCol);
  let row = Math.round(candRow);
  const near = (v: number, to: number) => Math.abs(v - to) <= SNAP;
  for (const other of rooms) {
    if (other.level.id === room.level.id) continue;
    const right = other.worldCol + other.level.cols;
    const left = other.worldCol - room.level.cols;
    if (near(col, right)) col = right;
    else if (near(col, left)) col = left;
    const top = other.worldRow;
    const sameBottom = other.worldRow + other.level.rows - room.level.rows;
    const below = other.worldRow + other.level.rows;
    const above = other.worldRow - room.level.rows;
    if (near(row, top)) row = top;
    else if (near(row, sameBottom)) row = sameBottom;
    else if (near(row, below)) row = below;
    else if (near(row, above)) row = above;
  }
  return { col, row };
}

/* ---------------------------------------------------------- passages */

export interface Neighbour {
  room: WorldRoom;
  side: string;
  /** Open cells between the two rooms; 0 = a wall. */
  open: number;
}

/** Rooms that share enough wall with this one to have a passage, and whether it is open. */
export function neighboursOf(world: WorldData, room: WorldRoom, links: readonly SeamlessConnectionSpan[]): Neighbour[] {
  const out: Neighbour[] = [];
  const meet = (a0: number, aLen: number, b0: number, bLen: number) => Math.max(a0 + 1, b0 + 1) <= Math.min(a0 + aLen - 2, b0 + bLen - 2);
  const { worldCol: c, worldRow: r, level } = room;
  for (const other of world.rooms) {
    if (other === room) continue;
    const rows = meet(r, level.rows, other.worldRow, other.level.rows);
    const cols = meet(c, level.cols, other.worldCol, other.level.cols);
    const side =
      rows && c + level.cols === other.worldCol
        ? 'À droite'
        : rows && other.worldCol + other.level.cols === c
          ? 'À gauche'
          : cols && r + level.rows === other.worldRow
            ? 'En bas'
            : cols && other.worldRow + other.level.rows === r
              ? 'En haut'
              : null;
    if (!side) continue;
    let open = 0;
    for (const l of links) {
      if ((l.roomAId === level.id && l.roomBId === other.level.id) || (l.roomBId === level.id && l.roomAId === other.level.id)) open += l.openCount;
    }
    out.push({ room: other, side, open });
  }
  return out;
}

/* ------------------------------------------------------ what is in it */

const ENEMIES = new Set<string>(PALETTE_ITEMS.filter((i) => i.category === 'enemies' && i.entityKind).map((i) => i.entityKind as string));

export function countContents(level: LevelData): { enemies: number; shards: number; powers: AbilityKey[] } {
  let enemies = 0;
  let shards = 0;
  const powers: AbilityKey[] = [];
  for (const e of level.entities) {
    if (e.kind === 'shard' || e.kind === 'mega_shard') shards++;
    else if (e.kind === 'ability_pickup') {
      if (e.abilityKey) powers.push(e.abilityKey);
    } else if (ENEMIES.has(e.kind)) enemies++;
  }
  return { enemies, shards, powers };
}

/* ------------------------------------------------- places for a copy */

/** A free place for a room of that size: against `src` on any side, else further to the right. */
export function spotBeside(rooms: readonly WorldRoom[], src: WorldRoom, size: { cols: number; rows: number }): { worldCol: number; worldRow: number } {
  const { worldCol: c, worldRow: r, level } = src;
  const around = [
    { worldCol: c + level.cols, worldRow: r },
    { worldCol: c, worldRow: r + level.rows },
    { worldCol: c, worldRow: r - size.rows },
    { worldCol: c - size.cols, worldRow: r },
  ];
  const free = around.find((at) => isFree(rooms, at, size));
  if (free) return free;
  const at = { ...around[0] };
  while (!isFree(rooms, at, size)) at.worldCol += 6;
  return at;
}

/** The first free place at or below that point, so that a new room never lands on another one. */
export function spotNear(rooms: readonly WorldRoom[], worldCol: number, worldRow: number, size: { cols: number; rows: number }): { worldCol: number; worldRow: number } {
  const at = { worldCol: Math.round(worldCol), worldRow: Math.round(worldRow) };
  while (!isFree(rooms, { worldCol: at.worldCol - 2, worldRow: at.worldRow - 2 }, { cols: size.cols + 4, rows: size.rows + 4 })) at.worldRow += 2;
  return at;
}

/* ------------------------------------------------------------- openings onto nothing */

type Cell = (roomId: string, row: number, col: number) => boolean;

/** `sealed` with the openings that `keep` names given back as they were in `open`. */
function giveBack(open: WorldData, sealed: WorldData, keep: Cell): { world: WorldData; reopened: number } {
  const before = new Map(open.rooms.map((r) => [r.level.id, r.level.tiles]));
  let reopened = 0;
  const rooms = sealed.rooms.map((r) => {
    const was = before.get(r.level.id);
    if (!was || was === r.level.tiles) return r;
    let here = 0;
    const tiles = r.level.tiles.map((line, row) =>
      line.map((tile, col) => {
        if (tile !== TileType.SOLID || was[row][col] === tile || !keep(r.level.id, row, col)) return tile;
        here++;
        return was[row][col];
      })
    );
    reopened += here;
    return here ? { ...r, level: { ...r.level, tiles } } : r;
  });
  return { world: reopened ? { ...sealed, rooms } : sealed, reopened };
}

/**
 * Refills the openings that a change left onto nothing. Those that already led nowhere stay as they are:
 * the airlocks between chapters are made of them.
 */
export function closeNewHoles(before: WorldData, after: WorldData): { world: WorldData; closed: number } {
  const sealed = closeOrphanedBorders(after);
  if (sealed.closedOrphans === 0) return { world: after, closed: 0 };
  const open = new Map(before.rooms.map((r) => [r.level.id, r.level.tiles]));
  const shut = new Map(closeOrphanedBorders(before).world.rooms.map((r) => [r.level.id, r.level.tiles]));
  const kept = giveBack(after, sealed.world, (id, row, col) => open.get(id)?.[row]?.[col] !== shut.get(id)?.[row]?.[col]);
  return { world: kept.world, closed: sealed.closedOrphans - kept.reopened };
}

/** The openings of the airlocks that carry Nova from one chapter to the next, over the gap between them. */
function airlockCells(world: WorldData): Set<string> {
  const cells = new Set<string>();
  if (!world.rooms.some((r) => r.level.precision)) return cells;
  const { level, regions } = compileWorldToContinuousPlayfield(world);
  for (const pair of getPortalSeams({ continuousRegions: regions, tiles: level.tiles, tilesRevision: 0 })) {
    for (const end of [pair.a, pair.b]) {
      const region = regions.find((r) => r.id === end.regionId)!;
      const col = end.side === 'right' ? region.cols - 1 : 0;
      for (let row = end.y0 / TILE_SIZE; row < end.y1 / TILE_SIZE; row++) cells.add(`${region.id}:${row - region.localRow0}:${col}`);
    }
  }
  return cells;
}

/** Repairs the passages of the world, or of one room: airlocks stay open, and so do the holes of the other rooms. */
export function repairPassages(world: WorldData, only?: string) {
  const r = syncWorldBordersDetailed(world, only, true);
  const airlocks = airlockCells(world);
  const kept = giveBack(world, r.world, (id, row, col) => (only !== undefined && id !== only) || airlocks.has(`${id}:${row}:${col}`));
  return { world: kept.world, carved: r.carvedSeams, aligned: r.syncedCells, closed: r.closedOrphans - kept.reopened, touching: r.touchingSeams };
}
