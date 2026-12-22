import type { GameSimulation } from '../simulation';
import { TILE_SIZE as T, TileType } from '../types';

export interface OpenSides {
  n: boolean;
  e: boolean;
  s: boolean;
  w: boolean;
}

/** Goes over the sticky tiles in view, with the sides of each that Nova can touch. */
export function eachSticky(sim: GameSimulation, x0: number, y0: number, w: number, h: number, draw: (x: number, y: number, open: OpenSides) => void): void {
  const at = (c: number, r: number) => sim.tiles[r]?.[c];
  const free = (t: number | undefined) => t !== undefined && t !== TileType.SOLID && t !== TileType.STICKY;
  for (let r = Math.max(0, Math.floor(y0 / T)); r <= Math.min(sim.level.rows - 1, (y0 + h) / T); r++) {
    for (let c = Math.max(0, Math.floor(x0 / T)); c <= Math.min(sim.level.cols - 1, (x0 + w) / T); c++) {
      if (at(c, r) !== TileType.STICKY) continue;
      draw(c * T, r * T, { n: free(at(c, r - 1)), e: free(at(c + 1, r)), s: free(at(c, r + 1)), w: free(at(c - 1, r)) });
    }
  }
}
