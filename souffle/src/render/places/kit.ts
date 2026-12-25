// Pieces of a glassworks, to build places from. Bars never meet at right angles in the middle of anything: windows only have slats lying down.
import { Mesh, type P2, type V3 } from '../mesh';
import { Tubes, type GlassLook } from '../tubes';

export const rng = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Points of an arc, from angle a to b (0 to the right, turning toward the top). */
export const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 24): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * rx, cy - Math.sin(t) * ry] as const; });

/** A wall at depth z with low-arched openings in it. `holes`: middle, sill, top of the straight part, half width, rise of the arch. */
export function wall(m: Mesh, x0: number, y0: number, x1: number, y1: number, z: number, holes: { x: number; sill: number; top: number; half: number; rise: number }[], thick = 1.2): void {
  const list = [...holes].sort((a, b) => a.x - b.x);
  let x = x0;
  const n: V3 = [0, 0, -1];
  const rect = (a: number, b: number, c: number, d: number) => { if (c > a && d > b) m.quad([a, b, z], [c, b, z], [c, d, z], [a, d, z], n); };
  for (const h of list) {
    rect(x, y0, h.x - h.half, y1);
    rect(h.x - h.half, h.sill, h.x + h.half, y1);
    const top = arc(h.x, h.top, h.half, h.rise, Math.PI, 0, 20);
    for (let i = 0; i + 1 < top.length; i++) {
      const a = top[i], b = top[i + 1];
      m.quad([a[0], y0, z], [b[0], y0, z], [b[0], b[1], z], [a[0], a[1], z], n);
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      m.quad([a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z + thick], [a[0], a[1], z + thick], [-(b[1] - a[1]) / l, (b[0] - a[0]) / l, 0]);
    }
    m.quad([h.x - h.half, h.top, z], [h.x - h.half, h.sill, z], [h.x - h.half, h.sill, z + thick], [h.x - h.half, h.top, z + thick], [1, 0, 0]);
    m.quad([h.x + h.half, h.top, z], [h.x + h.half, h.sill, z], [h.x + h.half, h.sill, z + thick], [h.x + h.half, h.top, z + thick], [-1, 0, 0]);
    m.quad([h.x - h.half, h.sill, z], [h.x + h.half, h.sill, z], [h.x + h.half, h.sill, z + thick], [h.x - h.half, h.sill, z + thick], [0, -1, 0]);
    x = h.x + h.half;
  }
  rect(x, y0, x1, y1);
}

/** A ring of wedge bricks around an arch. */
export function voussoirs(m: Mesh, cx: number, cy: number, rx: number, ry: number, deep: number, z: number, n: number, a = Math.PI, b = 0): void {
  for (let i = 0; i < n; i++) {
    const s = a + ((b - a) * (i + 0.06)) / n, e = a + ((b - a) * (i + 0.94)) / n, out = 0.96 + ((i * 7) % 5) * 0.02;
    m.band(arc(cx, cy, rx + deep * out, ry + deep * out, s, e, 2), arc(cx, cy, rx, ry, s, e, 2), z - 0.08 - ((i * 3) % 4) * 0.03, z + 0.5);
  }
}

/** A riveted roof truss: two chords and slanting ties. */
export function truss(m: Mesh, x0: number, x1: number, y: number, z: number, rise = 1.3): void {
  const n = Math.max(2, Math.round((x1 - x0) / 2));
  m.box(x0, y - 0.12, z - 0.15, x1, y + 0.12, z + 0.15);
  m.box(x0, y - rise - 0.1, z - 0.15, x1, y - rise + 0.1, z + 0.15);
  for (let i = 0; i < n; i++) {
    const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 0.5)) / n, c = x0 + ((x1 - x0) * (i + 1)) / n;
    m.tube([[a, y, z], [b, y - rise, z]], 0.07, 6); m.tube([[b, y - rise, z], [c, y, z]], 0.07, 6);
    m.slab([[a - 0.28, y], [a, y - 0.3], [a + 0.28, y], [a, y + 0.16]], z - 0.2, z - 0.12);
  }
}

/** A chain of links hanging from a to b, with some slack. */
export function chain(m: Mesh, a: V3, b: V3, slack = 0.4, link = 0.22): void {
  const n = Math.max(3, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / link));
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * slack, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) {
    const p = at(i / n), q = at((i + 1) / n), dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, wide = i % 2 ? 0.02 : 0.075, ox = (-dy / l) * wide, oy = (dx / l) * wide, ex = dx * 0.14, ey = dy * 0.14;
    const zz = i % 2 ? 0.06 : 0;
    m.tube([[p[0] - ex, p[1] - ey, p[2]], [p[0] + ox, p[1] + oy, p[2] - zz], [q[0] + ox, q[1] + oy, q[2] - zz], [q[0] + ex, q[1] + ey, q[2]], [q[0] - ox, q[1] - oy, q[2] + zz], [p[0] - ox, p[1] - oy, p[2] + zz], [p[0] - ex, p[1] - ey, p[2]]], 0.028, 5);
  }
}

export function pipe(m: Mesh, pts: V3[], r: number): void {
  m.tube(pts, r, 12);
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    for (let d = 0.6; d < l; d += 3.1) { const t = d / l, s = 0.09 / l; const at = (k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; m.tube([at(t - s), at(t - s), at(t + s), at(t + s)], r * 1.32, 12); }
  }
}

type Line = readonly (readonly [number, number])[];
/** Things that glassworkers make: heights from 0 (foot) to 1, radii in tiles for a height of one. */
export const SHAPES: Record<string, Line> = {
  bottle: [[0, 0.02], [0.02, 0.17], [0.06, 0.19], [0.5, 0.19], [0.62, 0.13], [0.7, 0.062], [0.93, 0.058], [0.95, 0.082], [0.985, 0.08], [1, 0.05]],
  flask: [[0, 0.02], [0.03, 0.2], [0.18, 0.33], [0.36, 0.33], [0.52, 0.17], [0.64, 0.07], [0.93, 0.06], [0.96, 0.095], [1, 0.07]],
  demijohn: [[0, 0.03], [0.04, 0.25], [0.2, 0.42], [0.48, 0.44], [0.7, 0.27], [0.8, 0.1], [0.95, 0.085], [0.97, 0.12], [1, 0.09]],
  vase: [[0, 0.02], [0.015, 0.17], [0.05, 0.1], [0.1, 0.07], [0.3, 0.21], [0.52, 0.25], [0.74, 0.12], [0.88, 0.1], [1, 0.24]],
  goblet: [[0, 0.02], [0.012, 0.22], [0.04, 0.05], [0.3, 0.028], [0.42, 0.055], [0.5, 0.04], [0.6, 0.2], [0.78, 0.25], [1, 0.21]],
  float: [[0, 0.03], [0.1, 0.32], [0.3, 0.46], [0.5, 0.5], [0.7, 0.46], [0.9, 0.31], [1, 0.03]],
  drop: [[0, 0.01], [0.06, 0.15], [0.2, 0.27], [0.36, 0.28], [0.58, 0.15], [0.8, 0.05], [1, 0.006]],
  jar: [[0, 0.03], [0.02, 0.27], [0.08, 0.3], [0.7, 0.3], [0.8, 0.25], [0.86, 0.22], [0.92, 0.26], [1, 0.25]],
};

export function piece(g: Tubes, name: keyof typeof SHAPES, x: number, y: number, z: number, h: number, look: GlassLook, tilt = 0): void {
  g.blown(x, y, z, h, SHAPES[name].map(([t, r]) => [t, r * h] as const), { wall: 0.14, ...look }, tilt, 34);
}

/** A bundle of long coloured canes standing in a rack or lying on it. */
export function canes(g: Tubes, x: number, y: number, z: number, n: number, len: number, colours: number[], lean: number, r: () => number): void {
  for (let i = 0; i < n; i++) {
    const a = lean + (r() - 0.5) * 0.16, l = len * (0.82 + r() * 0.3), px = x + i * 0.13 + r() * 0.05, pz = z + r() * 0.3, w = 0.025 + r() * 0.03;
    g.tube([[px, y, pz], [px + Math.sin(a) * l * 0.5, y - Math.cos(a) * l * 0.5, pz], [px + Math.sin(a) * l, y - Math.cos(a) * l, pz]], () => w, { tint: colours[Math.floor(r() * colours.length)], swirl: r() > 0.7 ? 0.8 : 0 });
  }
}
