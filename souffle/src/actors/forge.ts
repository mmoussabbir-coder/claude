// Tools of the smith and of the glassblower, for whoever models the things that move.
// Iron: `spin`, `plate`, `stud`, `coil`, `strap` build into a Mesh, once. Glass: a `Strand` is written again at each picture, without allocating.
import type { Mesh, P2, V3 } from '../render/mesh.ts';
import { profile, type Tubes } from '../render/tubes.ts';

export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, k: number): number => a + (b - a) * k;
export const smooth = (a: number, b: number, v: number): number => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
/** 0 to 1, always the same for the same number. */
export const hash = (n: number): number => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
/** Slow wandering between about -1 and 1. */
export const drift = (t: number, k = 0): number => (Math.sin(t + k * 1.7) + Math.sin(t * 2.3 + k * 4.1 + 1.3) * 0.55 + Math.sin(t * 5.1 + k * 2.9) * 0.25) / 1.6;
export const R = (c: number): number => ((c >> 16) & 255) / 255;
export const G = (c: number): number => ((c >> 8) & 255) / 255;
export const B = (c: number): number => (c & 255) / 255;

/** Something heavy on a spring: it lags, goes past, settles. */
export class Spring {
  v = 0;
  constructor(public x = 0, public stiff = 120, public damp = 9) {}
  to(goal: number, dt: number): number {
    for (let i = 0; i < 2; i++) { const d = Math.min(dt, 0.05) / 2; this.v += ((goal - this.x) * this.stiff - this.v * this.damp) * d; this.x += this.v * d; }
    return this.x;
  }
}

// ---------------------------------------------------------------- iron

export const ring = (cx: number, cy: number, r: number, n: number, a0 = 0): P2[] => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * Math.PI * 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as const; });

/** Turned around an axis that points at the eye ('z') or lies across the picture ('x'): `line` gives [radius, position along the axis]. Wheels, drums, rivets, lanterns lying down. */
export function spin(m: Mesh, axis: 'x' | 'z', x: number, y: number, z: number, line: readonly P2[], sides = 16, from = 0, to = Math.PI * 2): void {
  const slope = line.slice(1).map(([r1, a1], i) => { const [r0, a0] = line[i], l = Math.hypot(r1 - r0, a1 - a0) || 1; return [(a1 - a0) / l, -(r1 - r0) / l] as const; });
  const at = (i: number, o: number) => { const p = slope[i], q = slope[o]; if (!q || p[0] * q[0] + p[1] * q[1] < 0.72) return p; const u = p[0] + q[0], v = p[1] + q[1], l = Math.hypot(u, v); return [u / l, v / l] as const; };
  for (let i = 0; i + 1 < line.length; i++) {
    const [r0, a0] = line[i], [r1, a1] = line[i + 1], n0 = at(i, i - 1), n1 = at(i, i + 1);
    for (let k = 0; k < sides; k++) {
      const g0 = from + ((to - from) * k) / sides, g1 = from + ((to - from) * (k + 1)) / sides;
      const put = (r: number, a: number, g: number, n: readonly [number, number]) => {
        const c = Math.cos(g), s = Math.sin(g);
        if (axis === 'z') m.v(x + c * r, y + s * r, z + a, c * n[0], s * n[0], n[1]); else m.v(x + a, y + c * r, z + s * r, n[1], c * n[0], s * n[0]);
      };
      put(r0, a0, g0, n0); put(r0, a0, g1, n0); put(r1, a1, g1, n1); put(r0, a0, g0, n0); put(r1, a1, g1, n1); put(r1, a1, g0, n1);
    }
  }
}

/** A rivet or bolt head, its face at depth z - h. */
export const stud = (m: Mesh, x: number, y: number, z: number, r = 0.05, h = 0.035): void => spin(m, 'z', x, y, z, [[0.001, -h], [r * 0.6, -h * 0.86], [r * 0.95, -h * 0.4], [r, 0]], 7);

/** A forged plate: an outline (clockwise as seen, without deep hollows), its front edges broken. Hollows are given as `inner`: middle fan is used, so keep it star-shaped. */
export function plate(m: Mesh, line: readonly P2[], z0: number, z1: number, bevel = 0.03): void {
  const n = line.length, inn: P2[] = [];
  let cx = 0, cy = 0; for (const p of line) { cx += p[0] / n; cy += p[1] / n; }
  for (let i = 0; i < n; i++) {
    const a = line[(i + n - 1) % n], p = line[i], b = line[(i + 1) % n];
    const l1 = Math.hypot(p[0] - a[0], p[1] - a[1]) || 1, l2 = Math.hypot(b[0] - p[0], b[1] - p[1]) || 1;
    const x = (p[1] - a[1]) / l1 + (b[1] - p[1]) / l2, y = -(p[0] - a[0]) / l1 - (b[0] - p[0]) / l2, k = 2 / Math.max(0.6, x * x + y * y);
    inn.push([p[0] - x * k * bevel, p[1] - y * k * bevel]);
  }
  for (let i = 0; i < n; i++) {
    const a = line[i], b = line[(i + 1) % n], c = inn[(i + 1) % n], d = inn[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
    for (const p of [[cx, cy], d, c] as const) m.v(p[0], p[1], z0, 0, 0, -1);
    m.quad([d[0], d[1], z0], [c[0], c[1], z0], [b[0], b[1], z0 + bevel], [a[0], a[1], z0 + bevel], [nx * 0.7, ny * 0.7, -0.7]);
    m.quad([a[0], a[1], z0 + bevel], [b[0], b[1], z0 + bevel], [b[0], b[1], z1], [a[0], a[1], z1], [nx, ny, 0]);
  }
}

/** Outline of a bar between two round ends, narrower or wider in the middle. */
export function barLine(ax: number, ay: number, ra: number, bx: number, by: number, rb: number, waist = 1, n = 7): P2[] {
  const a = Math.atan2(by - ay, bx - ax), out: P2[] = [];
  const c = Math.cos(a), s = Math.sin(a), l = Math.hypot(bx - ax, by - ay);
  const at = (u: number, v: number): P2 => [ax + c * u - s * v, ay + s * u + c * v];
  for (let i = 0; i <= n; i++) { const g = Math.PI / 2 + (i / n) * Math.PI; out.push(at(Math.cos(g) * ra, Math.sin(g) * ra)); }
  const w = ((ra + rb) / 2) * waist;
  for (const k of [0.22, 0.5, 0.78]) { const e = Math.sin(Math.PI * k); out.push(at(l * k, -(mix(ra, rb, k) * (1 - e) + w * e))); }
  for (let i = 0; i <= n; i++) { const g = -Math.PI / 2 + (i / n) * Math.PI; out.push(at(l + Math.cos(g) * rb, Math.sin(g) * rb)); }
  for (const k of [0.78, 0.5, 0.22]) { const e = Math.sin(Math.PI * k); out.push(at(l * k, mix(ra, rb, k) * (1 - e) + w * e)); }
  return out;
}

/** A coil spring from a to b (its rest length: draw it stretched). */
export function coil(m: Mesh, a: V3, b: V3, r: number, turns: number, wire = 0.025): void {
  const n = Math.round(turns * 9), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, ux = -dy / l, uy = dx / l, pts: V3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n, g = t * turns * Math.PI * 2, e = Math.min(1, t * turns, (1 - t) * turns); pts.push([a[0] + dx * t + ux * Math.cos(g) * r * e, a[1] + dy * t + uy * Math.cos(g) * r * e, a[2] + (b[2] - a[2]) * t + Math.sin(g) * r * e]); }
  m.tube(pts, wire, 5);
}

/** A lump: a ball that somebody dropped. */
export function lump(m: Mesh, x: number, y: number, z: number, r: number, seed: number, flat = 0.8): void {
  const a = hash(seed) * 0.8 - 0.4, k = 0.8 + hash(seed + 1) * 0.4;
  m.lathe(x, y, z, [[0.01, -r * flat], [r * 0.62 * k, -r * flat * 0.78], [r, -r * flat * 0.1 * k], [r * 0.86, r * flat * 0.5], [r * 0.3, r * flat * 0.85]], 6, a);
}

/** An oval link of a chain, long along y, seen from the front (`side` false) or from its edge. */
export function link(m: Mesh, y: number, long: number, wide: number, wire: number, side: boolean): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), px = Math.sign(c) * Math.pow(Math.abs(c), 0.7) * wide; pts.push(side ? [wire * 0.4 * c, y + s * long * 0.5, px] : [px, y + s * long * 0.5, 0]); }
  m.tube(pts, wire, 5);
}

// ---------------------------------------------------------------- glass

const FLOATS = 12, BYTES = 48, MOST = 72;
export interface Skin { tint: number; wall?: number; ribs?: number; frost?: number; swirl?: number }

/** A line of glass with its own thickness and heat at each point. Clear it, add points, draw it. One is enough for a whole file. */
export class Strand {
  private p = new Float32Array(MOST * 5);
  n = 0;
  clear(): this { this.n = 0; return this; }
  add(x: number, y: number, z: number, r: number, heat = 0): this {
    if (this.n >= MOST) return this;
    const o = this.n++ * 5, p = this.p; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = r; p[o + 4] = heat; return this;
  }
  draw(g: Tubes, s: Skin): void {
    const { p, n } = this; if (n < 2) return;
    const need = (g.n + (n - 1) * 6) * BYTES;
    if (need > g.buf.byteLength) { let size = g.buf.byteLength * 2; while (size < need) size *= 2; const b = new ArrayBuffer(size); new Uint8Array(b).set(g.u); g.buf = b; g.f = new Float32Array(b); g.u = new Uint8Array(b); }
    for (let i = 1; i < n; i++) { this.put(g, i - 1, -1, s); this.put(g, i - 1, 1, s); this.put(g, i, 1, s); this.put(g, i - 1, -1, s); this.put(g, i, 1, s); this.put(g, i, -1, s); }
  }
  private put(g: Tubes, i: number, side: number, s: Skin): void {
    const { p, n } = this, a = Math.max(0, i - 1) * 5, b = Math.min(n - 1, i + 1) * 5, o = i * 5;
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    const q = g.n * FLOATS, k = g.n * BYTES, f = g.f, u = g.u;
    f[q] = p[o]; f[q + 1] = p[o + 1]; f[q + 2] = p[o + 2]; f[q + 3] = dx / l; f[q + 4] = dy / l; f[q + 5] = dz / l;
    f[q + 6] = side; f[q + 7] = Math.max(0.0005, p[o + 3]); f[q + 8] = clamp((p[b + 3] - p[a + 3]) / l, -6, 6); f[q + 9] = s.wall ?? 0;
    u[k + 40] = (s.tint >> 16) & 255; u[k + 41] = (s.tint >> 8) & 255; u[k + 42] = s.tint & 255; u[k + 43] = 255;
    u[k + 44] = clamp(p[o + 4], 0, 1) * 255; u[k + 45] = s.ribs ?? 0; u[k + 46] = (s.frost ?? 0) * 255; u[k + 47] = (s.swirl ?? 0) * 255;
    g.n++;
  }
}

/** A blown shape ready to be stood anywhere: pairs of height (0 foot to 1 top) and radius. */
export type Blown = Float32Array;
export function bake(line: readonly P2[], steps = 34): Blown {
  const at = profile(line), out = new Float32Array((steps + 1) * 2);
  for (let i = 0; i <= steps; i++) { const t = 0.5 - 0.5 * Math.cos((i / steps) * Math.PI); out[i * 2] = t; out[i * 2 + 1] = at(t); }
  return out;
}
/** Its foot at (x, y), `h` high, radii times `w`, leaning by `tilt`. `from` and `to` cut it short. */
export function stand(s: Strand, g: Tubes, shape: Blown, x: number, y: number, z: number, h: number, w: number, skin: Skin, tilt = 0, heat = 0, from = 0, to = 1): void {
  const c = Math.cos(tilt), k = Math.sin(tilt); s.clear();
  for (let i = 0; i < shape.length; i += 2) { const t = shape[i]; if (t < from - 0.03 || t > to + 0.03) continue; const d = clamp(t, from, to) * h; s.add(x + k * d, y - c * d, z, shape[i + 1] * w, heat); }
  s.draw(g, skin);
}
/** A ball of glass. */
export function ball(s: Strand, g: Tubes, x: number, y: number, z: number, r: number, skin: Skin, heat = 0, sx = 1, a = 0): void {
  const c = Math.cos(a), k = Math.sin(a); s.clear();
  for (let i = 0; i <= 14; i++) { const u = -Math.cos((i / 14) * Math.PI), v = Math.sqrt(Math.max(0, 1 - u * u)); s.add(x + c * u * r * sx, y + k * u * r * sx, z, r * v, heat); }
  s.draw(g, skin);
}
