// The first picture: the last round of the winter, a leap across the gorge, the valley behind.
import type { Lamp, Light } from '../render/index';
import { chain, ID, Mesh, move, noise, rng, rz, type V3 } from '../render/mesh';
import { cloud, fence, fir, garland, house, land, mountain, post, SNOW } from './kit';

export const DUSK: Light = {
  sun: [0.74, -0.50, -0.46], sunIs: [2.95, 2.02, 1.16], sky: [0.17, 0.33, 0.46], side: [0.02, 0.07, 0.10], bounce: [0.20, 0.25, 0.27],
  mist: [0.66, 0.62, 0.44], mistHigh: [0.26, 0.41, 0.42], mistNear: 24, mistFar: 330, top: [0.075, 0.20, 0.26], mid: [0.32, 0.50, 0.47], low: [1.02, 0.82, 0.48], disc: [16, -15, 5.6, 1],
};
const GREENS = [0x24483f, 0x31573f, 0x1d403e, 0xb4862c, 0x44683f];

export function valley(): { mesh: Mesh; lamps: Lamp[] } {
  const m = new Mesh(), lamps: Lamp[] = [], r = rng(20);
  m.mat('sky', 0xffffff).quad([-190, -130, 150], [190, -130, 150], [190, 110, 150], [-190, 110, 150], [0, 0, -1]);
  // mountains
  mountain(m, -52, 24, 112, 62, 66, 3, 0x55757c, 0x89a5a2, 0.42, 34);
  mountain(m, -84, 24, 122, 50, 48, 31, 0x55757c, 0x89a5a2, 0.42, 26);
  mountain(m, 47, 24, 120, 66, 55, 8, 0x55757c, 0x89a5a2, 0.40, 30);
  mountain(m, 92, 24, 104, 50, 60, 12, 0x4c6c74, 0x86a09f, 0.45, 30);
  mountain(m, 4, 24, 104, 44, 34, 5, 0x47696f, 0x769391, 0.55, 20);
  mountain(m, -30, 22, 78, 34, 25, 17, 0x365458, 0x5f7d7a, 0.66, 17);
  mountain(m, 26, 22, 84, 30, 24, 23, 0x365458, 0x5f7d7a, 0.66, 16);
  for (const [x, y, z, w, s] of [[-30, -24, 84, 30, 1], [20, -30, 100, 40, 2], [58, -17, 80, 26, 3], [-62, -13, 82, 22, 4]] as const) cloud(m, x, y, z, w, s, 0xf0ead6);
  // the far slope and its village
  const far = (x: number) => 9.5 - 5.2 * Math.exp(-(((x + 7) / 17) ** 2)) - 3 * Math.exp(-(((x - 30) / 12) ** 2)) + 0.8 * noise(x * 0.16);
  const slope = (x: number, z: number) => far(x) - (z - 30) * 0.13 + 0.5 * noise(x * 0.3, z * 0.3);
  m.at(ID).mat('snow', SNOW).sheet(120, 26, (u, v) => { const x = -46 + u * 98, z = 26 + v * 34; return [x, slope(x, z) + 6 * (1 - Math.min(1, v * 7)) ** 2, z]; }, true);
  const walls = [0xb8893e, 0x5b4a3c, 0xd8c49a, 0x4d6a6e, 0x8a5a38], trims = [0xe8dcc0, 0x3c5f60, 0x7a5a30, 0xc79a3c, 0x2f4a4c];
  for (let i = 0; i < 11; i++) { const x = -17.5 + i * 2.55 + (r() - 0.5) * 1.2, z = 30 + (i % 3) * 4.6 + r() * 2; house(m, { x, y: slope(x, z) + 0.25, z, w: 2.5 + r() * 0.7, h: 1.9 + r() * 0.7, d: 2.8, wall: walls[i % 5], trim: trims[(i * 3) % 5], seed: i + 40, scale: 0.92, turn: (r() - 0.5) * 0.5, lit: r() < 0.85 ? 1.5 : 0, smoke: i % 4 === 1 }); }
  for (let i = 0; i < 60; i++) { const x = -42 + r() * 90, z = 27 + r() * 27; if (x > -19 && x < 11 && z < 44 && r() < 0.82) continue; fir(m, x, slope(x, z) + 0.2, z, 2.6 + r() * 2.8, GREENS[i % 5], i + 100, 0.95); }

  // where one plays
  const left = (x: number) => 3.1 + 0.25 * Math.sin(x * 0.35 + 1) - 0.35 * Math.exp(-(((x + 5.2) / 1.6) ** 2)), right = (x: number) => 1.55 + 0.10 * Math.sin(x * 0.7);
  const dents: [number, number, number, number][] = []; for (let i = 0; i < 9; i++) dents.push([-15.6 + i * 1.12, -0.1 + (i % 2) * 0.24, 0.17, 0.13], [-15.25 + i * 1.12, -0.18 + (i % 2) * 0.24, 0.17, 0.13]); dents.push([-4.35, 0, 0.72, 0.55]);
  land(m, { x0: -22, x1: -2.6, z0: -1.9, z1: 11, top: left, foot: 14, seed: 3, dents, back: (z) => -Math.max(0, z - 2.2) * 0.12 });
  land(m, { x0: 4.6, x1: 24, z0: -1.9, z1: 11, top: right, foot: 14, seed: 9, back: (z) => -Math.max(0, z - 3) * 0.10 });
  land(m, { x0: -0.9, x1: 2.5, z0: -0.8, z1: 1.9, top: () => 6.0, foot: 14, seed: 14, deep: 0.4 });
  land(m, { x0: -9, x1: 13, z0: 9.5, z1: 20, top: (x) => 5.6 + 0.5 * Math.sin(x * 0.4), foot: 16, seed: 21, back: (z) => -(z - 9.5) * 0.10 });
  for (let i = 0; i < 9; i++) { const x = -7 + i * 2.35 + r(), z = 11.5 + r() * 6; fir(m, x, 5.5 - (z - 9.5) * 0.1, z, 2.6 + r() * 1.7, GREENS[i % 5], i + 300, 0.95); }

  // left bank: firs and the fence
  fir(m, -12.6, 2.7, 4.6, 8.6, 0x24483f, 1, 1, 0, true); fir(m, -9.2, 2.6, 6.8, 6.6, 0x31573f, 2, 1, 0, true); fir(m, -15.6, 2.8, 7.2, 9.6, 0x1d403e, 3, 1, 0, true); fir(m, -6.7, 2.55, 4.2, 3.1, 0xb4862c, 4, 1, 0, true); fir(m, -4.6, 2.3, 7.6, 4.8, 0x2b504a, 5, 1, 0, true); fir(m, -10.6, 2.9, 2.5, 2.1, 0x54703f, 6, 1, 0, true);
  // the post office
  house(m, { x: 11.0, y: 1.45, z: 3.4, w: 5.0, h: 2.9, d: 4.6, wall: 0x3f6468, trim: 0xc9973a, seed: 7, lit: 1.35, door: true, smoke: true, turn: -0.10, lamps });
  post(m, 6.9, 1.6, 2.0, 2.7, lamps); garland(m, [6.9, -1.55, 2.0], [9.0, -2.0, 2.9], 0.38, 8, lamps);
  // the yellow box
  m.at(chain(move(8.0, 1.55, 1.2), rz(-0.03))).mat('wood', 0x5c4638).box(-0.06, -0.8, -0.06, 0.06, 0.2, 0.06); m.mat('metal', 0xf0b81e).box(-0.30, -1.52, -0.22, 0.30, -0.74, 0.22, 0.06); m.mat('leather', 0x24222c).box(-0.19, -1.38, -0.235, 0.19, -1.33, -0.21, 0.01); m.mat('card', 0xfaf3e2).box(-0.15, -1.19, -0.235, 0.15, -0.98, -0.215, 0.006); m.mat('leather', 0x2f3f66).limb([[-0.145, -1.185, -0.24], [0, -1.07, -0.243], [0.145, -1.185, -0.24]], () => 0.010, 5); m.mat('snow', SNOW).blob(0, -1.55, 0, 0.34, 0.14, 0.27, 0.05, 14);
  fence(m, 13.9, 19, right, 1.4, 4); fence(m, 5.35, 6.6, right, 1.5, 6);
  fir(m, 15.9, 1.3, 5.0, 7.6, 0x1d403e, 11, 1, 0, true); fir(m, 18.4, 1.3, 3.8, 5.6, 0x31573f, 12, 1, 0, true); fir(m, 6.0, 1.2, 6.4, 5.4, 0x24483f, 13, 1, 0, true); fir(m, 13.9, 1.4, 2.4, 1.7, 0xb4862c, 14, 1, 0, true);
  // close to the lens
  fir(m, -13.2, 11.6, -7.2, 10.5, 0x173634, 30, 0.85, 0.10); fir(m, 12.6, 12.4, -8.2, 7.4, 0x1b3c37, 31, 0.9, -0.12);
  m.at(ID); return { mesh: m, lamps };
}

/** Snow thrown up behind a leap: lumps, then grains. */
export function burst(m: Mesh, x: number, y: number, to: V3, seed: number): void {
  const r = rng(seed); m.at(ID).mat('snow', SNOW);
  for (let i = 0; i < 70; i++) { const t = r() ** 1.5, a = (r() - 0.5) * (1.5 - t * 1.0), l = t * 1.0, s = 0.035 + 0.15 * (1 - t) * r() ** 1.6; m.blob(x + (to[0] - x) * l + Math.sin(a) * 1.3 * (0.35 + t) - 0.1, y + (to[1] - y) * l * (0.75 + 0.35 * r()) - Math.cos(a) * 0.5 * r(), to[2] + (r() - 0.5) * 1.5, s, s * 0.9, s, 0.15, 7); }
  m.mat('cotton', 0xfafafa, 0.22); for (let i = 0; i < 26; i++) { const t = i / 25, s = 0.42 * (1 - t) ** 1.3 + 0.07, a = (r() - 0.5) * (1.1 - t); m.blob(x + (to[0] - x) * t * 0.8 + a * 1.2, y + 0.15 - t * 2.6 * (0.7 + r() * 0.5), to[2] + (r() - 0.5) * 0.9, s, s * 0.85, s, 0.2, 9); }
}
