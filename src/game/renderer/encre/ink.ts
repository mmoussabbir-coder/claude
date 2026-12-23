// The pen: everything the notebook look draws goes through these few tools.
// A stroke is a filled shape (it swells, tapers and wavers), never a canvas line of constant width.

import type { ZoneId } from '../../types';

export type Pt = readonly [number, number];
export type Ctx = CanvasRenderingContext2D;

/** One page of the notebook: the colour of its paper, and the ink diluted on it. */
export interface Page {
  /** The negative of a page: see negativeOf. */
  night?: boolean;
  paper: string;
  /** Diluted ink, from the palest wash to the one that nearly closes the page. */
  wash1: string;
  wash2: string;
  wash3: string;
  /** Line of what is only scenery: never as dark as what holds. */
  far: string;
  ink: string;
  /** Paper left in reserve inside the black masses. */
  reserve: string;
  reserveDim: string;
}

/** Vermilion gouache: what kills, or has killed. Used for nothing else. */
export const RED = '#d9261c';
export const RED_DEEP = '#8e140f';
/** White gouache: what helps, and Nova while she still has a dash in her. */
export const WHITE = '#fffdf3';
export const PEN = '#16110f';
/** What the pen is dipped in now: black, but for the negative of a page. */
export let INK = PEN;
export const dipPen = (ink: string): void => void (INK = ink);
/** The page being drawn on. */
export let PAPER = '#f3ecd9';
export const layPaper = (paper: string): void => void (PAPER = paper);

const hex = (s: string) => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export function mix(a: string, b: string, k: number): string {
  const p = hex(a);
  const q = hex(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

function page(paper: string, ink = PEN): Page {
  // The wash keeps the hue of the paper: ink diluted in water, not grey.
  const deep = mix(paper, ink, 0.86);
  return {
    paper,
    ink,
    wash1: mix(paper, deep, 0.1),
    wash2: mix(paper, deep, 0.2),
    wash3: mix(paper, deep, 0.36),
    far: mix(paper, deep, 0.58),
    reserve: mix(paper, ink, 0.1),
    reserveDim: mix(paper, ink, 0.5),
  };
}

export const PAGES: Record<ZoneId, Page> = {
  0: page('#a9c4c9', '#101418'), // The Fall: ice paper
  1: page('#c9cda6', '#15150f'), // The Lab: old celadon
  2: page('#c5d3dc', '#10141a'), // Cryo: frost
  3: page('#e3ab45', '#1a0f0a'), // The Core: sulphur
  4: page('#7f9cc4', '#0c1020'), // Point Zero: outside, blue wash
  5: page('#d98f5c', '#1b0e0a'), // The Foundry: brick
  6: page('#d8c35a', '#17130b'), // Power Plant: insulating yellow
  7: page('#d6c6a8', '#17120e'), // Archives: kraft
  8: page('#e6c9a0', '#1a100c'), // Glass Cathedral: honey
  9: page('#86b0a2', '#0c1513'), // The Abyss: sea green
  10: page('#e2b49c', '#1a0f12'), // The Moorings: evening
  11: page('#9f9fbd', '#100f1b'), // Observatory: dusk
};

const negatives = new Map<Page, Page>();
/** The same page the other way round: night for paper, and the colour of the paper for ink. */
export function negativeOf(p: Page): Page {
  let n = negatives.get(p);
  if (!n) negatives.set(p, (n = { ...page(p.ink, mix(p.paper, '#ffffff', 0.14)), night: true }));
  return n;
}

/** Chapter 6 (the Abyss) and chapter 9 (Cryo) share a zone in the maps, not a paper. */
export const paperZone = (roomId: string | null | undefined, zone: ZoneId): ZoneId => (zone === 2 && roomId?.startsWith('pw_h') ? 9 : zone);
export const pageOf = (roomId: string | null | undefined, zone: ZoneId): Page => PAGES[paperZone(roomId, zone)];

/* ------------------------------------------------------------------ chance */

export class Rng {
  private s: number;
  private readonly from: number;
  constructor(seed: number | string) {
    let h = 2166136261;
    const str = String(seed);
    for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
    this.s = h >>> 0 || 1;
    this.from = this.s;
  }
  /** Starts again from a number that belongs to a place: what is drawn there no longer depends on what was drawn before. */
  pin(a: number, b: number, kind: number): void {
    let h = Math.imul(this.from ^ Math.imul(a + 7, 374761393), 16777619);
    h = Math.imul(h ^ Math.imul(b + 13, 668265263), 1274126177);
    this.s = (h ^ (h >>> 15) ^ Math.imul(kind + 1, 1442695041)) >>> 0 || 1;
  }
  next(): number {
    this.s = (this.s + 0x6d2b79f5) >>> 0;
    let t = this.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  range(a: number, b: number): number {
    return a + (b - a) * this.next();
  }
  int(a: number, b: number): number {
    return Math.floor(this.range(a, b + 1));
  }
  pick<T>(l: readonly T[]): T {
    return l[Math.floor(this.next() * l.length)];
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
}

function h1(i: number, seed: number): number {
  let t = Math.imul(i | 0, 374761393) + Math.imul(seed | 0, 668265263);
  t = Math.imul(t ^ (t >>> 13), 1274126177);
  return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
}
/** Smooth noise in -1..1. */
export function noise1(x: number, seed: number): number {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return (h1(i, seed) * (1 - u) + h1(i + 1, seed) * u) * 2 - 1;
}
export function noise2(x: number, y: number, seed: number): number {
  const j = Math.floor(y);
  const f = y - j;
  const u = f * f * (3 - 2 * f);
  return noise1(x, seed + j * 131) * (1 - u) + noise1(x, seed + (j + 1) * 131) * u;
}

/* -------------------------------------------------------------------- pen */

export interface StrokeOpts {
  /** Length of the thin ends, as a share of the stroke (0 = blunt). */
  taper?: number;
  /** Thin at the start only / end only. */
  taperEnd?: number;
  /** How far the hand wavers, in px. */
  wob?: number;
  /** How much the width breathes, 0..1. */
  vary?: number;
  /** Longest distance between two points, for a stroke that ends in a tight curl. */
  step?: number;
}

/** Points along a polyline, evenly spaced, so the hand can waver between them. */
export function resample(pts: readonly Pt[], step: number): Pt[] {
  const out: Pt[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, ay] = pts[i - 1];
    const [bx, by] = pts[i];
    const len = Math.hypot(bx - ax, by - ay);
    if (len === 0) continue;
    let d = step - carry;
    while (d < len) {
      out.push([ax + ((bx - ax) * d) / len, ay + ((by - ay) * d) / len]);
      d += step;
    }
    carry = len - (d - step);
  }
  const last = pts[pts.length - 1];
  const prev = out[out.length - 1];
  if (Math.hypot(last[0] - prev[0], last[1] - prev[1]) > step * 0.25) out.push(last);
  else if (out.length > 1) out[out.length - 1] = last;
  else out.push(last);
  return out;
}

/** Adds the outline of a stroke to the current path (the caller fills). */
export function strokePath(c: Ctx, pts: readonly Pt[], w: number, r: Rng, o: StrokeOpts = {}): void {
  if (pts.length < 2) return;
  const { taper = 0.16, taperEnd = taper, wob = 1.1, vary = 0.28 } = o;
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  if (total < 0.5) return;
  // A straight line needs few points; a curve keeps the ones it was given.
  const step = o.step ?? Math.max(2.4, Math.min(16, total / 5, (total / (pts.length - 1)) * 1.3));
  const p = resample(pts, step);
  const n = p.length;
  const seed = Math.floor(r.next() * 1e6);
  const L: Pt[] = [];
  const R: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = p[Math.max(0, i - 1)];
    const b = p[Math.min(n - 1, i + 1)];
    const dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const nx = -(b[1] - a[1]) / dl;
    const ny = (b[0] - a[0]) / dl;
    const u = i / (n - 1);
    const off = noise1(i * step * 0.036, seed) * wob;
    let k = 1 + noise1(i * step * 0.046, seed + 7) * vary;
    if (taper > 0 && u < taper) k *= 0.18 + 0.82 * Math.sqrt(u / taper);
    if (taperEnd > 0 && u > 1 - taperEnd) k *= 0.12 + 0.88 * Math.sqrt((1 - u) / taperEnd);
    const hw = (w / 2) * k;
    L.push([p[i][0] + nx * (off + hw), p[i][1] + ny * (off + hw)]);
    R.push([p[i][0] + nx * (off - hw), p[i][1] + ny * (off - hw)]);
  }
  c.moveTo(L[0][0], L[0][1]);
  for (let i = 1; i < n; i++) c.lineTo(L[i][0], L[i][1]);
  for (let i = n - 1; i >= 0; i--) c.lineTo(R[i][0], R[i][1]);
  c.closePath();
}

export function stroke(c: Ctx, pts: readonly Pt[], w: number, col: string, r: Rng, o?: StrokeOpts): void {
  c.fillStyle = col;
  c.beginPath();
  strokePath(c, pts, w, r, o);
  c.fill();
}

export function line(c: Ctx, x0: number, y0: number, x1: number, y1: number, w: number, col: string, r: Rng, o?: StrokeOpts): void {
  stroke(c, [[x0, y0], [x1, y1]], w, col, r, o);
}

export function arcPts(x: number, y: number, rx: number, ry: number, a0: number, a1: number, n = 0): Pt[] {
  const k = n || Math.max(6, Math.ceil((Math.abs(a1 - a0) * Math.max(rx, ry)) / 9));
  const out: Pt[] = [];
  for (let i = 0; i <= k; i++) {
    const a = a0 + ((a1 - a0) * i) / k;
    out.push([x + Math.cos(a) * rx, y + Math.sin(a) * ry]);
  }
  return out;
}

/** A quadratic or cubic curve as points. */
export function curvePts(p: readonly Pt[], n = 18): Pt[] {
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    let q = p.map((v) => [v[0], v[1]] as [number, number]);
    while (q.length > 1) q = q.slice(1).map((v, k) => [q[k][0] + (v[0] - q[k][0]) * t, q[k][1] + (v[1] - q[k][1]) * t] as [number, number]);
    out.push(q[0]);
  }
  return out;
}

/** A closed shape drawn by hand: filled, then its contour in one or two strokes that do not quite meet. */
export function shape(c: Ctx, pts: readonly Pt[], fill: string | null, w: number, col: string | null, r: Rng, wob = 1): void {
  const loop = [...pts, pts[0]];
  if (fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
    c.closePath();
    c.fill();
  }
  if (col && w > 0) stroke(c, loop, w, col, r, { taper: 0.03, wob, vary: 0.35 });
}

/** A box whose sides are separate strokes, crossing a little at the corners as a draughtsman does. */
export function box(c: Ctx, x: number, y: number, w: number, h: number, fill: string | null, lw: number, col: string, r: Rng, over = 2): void {
  if (fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  c.fillStyle = col;
  c.beginPath();
  const o = { taper: 0.05, wob: 0.6, vary: 0.25 };
  strokePath(c, [[x - over, y], [x + w + over, y]], lw, r, o);
  strokePath(c, [[x + w, y - over], [x + w, y + h + over]], lw, r, o);
  strokePath(c, [[x + w + over, y + h], [x - over, y + h]], lw, r, o);
  strokePath(c, [[x, y + h + over], [x, y - over]], lw, r, o);
  c.fill();
}

/**
 * Engraved hatching: parallel lines whose width follows a tone (0 = bare paper, 1 = nearly closed), so
 * the light and the form come out of the lines themselves. Lines waver, and lift off here and there.
 */
export function hatch(
  c: Ctx,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  angle: number,
  gap: number,
  wmax: number,
  col: string,
  r: Rng,
  tone: (x: number, y: number) => number,
  opts: { step?: number; wob?: number; lift?: number } = {}
): void {
  const { step = 9, wob = 1.2, lift = 0.05 } = opts;
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const nx = -dy;
  const ny = dx;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const R = Math.hypot(x1 - x0, y1 - y0) / 2;
  c.fillStyle = col;
  c.beginPath();
  for (let o = -R; o <= R; o += gap) {
    const oo = o + r.range(-0.16, 0.16) * gap;
    const seed = Math.floor(r.next() * 1e6);
    let run: Array<[number, number, number]> = [];
    const flush = () => {
      if (run.length >= 3) {
        c.moveTo(run[0][0], run[0][1]);
        for (const q of run) c.lineTo(q[0] + nx * q[2], q[1] + ny * q[2]);
        for (let i = run.length - 1; i >= 0; i--) c.lineTo(run[i][0] - nx * run[i][2], run[i][1] - ny * run[i][2]);
        c.closePath();
      }
      run = [];
    };
    // Where this line enters and leaves the box, so nothing is sampled outside it.
    let s0 = -R;
    let s1 = R;
    const bx = cx + nx * oo;
    const by = cy + ny * oo;
    if (Math.abs(dx) > 1e-4) {
      const a = (x0 - bx) / dx;
      const b = (x1 - bx) / dx;
      s0 = Math.max(s0, Math.min(a, b));
      s1 = Math.min(s1, Math.max(a, b));
    } else if (bx < x0 || bx > x1) continue;
    if (Math.abs(dy) > 1e-4) {
      const a = (y0 - by) / dy;
      const b = (y1 - by) / dy;
      s0 = Math.max(s0, Math.min(a, b));
      s1 = Math.min(s1, Math.max(a, b));
    } else if (by < y0 || by > y1) continue;
    for (let s = s0; s <= s1; s += step) {
      const w = noise1(s * 0.013, seed) * wob;
      const x = bx + dx * s + nx * w;
      const y = by + dy * s + ny * w;
      const t = tone(x, y);
      if (t > 0.04 && !(lift > 0 && noise1(s * 0.02, seed + 3) > 1 - lift * 2)) {
        run.push([x, y, (Math.min(1, t) * wmax * (0.86 + 0.14 * noise1(s * 0.06, seed + 9))) / 2]);
      } else flush();
    }
    flush();
  }
  c.fill();
}

/** An ink blot: a round heart, and fingers thrown out of it. `k` 0..1 is how far it has spread. */
export function blot(c: Ctx, x: number, y: number, rad: number, k: number, col: string, seed: number, fingers = 13): void {
  const r = new Rng(seed);
  c.fillStyle = col;
  c.beginPath();
  const n = fingers * 4;
  const arms = Array.from({ length: fingers }, () => ({ l: r.range(0.15, 1) ** 1.6, t: r.range(-0.3, 0.3) }));
  const body = rad * (0.45 + 0.55 * k);
  for (let i = 0; i <= n; i++) {
    const f = Math.floor(i / 4) % fingers;
    const phase = i % 4;
    const a = ((i + arms[f].t) / n) * Math.PI * 2;
    const d = body * (phase === 2 ? 1 + arms[f].l * 1.05 * k : phase === 0 ? 0.8 : 0.9 + 0.1 * noise1(i, seed));
    const px = x + Math.cos(a) * d;
    const py = y + Math.sin(a) * d;
    if (i === 0) c.moveTo(px, py);
    else {
      const am = a - Math.PI / n;
      const dm = body * (phase === 3 || phase === 2 ? 0.86 : 0.8);
      c.quadraticCurveTo(x + Math.cos(am) * dm, y + Math.sin(am) * dm, px, py);
    }
  }
  c.fill();
  for (const [i, arm] of arms.entries()) {
    const a = ((i * 4 + 2 + arm.t) / n) * Math.PI * 2;
    const d = body * (1.25 + arm.l * 1.7 * k);
    const s = rad * r.range(0.03, 0.13) * k;
    c.beginPath();
    c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, s * 1.7, s, a, 0, Math.PI * 2);
    c.fill();
  }
}

/* --------------------------------------------------------------- lettering */

/** N-0's own hand, for the notes; and the print hand used by everything that must be read fast. */
export const HAND = '"La Belle Aurore", cursive';
export const PRINT = '"Mansalva", "Comic Sans MS", cursive';

export function write(c: Ctx, text: string, x: number, y: number, size: number, col: string, o: { font?: string; align?: CanvasTextAlign; rot?: number; weight?: number } = {}): void {
  c.save();
  c.translate(x, y);
  if (o.rot) c.rotate(o.rot);
  c.font = `${size}px ${o.font ?? HAND}`;
  c.textAlign = o.align ?? 'left';
  c.textBaseline = 'alphabetic';
  c.fillStyle = col;
  c.fillText(text, 0, 0);
  const w = o.weight ?? size * 0.022;
  if (w > 0) {
    c.strokeStyle = col;
    c.lineWidth = w;
    c.lineJoin = 'round';
    c.strokeText(text, 0, 0);
  }
  c.restore();
}
