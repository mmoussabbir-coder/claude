// Where to put a few words on the screen while somebody plays: on the walls rather than over the open space, never on
// her nor where she is going, clear of what kills and of what carries. The interface keeps its own corners.

import { TileType } from './types';

export interface Box { x: number; y: number; w: number; h: number }

export interface Scene {
  tiles: ReadonlyArray<ReadonlyArray<number>>;
  tileSize: number;
  /** Top left corner of the screen in world px, and screen px per world px. */
  camX: number;
  camY: number;
  scale: number;
  screenW: number;
  screenH: number;
  /** Everybody who plays, on the screen: place and speed in px per second. */
  players: ReadonlyArray<{ x: number; y: number; vx: number; vy: number }>;
  /** What moves and matters (creatures, moving boards…), on the screen. */
  busy: ReadonlyArray<{ x: number; y: number; r: number }>;
  /** Corners already taken by the interface. */
  taken: ReadonlyArray<Box>;
  /** Whoever is speaking, when they are in the picture: the words stay near them. */
  voice?: { x: number; y: number } | null;
}

const overlap = (a: Box, b: Box): number => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** From a point to a box, 0 inside. */
export const away = (b: Box, x: number, y: number): number => Math.hypot(Math.max(b.x - x, 0, x - b.x - b.w), Math.max(b.y - y, 0, y - b.y - b.h));

/** How much a box at this place would be in the way. Under 1 or so, it hides nothing one plays with. */
export function trouble(s: Scene, b: Box): number {
  let cost = 0;
  const T = s.tileSize * s.scale;
  const c0 = Math.floor(b.x / T + s.camX / s.tileSize);
  const c1 = Math.floor((b.x + b.w - 1) / T + s.camX / s.tileSize);
  const r0 = Math.floor(b.y / T + s.camY / s.tileSize);
  const r1 = Math.floor((b.y + b.h - 1) / T + s.camY / s.tileSize);
  let open = 0;
  let things = 0;
  for (let r = r0; r <= r1; r++) {
    for (let c = c0; c <= c1; c++) {
      const t = s.tiles[r]?.[c];
      if (t === undefined || t === TileType.SOLID) continue;
      open++;
      if (t !== TileType.AIR) things++;
    }
  }
  const all = Math.max(1, (r1 - r0 + 1) * (c1 - c0 + 1));
  cost += (open / all) * 4 + things * 1.2;
  for (const p of s.players) {
    // Where she is now, and where she will be within the second.
    for (const [ahead, reach, weight] of [[0, 210, 60], [0.35, 170, 24], [0.75, 150, 10]] as const) {
      const d = away(b, p.x + p.vx * s.scale * ahead, p.y + p.vy * s.scale * ahead);
      if (d < reach) cost += weight * (1 - d / reach) + weight * 0.15;
    }
  }
  for (const m of s.busy) {
    const d = away(b, m.x, m.y) - m.r;
    if (d < 40) cost += 5 * (1 - Math.max(0, d) / 40) + 1;
  }
  if (s.voice) {
    const d = away(b, s.voice.x, s.voice.y);
    cost += Math.min(7, d / 70) + (d < 60 ? 8 : 0);
  }
  for (const t of s.taken) cost += overlap(b, t) > 0 ? 80 : 0;
  return cost;
}

/** The best place for a box of this size. `now`: where it is; it moves only for a clear gain. */
export function quietSpot(s: Scene, w: number, h: number, now: Box | null = null): Box {
  const m = 18;
  let best: Box = { x: m, y: m, w, h };
  let low = Infinity;
  const xs = [0, 0.25, 0.5, 0.75, 1];
  const ys = [0, 0.2, 0.4, 0.6, 0.8, 1];
  for (const fy of ys) {
    for (const fx of xs) {
      const b = { x: m + (s.screenW - w - m * 2) * fx, y: m + (s.screenH - h - m * 2) * fy, w, h };
      // The edges of the screen first: the eye is on the middle.
      const cost = trouble(s, b) + (Math.min(fx, 1 - fx) + Math.min(fy, 1 - fy)) * 1.6;
      if (cost < low) {
        low = cost;
        best = b;
      }
    }
  }
  if (now && trouble(s, now) < low + 6) return now;
  return best;
}
