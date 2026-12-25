// The sheet of a room, printed: its poster from the press, then its walls in the key ink. Done by a worker while the game
// is played, by the page elsewhere (sheets.ts).

import { TileType } from '../../types';
import { compose, composeUnder, type Room } from './posters';
import { Press } from './press';
import { canvas, typeFont, T, type Ctx, type Inks } from './ink';

type Box = { c0: number; r0: number; cols: number; rows: number };
type Ground = { tiles: number[][] };

export interface PrintJob { tiles: number[][]; box: Box; room: Room; inks: Inks; under: Inks; two: boolean; scale: number; wear: number }

export const isGround = (t: number | undefined): boolean => t === undefined || t === TileType.SOLID || t === TileType.STICKY;

/** Largest rectangle of plain wall, at least 3 tiles by 2: room for a painted number. */
export function widestWall(sim: Ground, g: Box): { c: number; r: number; w: number; h: number } | null {
  const heights = new Array<number>(g.cols).fill(0);
  let best: { c: number; r: number; w: number; h: number; score: number } | null = null;
  for (let r = 0; r < g.rows; r++) {
    for (let c = 0; c < g.cols; c++) heights[c] = sim.tiles[g.r0 + r]?.[g.c0 + c] === TileType.SOLID ? heights[c] + 1 : 0;
    for (let c = 0; c < g.cols; c++) {
      let h = Infinity;
      for (let e = c; e < g.cols; e++) {
        h = Math.min(h, heights[e]);
        if (h < 2) break;
        const w = e - c + 1;
        const score = Math.min(w / 1.8, h);
        if (w >= 3 && (!best || score > best.score + 0.01)) best = { c, r: r - h + 1, w, h, score };
      }
    }
  }
  return best;
}

/** The squares of ground (or of air), as runs: column, row, length. */
export function groundRuns(sim: Ground, g: Box, ground: boolean): Array<readonly [number, number, number]> {
  const out: Array<readonly [number, number, number]> = [];
  for (let r = 0; r < g.rows; r++) {
    let from = -1;
    for (let c = 0; c <= g.cols; c++) {
      const hit = c < g.cols && isGround(sim.tiles[g.r0 + r]?.[g.c0 + c]) === ground;
      if (hit && from < 0) from = c;
      if (!hit && from >= 0) {
        out.push([from, r, c - from]);
        from = -1;
      }
    }
  }
  return out;
}
export function groundPath(sim: Ground, g: Box, ground: boolean): Path2D {
  const p = new Path2D();
  for (const [c, r, n] of groundRuns(sim, g, ground)) p.rect(c * T, r * T, n * T, T);
  return p;
}

/** Ice: a bare block of paper with a few long cuts. Its outline is the key ink, its cuts run along the slope. */
function printIce(g: Ctx, sim: Ground, box: Box, inks: Inks): void {
  const ice = (c: number, r: number) => sim.tiles[box.r0 + r]?.[box.c0 + c] === TileType.ICE;
  const block = new Path2D();
  let any = false;
  for (let r = 0; r < box.rows; r++) for (let c = 0; c < box.cols; c++) if (ice(c, r)) { block.rect(c * T, r * T, T, T); any = true; }
  if (!any) return;
  g.save();
  g.fillStyle = inks.w;
  g.fill(block);
  g.save();
  g.clip(block);
  g.lineWidth = T * 0.16;
  g.strokeStyle = inks.b;
  g.beginPath();
  for (let k = -box.rows; k < box.cols + box.rows; k += 1) {
    // Pairs of cuts, then a wide quiet band.
    if (((k % 5) + 5) % 5 > 1) continue;
    g.moveTo((k + box.rows * 0.6) * T, 0);
    g.lineTo(k * T, box.rows * T);
  }
  g.stroke();
  g.restore();
  g.fillStyle = inks.key;
  const e = 5;
  for (let r = 0; r < box.rows; r++) {
    for (let c = 0; c < box.cols; c++) {
      if (!ice(c, r)) continue;
      const x = c * T;
      const y = r * T;
      if (!ice(c, r - 1)) g.fillRect(x, y, T, e);
      if (!ice(c, r + 1)) g.fillRect(x, y + T - e, T, e);
      if (!ice(c - 1, r)) g.fillRect(x, y, e, T);
      if (!ice(c + 1, r)) g.fillRect(x + T - e, y, e, T);
    }
  }
  g.restore();
}

export function printWalls(g: Ctx, sim: Ground, box: Box, room: Room | null, inks: Inks, wear: number): void {
  const ground = groundPath(sim, box, true);
  g.fillStyle = inks.key;
  g.fill(ground);
  if (room) {
    const wall = widestWall(sim, box);
    if (wall) {
      const text = String(room.sheet);
      g.font = typeFont(100, wear);
      const natural = g.measureText(text).width / 100;
      const cap = Math.min(wall.h - 0.9, (wall.w - 0.9) / (natural / 0.75), 5);
      g.font = typeFont((cap * T) / 0.75, wear);
      g.textBaseline = 'alphabetic';
      g.fillStyle = inks.a;
      g.fillText(text, (wall.c + 0.45) * T, (wall.r + wall.h - 0.45) * T);
    }
  }
  printIce(g, sim, box, inks);
}

/** The two prints of a room: right way up, and gravity reversed (or the poster under it, with two faces). */
export function* pressRoom(job: PrintJob): Generator<void, [HTMLCanvasElement, HTMLCanvasElement]> {
  const { box, room, inks, under, two, scale, wear } = job;
  const press = new Press(box.cols * T, box.rows * T, scale, wear);
  yield;
  compose(press, room);
  yield;
  const prints: HTMLCanvasElement[] = [];
  for (const flipped of [false, true]) {
    const other = two && flipped;
    let from = press;
    if (other) {
      from = new Press(box.cols * T, box.rows * T, scale, Math.min(4, wear + 2));
      composeUnder(from, room);
      yield;
    }
    const [cv, out] = canvas(box.cols * T * scale, box.rows * T * scale);
    yield* from.run(out, other ? under : inks, flipped && !two);
    yield;
    out.setTransform(scale, 0, 0, scale, 0, 0);
    printWalls(out, job, box, room, other ? under : inks, wear);
    prints.push(cv);
    if (other) from.clear();
    yield;
  }
  press.clear();
  return [prints[0], prints[1]];
}
