// What the workers left behind. True to size: one tile is a hand and a bit (20 cm), so a coat on its hook is five tiles long and she is no taller than a mug.
import type { Mesh, P2, V3 } from '../mesh';
import type { Tubes } from '../tubes';
import { arc, chain, piece, set, sheet, wander, type rng } from './kit';

type R = ReturnType<typeof rng>;
const IRON = 0x565e66, WOOD = 0x8a6444, PALE = 0xb09a80;
export const TINTS = { green: 0x5cb88a, bottle: 0x2f8a52, amber: 0xf0a040, honey: 0xf2cf88, red: 0xd8402c, blue: 0x3a7ed8, sea: 0x86d6cc, smoke: 0x9aa4a8, violet: 0x8a5ac4, rose: 0xe88a8a, clear: 0xd8ecea } as const;

// ---------------------------------------------------------------- tools: each hangs from its nail at (0, 0), downward; `s` is its length in tiles

export type Tool = 'jacks' | 'shears' | 'paddle' | 'block' | 'pipe' | 'tongs' | 'calipers' | 'hook' | 'cone' | 'file' | 'tweezers' | 'ladle';

export function tool(m: Mesh, name: Tool, x: number, y: number, z: number, s: number, rz = 0, tone = 0): void {
  const from = m.n, iron = tone > 0.6 ? 0x74685c : tone > 0.3 ? 0x5a646e : 0x4a525a, wood = tone > 0.5 ? 0x9a7048 : 0x74523a;
  const blade = (line: P2[]) => m.slab(line, -0.03, 0.03);
  if (name === 'jacks') {
    m.mat('iron', iron);
    m.tube(arc(0, 0.09, 0.07, 0.09, -0.6, Math.PI + 0.6, 12).map((p) => [p[0], p[1], 0] as V3), 0.022, 7);
    for (const e of [-1, 1]) {
      m.mat('iron', iron).tube([[e * 0.06, 0.13, 0], [e * 0.10, 0.3, 0], [e * 0.10, 0.44, 0]], 0.02, 6);
      m.mat('wood', wood).tube([[e * 0.1, 0.42, 0], [e * 0.105, 0.5, 0], [e * 0.1, 0.62, 0]], (t) => 0.032 + 0.014 * Math.sin(t * 3.1), 8);
      m.mat('iron', iron); blade([[e * 0.1 - 0.022, 0.6], [e * 0.1 + 0.022, 0.6], [e * 0.06 + 0.012, 1], [e * 0.06 - 0.006, 1]]);
    }
  } else if (name === 'shears') {
    m.mat('iron', iron);
    for (const e of [-1, 1]) {
      m.tube(arc(e * 0.09, 0.09, 0.075, 0.1, 0, Math.PI * 2, 14).map((p) => [p[0], p[1], e * 0.015] as V3), 0.02, 6);
      m.tube([[e * 0.06, 0.18, 0], [e * 0.03, 0.34, 0], [0, 0.44, 0]], 0.022, 6);
      m.slab([[-e * 0.012, 0.42], [e * 0.05, 0.44], [e * 0.075, 0.62], [e * 0.02, 0.98], [-e * 0.002, 0.9]], e * 0.02 - 0.015, e * 0.02 + 0.015);
    }
    m.lathe(0, 0.46, -0.05, [[0.03, -0.02], [0.03, 0.02]], 8);
  } else if (name === 'paddle') {
    m.mat('wood', tone > 0.5 ? 0x4a342a : wood).tube([[0, 0, 0], [0, 0.25, 0], [0, 0.5, 0]], (t) => 0.026 + 0.012 * Math.sin(t * 3), 8);
    m.mat('wood', 0x5a4030).box(-0.17, 0.48, -0.04, 0.17, 1, 0.04, 0, 0.02);
    m.mat('soot', 0x241c18).box(-0.15, 0.82, -0.045, 0.15, 0.99, 0.02, 0, 0.02);
  } else if (name === 'block') {
    m.mat('wood', wood).tube([[0, 0, 0], [0, 0.35, 0], [0.01, 0.66, 0]], 0.03, 8);
    m.mat('wood', 0x52382a).lathe(0, 0.8, 0, [[0.05, -0.17], [0.15, -0.13], [0.2, 0], [0.19, 0.12], [0.16, 0.16], [0.02, 0.17]], 16);
  } else if (name === 'pipe') {
    m.mat('iron', iron).tube([[0, 0, 0], [0, 0.03, 0], [0, 0.035, 0], [0, 0.55, 0], [0, 0.93, 0], [0, 1, 0]], (t) => [0.012, 0.012, 0.009, 0.009, 0.010, 0.017][Math.round(t * 5)], 8);
    m.mat('leather', 0x3a2a22).tube([[0, 0.1, 0], [0, 0.24, 0]], 0.013, 8);
  } else if (name === 'tongs') {
    m.mat('iron', iron);
    for (const e of [-1, 1]) m.tube([[e * 0.09, 0, 0], [e * 0.07, 0.4, e * 0.01], [0, 0.66, e * 0.02], [-e * 0.09, 0.78, 0], [-e * 0.1, 0.9, 0], [-e * 0.02, 1, 0]], 0.018, 7);
    m.lathe(0, 0.66, -0.06, [[0.03, -0.015], [0.03, 0.015]], 8);
  } else if (name === 'calipers') {
    m.mat('iron', iron);
    for (const e of [-1, 1]) m.tube(arc(e * 0.05, 0.5, 0.2, 0.46, Math.PI / 2, e > 0 ? -1.35 : Math.PI + 1.35, 14).map((p) => [p[0], p[1], 0] as V3), (t) => 0.026 - t * 0.014, 6);
    m.lathe(0, 0.04, -0.03, [[0.035, -0.02], [0.035, 0.02]], 8);
  } else if (name === 'hook') {
    m.mat('iron', iron).tube([[0, 0, 0], [0, 0.6, 0], [0, 0.82, 0], ...arc(0.07, 0.87, 0.07, 0.11, Math.PI, Math.PI * 2 - 0.4, 8).map((p) => [p[0], p[1], 0] as V3)], 0.013, 7);
  } else if (name === 'cone') {
    m.mat('copper', 0xb07848).lathe(0, 0.72, 0, [[0.02, -0.7], [0.035, -0.2], [0.13, 0.2], [0.15, 0.26], [0.12, 0.28]], 14);
  } else if (name === 'file') {
    m.mat('wood', wood).tube([[0, 0, 0], [0, 0.15, 0], [0, 0.3, 0]], (t) => 0.03 + 0.02 * Math.sin(t * 3), 8);
    m.mat('iron', iron).box(-0.035, 0.29, -0.02, 0.035, 1, 0.02, 0, 0.01);
  } else if (name === 'tweezers') {
    m.mat('iron', iron);
    for (const e of [-1, 1]) m.slab([[e * 0.015, 0], [e * 0.05 + 0.02, 0.3], [e * 0.055 + 0.015, 0.7], [e * 0.008, 1], [e * 0.055 - 0.015, 0.7], [e * 0.05 - 0.02, 0.3]], -0.03, 0.03);
  } else {
    m.mat('copper', 0xa8683c).tube([[0, 0, 0], [0, 0.5, 0], [0.02, 0.74, 0]], 0.018, 7).lathe(0.02, 0.84, 0, [[0.16, -0.08], [0.15, 0.03], [0.09, 0.11], [0.01, 0.13]], 14);
  }
  set(m, from, x, y, z, rz, 0, s);
}

export function nail(m: Mesh, x: number, y: number, z: number): void {
  m.mat('iron', 0x6a6460).tube([[x, y + 0.02, z + 0.25], [x, y, z - 0.12], [x, y - 0.06, z - 0.18]], 0.035, 6);
}

// ---------------------------------------------------------------- clothes and cloth

/** A coat, an apron or an oilskin on its hook at (x, y). `long` about 5 for a coat. */
export function coat(m: Mesh, x: number, y: number, z: number, long: number, colour: number, k = 1, sleeves = true): void {
  m.mat('leather', colour);
  const half = 0.17 * long, w = (v: number) => half * (v < 0.10 ? 0.30 + 0.62 * Math.pow(v / 0.10, 0.6) : 0.92 + 0.22 * (v - 0.1));
  // the cloth hangs from one point: straight, heavy, with a few long folds that all start from the hook
  sheet(m, 34, 22, (u, v) => {
    const a = (u - 0.5) * 2, fold = (Math.sin(a * 7.5 + k) + 0.6 * Math.sin(a * 13 + k * 2.3)) * 0.10 * Math.min(1, v * 1.6) * (1 - 0.5 * Math.abs(a));
    const front = a > -0.06 && a < 0.02 ? 0.12 * Math.min(1, v * 6) : 0;
    return [x + a * w(v) + 0.05 * Math.sin(v * 5 + k) * v, y + long * v + (1 - v) * 0.42 * Math.abs(a) + 0.07 * Math.sin(a * 9 + k) * v, z - 0.5 * Math.sqrt(Math.max(0, 1 - a * a * 0.9)) * Math.min(1, 0.3 + v * 3) - fold + front];
  });
  if (sleeves) for (const e of [-1, 1]) {
    const pts: V3[] = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([x + e * (half * 0.80 + 0.17 * Math.sin(t * 2.4) + 0.04 * Math.sin(t * 9 + k * e)), y + long * (0.075 + 0.52 * t), z - 0.34 - 0.22 * Math.sin(t * 2.7)]); }
    m.tube(pts, (t) => long * (0.030 + 0.020 * Math.min(1, t * 4) + 0.004 * Math.sin(t * 26 + k) + 0.004 * t), 12);
    m.mat('soot', 0x0c0a08).tube([pts[11], pts[12]], long * 0.046, 10); m.mat('leather', colour);
  }
  // the hood, fallen in front, empty
  m.lathe(x, y + long * 0.10, z - 0.42, [[0.02, -long * 0.075], [long * 0.05, -long * 0.06], [long * 0.085, -long * 0.01], [long * 0.08, long * 0.035], [long * 0.03, long * 0.055]], 14, 0.12);
}

export function cap(m: Mesh, x: number, y: number, z: number, colour = 0x4a4c50, tilt = 0.2, s = 1): void {
  const from = m.n;
  m.mat('leather', colour).lathe(0, 0, 0, [[0.05, -0.42], [0.45, -0.40], [0.72, -0.26], [0.70, -0.13], [0.55, -0.02], [0.5, 0]], 18);
  sheet(m, 10, 3, (u, v) => { const a = -0.9 - u * 1.4; return [Math.cos(a) * (0.5 + v * 0.42), 0.02 + v * 0.10 + 0.05 * Math.abs(u - 0.5), Math.sin(a) * (0.5 + v * 0.42)]; }, true);
  set(m, from, x, y, z, tilt, 0.5, s);
}

/** Cloth thrown over something `w` wide and `h` high, its hem on the floor at y. */
export function tarp(m: Mesh, x: number, y: number, z: number, w: number, h: number, colour: number, k = 1): void {
  m.mat('leather', colour);
  sheet(m, 40, 16, (u, v) => {
    const a = (u - 0.5) * 2, hill = h * (0.72 + 0.28 * Math.cos(a * 2.4 + k) * Math.cos(a)) * (1 - Math.pow(Math.abs(a), 5) * 0.85);
    const down = Math.min(1, v * 1.15), fold = Math.sin(u * 40 + k * 5 + Math.sin(u * 9) * 2) * 0.09 * down;
    // the top goes back into depth, then the front falls to the floor
    return v < 0.3 ? [x + a * w * 0.5 * (0.9 + v * 0.2), y - hill - 0.05 * Math.sin(u * 12 + v * 9), z + 1.1 * (1 - v / 0.3) + 0.05] : [x + a * w * 0.5 * (0.95 + (v - 0.3) * 0.16) + fold, y - hill * (1 - Math.pow((v - 0.3) / 0.7, 1.25)), z - (v - 0.3) * 0.5 - fold * 2];
  });
}

export function sack(m: Mesh, x: number, y: number, z: number, h: number, colour: number, k = 1, rz = 0): void {
  const from = m.n;
  m.mat('leather', colour).lathe(0, 0, 0, [[0.06, -1.12], [0.22, -1.06], [0.10, -0.94], [0.16, -0.86], [0.34, -0.74], [0.43, -0.45], [0.45, -0.18], [0.38, -0.02], [0.2, 0]], 18);
  for (let i = from; i < m.n; i++) { const o = i * 5, a = Math.atan2(m.f[o + 2], m.f[o]), f = 1 + 0.07 * Math.sin(a * 5 + k * 2 + m.f[o + 1] * 6) + 0.05 * Math.sin(a * 2 + k); m.f[o] *= f; m.f[o + 2] *= f; }
  set(m, from, x, y, z, rz, 0, h);
}

// ---------------------------------------------------------------- hollow things

export function mug(m: Mesh, x: number, y: number, z: number, colour = 0xc8c4b4, s = 0.62, side = 1): void {
  const from = m.n;
  m.mat('leather', colour).lathe(0, 0, 0, [[0.36, -0.86], [0.41, -0.9], [0.44, -0.86], [0.42, -0.4], [0.42, -0.06], [0.36, 0]], 18);
  m.mat('leather', 0x2a3a58).lathe(0, 0, 0, [[0.415, -0.91], [0.45, -0.88], [0.445, -0.82]], 18);
  m.mat('soot', 0x1a1008).lathe(0, 0, 0, [[0.01, -0.70], [0.36, -0.70]], 14);
  m.mat('leather', colour).tube([[side * 0.40, -0.74, 0], [side * 0.62, -0.72, 0], [side * 0.68, -0.46, 0], [side * 0.6, -0.24, 0], [side * 0.41, -0.2, 0]], 0.05, 7);
  set(m, from, x, y, z, 0, 0, s);
}

export function bucket(m: Mesh, x: number, y: number, z: number, h: number, colour = IRON, k = 0): void {
  m.mat(k > 0.5 ? 'copper' : 'iron', colour).lathe(x, y, z, [[h * 0.42, -h * 0.98], [h * 0.45, -h], [h * 0.46, -h * 0.95], [h * 0.43, -h * 0.72], [h * 0.45, -h * 0.70], [h * 0.42, -h * 0.66], [h * 0.34, 0], [0.01, 0]], 20);
  m.mat('soot', 0x100c0a).lathe(x, y, z, [[0.01, -h * 0.9], [h * 0.42, -h * 0.9]], 14);
  m.mat('iron', 0x6a7078).tube(arc(x, y - h * 0.94, h * 0.46, h * (0.1 + 0.5 * k), Math.PI, Math.PI * 2, 12).map((p) => [p[0], p[1], z - h * 0.2 * (1 - k)] as V3), 0.035, 6);
}

/** Staves held by hoops. */
export function barrel(m: Mesh, x: number, y: number, z: number, h: number, wide = 0.40, belly = 0.09, colour = WOOD): void {
  const w = (t: number) => h * (wide + belly * Math.sin(t * Math.PI));
  m.mat('wood', colour).lathe(x, y, z, Array.from({ length: 9 }, (_, i) => [w(i / 8), -h * (1 - i / 8)] as P2), 26);
  m.mat('wood', 0x4a3426).lathe(x, y, z, [[0.01, -h * 0.95], [w(0) * 0.93, -h * 0.95], [w(0) * 0.93, -h], [w(0), -h]], 26);
  m.mat('iron', 0x4e5660);
  for (const t of [0.09, 0.27, 0.73, 0.91]) m.lathe(x, y, z, [[w(t) + 0.005, -h * (1 - t) - 0.09], [w(t) + 0.04, -h * (1 - t) - 0.08], [w(t) + 0.04, -h * (1 - t) + 0.08], [w(t) + 0.005, -h * (1 - t) + 0.09]], 26);
}

/** Slats nailed on two uprights that stay inside: seen from the front, only boards lying down. */
export function crate(m: Mesh, x: number, y: number, z: number, w: number, h: number, d: number, r: R, colour = WOOD): void {
  const n = Math.max(2, Math.round(h / 0.55));
  for (let i = 0; i < n; i++) { const a = y - h + (h * i) / n; m.mat('wood', r() > 0.75 ? 0x6e5440 : colour).box(x - r() * 0.05, a + 0.03, z + r() * 0.04, x + w + r() * 0.05, a + h / n - 0.02, z + d, (r() - 0.5) * 0.02, 0.03); }
  m.mat('soot', 0x0c0a09).box(x + 0.08, y - h + 0.05, z + 0.06, x + w - 0.08, y - 0.02, z + d - 0.05);
}

/** Straw between the necks of new bottles. */
export function packed(m: Mesh, g: Tubes, x: number, y: number, z: number, w: number, h: number, r: R, tint: number, kind: 'bottle' | 'flask' | 'jar' = 'bottle'): void {
  crate(m, x, y, z, w, h, 1.3, r);
  for (let i = 0; i < w / 0.42 - 0.6; i++) piece(g, kind, x + 0.28 + i * 0.42, y - h * 0.42 + r() * 0.05, z + 0.45 + (i % 2) * 0.35, h * (0.95 + r() * 0.05), { tint });
  m.mat('leather', 0xa88c50);
  for (let i = 0; i < w * 16; i++) { const a = x + 0.1 + r() * (w - 0.2), b = z + 0.1 + r() * 0.8, l = 0.15 + r() * 0.3, t = r() * 3; m.tube([[a, y - h + 0.06, b], [a + Math.cos(t) * l * 0.5, y - h - 0.12 - r() * 0.14, b], [a + Math.cos(t) * l, y - h + 0.02 + r() * 0.12, b]], 0.013, 3); }
}

export function stool(m: Mesh, x: number, y: number, z: number, h: number, colour = WOOD): void {
  m.mat('wood', colour).lathe(x, y - h, z, [[0.05, -0.16], [h * 0.30, -0.16], [h * 0.32, -0.1], [h * 0.3, 0], [0.05, 0]], 20);
  for (const [a, b] of [[-0.36, -0.12], [0.33, -0.2], [0.05, 0.3]]) m.tube([[x + a * h * 0.5, y - h, z + b], [x + a * h, y, z + b * h * 0.7]], (t) => 0.07 - 0.02 * t, 8);
}

/** Two boots standing the way they were taken off. */
export function boots(m: Mesh, x: number, y: number, z: number, h: number, colour = 0x2c2a2a): void {
  for (const [dx, a, lean] of [[0, 0.5, 0.05], [h * 0.42, -0.2, 0.22]]) {
    const from = m.n;
    m.mat('leather', colour).tube([[0.0, -1, 0], [0.01, -0.98, 0], [0.0, -0.6, 0], [0, -0.3, 0], [0.04, -0.17, 0]], (t) => [0.15, 0.17, 0.14, 0.13, 0.15][Math.round(t * 4)], 14);
    m.tube([[-0.12, -0.1, 0], [0.02, -0.13, 0], [0.18, -0.12, 0], [0.32, -0.09, 0], [0.4, -0.07, 0]], (t) => [0.08, 0.14, 0.13, 0.11, 0.04][Math.round(t * 4)], 12);
    m.mat('soot', 0x14100e).box(-0.18, -0.03, -0.13, 0.42, 0, 0.13, 0, 0.02);
    set(m, from, x + dx, y, z, lean * 0.3, a, h);
  }
}

export function broom(m: Mesh, x: number, y: number, z: number, l: number, lean: number): void {
  const from = m.n;
  m.mat('wood', PALE).tube([[0, -1, 0], [0, -0.2, 0]], 0.012, 7);
  m.mat('leather', 0x8a6a38).lathe(0, -0.2, 0, [[0.02, -0.03], [0.045, 0], [0.05, 0.05], [0.10, 0.2], [0.02, 0.2]], 12);
  set(m, from, x, y, z, lean, 0, l);
}

export function shovel(m: Mesh, x: number, y: number, z: number, l: number, lean: number): void {
  const from = m.n;
  m.mat('wood', WOOD).tube([[0, -1, 0], [0.01, -0.6, 0], [0, -0.28, 0]], 0.014, 7).lathe(0, -1, 0, [[0.005, -0.025], [0.03, -0.012], [0.026, 0.012], [0.01, 0.03]], 10);
  m.mat('iron', 0x6a7078);
  sheet(m, 8, 8, (u, v) => { const w = 0.105 * (1 - Math.pow(Math.max(0, v - 0.55) / 0.45, 2.2) * 0.8), a = u * 2 - 1; return [a * w, -0.32 + v * 0.32, 0.01 - a * a * 0.035]; });
  set(m, from, x, y, z, lean, 0, l);
}

/** Rope wound on a peg or lying on the floor (flat). */
export function coil(m: Mesh, x: number, y: number, z: number, r0: number, turns: number, flat: boolean, colour = 0x9a7c50): void {
  const pts: V3[] = [];
  for (let i = 0; i <= turns * 18; i++) { const a = (i / 18) * Math.PI * 2, q = r0 * (1 - 0.05 * Math.floor(i / 18) + 0.04 * Math.sin(i * 1.7)); pts.push(flat ? [x + Math.cos(a) * q, y - 0.07 - Math.floor(i / 18) * 0.085, z + Math.sin(a) * q] : [x + Math.cos(a) * q * 0.62, y + q + Math.sin(a) * q * 1.05, z - Math.floor(i / 18) * 0.05]); }
  m.mat('leather', colour).tube(pts, 0.055, 6);
}

/** A hanging rope with its weight in it. */
export function rope(m: Mesh, a: V3, b: V3, slack: number, w = 0.06, colour = 0x8a7048): void {
  const pts: V3[] = [];
  for (let i = 0; i <= 18; i++) { const t = i / 18; pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(Math.PI * t) * slack, a[2] + (b[2] - a[2]) * t]); }
  m.mat('leather', colour).tube(pts, w, 7);
}

/** An iron hook as wide as a hand, at the end of a chain or a rope. */
export function bigHook(m: Mesh, x: number, y: number, z: number, s: number): void {
  m.mat('iron', 0x4c545c).tube([[x, y, z], [x, y + 0.3 * s, z], ...arc(x + 0.02 * s, y + 0.62 * s, 0.3 * s, 0.3 * s, 2.0, 5.9, 14).map((p) => [p[0], p[1], z] as V3)], (t) => s * (0.06 + 0.05 * Math.sin(t * 2.6)) * (t > 0.92 ? 0.5 : 1), 9);
}

// ---------------------------------------------------------------- signs of people

/** A board with a day's count in chalk: four strokes and a slanting one through them. */
export function tally(m: Mesh, x: number, y: number, z: number, w: number, h: number, rows: number[], r: R, tilt = 0.03): void {
  const from = m.n;
  m.mat('wood', 0x6a4c34); for (const [a, b, c, d] of [[-0.1, -0.1, w + 0.1, 0.04], [-0.1, h - 0.04, w + 0.1, h + 0.1], [-0.12, 0, 0.05, h], [w - 0.05, 0, w + 0.12, h]]) m.box(a, b, -0.1, c, d, 0.1, 0, 0.03);
  m.mat('soot', 0x3a4240).box(0, 0, -0.03, w, h, 0.08, 0, 0.01);
  m.mat('leather', 0xd8dcd4);
  const stroke = (a: P2, b: P2) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * 0.022, ny = ((b[0] - a[0]) / l) * 0.022; m.quad([a[0] - nx, a[1] - ny, -0.045], [a[0] + nx, a[1] + ny, -0.045], [b[0] + nx, b[1] + ny, -0.045], [b[0] - nx, b[1] - ny, -0.045], [0, 0, -1]); };
  const dy = (h - 0.3) / rows.length;
  rows.forEach((n, j) => {
    let px = 0.25; const py = 0.2 + j * dy, H = dy * 0.66;
    // the name of the team, a wriggle nobody can read from here
    for (let i = 0, k = 4 + Math.floor(r() * 4); i < k; i++) { stroke([px, py + H * (0.5 + r() * 0.4)], [px + 0.09, py + H * (0.2 + r() * 0.5)]); px += 0.09; }
    px = 0.25 + 0.9;
    for (let i = 0; i < n && px < w - 0.25; i++) {
      if (i % 5 === 4) { stroke([px - 0.55, py + H * 0.82], [px - 0.02, py + H * 0.18]); px += 0.16; } else { stroke([px + r() * 0.03, py + r() * 0.05], [px + r() * 0.04 - 0.02, py + H - r() * 0.05]); px += 0.125; }
    }
  });
  set(m, from, x, y, z, tilt);
}

/** A row of hooks on a board. Returns where they are, for whoever hangs something. */
export function hooks(m: Mesh, x0: number, x1: number, y: number, z: number, n: number): number[] {
  m.mat('wood', 0x6e5038).box(x0 - 0.3, y - 0.32, z - 0.08, x1 + 0.3, y + 0.24, z + 0.1);
  const out: number[] = [];
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * i) / (n - 1); out.push(x);
    m.mat('iron', 0x767068).tube([[x, y - 0.06, z - 0.05], [x, y + 0.04, z - 0.2], [x, y + 0.02, z - 0.36], [x, y - 0.1, z - 0.42]], 0.035, 6);
    m.mat('copper', 0xb08a4a).lathe(x, y + 0.13, z - 0.09, [[0.01, -0.06], [0.07, -0.03], [0.07, 0.03], [0.01, 0.06]], 8);
  }
  return out;
}

/** The gaffer's bench: a seat between two long rails on which the pipe rolls. (x, y): the floor under its middle. */
export function bench(m: Mesh, x: number, y: number, z: number, r: R): void {
  m.mat('wood', 0x7e5a3c);
  m.box(x - 1.9, y - 2.35, z + 0.15, x + 1.5, y - 2.1, z + 1.5, 0, 0.05);
  for (const [dx, dz, l] of [[-1.6, 0.35, 0.06], [1.25, 0.35, -0.05], [-1.5, 1.3, 0.05], [1.2, 1.3, -0.04]]) m.tube([[x + dx, y - 2.15, z + dz], [x + dx - l * 2, y, z + dz]], (t) => 0.13 - t * 0.02, 9);
  // rails: worn to a shine by thirty-four years of pipes; the far one is seen above the near one
  for (const dz of [0.05, 1.6]) {
    m.mat('wood', 0x6a4a32); for (const dx of [-1.7, 1.4]) m.tube([[x + dx, y - 2.2, z + dz], [x + dx * 1.02, y - 3.7, z + dz]], 0.1, 8);
    m.mat('iron', 0x9aa0a4).box(x - 2.5, y - 3.86, z + dz - 0.12, x + 2.2, y - 3.7, z + dz + 0.12, 0.008, 0.04);
  }
  tool(m, 'jacks', x + 1.78, y - 3.55, z - 0.05, 1.75, 0.05, r()); tool(m, 'shears', x + 2.12, y - 3.55, z - 0.02, 1.35, -0.06, r());
  m.mat('leather', 0x5a3a30); sheet(m, 16, 6, (u, v) => [x - 1.1 + u * 1.5, y - 2.36 - 0.24 * Math.pow(Math.sin(u * Math.PI), 0.4) * Math.sin(Math.PI * (0.15 + 0.7 * v)), z + 1.35 - v * 1.25]);
}

/** The marver: a thick iron plate, true as a mirror, on a frame. */
export function marver(m: Mesh, x: number, y: number, z: number, w: number): void {
  m.mat('iron', 0x8a929a).box(x - w / 2, y - 3.0, z, x + w / 2, y - 2.72, z + 1.5, 0, 0.05);
  m.mat('iron', 0x434a52);
  for (const e of [-1, 1]) { m.tube([[x + e * w * 0.4, y - 2.75, z + 0.2], [x + e * w * 0.46, y, z + 0.2]], 0.1, 8); m.tube([[x + e * w * 0.4, y - 2.75, z + 1.3], [x + e * w * 0.46, y, z + 1.3]], 0.1, 8); }
  m.tube([[x - w * 0.42, y - 0.9, z + 0.2], [x, y - 0.62, z + 0.7], [x + w * 0.42, y - 0.9, z + 0.2]], 0.06, 7);
}

/** Blowpipes standing in a tub, mouthpieces up, each leaning its own way. */
export function pipeTub(m: Mesh, x: number, y: number, z: number, n: number, l: number, r: R, wide = 1.1): void {
  barrel(m, x, y, z, 2.3, wide * 0.42, 0.02, 0x6a4c36);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, from = m.n, s = l * (0.9 + r() * 0.14), a = t * 0.5 + (r() - 0.5) * 0.10; tool(m, 'pipe', 0, 0, 0, 1, 0, r()); set(m, from, x + t * wide * 0.7 + Math.sin(a) * s, y - 0.3 - Math.cos(a) * s, z - 0.3 + r() * 0.6, a, 0, s); }
}

// ---------------------------------------------------------------- glass that was not kept

/** Broken glass in a heap on the floor: (x, y) is the middle of its foot. */
export function cullet(m: Mesh, g: Tubes, x: number, y: number, z: number, w: number, h: number, tints: readonly number[], r: R, many = 1): void {
  const top = (u: number) => h * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 1.7)), 1.1) * (0.9 + 0.12 * wander(u * 5, x));
  m.mat('sand', 0x22302c);
  sheet(m, 24, 8, (u, v) => { const a = u * 2 - 1, k = Math.sin((v * Math.PI) / 2); return [x + a * w * 0.5, y - top(a) * 0.86 * Math.cos((v * Math.PI) / 2) + 0.02 - 0.05 * wander(u * 20 + v * 9), z + 0.9 - k * 1.1]; });
  const n = Math.round(w * h * 26 * many);
  for (let i = 0; i < n; i++) {
    const a = (r() + r() - 1) * 0.98, k = r(), px = x + a * w * 0.5, py = y - top(a) * Math.cos((k * Math.PI) / 2) * 0.9 - 0.03, pz = z + 0.9 - Math.sin((k * Math.PI) / 2) * 1.12;
    // colours lie in drifts, as they were thrown: one bucket, one colour
    const tint = tints[Math.floor(Math.abs(wander(a * 3.1 + k * 1.2, x)) * 2.2 * tints.length + r() * 0.9) % tints.length], t = r() * Math.PI * 2, l = 0.09 + r() * r() * 0.34, w0 = l * (0.18 + r() * 0.3);
    const d: V3 = [Math.cos(t) * l, -Math.abs(Math.sin(t)) * l * 0.8, (r() - 0.5) * 0.1];
    if (r() > 0.12) g.tube([[px, py, pz], [px + d[0] * 0.45, py + d[1] * 0.45, pz + d[2]], [px + d[0], py + d[1], pz + d[2]]], (q) => w0 * (q < 0.4 ? 0.7 : q < 0.9 ? 1 : 0.12), { tint });
    // the end of a bottle, a neck: still open, still round
    else g.tube([[px, py, pz], [px + d[0], py + d[1], pz], [px + d[0] * 1.8, py + d[1] * 1.8, pz]], (q) => 0.09 + 0.09 * q, { tint, wall: 0.16 });
  }
}

/** Three hundred years of spilled glass, hanging from a ledge between x0 and x1 at height y. */
export function drips(g: Tubes, x0: number, x1: number, y: number, z: number, longest: number, tints: readonly number[], r: R, thick = 1, dense = 1): void {
  const c = (x0 + x1) / 2, w = (x1 - x0) / 2;
  for (let x = x0; x < x1; x += (0.2 + r() * r() * 0.9) / dense) {
    const env = 0.25 + 0.75 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs((x - c) / w), 2)), 0.7), l = longest * env * (0.16 + 0.84 * Math.pow(r(), 2.2)), a = (0.05 + 0.13 * r() * Math.sqrt(l / longest)) * thick;
    const bead = l > longest * 0.35 && r() > 0.35, tint = tints[Math.floor(r() * tints.length)], zz = z + (r() - 0.5) * 0.7, sway = (r() - 0.5) * 0.14 * l, n = 12, pts: V3[] = [];
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push([x + sway * t * t, y - 0.12 + l * t, zz]); }
    const ring = 2 + r() * 3;
    g.tube(pts, (t) => (t >= 1 ? 0 : a * (2.1 * Math.pow(1 - t, 3.2) + 0.62 * Math.pow(1 - t, 0.7) + 0.16 * Math.sin(t * ring * 6) * (1 - t)) + (bead ? 0.075 * thick * Math.exp(-Math.pow((t - 0.94) / 0.045, 2)) : 0) + 0.006), { tint });
  }
}

export type Ware = 'bottle' | 'flask' | 'vase' | 'goblet' | 'jar' | 'float' | 'demijohn';
/** A shelf that has been leaned on: brackets, a slight sag, and a series on it, with one odd piece. */
export function shelf(m: Mesh, g: Tubes, x: number, y: number, z: number, w: number, kinds: Ware[], tints: readonly number[], h: number, r: R, gaps = 0.18): void {
  const from = m.n;
  m.mat('wood', 0x74543c).box(0, 0, -0.75, w, 0.16, 0.7, (r() - 0.5) * 0.02, 0.04);
  m.mat('iron', 0x4a5058); for (const e of [0.16 + r() * 0.08, 0.8 + r() * 0.08]) m.tube([[w * e, 0.16, -0.5], [w * e, 0.5, 0.2], [w * e, 0.95, 0.75]], 0.05, 6);
  set(m, from, x, y, z);
  for (let q = x + 0.35; q < x + w - 0.3;) {
    const odd = r() > 0.86, k = kinds[Math.floor(r() * kinds.length)], hh = h * (odd ? 0.6 + r() * 0.3 : 0.94 + r() * 0.12), wide = { bottle: 0.42, flask: 0.72, vase: 0.56, goblet: 0.54, jar: 0.64, float: 1.02, demijohn: 0.92 }[k] * hh;
    if (r() > gaps) piece(g, k, q + wide / 2, y, z - 0.1 + r() * 0.3, hh, { tint: tints[Math.floor(r() * tints.length)], ribs: r() > 0.75 ? 10 + Math.floor(r() * 6) : 0 }, k === 'bottle' && r() > 0.93 ? 0.12 : 0);
    q += wide + 0.05 + r() * 0.12;
  }
}

/** An oil lamp nobody took: tin body, glass chimney. Off. */
export function oilLamp(m: Mesh, g: Tubes, x: number, y: number, z: number, h: number, tint: number = TINTS.clear): void {
  m.mat('copper', 0xa87c44).lathe(x, y, z, [[h * 0.05, -h * 0.42], [h * 0.09, -h * 0.4], [h * 0.2, -h * 0.3], [h * 0.22, -h * 0.16], [h * 0.1, -h * 0.07], [h * 0.2, 0]], 18);
  g.blown(x, y - h * 0.4, z, h * 0.62, [[0, h * 0.08], [0.1, h * 0.12], [0.3, h * 0.13], [0.55, h * 0.07], [1, h * 0.055]], { tint, wall: 0.1 });
}

/** Hung from above by its chain: a tackle block with its wheel, a hook. */
export function tackle(m: Mesh, x: number, top: number, y: number, z: number, s = 1): void {
  chain(m, [x, top, z], [x, y - 0.8 * s, z], 0, 0.26 * s);
  m.mat('iron', 0x444c54).slab([[x - 0.2 * s, y - 0.8 * s], [x + 0.2 * s, y - 0.8 * s], [x + 0.34 * s, y - 0.3 * s], [x + 0.2 * s, y + 0.12 * s], [x - 0.2 * s, y + 0.12 * s], [x - 0.34 * s, y - 0.3 * s]], z - 0.16 * s, z + 0.16 * s);
  m.mat('copper', 0xa87848).lathe(x, y - 0.3 * s, z - 0.2 * s, [[0.01, -0.05 * s], [0.13 * s, -0.04 * s], [0.13 * s, 0.04 * s], [0.01, 0.05 * s]], 12);
  bigHook(m, x, y + 0.08 * s, z, s);
}
