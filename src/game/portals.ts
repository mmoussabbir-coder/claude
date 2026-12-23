// Linked portals: one palette item, eight channels.
//
// A portal is a PORTAL_A tile whose settings live in the upper bits of its cell's rotation value
// (level.rotations). That way they travel with the room through everything that already carries
// rotations (world compile, resize, copies, saved studio edits):
//   bits 0–1   exit direction (the usual rotation: 0 up, 1 right, 2 down, 3 left)
//   bit  2     settings present (0 = a portal from before channels, see "legacy" below)
//   bits 3–5   channel (0–7)
//   bit  6     exit only: it can be arrived at, never entered
//   bit  7     world portal: links with the world portals of its channel in every room
//   bits 8–12  place in its loop + 1 (0 = not numbered yet)
//
// Links: the portals of one channel form a loop (in one room; world portals across the whole world).
// Each portal that can be entered sends to the next one in the loop, so 2 portals go back and forth
// and 3 or more go round: 1 → 2 → 3 → 1. Always the same destination: a player can learn it.
//
// Legacy: a PORTAL_A / PORTAL_B tile without settings is channel 1 (A, cyan) or 2 (B, magenta) of its
// room, and keeps its old rule: alone in its loop, it links to the first portal of the other colour (in
// its room, else in the whole level).

import { TileType, type Rotation } from './types';

export const PORTAL_CHANNEL_COUNT = 8;
/** Largest place a portal can hold in its loop (5 bits). */
export const PORTAL_MAX_PLACE = 31;

const HAS_SETTINGS = 1 << 2;
const CHANNEL_SHIFT = 3;
const EXIT_ONLY = 1 << 6;
const WORLD = 1 << 7;
const PLACE_SHIFT = 8;
/** Every bit a cell's rotation value may use. */
const VALUE_MASK = (1 << 13) - 1;

export type PortalSymbol = 'circle' | 'diamond' | 'triangle' | 'square' | 'star' | 'hourglass' | 'hexagon' | 'crescent';

export interface PortalChannelStyle {
  /** Name shown in the studio (French UI). */
  name: string;
  primary: string;
  secondary: string;
  deep: string;
  /** Drawn at the portal's centre, so channels can be told apart without relying on colour. */
  symbol: PortalSymbol;
}

export const PORTAL_CHANNELS: readonly PortalChannelStyle[] = [
  { name: 'Cyan', primary: '#38f9d7', secondary: '#57d2ff', deep: '#052a30', symbol: 'circle' },
  { name: 'Magenta', primary: '#e040fb', secondary: '#ff4ecd', deep: '#2a0630', symbol: 'diamond' },
  { name: 'Ambre', primary: '#ffd166', secondary: '#ffe9a8', deep: '#2e2306', symbol: 'triangle' },
  { name: 'Citron', primary: '#a3e635', secondary: '#d9f99d', deep: '#1a2a06', symbol: 'square' },
  { name: 'Corail', primary: '#ff7a59', secondary: '#ffb199', deep: '#301008', symbol: 'star' },
  { name: 'Azur', primary: '#5b9dff', secondary: '#a5c8ff', deep: '#081a36', symbol: 'hourglass' },
  { name: 'Violet', primary: '#a78bfa', secondary: '#d4c6ff', deep: '#180f36', symbol: 'hexagon' },
  { name: 'Nacre', primary: '#e8ecf8', secondary: '#ffffff', deep: '#1c2133', symbol: 'crescent' },
];

export interface PortalSettings {
  rot: Rotation;
  channel: number;
  exitOnly: boolean;
  world: boolean;
  /** Place in its loop (1-based), 0 when not numbered yet. */
  place: number;
  /** A portal from before channels (tile A or B without settings). */
  legacy: boolean;
}

export const isPortalTile = (t: number): boolean => t === TileType.PORTAL_A || t === TileType.PORTAL_B;

/** A portal's settings, from its tile and its cell's rotation value. */
export function readPortal(tile: number, value: number | undefined): PortalSettings {
  const v = Math.trunc(Number(value) || 0) & VALUE_MASK;
  const rot = (v & 3) as Rotation;
  if (!(v & HAS_SETTINGS)) {
    return { rot, channel: tile === TileType.PORTAL_B ? 1 : 0, exitOnly: false, world: false, place: 0, legacy: true };
  }
  return {
    rot,
    channel: (v >> CHANNEL_SHIFT) & 7,
    exitOnly: (v & EXIT_ONLY) !== 0,
    world: (v & WORLD) !== 0,
    place: (v >> PLACE_SHIFT) & PORTAL_MAX_PLACE,
    legacy: false,
  };
}

/** The rotation value that stores these settings. */
export function packPortal(s: { rot: number; channel: number; exitOnly?: boolean; world?: boolean; place?: number }): number {
  const channel = Math.max(0, Math.min(PORTAL_CHANNEL_COUNT - 1, Math.trunc(s.channel) || 0));
  const place = Math.max(0, Math.min(PORTAL_MAX_PLACE, Math.trunc(s.place ?? 0)));
  return (s.rot & 3) | HAS_SETTINGS | (channel << CHANNEL_SHIFT) | (s.exitOnly ? EXIT_ONLY : 0) | (s.world ? WORLD : 0) | (place << PLACE_SHIFT);
}

/** Same value with another exit direction (keeps a portal's settings when it is rotated). */
export function withRotation(value: number | undefined, rot: number): number {
  return ((Math.trunc(Number(value) || 0) & VALUE_MASK) & ~3) | (rot & 3);
}

/** Cleans a stored rotation value (old files, hand edits): keeps portal settings, else 0–3. */
export function normalizeRotationValue(value: unknown): number {
  const v = Math.trunc(Number(value) || 0);
  if (v >= 0 && v <= VALUE_MASK) return v;
  return ((v % 4) + 4) % 4;
}

/* ------------------------------------------------------------------ network */

export interface PortalNode {
  col: number;
  row: number;
  kind: TileType.PORTAL_A | TileType.PORTAL_B;
  /** Room (area) it is in: its id, and its rank in the world (world loops follow the rooms' order). */
  area: string | null;
  areaIndex: number;
  settings: PortalSettings;
}

export interface PortalArea {
  id: string | null;
  index: number;
  /** The area's cells in the tile grid. */
  col0: number;
  row0: number;
  cols: number;
  rows: number;
  /** Added to the grid position in the nodes' col / row (rooms read on their own grid). */
  offCol?: number;
  offRow?: number;
}

/** The portals of one area of a tile grid. */
export function collectPortals(tiles: number[][], rotations: number[][] | undefined, area: PortalArea): PortalNode[] {
  const out: PortalNode[] = [];
  const r1 = Math.min(tiles.length, area.row0 + area.rows);
  for (let r = Math.max(0, area.row0); r < r1; r++) {
    const row = tiles[r];
    if (!row) continue;
    const c1 = Math.min(row.length, area.col0 + area.cols);
    for (let c = Math.max(0, area.col0); c < c1; c++) {
      const t = row[c];
      if (t !== TileType.PORTAL_A && t !== TileType.PORTAL_B) continue;
      out.push({
        col: c + (area.offCol ?? 0),
        row: r + (area.offRow ?? 0),
        kind: t,
        area: area.id,
        areaIndex: area.index,
        settings: readPortal(t, rotations?.[r]?.[c]),
      });
    }
  }
  return out;
}

/** Which loop a portal belongs to (a legacy A / B portal joins the loop of its colour in its room). */
export function portalGroupKey(n: PortalNode): string {
  return n.settings.world ? `W${n.settings.channel}` : `R${n.area ?? ''}:${n.settings.channel}`;
}

const byLoopOrder = (a: PortalNode, b: PortalNode): number =>
  a.areaIndex - b.areaIndex ||
  (a.settings.place || 1000) - (b.settings.place || 1000) ||
  a.row - b.row ||
  a.col - b.col;

const byReading = (a: PortalNode, b: PortalNode): number => a.areaIndex - b.areaIndex || a.row - b.row || a.col - b.col;

export interface PortalNetwork {
  nodes: PortalNode[];
  /** The loop a portal is in, in loop order. */
  loopOf(node: PortalNode): PortalNode[];
  /** Where entering this portal sends you, or null (exit only, or nowhere to go). */
  destinationOf(node: PortalNode): PortalNode | null;
  /** The portal at a cell (nodes' coordinates), if any. */
  at(col: number, row: number): PortalNode | null;
}

export function buildPortalNetwork(nodes: PortalNode[]): PortalNetwork {
  const loops = new Map<string, PortalNode[]>();
  for (const n of nodes) {
    const key = portalGroupKey(n);
    const list = loops.get(key);
    if (list) list.push(n);
    else loops.set(key, [n]);
  }
  for (const list of loops.values()) list.sort(byLoopOrder);
  const cells = new Map<string, PortalNode>();
  for (const n of nodes) cells.set(`${n.col},${n.row}`, n);

  const legacyFallback = (from: PortalNode): PortalNode | null => {
    // Old rule: a lone A goes to the first B of its room (B to A), else the same search over the level.
    const otherKind = from.kind === TileType.PORTAL_A ? TileType.PORTAL_B : TileType.PORTAL_A;
    const legacy = nodes.filter((n) => n.settings.legacy).sort(byReading);
    const inRoom = legacy.find((n) => n.kind === otherKind && n.area === from.area);
    if (inRoom) return inRoom;
    const sameKind = legacy.filter((n) => n.kind === from.kind);
    if (sameKind.length >= 2) {
      const i = sameKind.indexOf(from);
      return sameKind[(i + 1) % sameKind.length];
    }
    return legacy.find((n) => n.kind === otherKind) ?? null;
  };

  return {
    nodes,
    loopOf: (node) => loops.get(portalGroupKey(node)) ?? [node],
    destinationOf(node) {
      if (node.settings.exitOnly) return null;
      const loop = loops.get(portalGroupKey(node)) ?? [node];
      if (loop.length >= 2) {
        const i = loop.indexOf(node);
        return loop[(i + 1) % loop.length];
      }
      return node.settings.legacy ? legacyFallback(node) : null;
    },
    at: (col, row) => cells.get(`${col},${row}`) ?? null,
  };
}

/**
 * What a player gets from entering a portal: back and forth with its destination, a step round a
 * loop, a one-way trip (it arrives at an exit-only portal: no way back through it), nothing (exit
 * only), or nowhere to go.
 */
export type PortalTrip = 'twoWay' | 'loop' | 'oneWay' | 'exitOnly' | 'none';

export function portalTrip(net: PortalNetwork, node: PortalNode): PortalTrip {
  if (node.settings.exitOnly) return 'exitOnly';
  const dest = net.destinationOf(node);
  if (!dest) return 'none';
  if (dest.settings.exitOnly) return 'oneWay';
  return net.destinationOf(dest) === node ? 'twoWay' : 'loop';
}

/* ------------------------------------------------------------- studio helpers */

interface PortalLevel {
  cols: number;
  rows: number;
  tiles: number[][];
  rotations?: number[][];
}

const wholeArea = (level: PortalLevel, id: string | null = null): PortalArea => ({
  id,
  index: 0,
  col0: 0,
  row0: 0,
  cols: level.cols,
  rows: level.rows,
});

/** The portal network of one room (or level) on its own. */
export function levelPortalNetwork(level: PortalLevel): PortalNetwork {
  return buildPortalNetwork(collectPortals(level.tiles, level.rotations, wholeArea(level)));
}

/**
 * Gives every portal that has no place yet the next place of its loop (in reading order), so a new
 * portal joins the end of its loop. Mutates level.rotations; returns whether anything changed.
 */
export function numberNewPortals(level: PortalLevel): boolean {
  if (!level.rotations) return false;
  const nodes = collectPortals(level.tiles, level.rotations, wholeArea(level));
  const loops = new Map<string, PortalNode[]>();
  for (const n of nodes) {
    if (n.settings.legacy) continue;
    const key = portalGroupKey(n);
    const list = loops.get(key);
    if (list) list.push(n);
    else loops.set(key, [n]);
  }
  let changed = false;
  for (const list of loops.values()) {
    let next = Math.max(0, ...list.map((n) => n.settings.place)) + 1;
    for (const n of list.filter((x) => x.settings.place === 0).sort(byReading)) {
      level.rotations[n.row][n.col] = packPortal({ ...n.settings, place: Math.min(PORTAL_MAX_PLACE, next++) });
      changed = true;
    }
  }
  return changed;
}

/**
 * Moves the portal at (col, row) one step earlier (-1) or later (+1) in its loop (this room's part of
 * it). Renumbers the loop 1…n. Mutates level.rotations; returns whether it moved.
 */
export function movePortalInLoop(level: PortalLevel, col: number, row: number, delta: -1 | 1): boolean {
  if (!level.rotations) return false;
  const net = levelPortalNetwork(level);
  const node = net.at(col, row);
  if (!node || node.settings.legacy) return false;
  const loop = net.loopOf(node).slice();
  const i = loop.indexOf(node);
  const j = i + delta;
  if (j < 0 || j >= loop.length) return false;
  [loop[i], loop[j]] = [loop[j], loop[i]];
  loop.forEach((n, k) => {
    level.rotations![n.row][n.col] = packPortal({ ...n.settings, place: Math.min(PORTAL_MAX_PLACE, k + 1) });
  });
  return true;
}

/** Turns a legacy A / B portal into a channel portal that behaves the same (channel 1 or 2). */
export function upgradeLegacyPortal(tile: number, value: number | undefined): number {
  const s = readPortal(tile, value);
  return packPortal({ rot: s.rot, channel: s.channel, exitOnly: s.exitOnly, world: s.world, place: s.place });
}
