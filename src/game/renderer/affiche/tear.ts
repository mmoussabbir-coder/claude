// The poster is torn away from where Nova lets go of gravity, and the one glued under it shows (see ../faces).
// Drawn in device px, under everything that moves.

import { frontOf, goneOf, type Faces, type Side, type Wave } from '../faces';
import type { Glass } from '../glass';
import { rgbOf } from '../helpers';
import { still } from '../pen';
import { canvas, random, T, WHITE, type Ctx } from './ink';
import { layPart, type Sheet, type View } from './sheets';

const POINTS = 150;

/** Paper does not tear in a circle: long straight runs, sudden corners, and a hairy edge. */
function edges(seed: number): { tear: number[]; lip: number[] } {
  const rnd = random(seed * 7919 + 13);
  const tear = new Array<number>(POINTS);
  // Corners, and straight runs of paper between them.
  const at: Array<[number, number]> = [];
  for (let i = 0; i < POINTS; i += 3 + Math.floor(rnd() * 9)) at.push([i, 0.8 + rnd() * 0.36]);
  for (let q = 0; q < at.length; q++) {
    const [i0, d0] = at[q];
    const [i1, d1] = q + 1 < at.length ? at[q + 1] : [POINTS, at[0][1]];
    for (let i = i0; i < i1; i++) tear[i] = d0 + ((d1 - d0) * (i - i0)) / (i1 - i0) + (rnd() - 0.5) * 0.014;
  }
  // The white heart of the paper, wider on some runs than on others.
  let wide = 0.5;
  const lip = tear.map(() => {
    if (rnd() < 0.14) wide = rnd();
    return 5 + wide * 19 + rnd() * 5;
  });
  for (let k = 0; k < 2; k++) for (let i = 0; i < POINTS; i++) lip[i] = (lip[i] + lip[(i + 1) % POINTS]) / 2;
  return { tear, lip };
}
const kept = new Map<number, ReturnType<typeof edges>>();
const edgesOf = (seed: number): ReturnType<typeof edges> => {
  let e = kept.get(seed);
  if (!e) {
    if (kept.size > 12) kept.clear();
    kept.set(seed, (e = edges(seed)));
  }
  return e;
};

/** The points of the tear, `lip` times the width of its edge further out, and `by` px (of the sheet) further in. */
function outline(w: Wave, now: number, v: View, lip: number, by = 0): number[] {
  const e = edgesOf(w.seed);
  const R = frontOf(w, now, { x: v.camX, y: v.camY, w: v.w, h: v.h }) * 1.12;
  const p: number[] = [];
  for (let i = 0; i < POINTS; i++) {
    const a = (i / POINTS) * Math.PI * 2;
    const d = Math.max(0, R * e.tear[i] + e.lip[i] * lip - by) * v.scale;
    p.push((w.x - v.camX) * v.scale + Math.cos(a) * d, (w.y - v.camY) * v.scale + Math.sin(a) * d);
  }
  return p;
}
function pathOf(points: number[]): Path2D {
  const p = new Path2D();
  for (let i = 0; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
  p.closePath();
  return p;
}

/** `outside`: lays what is around the rooms, on one face. */
export function layFaces(c: Ctx, sheets: Sheet[], f: Faces, now: number, v: View, glass: Glass | null, outside: (side: Side) => void): void {
  const lay = (side: Side): void => {
    outside(side);
    for (const s of sheets) layPart(c, s, side, v);
  };
  lay(f.base);
  for (const w of f.waves) {
    // The torn sheet stands off the wall: its shade falls on the one below, inside the hole.
    const s = v.scale;
    if (glass) {
      const x = (w.x - v.camX) * s;
      const y = (w.y - v.camY) * s;
      const over = [0, 0, v.w * s + 2, v.h * s + 2] as const;
      glass.plainFan({ x, y, around: outline(w, now, v, 1) }, ...rgbOf(WHITE));
      const hole = glass.cutOut([{ x, y, around: outline(w, now, v, 0) }]);
      glass.inside(hole);
      lay(w.side);
      // Its shade: all of the hole but a smaller hole, a little lower.
      const lit = outline(w, now, v, 0, 13).map((q, i) => q + (i % 2 ? 9 : 5) * s);
      glass.cutOut([{ x: x + 5 * s, y: y + 9 * s, around: lit }]);
      glass.inside(hole);
      glass.plain(over, 12 / 255, 6 / 255, 10 / 255, 0.34);
      glass.inside(0);
      continue;
    }
    const hole = pathOf(outline(w, now, v, 0));
    c.fillStyle = WHITE;
    c.fill(pathOf(outline(w, now, v, 1)));
    c.save();
    c.clip(hole);
    lay(w.side);
    c.strokeStyle = 'rgba(12, 6, 10, 0.34)';
    c.lineWidth = 26 * s;
    c.translate(5 * s, 9 * s);
    c.stroke(hole);
    c.restore();
  }
  // The shreds of a tear that is over are of no use any more; an empty picture is given back by the card.
  for (const [key, cv] of pieces) if (!f.thrown.some((w) => key.startsWith(`${w.seed}|`))) {
    cv.width = cv.height = 1;
    pieces.delete(key);
  }
  if (f.thrown.length) glass?.ink();
  for (const w of f.thrown) shreds(c, sheets, w, now, v);
}

/** The pieces torn off: they keep what was printed on them, show their white back, and fall the new way. */
function shreds(c: Ctx, sheets: Sheet[], w: Wave, now: number, v: View): void {
  const rnd = random(w.seed * 104729 + 5);
  const s = v.scale;
  const age = now - w.t0;
  const reach = Math.hypot(v.w, v.h) * 0.5;
  const down = w.side ? -1 : 1;
  for (let i = 0; i < 15; i++) {
    const a = ((i + rnd() * 0.8) / 15) * Math.PI * 2;
    const d = (0.1 + rnd() * 0.75) * reach;
    const size = 34 + rnd() * rnd() * 120;
    const [kx, spin, tumble, long, shape] = [0.5 + rnd(), (rnd() - 0.5) * 5, 3 + rnd() * 5, 0.35 + rnd() * 0.4, Math.floor(rnd() * 5)];
    const t = age - (d / reach) * 0.3;
    if (t < 0) continue;
    const x0 = w.x + Math.cos(a) * d;
    const y0 = w.y + Math.sin(a) * d;
    // Paper: thrown, soon stopped by the air, then it falls.
    const x = x0 + Math.cos(a) * 150 * kx * (1 - Math.exp(-t * 4)) + Math.sin(t * tumble) * 14;
    const y = y0 + Math.sin(a) * 110 * kx * (1 - Math.exp(-t * 4)) + down * (t * t * 620 + t * 40);
    if (x < v.camX - 200 || x > v.camX + v.w + 200 || y < v.camY - 200 || y > v.camY + v.h + 200) continue;
    const turn = Math.cos(t * tumble);
    c.save();
    c.translate((x - v.camX) * s, (y - v.camY) * s);
    c.rotate(a + t * spin);
    c.scale(s, s * (Math.abs(turn) < 0.1 ? 0.1 : turn));
    c.drawImage(piece(sheets, w, i, x0, y0, size, long, shape, turn < 0, s), -size * 0.75, -size * 0.75, size * 1.5, size * 1.5);
    c.restore();
  }
}

/** Two faces of a shred, cut once from the print it was part of. */
const pieces = new Map<string, HTMLCanvasElement>();
function piece(sheets: Sheet[], w: Wave, i: number, x: number, y: number, size: number, long: number, shape: number, back: boolean, s: number): HTMLCanvasElement {
  const key = `${w.seed}|${i}|${back}|${s}`;
  let cv = pieces.get(key);
  if (cv) return cv;
  const side = size * 1.5;
  let g: Ctx;
  [cv, g] = canvas(side * s, side * s);
  g.scale(s, s);
  g.translate(side / 2, side / 2);
  const cut = (grow: number): void => {
    const r2 = random(w.seed * 31 + i * 7 + shape);
    g.beginPath();
    for (let q = 0; q < 11; q++) {
      const a = (q / 11) * Math.PI * 2;
      const d = size * 0.5 * (0.66 + r2() * 0.42) + grow;
      g.lineTo(Math.cos(a) * d, Math.sin(a) * d * long);
    }
    g.closePath();
  };
  g.fillStyle = back ? '#f1ece2' : WHITE;
  cut(3.5);
  g.fill();
  if (!back) {
    const from = sheets.find((q) => x >= q.region.c0 * T && y >= q.region.r0 * T && x < (q.region.c0 + q.region.cols) * T && y < (q.region.r0 + q.region.rows) * T) ?? sheets[0];
    if (from) {
      cut(-1.5);
      g.clip();
      // What was printed there, near enough for a shred: the print itself is on the graphics card.
      const k = w.side ? from.inks : from.under;
      const r2 = random(w.seed * 57 + i * 13 + 3);
      const inks = [k.stock, k.stock, k.a, k.b, k.key];
      const pick = (): string => inks[Math.floor(r2() * inks.length)];
      g.fillStyle = pick();
      g.fillRect(-side / 2, -side / 2, side, side);
      g.rotate(r2() * 3);
      g.fillStyle = pick();
      g.fillRect((r2() - 0.6) * size * 0.5, -side, side * 2, side * 2);
    }
  }
  pieces.set(key, still(cv));
  return cv;
}
