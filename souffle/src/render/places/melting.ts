// The melting hall: a great brick cone around the furnace that has burned for three hundred years and is going out tonight.
import { Mesh } from '../mesh';
import { Tubes } from '../tubes';
import type { Place } from '../index';
import { arc, canes, chain, piece, pipe, rng, truss, voussoirs, wall } from './kit';

const GLASS = [0x8fd8c8, 0xf2b25a, 0xd8553a, 0x5aa0d8, 0xb8d86a, 0xe8c8a0, 0x9a6ac8];

export function meltingHall(cols: number, rows: number, seed = 3): Place {
  const m = new Mesh(), g = new Tubes(), r = rng(seed);
  const lamps: Place['lamps'] = [];
  const x0 = -16, x1 = cols + 16, y0 = -14, y1 = rows + 10, Z = 8.5;

  // the far wall, with low windows on the night sea
  const holes: { x: number; sill: number; top: number; half: number; rise: number }[] = [];
  for (let x = 6; x < cols + 6; x += 17) holes.push({ x: x + 1.5, sill: rows * 0.62, top: rows * 0.30, half: 2.5, rise: 1.5 });
  m.mat('limewash', 0x6f7c80); wall(m, x0, y0, x1, y1, Z, holes, 1.6);
  for (const h of holes) {
    m.mat('brick', 0x9a6448); voussoirs(m, h.x, h.top, h.half, h.rise, 0.55, Z, 17);
    m.mat('stone', 0x8a8580); m.box(h.x - h.half - 0.4, h.sill, Z - 0.4, h.x + h.half + 0.4, h.sill + 0.28, Z + 1.4);
    m.mat('iron', 0x3a4148);
    for (let k = 1; k < 5; k++) { const y = h.sill - k * ((h.sill - h.top) / 4.2); m.box(h.x - h.half, y - 0.05, Z + 1.0, h.x + h.half, y + 0.05, Z + 1.1); }
    // the light of the storm comes in by there
    lamps.push({ x: h.x, y: (h.sill + h.top) / 2 - 0.5, z: Z + 0.6, colour: [0.42, 0.62, 1.0], power: 5, reach: 15, haze: 0.0 });
    lamps.push({ x: h.x + 1.5, y: h.top - 1, z: 2.5, colour: [0.36, 0.55, 0.95], power: 2.0, reach: 13, haze: 1.1 });
  }
  // outside: the storm, the sea, and far off the rock with the lighthouse
  const sea = rows * 0.52;
  m.mat('sky', 0x2c4a66, 0.3).quad([x0 * 3 - 60, sea - 70, 90], [x1 * 3 + 60, sea - 70, 90], [x1 * 3 + 60, sea + 60, 90], [x0 * 3 - 60, sea + 60, 90], [0, 0, -1]);

  // the furnace: a dome of brick with three mouths, in the middle of the hall
  const fx = cols * 0.46, fy = rows - 3, R = 5.2;
  m.mat('brick', 0xa0664a);
  m.lathe(fx, fy, 7.2, [[0.9, -9.4], [1.3, -8.2], [2.4, -7.2], [3.9, -5.8], [4.8, -4.0], [R, -2.0], [R, 3]], 44);
  m.mat('iron', 0x4a5058);
  for (const y of [-6.4, -3.3, -0.4]) { const rr = y < -6 ? 3.5 : y < -3 ? 5.02 : R + 0.03; m.lathe(fx, fy, 7.2, [[rr, y - 0.13], [rr + 0.09, y - 0.13], [rr + 0.09, y + 0.13], [rr, y + 0.13]], 44); }
  m.mat('brick', 0x8a5a44); m.lathe(fx, fy, 7.2, [[1.0, -26], [1.0, -9.3], [1.25, -9.3], [1.25, -9.0], [0.9, -8.9]], 30);
  for (const [dx, w] of [[-2.7, 0.8], [0, 1.25], [2.7, 0.8]] as const) {
    const zf = 7.2 - Math.sqrt(R * R - dx * dx) - 0.05, y = fy - 1.2;
    m.mat('stone', 0xa89080); voussoirs(m, fx + dx, y, w, w, 0.34, zf - 0.1, 9);
    m.mat('glow', 0xff6a18, 0.55).slab([...arc(fx + dx, y, w, w, Math.PI, 0, 18), [fx + dx + w, y + 0.5], [fx + dx - w, y + 0.5]], zf - 0.04, zf);
    m.mat('glow', 0xffb050, 0.75).slab(arc(fx + dx, y + 0.35, w * 0.62, w * 0.72, Math.PI, 0, 16), zf - 0.07, zf - 0.04);
    m.mat('stone', 0x8a7a70).box(fx + dx - w - 0.35, y + 0.45, zf - 0.6, fx + dx + w + 0.35, y + 0.75, zf + 0.3);
    lamps.push({ x: fx + dx, y: y - 0.1, z: 1.7, colour: [1.0, 0.36, 0.09], power: dx ? 7 : 14, reach: dx ? 9 : 17, haze: dx ? 0.3 : 0.8, flicker: 0.8 });
  }

  // iron overhead
  m.mat('iron', 0x505860);
  for (let x = x0; x < x1; x += 16) truss(m, x, x + 16, rows * 0.14, 6.2, 1.5);
  m.mat('copper', 0xa86a40); pipe(m, [[x0, rows * 0.24, 5.4], [cols * 0.24, rows * 0.24, 5.4], [cols * 0.24, rows * 0.24 + 0.5, 5.4], [cols * 0.24, rows, 5.4]], 0.24);
  m.mat('iron', 0x59616a);
  for (let x = 3; x < cols; x += 7.5) chain(m, [x, -3, 4.2], [x + r() * 0.3, rows * (0.2 + r() * 0.28), 4.2], 0);

  // shelves of finished work between the windows
  for (let x = 14; x < cols + 4; x += 17) {
    for (let k = 0; k < 3; k++) {
      const y = rows * 0.36 + k * 2.1, z = Z - 1.2;
      m.mat('wood', 0x6a4a34); m.box(x - 2.4, y, z - 0.6, x + 2.6, y + 0.13, z + 0.9);
      m.mat('iron', 0x4a5058); for (const e of [-2.0, 2.2]) m.tube([[x + e, y + 0.9, z + 1.0], [x + e, y + 0.15, z - 0.4]], 0.05, 6);
      for (let q = x - 2.1; q < x + 2.3;) {
        const kind = (['bottle', 'flask', 'vase', 'goblet', 'jar', 'float'] as const)[Math.floor(r() * 6)], h = 0.8 + r() * 0.75;
        piece(g, kind, q, y, z + r() * 0.4, kind === 'float' ? h * 0.7 : h, { tint: GLASS[Math.floor(r() * GLASS.length)], ribs: r() > 0.6 ? 12 : 0 });
        q += h * 0.5 + 0.18 + r() * 0.2;
      }
    }
  }
  canes(g, cols * 0.72, rows - 2, 3.4, 16, 3.4, GLASS, 0.12, r);
  return { mesh: m, glass: g, lamps, sky: [0.035, 0.05, 0.085], ground: [0.05, 0.026, 0.016], mist: [0.012, 0.018, 0.032], sea };
}
