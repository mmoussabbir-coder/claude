// The spare parts the workshop inks and presses on the paper instead of drawing. Each is one closed shape with
// its holes, around the origin; fill them with the "evenodd" rule. Nothing here ends in a point: points kill.

import { T, type Ctx } from './ink';

const TAU = Math.PI * 2;

function disc(p: Path2D, x: number, y: number, r: number): void {
  p.moveTo(x + r, y);
  p.arc(x, y, r, 0, TAU);
}

/** Press a part: at a place given in tiles, turned, in the plate's ink. */
export function stamp(g: Ctx, part: Path2D, col: number, row: number, turn = 0, scale = 1): void {
  g.save();
  g.translate(col * T, row * T);
  if (turn) g.rotate(turn);
  if (scale !== 1) g.scale(scale, scale);
  g.fill(part, 'evenodd');
  g.restore();
}

/** Sizes are in tiles everywhere below. */

/** A washer; its hole may sit off centre. Nova's head is one of these. */
export function washer(r: number, hole: number, ex = 0, ey = 0): Path2D {
  const p = new Path2D();
  disc(p, 0, 0, r * T);
  disc(p, ex * T, ey * T, hole * T);
  return p;
}

/** Washer with bolt holes on a circle. */
export function flange(r: number, hole: number, bolts: number, boltR: number, at = (r + hole) / 2): Path2D {
  const p = washer(r, hole);
  for (let i = 0; i < bolts; i++) {
    const a = (i / bolts) * TAU;
    disc(p, Math.cos(a) * at * T, Math.sin(a) * at * T, boltR * T);
  }
  return p;
}

/** A gear with square teeth. */
export function gear(r: number, teeth: number, depth: number, hole: number, spokes = 0): Path2D {
  const p = new Path2D();
  const R = r * T;
  const D = depth * T;
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * TAU;
    const w = (TAU / teeth) * 0.5;
    p.arc(0, 0, R, a, a + w);
    p.arc(0, 0, R - D, a + w + 0.012, a + TAU / teeth - 0.012);
  }
  p.closePath();
  disc(p, 0, 0, hole * T);
  if (spokes) {
    // Windows between the spokes, with round corners from the cutter.
    const r0 = (hole + 0.5) * T;
    const r1 = R - D - 0.55 * T;
    for (let i = 0; i < spokes; i++) {
      const a0 = (i / spokes) * TAU + 0.16;
      const a1 = ((i + 1) / spokes) * TAU - 0.16;
      p.moveTo(Math.cos(a0) * r1, Math.sin(a0) * r1);
      p.arc(0, 0, r1, a0, a1);
      p.arc(0, 0, r0, a1 - 0.12, a0 + 0.12, true);
      p.closePath();
    }
  }
  return p;
}

/** Fan plate: a disc whose blades are cut out. */
export function fan(r: number, blades: number, hub: number): Path2D {
  const p = new Path2D();
  disc(p, 0, 0, r * T);
  const r0 = (hub + 0.25) * T;
  const r1 = (r - 0.45) * T;
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * TAU;
    const w = (TAU / blades) * 0.62;
    const sweep = 0.5;
    p.moveTo(Math.cos(a) * r0, Math.sin(a) * r0);
    p.quadraticCurveTo(Math.cos(a + sweep * 0.2) * (r0 + r1) * 0.5, Math.sin(a + sweep * 0.2) * (r0 + r1) * 0.5, Math.cos(a + sweep) * r1, Math.sin(a + sweep) * r1);
    p.arc(0, 0, r1, a + sweep, a + sweep + w);
    p.quadraticCurveTo(Math.cos(a + w + sweep * 0.45) * (r0 + r1) * 0.5, Math.sin(a + w + sweep * 0.45) * (r0 + r1) * 0.5, Math.cos(a + w * 0.7) * r0, Math.sin(a + w * 0.7) * r0);
    p.closePath();
  }
  return p;
}

/** Flat bar with round or square holes in a row. */
export function strip(w: number, h: number, holes: number, hole: number, square = false): Path2D {
  const p = new Path2D();
  p.rect((-w / 2) * T, (-h / 2) * T, w * T, h * T);
  for (let i = 0; i < holes; i++) {
    const x = (-w / 2 + (w * (i + 0.5)) / holes) * T;
    if (square) p.rect(x - hole * T, -hole * T, hole * 2 * T, hole * 2 * T);
    else disc(p, x, 0, hole * T);
  }
  return p;
}

/** Connecting rod: two eyes and the bar between them, along x. */
export function rod(len: number, r0: number, r1: number, bar: number): Path2D {
  const p = new Path2D();
  const L = len * T;
  const a = Math.asin(Math.min(1, bar / r0));
  const b = Math.asin(Math.min(1, bar / r1));
  p.arc(0, 0, r0 * T, a, TAU - a);
  p.arc(L, 0, r1 * T, Math.PI + b, Math.PI - b);
  p.closePath();
  disc(p, 0, 0, r0 * 0.52 * T);
  disc(p, L, 0, r1 * 0.52 * T);
  return p;
}

/** Ball bearing: two rings and the balls between them. */
export function bearing(r: number, balls: number): Path2D {
  const p = new Path2D();
  disc(p, 0, 0, r * T);
  disc(p, 0, 0, r * 0.82 * T);
  disc(p, 0, 0, r * 0.52 * T);
  disc(p, 0, 0, r * 0.34 * T);
  for (let i = 0; i < balls; i++) {
    const a = (i / balls) * TAU;
    disc(p, Math.cos(a) * r * 0.67 * T, Math.sin(a) * r * 0.67 * T, r * 0.125 * T);
  }
  return p;
}

/** Radiator: a spine and its fins. */
export function fins(w: number, h: number, n: number): Path2D {
  const p = new Path2D();
  p.rect((-w / 2) * T, (-h / 2) * T, w * T, 0.5 * T);
  for (let i = 0; i < n; i++) p.rect((-w / 2 + (w * i) / n) * T, (-h / 2 + 0.5) * T, (w / n) * 0.5 * T, (h - 0.5) * T);
  return p;
}

/** Shackle: a U of round bar closed by its pin. */
export function shackle(r: number, bar: number, legs: number): Path2D {
  const p = new Path2D();
  const R = r * T;
  const b = bar * T;
  const l = legs * T;
  p.arc(0, 0, R, Math.PI, 0);
  p.lineTo(R, l);
  p.lineTo(R - b, l);
  p.lineTo(R - b, 0);
  p.arc(0, 0, R - b, 0, Math.PI, true);
  p.lineTo(-R + b, l);
  p.lineTo(-R, l);
  p.closePath();
  p.rect(-R - b * 0.5, l + b * 0.25, 2 * R + b, b);
  return p;
}

/** Half disc, flat side down. */
export function half(r: number): Path2D {
  const p = new Path2D();
  p.arc(0, 0, r * T, Math.PI, 0);
  p.closePath();
  return p;
}
