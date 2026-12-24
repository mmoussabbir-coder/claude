// The hand that draws people and creatures in the three looks. A shape is a closed curve through a few points; it gets
// a contour that swells and thins like a brush stroke, a shadow that follows its form, an edge of light, and the
// matter of the look: gouache on paper, two inks and a screen of dots, or pen and hatching.
//
// Points are flat lists [x, y, x, y…]; a point given twice is a corner. Light comes from the upper left.

import type { GameStyle } from '../style';
import { reaches } from './pen';

type C = CanvasRenderingContext2D;
export type Pts = readonly number[];
/** Colour in gouache, in print (K black, W white, B blue, R red), in ink (k solid, p paper, w wash, r red). */
export type Mat = readonly [string, 'K' | 'W' | 'B' | 'R', 'k' | 'p' | 'w' | 'r'];
export interface Inks { ink: string; paper: string }
export interface ShapeOpts {
  /** Width of the shadow along the lower right; 0 for none. */
  shade?: number;
  /** Width of the light along the upper left. */
  rim?: number;
  /** Contour, 1 by default; 0 for none. */
  line?: number;
  /** No second contour in ink for something that lies flat on another shape. */
  flat?: boolean;
}

const hex = (s: string): number[] => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
export function blend(a: string, b: string, k: number): string {
  const p = hex(a);
  const q = hex(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

const INKS = { K: '#15100f', W: '#ffffff', B: '#1b35ff', R: '#ff3a1d' } as const;
const SHADOW = '#1a1030';

/** A smooth closed (or open) curve through the points. */
export function curve(pts: Pts, closed = true): number[] {
  const n = pts.length / 2;
  const out: number[] = [];
  const at = (i: number): [number, number] => {
    const k = closed ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
    return [pts[k * 2], pts[k * 2 + 1]];
  };
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [x0, y0] = at(i - 1);
    const [x1, y1] = at(i);
    const [x2, y2] = at(i + 1);
    const [x3, y3] = at(i + 2);
    const d = Math.hypot(x2 - x1, y2 - y1);
    if (d < 0.01) continue;
    // Tangents shortened next to a corner or a very uneven step, so that nothing loops.
    const a = Math.min(0.5, (0.5 * d) / Math.max(0.01, Math.hypot(x2 - x0, y2 - y0)) * 1.15);
    const b = Math.min(0.5, (0.5 * d) / Math.max(0.01, Math.hypot(x3 - x1, y3 - y1)) * 1.15);
    const sharp1 = Math.hypot(x1 - x0, y1 - y0) < 0.01;
    const sharp2 = Math.hypot(x3 - x2, y3 - y2) < 0.01;
    const c1x = x1 + (sharp1 ? (x2 - x1) * 0.33 : ((x2 - x0) * a * 2) / 3);
    const c1y = y1 + (sharp1 ? (y2 - y1) * 0.33 : ((y2 - y0) * a * 2) / 3);
    const c2x = x2 - (sharp2 ? (x2 - x1) * 0.33 : ((x3 - x1) * b * 2) / 3);
    const c2y = y2 - (sharp2 ? (y2 - y1) * 0.33 : ((y3 - y1) * b * 2) / 3);
    const steps = Math.max(2, Math.min(14, Math.ceil(d / 3.2)));
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      const v = 1 - u;
      out.push(
        v * v * v * x1 + 3 * v * v * u * c1x + 3 * v * u * u * c2x + u * u * u * x2,
        v * v * v * y1 + 3 * v * v * u * c1y + 3 * v * u * u * c2y + u * u * u * y2
      );
    }
  }
  if (!closed) out.push(pts[pts.length - 2], pts[pts.length - 1]);
  return out;
}

const pathOf = (p: Pts, dx = 0, dy = 0): Path2D => {
  const path = new Path2D();
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i] + dx;
    const y = p[i + 1] + dy;
    if (i) path.lineTo(x, y);
    else path.moveTo(x, y);
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  path.closePath();
  if (x0 <= x1) reaches(path, x0, y0, x1 - x0, y1 - y0);
  return path;
};

const area = (p: Pts): number => {
  let s = 0;
  for (let i = 0, n = p.length; i < n; i += 2) s += p[i] * p[(i + 3) % n] - p[(i + 2) % n] * p[i + 1];
  return s;
};

/** The shape grown by a contour: thin on the side of the light, full on the side of the shadow. */
function contour(p: Pts, w: number, even: number): Path2D {
  const n = p.length;
  const sign = area(p) > 0 ? 1 : -1;
  const out: number[] = [];
  for (let i = 0; i < n; i += 2) {
    const tx = p[(i + 2) % n] - p[(i - 2 + n) % n];
    const ty = p[(i + 3) % n] - p[(i - 1 + n) % n];
    const l = Math.hypot(tx, ty) || 1;
    const nx = (ty / l) * sign;
    const ny = (-tx / l) * sign;
    const k = w * (even + (1 - even) * Math.max(0, 0.5 + nx * 0.34 + ny * 0.42) * 1.5);
    out.push(p[i] + nx * k, p[i + 1] + ny * k);
  }
  return pathOf(out);
}

/* ------------------------------------------------------------------ matter */

const tiles = new Map<string, CanvasPattern | null>();
function pattern(c: C, key: string, size: number, paint: (g: C) => void): CanvasPattern | null {
  let p = tiles.get(key);
  if (p === undefined) {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const g = cv.getContext('2d')!;
    paint(g);
    p = c.createPattern(cv, 'repeat');
    // Drawn four times too large, so that it stays clean when a portrait comes close.
    p?.setTransform(new DOMMatrix().scale(0.25));
    tiles.set(key, p);
  }
  return p;
}
const noise = (i: number): number => {
  const x = Math.sin(i * 91.7 + 3.1) * 43758.5453;
  return x - Math.floor(x);
};
const gouache = (c: C): CanvasPattern | null =>
  pattern(c, 'gouache', 512, (g) => {
    for (let i = 0; i < 900; i++) {
      const light = noise(i) > 0.5;
      g.fillStyle = light ? `rgba(255,248,230,${0.03 + noise(i + 0.2) * 0.06})` : `rgba(30,12,30,${0.03 + noise(i + 0.2) * 0.06})`;
      const w = 20 + noise(i + 0.4) * 110;
      g.save();
      g.translate(noise(i + 0.6) * 512, noise(i + 0.8) * 512);
      g.rotate(-0.5 + noise(i + 0.9) * 0.3);
      g.fillRect(-w / 2, 0, w, 1.5 + noise(i + 0.3) * 5);
      g.restore();
    }
  });
const dots = (c: C, ink: string): CanvasPattern | null =>
  pattern(c, `dots${ink}`, 24, (g) => {
    g.fillStyle = ink;
    for (const [x, y] of [[6, 6], [18, 18]]) {
      g.beginPath();
      g.arc(x, y, 5.6, 0, 7);
      g.fill();
    }
  });
const hatch = (c: C, ink: string): CanvasPattern | null =>
  pattern(c, `hatch${ink}`, 256, (g) => {
    g.strokeStyle = ink;
    g.lineCap = 'round';
    for (let i = -16; i < 34; i++) {
      g.lineWidth = 3.4 + noise(i & 15) * 3;
      g.beginPath();
      g.moveTo(i * 16, 262);
      g.quadraticCurveTo(i * 16 + 66 + noise((i & 15) + 40) * 5, 130, i * 16 + 128, -6);
      g.stroke();
    }
  });

/* ------------------------------------------------------------------- brush */

export class Brush {
  readonly lw: number;
  readonly dark: string;
  constructor(readonly c: C, readonly look: GameStyle, private readonly inks?: Inks, lw = 1) {
    this.lw = (look === 'encre' ? 2.5 : look === 'affiche' ? 1.5 : 1.9) * lw;
    this.dark = look === 'encre' ? inks?.ink ?? '#16110f' : look === 'affiche' ? INKS.K : '#170f1a';
  }
  get ink(): string {
    return this.inks?.ink ?? '#16110f';
  }
  get paper(): string {
    return this.inks?.paper ?? '#f6eedb';
  }
  color(m: Mat): string {
    if (this.look === 'affiche') return INKS[m[1]];
    if (this.look === 'encre') return m[2] === 'k' ? this.ink : m[2] === 'r' ? '#d9261c' : m[2] === 'w' ? blend(this.paper, this.ink, 0.16) : this.paper;
    return m[0];
  }

  /** A closed shape through the points. */
  blob(m: Mat, pts: Pts, o: ShapeOpts = {}): Path2D {
    return this.solid(m, curve(pts), o);
  }
  /** An ellipse, tilted by `a`. */
  egg(m: Mat, x: number, y: number, rx: number, ry = rx, a = 0, o: ShapeOpts = {}): Path2D {
    const p: number[] = [];
    const n = Math.max(12, Math.min(40, Math.round((rx + ry) * 1.1)));
    for (let i = 0; i < n; i++) {
      const u = (i / n) * Math.PI * 2;
      const ex = Math.cos(u) * rx;
      const ey = Math.sin(u) * ry;
      p.push(x + ex * Math.cos(a) - ey * Math.sin(a), y + ex * Math.sin(a) + ey * Math.cos(a));
    }
    return this.solid(m, p, o);
  }
  /** A limb along [x, y, width…], round at both ends. */
  limb(m: Mat, pts: Pts, o: ShapeOpts = {}): Path2D {
    return this.solid(m, limbOutline(pts), o);
  }

  solid(m: Mat, p: Pts, o: ShapeOpts = {}): Path2D {
    const { c, look } = this;
    const line = (o.line ?? 1) * this.lw;
    const path = pathOf(p);
    const base = this.color(m);
    const shade = o.shade ?? 5;
    if (line > 0) {
      c.fillStyle = look === 'theatre' ? blend(blend(base, '#000000', 0.55), this.dark, 0.72) : this.dark;
      // Black on black: the contour becomes the paper that is left around it.
      if (look === 'encre' && m[2] === 'k' && !o.flat) c.fillStyle = this.paper;
      if (look === 'affiche' && m[1] === 'K' && !o.flat) c.fillStyle = INKS.W;
      c.fill(contour(p, line * (look === 'encre' && m[2] === 'k' ? 0.6 : 1), look === 'affiche' ? 0.7 : 0.32));
    }
    c.fillStyle = base;
    c.fill(path);
    if (look === 'theatre') {
      const g = gouache(c);
      if (g) {
        c.fillStyle = g;
        c.fill(path);
      }
    }
    const rim = o.rim ?? (look === 'theatre' ? 1.6 : 0);
    if (shade <= 0 && rim <= 0) return path;
    c.save();
    c.clip(path);
    const crescent = (dx: number, dy: number, fill: string | CanvasPattern | null): void => {
      if (!fill) return;
      const out = new Path2D();
      out.rect(-6000, -6000, 12000, 12000);
      out.addPath(pathOf(p, dx, dy));
      reaches(out, -6000, -6000, 12000, 12000);
      c.fillStyle = fill;
      c.fill(out, 'evenodd');
    };
    if (shade > 0) {
      const d = [-shade * 0.9, -shade * 0.7] as const;
      if (look === 'theatre') {
        c.globalAlpha *= 0.5;
        crescent(d[0], d[1], blend(base, SHADOW, 0.62));
        c.globalAlpha /= 0.5;
        crescent(d[0] * 0.45, d[1] * 0.45, blend(base, SHADOW, 0.5));
      } else if (look === 'affiche') {
        if (m[1] === 'W') crescent(d[0], d[1], dots(c, INKS.B));
        else if (m[1] === 'K') crescent(shade * 0.4, shade * 0.34, INKS.B);
        else crescent(d[0] * 0.7, d[1] * 0.7, INKS.K);
      } else if (m[2] === 'k') {
        if (!o.flat) crescent(shade * 0.22, shade * 0.2, blend(this.ink, this.paper, 0.72));
      } else crescent(d[0] * 1.15, d[1] * 1.15, hatch(c, this.ink));
    }
    if (rim > 0 && look === 'theatre') {
      c.globalAlpha *= 0.55;
      crescent(rim, rim * 1.1, blend(base, '#fff2d0', 0.7));
    }
    c.restore();
    return path;
  }

  /** Draws only inside a shape. */
  inside(path: Path2D, draw: () => void): void {
    this.c.save();
    this.c.clip(path);
    draw();
    this.c.restore();
  }

  /** A stroke that swells in the middle and dies at both ends. */
  stroke(pts: Pts, w = 1.6, color = this.dark, ends = 0.15): void {
    const p = curve(pts, false);
    const n = p.length / 2;
    const l: number[] = [];
    const r: number[] = [];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1);
      const b = Math.min(n - 1, i + 1);
      const tx = p[b * 2] - p[a * 2];
      const ty = p[b * 2 + 1] - p[a * 2 + 1];
      const d = Math.hypot(tx, ty) || 1;
      const k = (w / 2) * (ends + (1 - ends) * Math.sin((Math.PI * (i + 0.4)) / n));
      l.push(p[i * 2] - (ty / d) * k, p[i * 2 + 1] + (tx / d) * k);
      r.unshift(p[i * 2] + (ty / d) * k, p[i * 2 + 1] - (tx / d) * k);
    }
    this.c.fillStyle = color;
    this.c.fill(pathOf([...l, ...r]));
  }

  /** The same hand with a thinner or a thicker pen. */
  lwAt(k: number, draw: (b: Brush) => void): void {
    draw(new Brush(this.c, this.look, this.inks, k));
  }

  /** A flat mark without contour, shadow or light. */
  mark(m: Mat | string, pts: Pts, alpha = 1): Path2D {
    const { c } = this;
    const path = pathOf(curve(pts));
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = typeof m === 'string' ? m : this.color(m);
    c.fill(path);
    c.restore();
    return path;
  }
  dot(color: string, x: number, y: number, rx: number, ry = rx, a = 0, alpha = 1): void {
    const { c } = this;
    c.save();
    c.globalAlpha *= alpha;
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), a, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  /** Moves the paper: position, turn, scale. */
  at(x: number, y: number, a: number, s: number, draw: () => void, sy = s): void {
    const { c } = this;
    c.save();
    c.translate(x, y);
    if (a) c.rotate(a);
    if (s !== 1 || sy !== 1) c.scale(s, sy);
    draw();
    c.restore();
  }
}

function limbOutline(pts: Pts): number[] {
  const xs: number[] = [];
  const ws: number[] = [];
  for (let i = 0; i < pts.length; i += 3) xs.push(pts[i], pts[i + 1]), ws.push(pts[i + 2]);
  // The width follows the same curve as the bones.
  const line = curve(xs, false);
  const n = line.length / 2;
  const legs = ws.length - 1;
  const cum = [0];
  for (let i = 1; i < n; i++) cum.push(cum[i - 1] + Math.hypot(line[i * 2] - line[i * 2 - 2], line[i * 2 + 1] - line[i * 2 - 1]));
  const joints = [0];
  for (let j = 1; j <= legs; j++) {
    let best = joints[j - 1];
    let d = Infinity;
    for (let i = joints[j - 1]; i < n; i++) {
      const e = Math.hypot(line[i * 2] - xs[j * 2], line[i * 2 + 1] - xs[j * 2 + 1]);
      if (e < d) (d = e), (best = i);
    }
    joints.push(best);
  }
  const width = (i: number): number => {
    let j = 0;
    while (j < legs - 1 && i > joints[j + 1]) j++;
    const u = Math.max(0, Math.min(1, (cum[i] - cum[joints[j]]) / Math.max(0.01, cum[joints[j + 1]] - cum[joints[j]])));
    const k = u * u * (3 - 2 * u);
    return ws[j] + (ws[j + 1] - ws[j]) * k;
  };
  const l: number[] = [];
  const r: number[] = [];
  let a0 = 0;
  let a1 = 0;
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1);
    const b = Math.min(n - 1, i + 1);
    const t = Math.atan2(line[b * 2 + 1] - line[a * 2 + 1], line[b * 2] - line[a * 2]);
    if (!i) a0 = t;
    a1 = t;
    const k = width(i) / 2;
    l.push(line[i * 2] + Math.sin(t) * k, line[i * 2 + 1] - Math.cos(t) * k);
    r.unshift(line[i * 2] - Math.sin(t) * k, line[i * 2 + 1] + Math.cos(t) * k);
  }
  const cap = (x: number, y: number, from: number, w: number): number[] => {
    const out: number[] = [];
    for (let i = 1; i < 7; i++) out.push(x + Math.cos(from + (i / 7) * Math.PI) * (w / 2), y + Math.sin(from + (i / 7) * Math.PI) * (w / 2));
    return out;
  };
  return [...l, ...cap(line[n * 2 - 2], line[n * 2 - 1], a1 - Math.PI / 2, ws[legs]), ...r, ...cap(line[0], line[1], a0 + Math.PI / 2, ws[0])];
}
