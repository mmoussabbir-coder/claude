// The braziers, the hanging lamps, the drops of colour, the workers' bottles: what she touches.
import type { Thing } from '../core/types.ts';
import { Cell } from '../core/types.ts';
import type { Frame } from '../render/index.ts';
import { Model, type FxPage } from '../render/fx/index.ts';
import type { World } from '../sim/index.ts';
import { B, bake, ball, clamp, drift, G, hash, link, lump, mix, plate, R, ring, smooth, spin, Spring, stand, Strand, stud } from './forge.ts';
import type { P2, V3 } from '../render/mesh.ts';

const S = new Strand();
const lampOf = { x: 0, y: 0, z: 0, colour: [1, 1, 1] as [number, number, number], power: 1, reach: 8, haze: 1, flicker: 0 };
/** Same object each time: the renderer copies it at once. */
export function light(f: Frame, x: number, y: number, z: number, r: number, g: number, b: number, power: number, reach: number, haze = 1, flicker = 0): void {
  if (power < 0.02) return;
  lampOf.x = x; lampOf.y = y; lampOf.z = z; lampOf.colour[0] = r; lampOf.colour[1] = g; lampOf.colour[2] = b; lampOf.power = power; lampOf.reach = reach; lampOf.haze = haze; lampOf.flicker = flicker; f.lamp(lampOf);
}

/** Embers that climb from a fire: each is born, wanders, reddens, dies. Nothing is remembered: its place follows from the time. */
export function embers(f: Frame, x: number, y: number, z: number, w: number, h: number, n: number, time: number, seed: number, power: number): void {
  for (let i = 0; i < n; i++) {
    const s = seed * 7.7 + i * 3.13, rate = 0.28 + 0.3 * hash(s), t = time * rate + hash(s + 1) * 7, id = Math.floor(t), u = t - id, q = s + id * 5.17;
    if (hash(q) > 0.72 * power + 0.1) continue;
    const at = (k: number) => x + (hash(q + 2) - 0.5) * 1.5 * w + drift(k * 5 + q, q) * h * 0.16 * k + (hash(q + 3) - 0.5) * h * 0.5 * k;
    const up = (k: number) => y - h * (0.15 + (0.7 + 0.9 * hash(q + 4)) * k * (1.25 - 0.25 * k)), k0 = Math.max(0, u - 0.022);
    const hot = Math.pow(1 - u, 1.3) * (0.7 + 0.3 * Math.sin(time * 23 + q * 9)) * 9;
    const r = 0.016 + 0.014 * hash(q + 6);
    const ax = at(k0), ay = up(k0), bx = at(u), by = up(u), l = Math.hypot(bx - ax, by - ay) || 1, e = 0.05 / l;
    f.glow.line(1, ax - (bx - ax) * e, ay - (by - ay) * e, z, bx + (bx - ax) * e, by + (by - ay) * e, z, r, r * 0.8, hot, hot * mix(0.36, 0.10, u), hot * 0.04);
    f.glow.disc(bx, by, z, r * 4, hot * 0.10, hot * 0.025, 0);
  }
}

// ---------------------------------------------------------------- brazier
// An old melting pot of fireclay, cracked, stapled, hooped with iron, set on three feet: here nothing is thrown away.

const POT: P2[] = [[0.40, -0.10], [0.42, -0.30], [0.45, -0.315], [0.50, -0.30], [0.515, -0.25], [0.485, -0.19], [0.475, -0.02], [0.44, 0.16], [0.37, 0.31], [0.22, 0.345]];
const pot = new Model((m) => {
  m.mat('plaster', 0x8a6650).lathe(0, 0, 0, POT, 26);
  m.mat('iron', 0x555b62);
  for (const [y, r] of [[-0.12, 0.497], [0.17, 0.452]] as const) {
    m.lathe(0, 0, 0, [[r - 0.03, y - 0.05], [r + 0.012, y - 0.045], [r + 0.012, y + 0.045], [r - 0.03, y + 0.05]], 26);
    // where the hoop is drawn tight
    m.box(-0.16, y - 0.065, -r - 0.05, -0.10, y + 0.065, -r + 0.05); m.box(-0.075, y - 0.065, -r - 0.05, -0.015, y + 0.065, -r + 0.05); m.tube([[-0.19, y, -r - 0.02], [0.02, y, -r - 0.02]], 0.018, 6);
  }
  // three feet, bent by the smith, turned outward
  for (const [a, k] of [[2.55, 1], [0.6, 1], [-1.57, 0.8]] as const) {
    const c = Math.cos(a) * k, s = Math.sin(a) * k * -1;
    const foot = (d: number, y: number): V3 => [c * d, y, s * d];
    m.tube([foot(0.34, 0.20), foot(0.42, 0.29), foot(0.44, 0.38), foot(0.50, 0.47), foot(0.58, 0.485)], (t) => 0.05 - 0.015 * t, 8);
    stud(m, c * 0.43, 0.245, s * 0.43 - 0.03, 0.035, 0.03);
  }
  // the staple that holds the crack
  m.mat('copper', 0xa8703e); for (const [x, y] of [[0.20, 0.035], [0.27, -0.045]] as const) { const z = -Math.sqrt(0.47 * 0.47 - x * x) - 0.012; m.tube([[x - 0.055, y - 0.02, z + 0.03], [x - 0.05, y - 0.02, z - 0.012], [x + 0.05, y + 0.02, z + 0.0], [x + 0.055, y + 0.02, z + 0.04]], 0.013, 5); }
});
/** What shines through: the crack, and the draught holes low in the pot. */
const potFire = new Model((m) => {
  m.mat('glow', 0xff7a20, 0.62);
  const at = (x: number, y: number, r: number): V3 => [x, y, -Math.sqrt(Math.max(0.01, r * r - x * x)) - 0.004];
  const crack = [[0.145, 0.10], [0.19, 0.055], [0.205, 0.02], [0.25, -0.01], [0.262, -0.05], [0.30, -0.075]] as const;
  for (let i = 0; i + 1 < crack.length; i++) { const [ax, ay] = crack[i], [bx, by] = crack[i + 1], w = 0.006 + 0.004 * Math.sin(i * 2.1); const a = at(ax, ay, 0.475), b = at(bx, by, 0.48); m.quad([a[0] - w, a[1] - w, a[2]], [b[0] - w, b[1] - w, b[2]], [b[0] + w, b[1] + w, b[2]], [a[0] + w, a[1] + w, a[2]], [0, 0, -1]); }
  for (const x of [-0.26, -0.09, 0.09, 0.26]) {
    const top = 0.235, r = 0.415; const hole: V3[] = [at(x - 0.045, top + 0.055, r - 0.03), at(x - 0.04, top + 0.01, r), at(x, top - 0.02, r + 0.005), at(x + 0.04, top + 0.01, r), at(x + 0.045, top + 0.055, r - 0.03)];
    m.mat('glow', 0xff5a14, 0.5).quad(hole[0], hole[1], hole[2], hole[3], [0, 0, -1]); m.quad(hole[0], hole[3], hole[4], hole[4], [0, 0, -1]);
    m.mat('glow', 0xffb050, 0.72).quad(at(x - 0.022, top + 0.05, r - 0.022), at(x - 0.02, top + 0.018, r + 0.004), at(x + 0.02, top + 0.018, r + 0.004), at(x + 0.022, top + 0.05, r - 0.022), [0, 0, -1]);
  }
});
/** The same holes when it is out: only dark. */
const potHoles = new Model((m) => { m.mat('soot', 0x120c0a); for (const x of [-0.26, -0.09, 0.09, 0.26]) { const z = -Math.sqrt(0.415 * 0.415 - x * x); plate(m, [[x - 0.05, 0.225], [x, 0.205], [x + 0.05, 0.225], [x + 0.052, 0.295], [x - 0.052, 0.295]], z - 0.003, z + 0.02, 0.004); } });
const coals = new Model((m) => {
  m.mat('coal', 0x2a1c18).lathe(0, 0, 0, [[0.02, -0.40], [0.16, -0.39], [0.30, -0.34], [0.41, -0.26]], 18);
  for (let i = 0; i < 17; i++) { const a = i * 2.4, d = 0.09 + 0.30 * Math.sqrt(i / 17), x = Math.cos(a) * d, z = Math.sin(a) * d; m.mat('coal', 0x241814); lump(m, x, -0.345 + d * d * 0.75 - hash(i) * 0.05, z, 0.062 + hash(i + 40) * 0.045, i); }
  // the hottest ones, laid bare
  for (let i = 0; i < 7; i++) { const a = i * 2.1 + 0.5, d = 0.08 + 0.2 * hash(i + 9); m.mat('glow', i % 2 ? 0xff8a30 : 0xff5614, 0.5); lump(m, Math.cos(a) * d, -0.355 + d * d * 0.7, Math.sin(a) * d * 0.9 - 0.05, 0.045 + 0.02 * hash(i), i + 60, 0.55); }
});
const coldCoals = new Model((m) => {
  m.mat('soot', 0x2c2625).lathe(0, 0, 0, [[0.02, -0.36], [0.2, -0.35], [0.41, -0.26]], 14);
  for (let i = 0; i < 16; i++) { const a = i * 2.4, d = 0.07 + 0.31 * Math.sqrt(i / 16); m.mat(i % 4 ? 'soot' : 'plaster', i % 4 ? 0x3a3230 : 0x8d8680); lump(m, Math.cos(a) * d, -0.325 + d * d * 0.6, Math.sin(a) * d, 0.06 + hash(i + 40) * 0.04, i); }
});

/** `kick`: she has just been reborn there, 1 to 0. */
export function brazier(f: Frame, fx: FxPage, t: Thing, time: number, kick: number): void {
  const x = t.x, y = t.y, z = 0.42, s = Math.floor(x * 7 + y * 3), age = t.since;
  // it catches from the middle, flares, then burns as it always will
  const fire = t.on ? smooth(0, 0.16, age) * (1 + 0.55 * Math.exp(-Math.pow((age - 0.3) * 4, 2))) : 0;
  const all = fire * (1 + kick * 0.55);
  fx.part(pot, x, y, z).heat(0, -0.32, 0.30, t.on ? 0.42 * smooth(0, 5, age) + 0.15 * kick : 0);
  fx.part(potHoles, x, y, z);
  if (t.on) { fx.part(coals, x, y, z).lit(0.25 + 0.75 * smooth(0, 1.2, age) + kick); fx.part(potFire, x, y, z).lit((0.5 + 0.18 * drift(time * 3.1, s)) * smooth(0.1, 1.4, age) * (1 + kick)); }
  else { fx.part(coldCoals, x, y, z); fx.part(potFire, x, y, z).lit(0.018 + 0.012 * drift(time * 0.9, s)); }
  fx.shadeBox(x - 0.30, y + 0.02, x + 0.30, y + 0.34, 0.85);
  if (all > 0.01) {
    const wind = 0.10 * drift(time * 0.45, s);
    fx.flame(x, y - 0.29, z, 0.37, 1.12 * (0.55 + 0.45 * all), Math.min(1.25, all), s, wind, 8);
    fx.haze(x + wind, y - 1.75, z, 0.6, 1.25, 0.42 * Math.min(1, all), s * 0.37);
    f.glow.disc(x, y - 0.55, z + 0.05, 1.5, 0.34 * all, 0.12 * all, 0.022 * all);
    embers(f, x, y - 0.35, z - 0.1, 0.3, 2.3, 7, time, s, Math.min(1, all));
    for (let i = 0; i < 3; i++) { const u = (time * 0.17 + i / 3 + hash(s) * 3) % 1; fx.puff(x + wind * 2 + drift(u * 4 + i, s) * 0.3 * u, y - 1.35 - u * 2.6, z + 0.4, 0.28 + u * 0.75, 0.05 * smooth(0, 0.25, u) * (1 - u), 0.05, s + i, u * 1.5 + i, 0.9); }
    light(f, x, y - 0.72, -0.55, 1, 0.43, 0.12, 4.6 * all, 11.5, 0.9, 1);
  } else fx.puff(x + 0.05 * drift(time * 0.7, s), y - 0.7, z, 0.24, 0.025, 0.3, s, time * 0.1, 0.5);
}

// ---------------------------------------------------------------- hanging lamp

const L = 0.2;
const links: Model[] = [new Model((m) => { m.mat('iron', 0x626970); link(m, 0, L + 0.075, 0.062, 0.02, false); }), new Model((m) => { m.mat('iron', 0x5a6168); link(m, 0, L + 0.075, 0.062, 0.02, true); })];
const hook = new Model((m) => {
  m.mat('iron', 0x4e545b); plate(m, [[-0.24, -0.02], [0.24, -0.02], [0.2, 0.07], [-0.2, 0.07]], -0.24, 0.24, 0.02); stud(m, -0.14, 0.03, -0.24, 0.028); stud(m, 0.14, 0.03, -0.24, 0.028);
  m.tube([[0, 0.02, 0], [0, 0.10, 0], [0.055, 0.15, 0], [0.05, 0.22, 0], [0, 0.245, 0], [-0.05, 0.22, 0], [-0.05, 0.18, 0]], 0.024, 7);
});
const lantern = new Model((m) => {
  m.mat('iron', 0x565d64);
  // hat: a chimney with a skirt, the mark of the hammer on it
  m.lathe(0, 0, 0, [[0.03, -0.66], [0.075, -0.65], [0.085, -0.56], [0.075, -0.54], [0.15, -0.51], [0.26, -0.42], [0.31, -0.385], [0.315, -0.36], [0.27, -0.36], [0.26, -0.33], [0.2, -0.33]], 20);
  m.tube(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return [Math.cos(a) * 0.075, -0.735 + Math.sin(a) * 0.075, 0] as V3; }), 0.021, 6);
  // the dish below, with the oil in it
  m.lathe(0, 0, 0, [[0.18, 0.33], [0.27, 0.345], [0.275, 0.38], [0.2, 0.43], [0.10, 0.455], [0.05, 0.46], [0.06, 0.50], [0.03, 0.54], [0.005, 0.545]], 20);
  // two bent straps hold the dish to the hat, at the sides where they don't hide the flame
  for (const s of [-1, 1]) m.tube([[0.27 * s, -0.37, 0.05], [0.42 * s, -0.24, 0.06], [0.475 * s, 0, 0.06], [0.42 * s, 0.22, 0.06], [0.25 * s, 0.37, 0.05]], 0.021, 6);
  m.mat('copper', 0xb07a45).lathe(0, 0, 0, [[0.03, 0.10], [0.05, 0.12], [0.05, 0.19], [0.12, 0.23], [0.13, 0.34]], 14);
});
const GLOBE = bake([[0, 0.24], [0.05, 0.27], [0.25, 0.385], [0.5, 0.43], [0.75, 0.385], [0.94, 0.27], [1, 0.235]], 22);

export interface LampMind { bend: Spring; flame: Spring; was: number; first: boolean }
export function lamp(f: Frame, fx: FxPage, t: Thing, time: number, dt: number, mind: LampMind, alpha: number, held: boolean): void {
  const topX = t.data.topX as number, topY = t.data.topY as number;
  const x = mix(t.px, t.x, alpha), y = mix(t.py, t.y, alpha), dx = x - topX, dy = y - topY, len = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
  if (mind.first) { mind.was = a; mind.first = false; }
  const w = dt > 0 ? clamp((a - mind.was) / dt, -9, 9) : 0; mind.was = a;
  const bow = mind.bend.to(-w * 0.055, dt), lean = mind.flame.to(clamp(-w * 0.30, -0.9, 0.9), dt), tilt = -a + bow * 0.9;
  // chain: a little behind the lamp in the middle, tight when she hangs from it
  const end = len - 0.80, n = Math.max(1, Math.round((end - 0.16) / L)), step = (end - 0.16) / n, ux = dx / len, uy = dy / len;
  fx.part(hook, topX, topY, 0);
  let px = topX + ux * 0.2, py = topY + uy * 0.2;
  for (let i = 0; i < n; i++) {
    const k = (i + 1) / n, d = 0.2 + step * (i + 1), side = Math.sin(Math.PI * Math.min(1, k)) * bow * len * (held ? 0.10 : 0.22), qx = topX + ux * d + uy * side, qy = topY + uy * d - ux * side;
    fx.part(links[i % 2], (px + qx) / 2, (py + qy) / 2, 0, -Math.atan2(qx - px, qy - py), 1, Math.hypot(qx - px, qy - py) / L); px = qx; py = qy;
  }
  fx.part(lantern, x, y, 0, tilt).heat(0, -0.5, 0.16, 0.30);
  const c = Math.cos(tilt), s = Math.sin(tilt), seed = Math.floor(topX * 3 + topY);
  // the flame stays upright and follows late
  fx.flame(x - s * 0.12, y + c * 0.12, 0, 0.085, 0.40, 0.85, seed + 0.5, lean + 0.05 * drift(time * 0.8, seed), 3);
  f.glow.disc(x, y - 0.02, 0.1, 1.05, 0.30, 0.13, 0.035);
  stand(S, f.glass, GLOBE, x - s * 0.36, y + c * 0.36, 0, 0.71, 1, { tint: 0xf4c98c, wall: 0.07, ribs: 14 }, tilt);
  fx.shade(x + s * 0.44, y - c * 0.44, x + s * 0.6, y - c * 0.6, 0.12, 0.9); fx.shade(x - s * 0.42, y + c * 0.42, x - s * 0.5, y + c * 0.5, 0.12, 0.9);
  light(f, x, y, 0, 1, 0.62, 0.27, 3.4, 10.5, 1, 0.45);
}

// ---------------------------------------------------------------- a drop of colour
// It ran from somewhere above, and set before it could fall. She takes it off its thread.

const DROP = bake([[0, 0.02], [0.03, 0.1], [0.12, 0.185], [0.26, 0.225], [0.42, 0.19], [0.6, 0.105], [0.78, 0.045], [1, 0.02]], 26);
export function gather(f: Frame, fx: FxPage, t: Thing, time: number, w: World): void {
  const col = t.data.color as number, s = Math.floor(t.x * 5 + t.y), r = R(col), g = G(col), b = B(col);
  // up to the ceiling if it is near, otherwise it ends in the dark
  let top = Math.floor(t.y); const c = Math.floor(t.x); while (top > 0 && t.y - top < 5 && w.cells[(top - 1) * w.cols + c] === Cell.Air) top--;
  const up = t.y - top, near = up < 4.9, long = Math.min(up, 2.6), y0 = t.y - long;
  const swing = 0.045 * drift(time * 0.62, s);
  if (t.on) {
    // what is left of the thread springs up, curls, and stays
    const k = smooth(0, 0.35, t.since), curl = Math.exp(-t.since * 3) * Math.sin(t.since * 22) * 0.12, l = mix(long - 0.3, 0.55, k);
    S.clear(); for (let i = 0; i <= 9; i++) { const u = i / 9; S.add(t.x + curl * u * u + 0.07 * k * Math.sin(u * 5) * u, y0 + l * u, 0, mix(near ? 0.035 : 0.004, 0.012, u) * (i === 9 ? 1.7 : 1)); }
    S.draw(f.glass, { tint: col }); return;
  }
  const at = (u: number) => t.x + Math.sin(swing) * long * (u - 1) * -1 * 0 + swing * long * u * u;
  S.clear(); for (let i = 0; i <= 8; i++) { const u = (i / 8) * ((long - 0.36) / long); S.add(at(u), y0 + long * u, 0, near ? 0.013 + 0.05 * Math.exp(-u * 9) : 0.013 * smooth(0, 0.5, u)); }
  S.draw(f.glass, { tint: col });
  const x = at(1), y = t.y + 0.27, tilt = -swing * 1.4;
  stand(S, f.glass, DROP, x, y, 0, 0.70, 1, { tint: col }, tilt);
  // the bubble in it, and the light that has always been in it
  ball(S, f.glass, x + 0.045, y - 0.24, -0.05, 0.052, { tint: 0xffffff, wall: 0.12 });
  const pulse = 1 + 0.12 * drift(time * 1.1, s);
  f.glow.disc(x, y - 0.18, 0.12, 0.62, r * 0.55 * pulse, g * 0.55 * pulse, b * 0.55 * pulse, 0.25);
  light(f, x + 0.02, y - 0.2, 0, 0.12 + r, 0.12 + g, 0.12 + b, 1.7 * pulse, 6.5, 0.7);
}

// ---------------------------------------------------------------- a worker's breath

const BOTTLE = bake([[0, 0.03], [0.015, 0.19], [0.05, 0.235], [0.3, 0.245], [0.5, 0.235], [0.62, 0.17], [0.7, 0.08], [0.76, 0.065], [0.93, 0.062], [0.945, 0.092], [0.985, 0.09], [1, 0.062]], 30);
const cork = new Model((m) => { m.mat('wood', 0xb08a5c).lathe(0, 0, 0, [[0.002, -0.115], [0.055, -0.11], [0.062, -0.09], [0.054, 0.02], [0.05, 0.06], [0.002, 0.062]], 12); });
const string = new Model((m) => { m.mat('leather', 0x9a8058); for (const y of [0, 0.022, 0.041]) m.lathe(0, y, 0, [[0.064, -0.012], [0.079, 0], [0.064, 0.012]], 12); m.tube([[0.05, 0.02, -0.06], [0.12, 0.07, -0.09], [0.15, 0.13, -0.10]], 0.008, 4); });
/** The label with his name: a card, punched, corners gone. The writing has run. */
const card = new Model((m) => { m.mat('limewash', 0xc8b48c); plate(m, [[-0.05, 0], [0.05, 0], [0.095, 0.05], [0.09, 0.25], [-0.09, 0.262], [-0.095, 0.05]], -0.008, 0.008, 0.004); m.mat('soot', 0x30241c); for (const [y, a, b] of [[0.105, -0.06, 0.055], [0.15, -0.062, 0.03], [0.195, -0.06, 0.05]] as const) m.quad([a, y, -0.012], [b, y + 0.006, -0.012], [b, y + 0.018, -0.012], [a, y + 0.014, -0.012], [0, 0, -1]); });
const TINTS = [0x5e9a62, 0x8a9a3c, 0xb8752e, 0x4c8a86];

export function breath(f: Frame, fx: FxPage, t: Thing, time: number, close: number): void {
  const s = Math.floor(t.x * 5 + t.y * 3), tint = TINTS[Math.floor(hash(s) * 4)], foot = t.y + 0.5, h = 0.98;
  const hum = t.on ? 0 : close * (0.006 + 0.012 * close), x = t.x + Math.sin(time * 71) * hum, tilt = 0.03 * (hash(s + 2) - 0.5) + (t.on ? Math.exp(-t.since * 5) * Math.sin(t.since * 26) * 0.09 : Math.sin(time * 53) * hum * 0.7);
  const live = t.on ? Math.exp(-t.since * 1.6) : 1, top = foot - h;
  const c = 1, k = Math.sin(tilt);
  stand(S, f.glass, BOTTLE, x, foot, 0, h, 1, { tint, wall: 0.10 }, tilt);
  // the breath: two slow curls of mist that go round each other, and what light he left in it
  for (let i = 0; i < 2; i++) {
    const g = time * (0.55 + 0.25 * close) + i * Math.PI; S.clear();
    for (let j = 0; j <= 14; j++) { const u = j / 14, w = 0.12 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * live; S.add(x + Math.cos(g + u * 4.4) * w + k * u * 0.5, foot - 0.09 - u * 0.52 * (t.on ? 1 + t.since * 0.8 : 1), Math.sin(g + u * 4.4) * w, (0.012 + 0.036 * Math.sin(Math.PI * u)) * live); }
    S.draw(f.glass, { tint: 0xf4fff6, frost: 0.55 });
  }
  const beat = (0.75 + 0.25 * drift(time * 1.3, s) + close * 0.7) * live;
  f.glow.disc(x, foot - 0.32, 0.05, 0.5, 0.20 * beat, 0.26 * beat, 0.17 * beat); f.glow.disc(x, foot - 0.36, 0.05, 0.16, 0.8 * beat, 0.9 * beat, 0.6 * beat);
  light(f, x, foot - 0.36, 0, 0.72, 1, 0.66, 1.15 * beat, 5, 0.5);
  fx.part(string, x + k * 0.72, foot - 0.79 * c, 0, tilt); fx.part(card, x + k * 0.7 + 0.15, foot - 0.665, -0.10, 0.10 * drift(time * 0.9, s) - 0.12 + tilt * 3);
  if (!t.on) fx.part(cork, x + k * h, top + 0.02 - hum * 1.6 * Math.abs(Math.sin(time * 37)), 0, tilt);
  else {
    // out it goes: up, over, one bounce, and it lies beside him
    const u = t.since, d = 0.62, hit = 0.56, fall = u < hit ? top - 4.6 * u + 11.0 * u * u : foot - 0.065 - Math.max(0, Math.sin((u - hit) * 11)) * 0.14 * Math.exp(-(u - hit) * 7), e = smooth(0, hit + 0.25, u);
    fx.part(cork, x + d * e, Math.min(fall, foot - 0.062), -0.05, mix(0, Math.PI * 2.5, e));
    // and the breath leaves, in one go, unhurried
    if (u < 2.6) for (let i = 0; i < 4; i++) { const q = u - i * 0.13; if (q > 0) fx.puff(x + drift(q * 1.8 + i, s) * 0.22 * q, top - 0.12 - q * 1.25 + q * q * 0.17, 0.1, 0.14 + q * 0.34, 0.5 * smooth(0, 0.15, q) * Math.max(0, 1 - q / 2.3), 1, s + i, q + i, 0.8); }
  }
}
export { ring, spin };
