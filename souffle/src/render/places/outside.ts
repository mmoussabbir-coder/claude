// Windows, and the storm behind them. Openings are low arches or lying slots, no two alike; bars only ever lie down.
import type { Mesh, V3 } from '../mesh';
import type { Tubes } from '../tubes';
import type { Frame } from '../index';
import { rng, voussoirs } from './kit';

export interface Hole { x: number; sill: number; top: number; half: number; rise: number }
export const SKY_Z = 40;

/** The storm sky and the sea. Far air eats most of it, so it is painted brighter than it will look. */
export function sky(m: Mesh, cx: number, sea: number, half = 120, colour = 0x9cc0e0, glow = 0.8): void {
  m.mat('sky', colour, glow).quad([cx - half, sea - 60, SKY_Z], [cx + half, sea - 60, SKY_Z], [cx + half, sea + 40, SKY_Z], [cx - half, sea + 40, SKY_Z], [0, 0, -1]);
}

/** Where the horizon must be, at the distance of the sky, to show at height `y` of a wall at depth `z` when the eye is at height `eye`. */
export const horizon = (y: number, z: number, eye: number): number => eye + ((y - eye) * 22 / (22 + z)) * (22 + SKY_Z) / 22;
/** The same for x: something at depth `far` seen in an opening at x, z when the eye is at `eye`. */
export const beyond = (x: number, z: number, eye: number, far: number): number => eye + ((x - eye) * (22 + far)) / (22 + z);

/** The rock and the dark lighthouse; gives back where the lantern is on its stairs: `climb` 0 (door) to 1 (top). (x, y) is the foot of the tower, `h` its height. */
export function lighthouse(m: Mesh, x: number, y: number, z: number, h: number, climb: number): V3 {
  m.mat('soot', 0x0a1018);
  const w = (t: number) => h * (0.105 - 0.045 * t);
  m.lathe(x, y, z, [[h * 0.03, -h * 1.10], [h * 0.06, -h * 1.05], [h * 0.062, -h * 0.99], [h * 0.055, -h * 0.90], [h * 0.09, -h * 0.89], [h * 0.09, -h * 0.865], [w(1), -h * 0.85], [w(0.5), -h * 0.45], [w(0), 0]], 16);
  // the rock: a back like a sleeping animal, longer on one side
  const line: [number, number][] = [[-1.5, 0.28], [-1.1, 0.10], [-0.6, 0.05], [-0.35, -0.03], [0.2, -0.05], [0.42, 0.02], [0.7, 0.05], [0.95, 0.2], [1.1, 0.3]];
  m.slab([...line.map(([a, b]) => [x + a * h, y + b * h] as const), [x + h, y + h * 0.5], [x - h * 1.4, y + h * 0.5]], z - 0.3, z);
  return [x + w(climb) * 0.2, y - h * (0.06 + 0.76 * climb), z - h * 0.12];
}

export type Pane = 'slats' | 'louvre' | 'broken' | 'boards' | 'bare';
/** Dresses an opening: ring of bricks, stone sill, slats lying down, water on the glass. `kind` changes everything that can change. */
export function dress(m: Mesh, g: Tubes, h: Hole, z: number, kind: Pane, r: ReturnType<typeof rng>, arch = true): void {
  if (arch) { m.mat('brick', 0x96604a); voussoirs(m, h.x, h.top, h.half, h.rise, 0.55, z, Math.round(h.half * 7)); }
  m.mat('stone', 0x8a8580).box(h.x - h.half - 0.4, h.sill, z - 0.45, h.x + h.half + 0.5, h.sill + 0.3, z + 1.4, (r() - 0.5) * 0.01);
  const zg = z + 0.95, tall = h.sill - h.top + h.rise * 0.4;
  if (kind === 'slats' || kind === 'broken') {
    m.mat('iron', 0x343c44);
    const n = Math.max(2, Math.round(tall / 1.15));
    for (let k = 1; k <= n; k++) { const y = h.sill - (k * tall) / (n + 0.6); m.box(h.x - h.half - 0.1, y - 0.05, zg, h.x + h.half + 0.1, y + 0.05, zg + 0.1, 0, 0.02); }
  } else if (kind === 'louvre') {
    m.mat('iron', 0x3c444c);
    const n = Math.max(3, Math.round(tall / 0.62));
    for (let k = 0; k < n; k++) { const y = h.sill - 0.2 - (k * tall) / n, d = 0.16 + (k === 2 ? 0.2 : 0); m.quad([h.x - h.half, y - d, zg], [h.x + h.half, y - d, zg], [h.x + h.half, y + 0.16, zg + 0.35], [h.x - h.half, y + 0.16, zg + 0.35], [0, -0.75, -0.66]); }
  } else if (kind === 'boards') {
    let y = h.sill - 0.1;
    while (y > h.top - h.rise) { const w = 0.5 + r() * 0.35, a = (r() - 0.5) * 0.1; if (r() > 0.22) m.mat('wood', r() > 0.5 ? 0x6e523c : 0x5c4636).box(h.x - h.half - 0.5 - r() * 0.3, y - w, z - 0.2 - r() * 0.05, h.x + h.half + 0.4 + r() * 0.3, y - 0.05, z - 0.06, a, 0.03); y -= w + 0.03; }
  }
  if (kind === 'bare' || kind === 'boards') return;
  // drops that stay on the pane
  const n = Math.round(h.half * tall * 9);
  for (let i = 0; i < n; i++) {
    const x = h.x + (r() * 2 - 1) * (h.half - 0.1), y = h.sill - r() * tall, s = 0.02 + r() * r() * 0.05;
    if (kind === 'broken' && Math.hypot(x - h.x - h.half * 0.3, y - h.sill + tall * 0.6) < h.half * 0.5) continue;
    g.tube([[x, y - s * 1.3, zg - 0.05], [x, y, zg - 0.05], [x, y + s, zg - 0.05]], (t) => (t < 0.2 ? s * 0.4 : t < 0.8 ? s : 0), { tint: 0xe8f4ff });
  }
  if (kind === 'broken') {
    // teeth of old glass still in the frame, around the hole
    for (let i = 0; i < 7; i++) { const a = r() * 6.3, R = h.half * (0.5 + r() * 0.15), x = h.x + h.half * 0.3 + Math.cos(a) * R, y = h.sill - tall * 0.6 + Math.sin(a) * R, l = 0.3 + r() * 0.5; g.tube([[x + Math.cos(a) * l, y + Math.sin(a) * l, zg], [x, y, zg]], (t) => 0.14 * (1 - t) + 0.004, { tint: 0xcfe8e6 }); }
  }
}

/** The rain of one opening: long streaks outside, and water that runs down the pane in fits and starts. */
export function rainIn(h: Hole, z: number, seed: number, wet = true): (time: number, f: Frame, rain: number, wind: number) => void {
  const r = rng(seed), N = 34, K = wet ? Math.round(h.half * 4) : 0;
  const a = Float32Array.from({ length: N * 3 }, () => r()), k = Float32Array.from({ length: K * 4 }, () => r());
  const tall = h.sill - h.top + h.rise;
  return (time, f, rain, wind) => {
    const n = Math.round(N * rain), lean = 0.25 + wind * 0.75;
    for (let i = 0; i < n; i++) {
      const s = 17 + a[i * 3] * 9, t = (time * s * 0.09 + a[i * 3 + 1] * 7 + Math.floor(a[i * 3 + 2] * 9)) % 1, d = 2 + a[i * 3 + 2] * 5, x = h.x + (a[i * 3] * 2 - 1) * (h.half + 1.5) - lean * tall * (0.5 - t), y = h.top - h.rise - 1 + t * (tall + 2.4), l = 0.7 + a[i * 3 + 1] * 0.8, q = 0.055 * (1 - (d - 2) * 0.1);
      f.glow.line(1, x, y, z + d, x + lean * l * 0.5, y + l, z + d, 0.012, 0.012, q * 0.75, q * 0.95, q * 1.25);
    }
    // a run: it hesitates, gathers, then goes all at once
    for (let i = 0; i < K * rain; i++) {
      const o = i * 4, p = (time * (0.05 + 0.10 * k[o]) + k[o + 1]) % 1, st = p * 5, y01 = (Math.floor(st) + Math.pow(st % 1, 5)) / 5, x = h.x + (k[o + 2] * 2 - 1) * (h.half - 0.15) + Math.sin(y01 * 9 + k[o] * 20) * 0.05 * (1 + wind * 2), y = h.top - h.rise * 0.6 + y01 * tall * 0.94, l = 0.25 + k[o + 3] * 0.7;
      if (y > h.sill - 0.08) continue;
      const w = 0.018 + 0.02 * k[o + 3];
      f.glass.tube([[x + 0.03, y - l, z + 0.88], [x, y - l * 0.4, z + 0.88], [x, y, z + 0.88], [x, y + w, z + 0.88]], (t) => (t > 0.9 ? 0 : t > 0.5 ? w * 1.7 : w * t * 1.2 + 0.004), { tint: 0xeaf6ff });
    }
  };
}
