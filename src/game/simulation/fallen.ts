// The understudies who fell stay behind the set, sitting where they fell. They look at the one who plays, and clap
// when she gets through. Nothing here touches the play.
// Methods of GameSimulation, attached to its prototype in ../simulation.ts.

import { TILE_SIZE as T, TileType } from '../types';
import type { GameSimulation } from '../simulation';

export interface Fallen {
  /** Feet of the seat, in pixels of the level. */
  x: number;
  y: number;
  /** Her number: the first to fall is 1. */
  n: number;
  /** Nothing to sit on: she hangs by her strings, from this height. */
  from?: number;
}

/** Kept in a save. The oldest leave their seat first; the last scene counts them all anyway. */
export const MOST_FALLEN = 400;

const HARD = new Set<number>([TileType.SOLID, TileType.ONEWAY, TileType.THIN_SOLID, TileType.ICE, TileType.STICKY, TileType.BRIDGE_DECK, TileType.ELECTRO_WALL]);

/** A place to sit near where she fell: the floor under her, else her strings. */
export function sitDown(this: GameSimulation, px: number, py: number): void {
  const at = (c: number, r: number): number | undefined => this.tiles[r]?.[c];
  const c = Math.max(0, Math.min(this.level.cols - 1, Math.floor(px / T)));
  const r0 = Math.max(0, Math.min(this.level.rows - 1, Math.floor(py / T)));
  const free = (cc: number, r: number): boolean => at(cc, r) === TileType.AIR;
  const n = this.deaths;
  // Shoulder to shoulder when several fell at the same place.
  const x = px + (((n * 37) % 23) - 11);
  let seat: Fallen | null = null;
  for (const cc of [c, c - 1, c + 1])
    for (let r = r0; r <= r0 + 3 && !seat; r++)
      if (free(cc, r) && HARD.has(at(cc, r + 1) ?? -1)) seat = { x: cc === c ? x : (cc + 0.5) * T + (x - px), y: (r + 1) * T, n };
  if (!seat) {
    let r = r0;
    while (r > 0 && r > r0 - 14 && !HARD.has(at(c, r) ?? TileType.SOLID)) r--;
    seat = { x, y: Math.min(py + 20, (r0 + 1) * T), n, from: (r + 1) * T };
  }
  this.fallen.push(seat);
  if (this.fallen.length > MOST_FALLEN) this.fallen.shift();
}

/** She got through: those who sit there clap. */
export function applaud(this: GameSimulation): void {
  this.clapT0 = this.worldTime;
}
