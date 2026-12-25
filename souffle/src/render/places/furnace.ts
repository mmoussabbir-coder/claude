// The furnace, and all that burns. Marked `fire`, everything here sinks with it.
import type { Mesh, P2 } from '../mesh';
import type { Frame } from '../index';
import type { Lamp } from '../light';
import { arc, set, voussoirs } from './kit';

/** A fire seen through a mouth: white-yellow low in the middle, red at the rim. Around (0, 0), half width w, from -h (top) to foot. */
export function embers(m: Mesh, w: number, h: number, foot: number, z: number, power: number): void {
  const heart = foot * 0.5, edge: P2[] = [...arc(0, 0, w, h, Math.PI, 0, 16), [w, foot], [w * 0.5, foot], [0, foot], [-w * 0.5, foot], [-w, foot]];
  const rim = (k: number): P2[] => edge.map(([a, b]) => [a * k, heart + (b - heart) * k]);
  // many thin rings: the colour itself can't blend inside a face
  const stops = [[0, 255, 214, 140, 1], [0.35, 255, 176, 82, 0.95], [0.62, 255, 130, 38, 0.78], [0.85, 250, 86, 16, 0.55], [1, 200, 44, 8, 0.36]];
  const ring: [number, number, number][] = [];
  for (let k = 14; k >= 0; k--) {
    const t = k / 14; let i = 0; while (i < 3 && t > stops[i + 1][0]) i++;
    const u = (t - stops[i][0]) / (stops[i + 1][0] - stops[i][0]), c = (j: number) => stops[i][j] + (stops[i + 1][j] - stops[i][j]) * u;
    ring.push([t, (Math.round(c(1)) << 16) | (Math.round(c(2)) << 8) | Math.round(c(3)), c(4)]);
  }
  for (let i = 0; i + 1 < ring.length; i++) {
    const [k0, c0, g0] = ring[i], [k1, , g1] = ring[i + 1], a = rim(k0), b = rim(k1);
    for (let j = 0; j < a.length; j++) {
      const n = (j + 1) % a.length, A = a[j], B = a[n], C = b[n], D = b[j];
      const put = (p: P2, e: number) => { m.mat('glow', c0, e * power); m.v(p[0], p[1], z, 0, 0, -1); };
      put(A, g0); put(B, g0); put(C, g1); put(A, g0); put(C, g1); put(D, g1);
    }
  }
}

export interface Mouth { /** Angle around the furnace: 90 degrees faces the eye, 0 the right. */ turn: number; y: number; w: number; h: number; power: number; lamp?: number }

/** A mouth: ring of fire-brick standing out of the wall, a worn sill, and the fire at the bottom of it. Built facing the eye, then turned. */
export function mouth(m: Mesh, x: number, y: number, z: number, ry: number, w: number, h: number, power: number, deep = 1.0): void {
  const from = m.n;
  m.mat('stone', 0xb09a86); voussoirs(m, 0, 0, w, h, 0.42, -deep, Math.round(7 + w * 4));
  // the throat, hot toward the inside
  const in0 = arc(0, 0, w, h, Math.PI, 0, 16);
  for (let i = 0; i + 1 < in0.length; i++) {
    const a = in0[i], b = in0[i + 1], nx = -(a[0] + b[0]) / (2 * w), ny = -(a[1] + b[1]) / (2 * h), l = Math.hypot(nx, ny) || 1;
    for (const [za, zb, ga, gb] of [[-deep, -deep * 0.55, 0.0, 0.14], [-deep * 0.55, 0.05, 0.14, 0.42]]) {
      const put = (p: P2, zz: number, e: number) => { m.mat('glow', 0xe04a10, e * power); m.v(p[0], p[1], zz, nx / l, ny / l, 0); };
      put(a, za, ga); put(b, za, ga); put(b, zb, gb); put(a, za, ga); put(b, zb, gb); put(a, zb, gb);
    }
  }
  const foot = h * 0.55;
  m.mat('stone', 0x9a8878); for (const e of [-1, 1]) m.box(e > 0 ? w : -w - 0.42, 0, -deep - 0.05, e > 0 ? w + 0.42 : -w, foot + 0.1, 0.3, 0, 0.05);
  m.box(-w - 0.62, foot, -deep - 0.5, w + 0.58, foot + 0.34, 0.3, 0.004, 0.08);
  embers(m, w * 1.02, h * 1.02, foot, 0.02, power);
  set(m, from, x, y, z, 0, ry);
}

/** The body: a beehive of brick held by iron, `R` wide at the foot, going up into its flue. (x, y, z): middle of its foot. Mouths are set around it. */
export function furnace(m: Mesh, lamps: Lamp[], x: number, y: number, z: number, R: number, H: number, mouths: Mouth[], flue = 30): void {
  const line: P2[] = [[R * 0.23, -H * 1.9 - flue], [R * 0.23, -H * 1.42], [R * 0.30, -H * 1.28], [R * 0.48, -H * 1.12], [R * 0.74, -H * 0.9], [R * 0.92, -H * 0.62], [R, -H * 0.3], [R * 1.01, 0]];
  const at = (yy: number) => { for (let i = 1; i < line.length; i++) if (yy <= line[i][1]) { const t = (yy - line[i - 1][1]) / (line[i][1] - line[i - 1][1]); return line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t; } return R; };
  m.mat('brick', 0xa0664a).lathe(x, y, z, line, 48);
  m.mat('iron', 0x464d55);
  for (const t of [0.18, 0.56, 0.9, 1.2]) { const r = at(-H * t), w = 0.14; m.lathe(x, y, z, [[at(-H * t - w) + 0.02, -H * t - w], [r + 0.13, -H * t - w], [r + 0.13, -H * t + w], [at(-H * t + w) + 0.02, -H * t + w]], 48); }
  // the buckles that keep the straps tight
  for (const [a, t] of [[1.2, 0.56], [1.95, 0.18], [0.9, 0.9]]) { const r = at(-H * t) + 0.2, bx = x + Math.cos(a) * r, bz = z - Math.sin(a) * r; m.mat('iron', 0x5a6068).box(bx - 0.28, y - H * t - 0.24, bz - 0.12, bx + 0.28, y - H * t + 0.24, bz + 0.3, 0.03, 0.05); }
  for (const o of mouths) {
    const a = (o.turn * Math.PI) / 180, r = at(o.y - y) - 0.02, px = x + Math.cos(a) * r, pz = z - Math.sin(a) * r;
    mouth(m, px, o.y, pz, a - Math.PI / 2, o.w, o.h, o.power);
    if (o.lamp) lamps.push({ x: px + Math.cos(a) * 1.6, y: o.y - 0.1, z: Math.min(1.7, pz - Math.sin(a) * 1.6), colour: [1, 0.35, 0.09], power: o.lamp, reach: 9 + o.lamp * 0.55, haze: 0.5, flicker: 0.8, fire: true });
  }
}

/** Tongues of flame licking over a sill. `at` lists x, y, z, size. */
export function flames(at: readonly (readonly [number, number, number, number])[]): (time: number, f: Frame, fire: number) => void {
  return (time, f, fire) => {
    for (let i = 0; i < at.length; i++) {
      const [x, y, z, s] = at[i], p = time * (1.1 + (i % 5) * 0.23) + i * 2.7, life = p % 1, up = s * (0.35 + 1.1 * life) * fire, w = s * 0.17 * Math.sin(Math.PI * Math.min(1, life * 1.15)) * fire;
      if (w < 0.01) continue;
      const lean = Math.sin(p * 3.1) * 0.22 * s, by = y - life * s * 0.5;
      f.glass.tube([[x, by, z], [x + lean * 0.3, by - up * 0.35, z], [x + lean, by - up * 0.75, z], [x + lean * 1.5, by - up, z]], (t) => w * (t < 0.1 ? 0.5 : t < 0.5 ? 1 : t < 0.9 ? 0.5 : 0), { tint: 0xffd0a0, heat: 0.62 * (1 - life * 0.45) });
    }
  };
}
