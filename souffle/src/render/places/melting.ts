// The melting hall: inside a great brick cone, the furnace that has burned for three hundred years and goes out tonight, and round its mouth Irène's bench.
// Seen twice: when she is born (c1-01), and two hours later (c1-14), when the fire is lower, the mug cold, and nobody has come back.
import { Mesh, type V3 } from '../mesh';
import { Tubes } from '../tubes';
import type { Place } from '../index';
import { BENCH } from '../../levels/bench.ts';
import { arc, bend, bendGlass, canes, chain, cone, pipe, set, sheet, wall, rng } from './kit';
import { TINTS, bench, bigHook, boots, broom, bucket, cap, coat, coil, cullet, drips, hooks, marver, mug, pipeRack, rope, shelf, stool, tally, tarp, tool } from './props';
import { flames, furnace } from './furnace';
import { dress, horizon, lighthouse, rainIn, sky, beyond } from './outside';

/** The iron fork that carries the pipe. */
function rest(m: Mesh): void {
  const { x, y } = BENCH.rest, f = BENCH.floor.y;
  m.mat('iron', 0x59626a).tube([[x, f - 0.05, 0.1], [x, y + 0.5, 0.1], [x, y, 0.1]], (t) => 0.13 - 0.05 * t, 10);
  m.tube([[x - 0.42, y - 1.25, 0.1], [x - 0.34, y - 0.9, 0.1], [x - 0.16, y - 0.72, 0.1], [x, y - 0.68, 0.1], [x + 0.16, y - 0.72, 0.1], [x + 0.34, y - 0.9, 0.1], [x + 0.42, y - 1.25, 0.1]], 0.07, 9);
  m.tube([[x, y - 0.68, 0.1], [x, y + 0.05, 0.1]], 0.075, 9);
  for (const [dx, dz] of [[-0.75, -0.1], [0.7, -0.15], [0.05, 0.9]]) m.tube([[x, f - 0.9, 0.1], [x + dx * 0.7, f - 0.3, 0.1 + dz * 0.7], [x + dx, f - 0.02, 0.1 + dz]], 0.06, 7);
}

export function meltingHall(cols: number, rows: number, seed = 3, later = false): Place {
  const m = new Mesh(), g = new Tubes(), r = rng(seed), lamps: Place['lamps'] = [];
  const F = BENCH.floor.y, cx = cols / 2 - 2, hall = cone(cx, F + 1, cols / 2 + 6, 8.2);
  const W = BENCH.window, win = { x: hall.at(W.x, W.y), sill: W.y + W.h / 2, top: W.y - W.h / 2 + 0.95, half: W.w / 2, rise: 0.95 };
  const door = BENCH.door, dx = hall.at(door.x, 8);

  // ---- the cone, built flat and then bent
  const cut = m.n, cutg = g.n;
  const slot = { x: hall.at(41, 4), sill: 4.7, top: 4.0, half: 1.7, rise: 0.25 };
  m.mat('limewash', 0x76827f); wall(m, cx - (cols / 2 + 6) * 1.35, -8, cx + (cols / 2 + 6) * 1.35, F + 3, 0, [win, { x: dx, sill: F + 0.02, top: 4.6, half: 2.7, rise: 0.9 }, slot], 1.5, 2);
  dress(m, g, win, 0, 'slats', r); dress(m, g, slot, 0, 'louvre', r, false);
  // straps that hold the cone together, one of them mended
  m.mat('iron', 0x3e464e);
  for (const y of [2.1, -3]) for (let x = cx - 40; x < cx + 40; x += 1.6) if (Math.abs(x - win.x) > 3.4 || y < 2) m.box(x, y - 0.13, -0.12, x + 1.6, y + 0.13, 0.05, 0, 0.02);
  for (let x = cx - 38; x < cx + 38; x += 6.4) m.box(x - 0.3, 1.88, -0.26, x + 0.3, 2.32, -0.1, 0, 0.04);
  // the big door: planks, two strap hinges that taper, a sill worn hollow
  for (let i = 0; i < 9; i++) { const w = 5.4 / 9; m.mat('wood', [0x5c4a3c, 0x66503c, 0x54443a][i % 3]).box(dx - 2.7 + i * w + 0.02, 3.6, 0.62 + (i % 2) * 0.03, dx - 2.7 + (i + 1) * w - 0.02, F - 0.22 - (i === 5 ? 0.12 : 0), 0.9, 0, 0.05); }
  m.mat('iron', 0x434b52);
  for (const y of [5.6, 10.6]) m.slab([[dx - 2.7, y - 0.2], [dx + 0.6, y - 0.09], [dx + 0.95, y], [dx + 0.6, y + 0.09], [dx - 2.7, y + 0.2]], 0.5, 0.62);
  m.tube([[dx + 1.9, 8.2, 0.6], [dx + 1.9, 8.25, 0.3], [dx + 1.95, 8.9, 0.24], [dx + 1.9, 9.1, 0.55]], 0.08, 8);
  m.mat('brick', 0x8c5a46); for (let i = 0; i < 11; i++) { const a = Math.PI - (Math.PI * (i + 0.05)) / 11, b = Math.PI - (Math.PI * (i + 0.95)) / 11; m.band(arc(dx, 4.6, 3.3, 1.5, a, b, 2), arc(dx, 4.6, 2.7, 0.9, a, b, 2), -0.1 - (i % 3) * 0.03, 0.4); }
  // thirty-one hooks in two rows; thirty are empty
  const h0 = hall.at(23.9, 4), h1 = hall.at(31.4, 4), up = hooks(m, h0, h1, 3.35, -0.06, 16); hooks(m, h0 + 0.3, h1 - 0.35, 4.75, -0.06, 15);
  coat(m, up[14], 3.3, -0.5, 5.4, 0xa07c34, 2);
  tally(m, hall.at(25.0, 7), 6.5, -0.05, 3.1, 2.5, [14, 9, 17, 11], r, -0.025);
  // shelves on the far side of the window, for what is finished
  shelf(m, g, hall.at(14.6, 5), 4.9, -0.7, 2.5, ['jar', 'flask'], [TINTS.honey, TINTS.smoke], 1.15, r, 0.3);
  bend(m, cut, hall.on); bendGlass(g, cutg, hall.on);
  m.mat('soot', 0x08090c).quad([-40, -30, 13], [cols + 40, -30, 13], [cols + 40, -7, 13], [-40, -7, 13], [0, 0, -1]);
  // the floor goes on behind her
  m.mat('stone', 0x6a5a50).quad([-20, F + 0.02, 2.5], [33, F + 0.02, 2.5], [33, F + 0.02, 14], [-20, F + 0.02, 14], [0, -1, 0]);
  m.quad([33, F + 0.02, 4.2], [37, F + 0.02, 4.2], [37, F + 0.02, 14], [33, F + 0.02, 14], [0, -1, 0]).quad([37, F + 0.02, 2.5], [cols + 20, F + 0.02, 2.5], [cols + 20, F + 0.02, 14], [37, F + 0.02, 14], [0, -1, 0]);

  // ---- the furnace
  const fx = later ? 3.4 : 0.2;
  furnace(m, lamps, fx, F, 8.6, 6.7, 8.8, [{ turn: 44, y: BENCH.mouth.y, w: 1.55, h: 1.6, power: 1, lamp: 17 }, { turn: 88, y: F - 6.7, w: 0.42, h: 0.42, power: 0.7 }, { turn: 70, y: F - 1.6, w: 0.5, h: 0.4, power: 0.75 }]);
  const mx = fx + Math.cos(0.77) * 6.7, mz = 8.6 - Math.sin(0.77) * 6.7;
  const fire = flames([[mx - 0.5, 10.1, mz - 0.4, 1.2], [mx + 0.1, 10.2, mz - 0.1, 1.5], [mx + 0.5, 10.15, mz + 0.3, 1.1], [mx - 0.1, 10.2, mz - 0.6, 0.9]]);
  // slag run down from the mouth over the years, and gone hard
  for (let i = 0; i < 16; i++) { const a = r() * 2 - 1, l = 0.6 + r() * 1.9; const p = [mx + 0.62 + a * 0.95, 10.62, mz - 0.92 - a * 0.92] as const; g.tube([[p[0], p[1] - 0.1, p[2]], [p[0] + 0.05, p[1] + l * 0.5, p[2] - 0.02], [p[0] + 0.08, p[1] + l * 0.94, p[2] - 0.05], [p[0] + 0.08, p[1] + l, p[2] - 0.05]], (t) => (t >= 1 ? 0 : 0.10 - 0.05 * t + (t > 0.6 ? 0.05 : 0)), { tint: r() > 0.5 ? TINTS.amber : 0x6a8a50, heat: 0.18 * (1 - l / 3) }); }

  // ---- Irène's place
  bench(m, 9.7, F, 1.35, r); rest(m);
  mug(m, 10.75, F - 2.36, 1.75, 0xc8c2b0, 0.66);
  marver(m, 17.0, F, 3.1, 4.2);
  tool(m, 'paddle', 16.1, F - 3.02, 3.9, 2.6, 1.45, 0.7); cap(m, 18.0, F - 3.0, 3.7, 0x51545a, 0.06, 0.95);
  bucket(m, 14.4, F, 2.2, 1.5, 0x59616a); tool(m, 'ladle', 14.7, F - 3.2, 2.5, 3.0, 0.14, 0.4);
  stool(m, 12.9, F, 4.4, 2.3); boots(m, 5.9, F, 2.2, 1.7);
  pipeRack(m, 20.6, F, 5.2, 9, 7.4, r);
  if (later) {
    // still there: black, with a crumb at the end that is just her size
    const { pipeFrom: a, pipeEnd: b } = BENCH;
    m.mat('iron', 0x4a4e52).tube([[a.x, a.y, 0.1], [a.x + 0.2, a.y + 0.01, 0.1], [b.x - 0.3, b.y - 0.02, 0.1], [b.x, b.y, 0.1]], (t) => 0.07 + 0.045 * (t > 0.9 ? 1 : 0), 10);
    g.tube([[b.x - 0.05, b.y, 0.1], [b.x + 0.16, b.y + 0.02, 0.1], [b.x + 0.3, b.y + 0.12, 0.1], [b.x + 0.36, b.y + 0.3, 0.1]], (t) => 0.13 * (1 - t) + 0.02 * (1 - t), { tint: TINTS.clear, frost: 0.2 });
  }

  // ---- the cold side: what was swept there
  const heap = [TINTS.bottle, TINTS.sea, TINTS.amber, TINTS.green, TINTS.blue, TINTS.red];
  cullet(m, g, 24.2, F, 3.4, 5.6, 1.9, heap, r, 1.3);
  broom(m, 22.0, F, 3.0, 6.6, 0.16);
  tarp(m, 41.6, 9 + 0.02, 1.5, 3.6, 1.3, 0x4c5048, 2);
  coil(m, 38.8, 11, 1.8, 0.62, 3, true);
  tool(m, 'hook', 40.6, 5.2, 2.4, 5.9, -0.12, 0.8);
  canes(g, 28.0, F - 3, 2.2, 7, 3.1, [TINTS.amber, TINTS.blue, TINTS.green, TINTS.red], 0.1, r);
  // iron moulds piled on the bricks
  m.mat('iron', 0x4c545a).lathe(26.9, 12 - 2, 1.7, [[0.4, -1.1], [0.62, -1.1], [0.55, -0.1], [0.66, -0.08], [0.66, 0], [0.1, 0]], 18);

  // ---- overhead
  m.mat('wood', 0x4a3a30).box(-4, 1.5, 5.0, cols + 6, 2.15, 5.7, -0.012, 0.06);
  const o = m.n; m.mat('iron', 0x434b53).lathe(0, 0, 0, [[0.12, -0.2], [0.62, -0.18], [0.5, -0.05], [0.5, 0.05], [0.62, 0.18], [0.12, 0.2]], 22); set(m, o, 17.6, 2.6, 4.7, 0, 0); for (let i = o; i < m.n; i++) { const q = i * 5, y = m.f[q + 1] - 2.6, z = m.f[q + 2] - 4.7; m.f[q + 1] = 2.6 + z; m.f[q + 2] = 4.7 + y; }
  rope(m, [17.0, 2.6, 4.7], [23.2, 3.0, 5.0], 3.0, 0.07); chain(m, [18.2, 2.6, 4.7], [18.25, 5.4, 4.7], 0); bigHook(m, 18.25, 5.3, 4.7, 1.0);
  m.mat('copper', 0x9a6440); pipe(m, [[8.6, -2, 6.6], [8.6, 3.0, 6.6], [9.1, 3.5, 6.6], [13.0, 3.5, 7.0], [13.4, 3.0, 7.0], [13.4, -2, 7.0]], 0.22);
  drips(g, 25.5, 32.5, 1.0, 1.3, 3.2, [TINTS.amber, TINTS.bottle, TINTS.bottle, 0x7a4a24], r, 1.15);
  drips(g, 9.4, 12.6, 1.9, 1.5, 1.7, [TINTS.amber, 0x7a4a24], r, 0.9);
  drips(g, 38, 44.6, 2.6, 1.6, 1.5, [TINTS.sea, TINTS.bottle], r, 0.8);
  // near the eye: a rope end and its hook, dark
  m.mat('soot', 0x030304); rope(m, [27.4, -4, -5], [27.0, 2.4, -5], 0, 0.13, 0x070606); bigHook(m, 27.0, 2.2, -5, 1.5);
  sheet(m, 14, 8, (u, v): V3 => [3 + u * 8, -3 + v * (3.6 + Math.sin(u * 3.1) * 2.3) , -5.4 + 0.3 * Math.sin(u * 17)]);

  // ---- outside
  const eye = 8.6, sea = horizon(W.y + W.h * 0.30, 9.6, eye), storm = { rain: 0.9, wind: 0.7 }, wz = hall.on(win.x, W.y, 0)[2], bent = { ...win, x: W.x };
  sky(m, cx, sea);
  let lantern: V3 | null = null;
  if (later) lantern = lighthouse(m, beyond(W.x + 0.5, wz, 19, 36), sea + 0.3, 36, 4.6, 0.25);
  const rain = rainIn(bent, wz, seed + 5);

  // ---- light: warm from the left, the storm in the middle, a cold draught of it where one goes out
  lamps.push({ x: W.x + 0.3, y: W.y + 0.2, z: wz - 1.2, colour: [0.40, 0.62, 1.0], power: later ? 6.5 : 5.5, reach: 15, haze: 0 });
  lamps.push({ x: 29.5, y: 4.5, z: 3.4, colour: [0.34, 0.54, 0.95], power: 2.6, reach: 13, haze: 0.5 });
  lamps.push({ x: cols + 1.2, y: later ? 10 : 5.4, z: 0.3, colour: later ? [1.0, 0.30, 0.16] : [0.42, 0.66, 1.0], power: later ? 5 : 9, reach: 17, haze: 1.5 });
  lamps.push({ x: door.x, y: F - 0.7, z: 7.4, colour: [0.4, 0.6, 1.0], power: 2.2, reach: 6, haze: 0 });
  return {
    mesh: m, glass: g, lamps, sky: [0.026, 0.036, 0.060], ground: [0.050, 0.026, 0.016], mist: [0.014, 0.020, 0.034], sea, storm, fire: later ? 0.42 : 0.62,
    live(time, f) {
      rain(time, f, storm.rain, storm.wind); fire(time, f, this.fire ?? 0.6);
      // the crack of light under the door, and the wind that makes it tremble
      const q = 0.5 + 0.2 * Math.sin(time * 5.3) * Math.sin(time * 2.1) * storm.wind;
      f.glow.line(1, door.x - 3.2, F - 0.12, 8.6, door.x + 3.0, F - 0.12, 8.6, 0.10, 0.12, 0.22 * q, 0.34 * q, 0.5 * q);
      if (lantern) f.glow.disc(lantern[0], lantern[1], lantern[2], 0.7, 1.6, 0.8, 0.25, 1.4);
      if (!later) for (let i = 0; i < 5; i++) { const t = (time * 0.16 + i * 0.2) % 1, a = 0.035 * Math.sin(Math.PI * t); f.glow.disc(10.75 + Math.sin(time * 0.6 + i * 1.9 + t * 3) * 0.16 * t, F - 3.0 - t * 1.5, 1.6, 0.16 + t * 0.34, a, a * 0.85, a * 0.7); }
    },
  };
}
