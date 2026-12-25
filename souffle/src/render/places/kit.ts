// Pieces of a glassworks, to build places from. Bars never meet at right angles in the middle of anything: windows only have slats lying down.
import { Mesh, type P2, type V3 } from '../mesh';
import { Tubes, type GlassLook } from '../tubes';

export const rng = (seed: number) => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/** Points of an arc, from angle a to b (0 to the right, turning toward the top). */
export const arc = (cx: number, cy: number, rx: number, ry: number, a: number, b: number, n = 24): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return [cx + Math.cos(t) * rx, cy - Math.sin(t) * ry] as const; });

/** A wall at depth z with low-arched openings in it. `holes`: middle, sill, top of the straight part, half width, rise of the arch. */
export function wall(m: Mesh, x0: number, y0: number, x1: number, y1: number, z: number, holes: { x: number; sill: number; top: number; half: number; rise: number }[], thick = 1.2, step = 999): void {
  const list = [...holes].sort((a, b) => a.x - b.x);
  let x = x0;
  const n: V3 = [0, 0, -1];
  const rect = (a: number, b: number, c: number, d: number) => {
    if (c <= a || d <= b) return;
    const k = Math.max(1, Math.ceil((c - a) / step)), q = Math.max(1, Math.ceil((d - b) / step));
    for (let i = 0; i < k; i++) for (let j = 0; j < q; j++) {
      const u0 = a + ((c - a) * i) / k, u1 = a + ((c - a) * (i + 1)) / k, v0 = b + ((d - b) * j) / q, v1 = b + ((d - b) * (j + 1)) / q;
      m.quad([u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z], n);
    }
  };
  for (const h of list) {
    rect(x, y0, h.x - h.half, y1);
    rect(h.x - h.half, h.sill, h.x + h.half, y1);
    const top = arc(h.x, h.top, h.half, h.rise, Math.PI, 0, 20);
    for (let i = 0; i + 1 < top.length; i++) {
      const a = top[i], b = top[i + 1];
      const low = Math.min(a[1], b[1]);
      rect(a[0], y0, b[0], low);
      m.quad([a[0], low, z], [b[0], low, z], [b[0], b[1], z], [a[0], a[1], z], n);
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

/** Moves what was added since vertex `from`: scaled, turned in the plane of the picture (rz), then around a standing axis (ry), then put at (x, y, z). */
export function set(m: Mesh, from: number, x: number, y: number, z: number, rz = 0, ry = 0, s = 1): void {
  const c = Math.cos(rz), n = Math.sin(rz), C = Math.cos(ry), N = Math.sin(ry);
  for (let i = from; i < m.n; i++) {
    const o = i * 5, k = i * 20;
    const px = m.f[o] * s, py = m.f[o + 1] * s, pz = m.f[o + 2] * s, qx = px * c - py * n;
    m.f[o] = x + qx * C + pz * N; m.f[o + 1] = y + px * n + py * c; m.f[o + 2] = z - qx * N + pz * C;
    const ax = m.b[k + 12], ay = m.b[k + 13], az = m.b[k + 14], bx = ax * c - ay * n;
    m.b[k + 12] = Math.max(-127, Math.min(127, bx * C + az * N)); m.b[k + 13] = Math.max(-127, Math.min(127, ax * n + ay * c)); m.b[k + 14] = Math.max(-127, Math.min(127, -bx * N + az * C));
  }
}

/** The same for glass. */
export function setGlass(g: Tubes, from: number, x: number, y: number, z: number, rz = 0, ry = 0, s = 1): void {
  const c = Math.cos(rz), n = Math.sin(rz), C = Math.cos(ry), N = Math.sin(ry);
  for (let i = from; i < g.n; i++) for (const o of [i * 12, i * 12 + 3]) {
    const k = o % 12 ? 1 : s, px = g.f[o] * k, py = g.f[o + 1] * k, pz = g.f[o + 2] * k, qx = px * c - py * n, at = o % 12 ? [0, 0, 0] : [x, y, z];
    g.f[o] = at[0] + qx * C + pz * N; g.f[o + 1] = at[1] + px * n + py * c; g.f[o + 2] = at[2] - qx * N + pz * C;
    if (!(o % 12)) g.f[o + 7] *= s;
  }
}

/** Bends what was added since `from`: every point goes through `f`, and the normals follow. */
export function bend(m: Mesh, from: number, f: (x: number, y: number, z: number) => V3): void {
  const e = 0.02;
  for (let i = from; i < m.n; i++) {
    const o = i * 5, k = i * 20, x = m.f[o], y = m.f[o + 1], z = m.f[o + 2], p = f(x, y, z), a = f(x + e, y, z), b = f(x, y + e, z), c = f(x, y, z + e);
    m.f[o] = p[0]; m.f[o + 1] = p[1]; m.f[o + 2] = p[2];
    // normals go through the inverse of the slopes: cross products of the three edges
    const X = [a[0] - p[0], a[1] - p[1], a[2] - p[2]], Y = [b[0] - p[0], b[1] - p[1], b[2] - p[2]], Z = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
    const cr = (u: number[], v: number[]) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const yz = cr(Y, Z), zx = cr(Z, X), xy = cr(X, Y), nx = m.b[k + 12], ny = m.b[k + 13], nz = m.b[k + 14];
    const q = [0, 1, 2].map((j) => yz[j] * nx + zx[j] * ny + xy[j] * nz), l = Math.hypot(q[0], q[1], q[2]) || 1;
    m.b[k + 12] = (q[0] / l) * 127; m.b[k + 13] = (q[1] / l) * 127; m.b[k + 14] = (q[2] / l) * 127;
  }
}

/** The same for glass: places and directions. */
export function bendGlass(g: Tubes, from: number, f: (x: number, y: number, z: number) => V3): void {
  const e = 0.03;
  for (let i = from; i < g.n; i++) {
    const o = i * 12, x = g.f[o], y = g.f[o + 1], z = g.f[o + 2], p = f(x, y, z), q = f(x + g.f[o + 3] * e, y + g.f[o + 4] * e, z + g.f[o + 5] * e), l = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) || 1;
    for (let k = 0; k < 3; k++) { g.f[o + k] = p[k]; g.f[o + 3 + k] = (q[k] - p[k]) / l; }
  }
}

/** The inside of a brick cone, as in the old glasshouses. Build its wall flat (x along the bricks, z = 0 on the face, z > 0 outside), then `bend` it with `on`.
 *  `at` goes the other way: where along the bricks a thing must be to end at X. */
export function cone(cx: number, foot: number, half: number, deep: number, edge = 2.5, straight = 8, tall = 34) {
  // upright as high as a man reaches, then it closes over the fire
  const k = (y: number) => { const h = Math.max(0, foot - y - straight); return Math.max(0.12, 1 - (h * h) / (h + 5) / tall); };
  return {
    on: (x: number, y: number, z: number): V3 => { const a = (x - cx) / half, q = k(y); return [cx + (half * q + z) * Math.sin(a), y, edge + (deep * q + z) * Math.cos(a)]; },
    at: (X: number, y: number) => cx + Math.asin(Math.max(-0.98, Math.min(0.98, (X - cx) / (half * k(y))))) * half,
  };
}

/** A skin through a grid of points, smooth: cloth, dunes, heaps, bent walls. `f` takes u and v from 0 to 1. `dark` gives the glow by point, for fire. */
export function sheet(m: Mesh, nu: number, nv: number, f: (u: number, v: number) => V3, flip = false): void {
  const P: V3[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) P.push(f(i / nu, j / nv));
  const at = (i: number, j: number) => P[Math.max(0, Math.min(nv, j)) * (nu + 1) + Math.max(0, Math.min(nu, i))];
  const N = P.map((_, k) => {
    const i = k % (nu + 1), j = Math.floor(k / (nu + 1)), a = at(i - 1, j), b = at(i + 1, j), c = at(i, j - 1), d = at(i, j + 1);
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
    const n = [u[2] * v[1] - u[1] * v[2], u[0] * v[2] - u[2] * v[0], u[1] * v[0] - u[0] * v[1]], l = (Math.hypot(n[0], n[1], n[2]) || 1) * (flip ? -1 : 1);
    return [n[0] / l, n[1] / l, n[2] / l] as const;
  });
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) {
    const k = (j + b) * (nu + 1) + i + a; m.v(P[k][0], P[k][1], P[k][2], N[k][0], N[k][1], N[k][2]);
  }
}

/** Slow wandering between -1 and 1, the same each time: folds, dunes, worn edges. */
export const wander = (t: number, k = 0): number => (Math.sin(t * 1.0 + k * 1.7) + Math.sin(t * 2.3 + k * 4.1 + 1.3) * 0.55 + Math.sin(t * 5.1 + k * 2.9 + 0.4) * 0.25) / 1.6;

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
