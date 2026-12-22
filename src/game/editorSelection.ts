// The part of a room held by the editor's selection: copy it, move it, mirror it, put it back. Pure: every function
// returns a new room and leaves the one it is given alone.

import { cloneLevel, ensureRotationsGrid, nextEntityId } from './levelSchema';
import { eraseCellInPlace } from './editorLogic';
import { mirroredRotation, type MirrorAxis } from './orientation';
import { isPortalTile, packPortal, readPortal, withRotation } from './portals';
import { TileType, WireType, type EntityKind, type LevelData, type PlacedEntity } from './types';
import { isElectricTube } from './wiring';

/** Cells from (c0, r0) to (c1, r1), both included, c0 ≤ c1 and r0 ≤ r1. */
export interface CellArea {
  c0: number;
  r0: number;
  c1: number;
  r1: number;
}

/** A copied part of a room. Its objects are placed from its top left corner. */
export interface Clip {
  cols: number;
  rows: number;
  tiles: number[][];
  wires: number[][];
  rotations: number[][];
  entities: PlacedEntity[];
}

/** A room has one of each: a copy never adds a second one. */
const ONLY_ONE: ReadonlySet<EntityKind> = new Set<EntityKind>(['spawn', 'exit', 'boss']);
const LAST_SLOT = 8;

export const areaBetween = (a: { col: number; row: number }, b: { col: number; row: number }): CellArea => ({
  c0: Math.min(a.col, b.col),
  r0: Math.min(a.row, b.row),
  c1: Math.max(a.col, b.col),
  r1: Math.max(a.row, b.row),
});

export const isOneCell = (a: CellArea): boolean => a.c0 === a.c1 && a.r0 === a.r1;
export const inArea = (a: CellArea, col: number, row: number): boolean => col >= a.c0 && col <= a.c1 && row >= a.r0 && row <= a.r1;

/** The part of the area that is in the room, or null. Without `borders`, the outer wall is left out. */
export function clipArea(level: LevelData, a: CellArea, borders: boolean): CellArea | null {
  const pad = borders ? 0 : 1;
  const c0 = Math.max(pad, a.c0);
  const r0 = Math.max(pad, a.r0);
  const c1 = Math.min(level.cols - 1 - pad, a.c1);
  const r1 = Math.min(level.rows - 1 - pad, a.r1);
  return c0 <= c1 && r0 <= r1 ? { c0, r0, c1, r1 } : null;
}

export const entityAt = (level: LevelData, col: number, row: number): PlacedEntity | undefined => level.entities.find((e) => e.col === col && e.row === row);

export function isEmptyCell(level: LevelData, col: number, row: number): boolean {
  return (level.tiles[row]?.[col] ?? TileType.AIR) === TileType.AIR && (level.wires[row]?.[col] ?? WireType.NONE) === WireType.NONE && !entityAt(level, col, row);
}

const isCorner = (level: LevelData, c: number, r: number) => (c <= 0 || c >= level.cols - 1) && (r <= 0 || r >= level.rows - 1);

/** What is in the area. `objectOnly` takes the object and leaves the block or the cable under it. */
export function copyArea(level: LevelData, area: CellArea, objectOnly = false): Clip {
  const rot = ensureRotationsGrid(level);
  const grid = (read: (c: number, r: number) => number, empty: number) =>
    Array.from({ length: area.r1 - area.r0 + 1 }, (_, y) =>
      Array.from({ length: area.c1 - area.c0 + 1 }, (_, x) => (objectOnly || isCorner(level, area.c0 + x, area.r0 + y) ? empty : read(area.c0 + x, area.r0 + y)))
    );
  return {
    cols: area.c1 - area.c0 + 1,
    rows: area.r1 - area.r0 + 1,
    tiles: grid((c, r) => level.tiles[r][c], TileType.AIR),
    wires: grid((c, r) => level.wires[r][c], WireType.NONE),
    rotations: grid((c, r) => rot[r][c], 0),
    entities: level.entities.filter((e) => inArea(area, e.col, e.row)).map((e) => ({ ...e, col: e.col - area.c0, row: e.row - area.r0 })),
  };
}

export const isEmptyClip = (clip: Clip): boolean =>
  clip.entities.length === 0 && clip.tiles.every((row) => row.every((t) => t === TileType.AIR)) && clip.wires.every((row) => row.every((w) => w === WireType.NONE));

export function clearArea(level: LevelData, area: CellArea, borders: boolean, objectOnly = false): LevelData {
  const next = cloneLevel(level);
  if (objectOnly) next.entities = next.entities.filter((e) => !inArea(area, e.col, e.row));
  else for (let r = area.r0; r <= area.r1; r++) for (let c = area.c0; c <= area.c1; c++) eraseCellInPlace(next, c, r, borders);
  next.updatedAt = Date.now();
  return next;
}

export interface Pasted {
  level: LevelData;
  /** The cells it now takes. */
  area: CellArea;
  /** Objects left out: a second start, exit or boss, or a ninth player. */
  skipped: number;
}

/**
 * Puts a clip down with its top left corner at (col, row). Its empty cells change nothing, so a shape can be laid over
 * another. `keep` is for things that move: they stay themselves (same id, same player, same place in a portal loop);
 * otherwise they are copies.
 */
export function pasteClip(level: LevelData, clip: Clip, col: number, row: number, opts: { borders: boolean; keep?: boolean }): Pasted {
  const next = cloneLevel(level);
  const rot = (next.rotations = ensureRotationsGrid(next));
  const pad = opts.borders ? 0 : 1;
  const free = (c: number, r: number) => c >= pad && r >= pad && c < next.cols - pad && r < next.rows - pad && !isCorner(next, c, r);
  for (let y = 0; y < clip.rows; y++) {
    for (let x = 0; x < clip.cols; x++) {
      const c = col + x;
      const r = row + y;
      if (!free(c, r)) continue;
      const tile = clip.tiles[y][x];
      const wire = clip.wires[y][x];
      if (tile !== TileType.AIR) {
        next.tiles[r][c] = tile;
        const portal = isPortalTile(tile) ? readPortal(tile, clip.rotations[y][x]) : null;
        // A copied portal joins the end of its loop.
        rot[r][c] = portal && !portal.legacy && !opts.keep ? packPortal({ ...portal, place: 0 }) : clip.rotations[y][x];
        if (next.wires[r][c] === WireType.GATE_NODE || next.wires[r][c] === WireType.BRIDGE_NODE) next.wires[r][c] = WireType.NONE;
        if (tile === TileType.SOLID || tile === TileType.CRACK) next.entities = next.entities.filter((e) => e.col !== c || e.row !== r || e.kind === 'parasite');
      }
      if (wire !== WireType.NONE) {
        next.wires[r][c] = wire;
        if (isElectricTube(wire)) rot[r][c] = clip.rotations[y][x];
      }
    }
  }
  let skipped = 0;
  // Two objects can share a cell (a start and a scene): only what was there before gives way.
  const put = new Set<string>();
  for (const e of clip.entities) {
    const c = col + e.col;
    const r = row + e.row;
    if (!free(c, r)) {
      skipped++;
      continue;
    }
    if (!opts.keep && ONLY_ONE.has(e.kind) && next.entities.some((o) => o.kind === e.kind)) {
      skipped++;
      continue;
    }
    const placed: PlacedEntity = { ...e, col: c, row: r, id: opts.keep ? e.id : nextEntityId(e.kind) };
    if (!opts.keep && e.kind === 'spawn_slot') {
      const taken = new Set(next.entities.filter((o) => o.kind === 'spawn_slot').map((o) => o.playerSlot));
      let slot = 2;
      while (taken.has(slot)) slot++;
      if (slot > LAST_SLOT) {
        skipped++;
        continue;
      }
      placed.playerSlot = slot;
    }
    next.entities = next.entities.filter((o) => o.col !== c || o.row !== r || put.has(o.id));
    next.entities.push(placed);
    put.add(placed.id);
    if (e.kind !== 'parasite' && next.tiles[r][c] === TileType.SOLID && clip.tiles[e.row][e.col] !== TileType.SOLID) next.tiles[r][c] = TileType.AIR;
  }
  next.updatedAt = Date.now();
  return { level: next, area: clipArea(next, { c0: col, r0: row, c1: col + clip.cols - 1, r1: row + clip.rows - 1 }, opts.borders) ?? { c0: col, r0: row, c1: col, r1: row }, skipped };
}

/** Where a clip lands when its middle is asked at (col, row): inside the outer wall whenever it fits. */
export function placeClip(level: LevelData, clip: Pick<Clip, 'cols' | 'rows'>, col: number, row: number): { col: number; row: number } {
  const at = (mid: number, size: number, all: number) => Math.max(1, Math.min(all - 1 - size, mid - Math.floor((size - 1) / 2)));
  return { col: at(col, clip.cols, level.cols), row: at(row, clip.rows, level.rows) };
}

/** Moves what is in the area by whole cells, as far as the room allows. */
export function moveArea(level: LevelData, area: CellArea, dc: number, dr: number, borders: boolean, objectOnly = false): Pasted {
  const fit = (d: number, from: number, to: number, all: number) => {
    // Something taken from the outer wall can slide along it; the rest stays inside.
    const pad = borders && (from <= 0 || to >= all - 1) ? 0 : 1;
    return Math.max(pad - from, Math.min(all - 1 - pad - to, d));
  };
  const c = fit(dc, area.c0, area.c1, level.cols);
  const r = fit(dr, area.r0, area.r1, level.rows);
  if (c === 0 && r === 0) return { level, area, skipped: 0 };
  const clip = copyArea(level, area, objectOnly);
  return pasteClip(clearArea(level, area, borders, objectOnly), clip, area.c0 + c, area.r0 + r, { borders, keep: true });
}

/** The clip in a mirror: 'h' swaps left and right, 'v' swaps up and down. Everything in it turns to match. */
export function mirrorClip(clip: Clip, axis: MirrorAxis): Clip {
  const flip = <T,>(grid: T[][]): T[][] => (axis === 'h' ? grid.map((row) => [...row].reverse()) : [...grid].reverse().map((row) => [...row]));
  const tiles = flip(clip.tiles);
  const wires = flip(clip.wires);
  const rotations = flip(clip.rotations).map((line, y) =>
    line.map((value, x) => {
      const tileType = tiles[y][x] as TileType;
      const wireType = wires[y][x] as WireType;
      if (isElectricTube(wireType)) return mirroredRotation({ layer: 'wire', wireType }, value, axis);
      // Belts keep their speed in the same number and have no way of their own: they swap sides below.
      if (tileType === TileType.AIR || tileType === TileType.CONVEY_L || tileType === TileType.CONVEY_R) return value;
      return withRotation(value, mirroredRotation({ layer: 'tile', tileType }, value, axis));
    })
  );
  if (axis === 'h')
    for (const line of tiles) line.forEach((t, x) => (line[x] = t === TileType.CONVEY_L ? TileType.CONVEY_R : t === TileType.CONVEY_R ? TileType.CONVEY_L : t));
  return {
    cols: clip.cols,
    rows: clip.rows,
    tiles,
    wires,
    rotations,
    entities: clip.entities.map((e) => ({
      ...e,
      col: axis === 'h' ? clip.cols - 1 - e.col : e.col,
      row: axis === 'v' ? clip.rows - 1 - e.row : e.row,
      ...(e.rotation === undefined ? {} : { rotation: mirroredRotation({ layer: 'entity', entityKind: e.kind }, e.rotation, axis) }),
    })),
  };
}

export function mirrorArea(level: LevelData, area: CellArea, axis: MirrorAxis, borders: boolean): Pasted {
  return pasteClip(clearArea(level, area, borders), mirrorClip(copyArea(level, area), axis), area.c0, area.r0, { borders, keep: true });
}

/** Every cell on the straight line between two cells, so that a quick stroke leaves no hole. The first one is left out. */
export function cellsBetween(a: { col: number; row: number }, b: { col: number; row: number }): Array<{ col: number; row: number }> {
  const steps = Math.max(Math.abs(b.col - a.col), Math.abs(b.row - a.row));
  return Array.from({ length: steps }, (_, i) => ({
    col: Math.round(a.col + ((b.col - a.col) * (i + 1)) / steps),
    row: Math.round(a.row + ((b.row - a.row) * (i + 1)) / steps),
  }));
}
