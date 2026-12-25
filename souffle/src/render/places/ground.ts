// Reads a room's map for the set designer: where one can stand things, where one can hang them.
import type { RoomSpec } from '../../core/types.ts';
import { rng } from './kit';

const HOLDS = new Set(['#', '=', 'I', '*', ':', '/', '\\', '%']);

export class Ground {
  cols: number; rows: number; seed = 7; r: () => number;
  constructor(readonly room: RoomSpec) {
    this.rows = room.map.length; this.cols = Math.max(...room.map.map((l) => l.length));
    for (const c of room.id) this.seed = (this.seed * 31 + c.charCodeAt(0)) >>> 0;
    this.r = rng(this.seed);
  }
  cell(x: number, y: number): string {
    const i = Math.max(0, Math.min(this.cols - 1, Math.floor(x))), j = Math.max(0, Math.min(this.rows - 1, Math.floor(y)));
    return this.room.map[j][i] ?? '#';
  }
  solid(x: number, y: number): boolean { return HOLDS.has(this.cell(x, y)); }
  /** Height of the first floor at or under a point (rows + 1 if there is none). */
  floor(x: number, y: number): number {
    let j = Math.floor(y);
    while (j > 0 && this.solid(x, j)) j--;
    while (j <= this.rows && !this.solid(x, j)) j++;
    return j;
  }
  /** Height of the ceiling over a point. */
  ceil(x: number, y: number): number {
    let j = Math.floor(y);
    while (j < this.rows && this.solid(x, j)) j++;
    while (j >= 0 && !this.solid(x, j)) j--;
    return j + 1;
  }
  /** True if the floor is flat from x to x + w at height y, with nothing above for h tiles. */
  flat(x: number, w: number, y: number, h = 1): boolean {
    for (let i = Math.floor(x); i < x + w; i++) { if (!this.solid(i + 0.5, y)) return false; for (let k = 1; k <= h; k++) if (this.solid(i + 0.5, y - k)) return false; }
    return true;
  }
  /** How much of a rectangle is open, 0 to 1. */
  open(x0: number, y0: number, x1: number, y1: number): number {
    let n = 0, all = 0;
    for (let y = Math.floor(y0); y < y1; y++) for (let x = Math.floor(x0); x < x1; x++) { all++; if (!this.solid(x + 0.5, y + 0.5) && x >= 0 && x < this.cols && y >= 0 && y < this.rows) n++; }
    return all ? n / all : 0;
  }
  /** Runs of ceiling at least `w` wide: where drips, ropes and lamps can hang. */
  ceilings(w = 3): { x0: number; x1: number; y: number; h: number }[] {
    const out: { x0: number; x1: number; y: number; h: number }[] = [];
    for (let y = 1; y < this.rows; y++) for (let x = 0; x < this.cols; x++) {
      const under = (i: number) => i < this.cols && this.solid(i, y - 1) && !this.solid(i, y);
      if (!under(x) || (x && under(x - 1))) continue;
      let e = x; while (under(e)) e++;
      if (e - x >= w) { let h = 99; for (let i = x; i < e; i++) h = Math.min(h, this.floor(i, y) - y); out.push({ x0: x, x1: e, y, h }); }
    }
    return out;
  }
}
