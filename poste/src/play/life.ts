// What moves in the rooms: crows, snowballs, icicles, floes, bent branches, bubbles, lamps; and the ground that changes: water, thin ice, rotten snow.
// One rule for all: what kills has something hot on it (the colour of brambles), what helps has something pale and round, or a yellow light.
import type { View } from '../chalk/index.ts';
import { soften, trace } from '../chalk/ground.ts';
import { curve, limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, PAPER, type Colour, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { BALL, FLOE, where, type Mover, type Spot } from '../sim/movers.ts';
import type { Event, Room, World } from '../sim/world.ts';

const FEATHER = ink('#1d3542'), FEATHERE = ink('#9fc2cc'), THIN = ink('#8ed2e2'), ROT = ink('#8db0c0'), ROTE = ink('#dcecf0'), SKIN = ink('#2f7ea6'), SLUSH = ink('#6f8aa8'), DIRTY = ink('#b9c6d4');
const spots: Spot[] = [], rings: { x: number; y: number; p: number; t: number }[] = [], sprung = new Map<string, number>(); let now = 0, glint: Colour = C.white;
/** Things that go on moving after the event: rings on the water, a branch that quivers. */
export function note(e: Event): void { if (e.type === 'splash') { rings.push({ x: e.x, y: e.y, p: Math.min(1, (e.power ?? 8) / 14), t: now }); if (rings.length > 5) rings.shift(); } else if (e.type === 'spring') sprung.set(e.id!, now); }
export function calm(): void { rings.length = 0; sprung.clear(); }

export function drawLife(pen: Pen, w: World, t: number, boil: number, cam: View, half: number, light: Colour = C.white): void {
  now = t; glint = light; const R = w.room, near = (x: number, m = 2) => Math.abs(x - cam.x) < half + m;
  if (R.wet || w.put.size) water(pen, w, t, cam, half);
  if (R.groups.some((g) => g.kind === 'm' || g.kind === 'i')) ground(pen, w, t, cam, half);
  for (const d of R.things) if (near(d.x)) { if (d.kind === 'spring') branch(pen, d.x, d.y, t, t - (sprung.get(d.id) ?? -9)); else if (d.kind === 'bubble') bubble(pen, d.x, d.y, t, w.flakes.get(d.id)); else if (d.kind === 'lamp') lamp(pen, d.x, d.y, w.flakes.has(d.id), t); }
  for (const m of R.movers) { if (w.flakes.has(m.id)) continue; for (const p of where(m, w.time, spots)) { if (!near(p.x)) continue; if (m.kind === 'crow') crow(pen, p, m, t, w.me.x - p.x, w.me.y - 0.6 - p.y); else if (m.kind === 'ball') ball(pen, p, m.dir, boil); else if (m.kind === 'ice') icicle(pen, p, m, t); else floe(pen, p, m, t, w.cell(Math.floor(p.x), Math.floor(p.y + 0.35)) === 'w'); } }
}

/** A thief with a temper: he sees him coming, and says so. */
function crow(pen: Pen, p: Spot, m: Mover, t: number, dx: number, dy: number): void {
  const d = p.vx >= 0 ? 1 : -1, s = m.late * 6, glide = 0.55 + 0.45 * Math.sin(t * 1.7 + s), f = 0.15 + (0.35 + 0.75 * glide) * Math.sin(t * 11 + s), close = Math.max(0, 1 - Math.hypot(dx, dy) / 6), caw = close * Math.max(0, Math.sin(t * 9)), y0 = p.y - 0.05 * f, P = (u: number, v: number): Pt => [p.x + u * d, y0 + v];
  const look = Math.max(-0.5, Math.min(0.5, Math.atan2(dy, Math.max(0.3, dx * d)))) * close, H = (u: number, v: number): Pt => P(0.44 + u * Math.cos(look) - v * Math.sin(look), -0.17 + u * Math.sin(look) + v * Math.cos(look));
  const wing = (o: number, near: boolean): void => { const q = near ? f : f * 0.85 + 0.12, E: Pt = [-0.06 + o, -0.16 - 0.52 * q], T = (i: number): Pt => [-0.30 - 0.20 * i + o, -0.14 - (1.02 - 0.16 * i) * q + 0.05 * i], N = (i: number): Pt => [-0.27 - 0.17 * i + o, -0.10 - (0.62 - 0.12 * i) * q + 0.05 * i];
    pen.shape([P(0.24 + o, -0.10), P(...E), P(...T(0)), P(...N(0)), P(...T(1)), P(...N(1)), P(...T(2)), P(...N(2)), P(...T(3)), P(-0.36 + o, 0.04)], { fill: FEATHER, much: near ? 1.2 : 0.7, rub: near ? 0.8 : 0.5, step: 0.07, edge: near ? FEATHERE : ink('#577a86'), edgeWidth: 0.045, halo: 0.05, dir: () => 1.2 * d, seed: 3 }); };
  wing(0.12, false);
  pen.shape([P(-0.42, -0.04), P(-0.98, -0.10 - 0.05 * f), P(-0.90, 0.03 - 0.05 * f), P(-0.99, 0.10 - 0.05 * f), P(-0.86, 0.14 - 0.04 * f), P(-0.42, 0.12)], { fill: FEATHER, much: 1.1, rub: 0.75, step: 0.07, edge: FEATHERE, edgeWidth: 0.04, halo: 0.05, dir: () => 0.1 });
  pen.shape(curve([P(-0.55, 0.04), P(-0.2, -0.20), P(0.22, -0.26), P(0.46, -0.18), P(0.42, 0.06), P(0.1, 0.22), P(-0.28, 0.17)], true, 5), { fill: FEATHER, much: 1.2, rub: 0.8, step: 0.07, edge: FEATHERE, edgeWidth: 0.05, halo: 0.06, light: (x, y) => 0.75 - (y - y0) * 0.9, dir: () => 0.25 * d });
  for (const k of [0, 0.12]) pen.line([P(-0.02 - k, 0.18), P(-0.18 - k, 0.31), P(-0.30 - k, 0.29)], 0.04, C.thornEdge, 0.9, k * 9); pen.lift();
  // beak, then the head over its root
  pen.shape([H(0.10, -0.11), H(0.46, -0.02 - 0.10 * caw), H(0.10, 0.02)], { fill: C.thorn, much: 1.6, rub: 0.9, step: 0.05, edge: C.thornEdge, edgeWidth: 0.04, halo: 0.04 }); pen.shape([H(0.08, 0.0), H(0.38, 0.03 + 0.13 * caw), H(0.06, 0.09)], { fill: C.thorn, much: 1.4, rub: 0.8, step: 0.05, edge: C.thornEdge, edgeWidth: 0.035 });
  pen.shape(curve([H(-0.20, 0.06), H(-0.22, -0.12), H(-0.04, -0.24), H(0.15, -0.16), H(0.18, 0.0), H(0.04, 0.12)], true, 4), { fill: FEATHER, much: 1.3, rub: 0.85, step: 0.06, edge: FEATHERE, edgeWidth: 0.045 }); for (const k of [0, 1, 2]) pen.line([H(-0.14 - 0.05 * k, -0.16 + 0.07 * k), H(-0.30 - 0.03 * k, -0.24 + 0.09 * k - 0.08 * close)], 0.04, FEATHERE, 0.9, k); pen.lift();
  pen.shape(oval(...H(0.05, -0.08), 0.062, 0.062, 0, 10), { fill: C.lamp, much: 0, rub: 1, edge: C.lampEdge, edgeWidth: 0.018 }); pen.stroke(...H(0.068, -0.075), 0, 0.006, 0.055, PAPER, 1); pen.line([H(-0.03, -0.17), H(0.14, -0.11)], 0.035, FEATHERE, 0.95, 4); pen.lift(); wing(0, true);
}
/** Not a gift of snow: a lump that has picked up everything on its way. */
function ball(pen: Pen, p: Spot, dir: number, boil: number): void {
  for (let i = 0; i < 5; i++) pen.stroke(p.x - dir * (0.75 + 0.22 * i + 0.1 * noise(i, boil)), p.y + 0.42 - 0.17 * i * Math.abs(noise(i * 3, boil)), dir * -0.25, 0.12 - 0.012 * i, 0.06, DIRTY, 0.8 - 0.12 * i, i); pen.lift();
  const o = oval(p.x, p.y, BALL + 0.05, BALL + 0.05, p.k, 18).map(([x, y], i): Pt => [x + 0.06 * noise(i * 2, 3), y + 0.06 * noise(i * 2, 7)]), at = (a: number, r: number): Pt => [p.x + Math.cos(p.k + a) * r, p.y + Math.sin(p.k + a) * r];
  for (const [a, l] of [[0.4, 0.86], [2.5, 0.80], [4.4, 0.88]]) { pen.line([at(a, 0.3), at(a + 0.05, 0.62), at(a + 0.12, l)], 0.075, C.thorn, 0.95, a); pen.line([at(a + 0.05, 0.62), at(a + 0.34, l - 0.06)], 0.05, C.thornEdge, 0.95, a + 1); } pen.lift();
  pen.shape(o, { fill: DIRTY, much: 1.1, rub: 0.5, step: 0.10, edge: C.snow, edgeWidth: 0.08, halo: 0.08, dir: (x, y) => Math.atan2(y - p.y, x - p.x) + 1.8, light: (x, y) => { const d = Math.hypot(x - p.x, y - p.y) / BALL, a = Math.atan2(y - p.y, x - p.x) - p.k; return 0.45 + 0.5 * Math.sin(a * 1 + d * 7); } });
  for (const [a, r, q] of [[1.2, 0.3, 0.09], [3.3, 0.36, 0.11], [5.2, 0.24, 0.075]]) pen.shape(oval(...at(a, r), q, q * 0.8, p.k, 8), { fill: C.stone, much: 1, rub: 0.7, step: 0.05, edge: C.earthEdge, edgeWidth: 0.03 }); for (const a of [0.4, 2.5, 4.4]) pen.line([at(a - 0.1, 0.18), at(a, 0.45)], 0.06, C.thorn, 0.95, a); pen.lift();
}
function icicle(pen: Pen, p: Spot, m: Mover, t: number): void {
  const root = m.a, loose = p.vy > 0, j = loose ? 0 : 0.06 * Math.min(1, p.k * 1.4) * Math.sin(t * 58), x = p.x + j, S = (a: number, y: number, b: number, l: number, hot: boolean): void => pen.shape([[a - b, y - 0.04], [a - b * 0.35, y + 0.02], [a + b * 0.3, y - 0.03], [a + b, y - 0.02], [a + b * 0.62, y + l * 0.42], [a + b * 0.30, y + l * 0.74], [a + 0.01, y + l], [a - b * 0.34, y + l * 0.7], [a - b * 0.66, y + l * 0.36]], { fill: C.ice, much: 1.05, rub: 0.4, step: 0.08, edge: hot ? C.thornEdge : C.iceEdge, edgeWidth: 0.055, halo: 0.04, dir: () => 1.5, light: (u) => 0.5 + (u - a) / b * 0.5 });
  // its little ones stay on the roof
  for (const [o, l] of [[-0.42, 0.34], [0.40, 0.42], [0.60, 0.20]]) S(p.x + o, root, 0.11, l, false);
  if (loose) { for (const o of [-0.16, 0.02, 0.18]) pen.line([[x + o, p.y - 0.25], [x + o, p.y - 0.95 - 0.5 * Math.abs(o)]], 0.045, C.iceEdge, 0.7, o); pen.lift(); }
  S(x, p.y, 0.3, 1.04, p.k > 0); pen.line([[x - 0.12, p.y + 0.1], [x - 0.05, p.y + 0.62]], 0.045, C.white, 0.95, 2); pen.lift();
  if (p.k > 0 && !loose) { for (const s of [-1, 1]) for (const q of [0, 1]) pen.stroke(p.x + s * (0.42 + 0.12 * q), p.y + 0.18 + 0.22 * q + p.k * 0.35, 1.57 - s * 0.3, 0.07, 0.055, C.thornEdge, 0.95, q); pen.lift(); }
  else if (!loose) { const q = (t * 0.7 + m.late * 5) % 1; if (q < 0.7) { pen.stroke(p.x + 0.01, p.y + 1.05 + q * q * 3.2, 1.57, 0.03, 0.07 * (1 - q * 0.6), C.iceEdge, 0.9); pen.lift(); } }
}
function floe(pen: Pen, p: Spot, m: Mover, t: number, wet: boolean): void {
  const { x, y } = p, s = Math.round(m.x * 3), a = 0.03 * Math.sin(t * 1.3 + s), P = (u: number, v: number): Pt => [x + u, y + v + a * u * Math.min(1, v * 4)];
  pen.shape([P(-FLOE, 0.04), P(FLOE, 0.03), P(FLOE - 0.10, 0.30), P(1.02, 0.44), P(0.62, wet ? 0.72 : 0.56), P(0.1, 0.52), P(-0.5, wet ? 0.86 : 0.60), P(-1.0, 0.46), P(-FLOE + 0.12, 0.33)], { fill: C.ice, much: 1, rub: 0.42, step: 0.10, edge: C.iceEdge, edgeWidth: 0.06, halo: 0.05, seed: s, dir: () => -0.7, light: (u, v) => 0.75 - (v - y) * 0.8 + 0.4 * Math.sin((u + v) * 3) });
  pen.line([P(-0.62, 0.16), P(-0.44, 0.34), P(-0.5, 0.52)], 0.035, C.rockDark, 0.8, 3); pen.line([P(0.72, 0.14), P(0.6, 0.32), P(0.74, 0.44)], 0.035, C.rockDark, 0.8, 4); pen.lift();
  pen.shape(curve([P(-FLOE - 0.03, 0.11), P(-1.1, -0.05), P(-0.5, -0.09), P(0.4, -0.03), P(1.1, -0.08), P(FLOE + 0.03, 0.10), P(0.9, 0.17), P(0.2, 0.13), P(-0.7, 0.19)], true, 4), { fill: C.snow, much: 1.2, rub: 0.55, step: 0.08, edge: C.white, edgeWidth: 0.055, halo: 0.03 });
  if (wet) for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1, back = p.vx * e < 0 ? 1.6 : 0.7; pen.stroke(x + e * (FLOE + 0.05 + k * 0.7 * back), y + 0.24 + 0.05 * i, 0, 0.22 * (1 - k) + 0.05, 0.06 * (1 - k * 0.6), C.white, 0.9 * (1 - k), i); } else for (const u of [-0.9, 0.35, 1.2]) { const k = (t * 0.55 + u) % 1; if (k > 0) pen.stroke(x + u, y + 0.55 + k * k * 1.6, 1.57, 0.035, 0.06 * (1 - k), C.iceEdge, 0.9, u); } pen.lift();
}
/** A young fir held down by its load of snow. It only asks to straighten up. */
function branch(pen: Pen, x: number, y: number, t: number, since: number): void {
  const kick = since < 1.6 ? Math.exp(-since * 3.2) * Math.cos(since * 24) : 0, b = 0.04 * Math.sin(t * 2.3 + x) - 0.62 * kick, T = (u: number): Pt => { const c = u * u; return [x - 0.86 + 1.75 * u - 0.22 * c + 0.10 * kick * u, y + 0.04 - 1.42 * u + 0.80 * c + b * c]; };
  pen.shape(limb([T(0), T(0.3), T(0.65), T(1)], (u) => 0.11 - 0.07 * u, 5), { fill: C.wood, much: 1.1, rub: 0.5, step: 0.07, edge: C.woodEdge, edgeWidth: 0.045, halo: 0.05, dir: () => -0.5 });
  for (let i = 1; i < 12; i++) { const u = 0.14 + i * 0.075, [X, Y] = T(u), a = Math.atan2(T(u + 0.03)[1] - Y, T(u + 0.03)[0] - X), l = 0.40 * (1.12 - u * 0.75), h = 0.12 * Math.abs(kick); for (const s of [-1, 1]) pen.stroke(X + Math.cos(a + s * (0.95 + h)) * l * 0.5, Y + Math.sin(a + s * (0.95 + h)) * l * 0.5, a + s * (0.95 + h), l * 0.5, 0.085, (i + s) % 3 ? C.greenEdge : C.green, 0.95, i); } pen.lift();
  if (since > 0.9) { const k = Math.min(1, (since - 0.9) * 2), [X, Y] = T(0.80), w = 0.42 * k; pen.shape(curve([[X - w, Y - 0.02], [X - w * 0.7, Y - 0.24 * k], [X, Y - 0.31 * k], [X + w * 0.75, Y - 0.20 * k], [X + w, Y + 0.05], [X, Y + 0.03]], true, 4), { fill: C.snow, much: 1.3, rub: 0.6, step: 0.07, edge: C.white, edgeWidth: 0.045 }); }
}
function bubble(pen: Pen, x: number, y: number, t: number, gone: number | undefined): void {
  const k = gone === undefined ? 1 : gone < 0.4 ? 1 - gone / 0.4 : 0, Y = y + 0.07 * Math.sin(t * 2.1 + x), r = 0.42 * (0.35 + 0.65 * k), o = Array.from({ length: 18 }, (_, i): Pt => { const a = i * 0.349; return [x + Math.cos(a) * r * (1 + 0.06 * Math.sin(a * 2 + t * 4)), Y + Math.sin(a) * r * (1 + 0.06 * Math.cos(a * 3 + t * 3.3))]; });
  if (k > 0.05) { pen.shape(o, { fill: C.ice, much: 0.5 * k, rub: 0.22 * k, step: 0.10, edge: k > 0.6 ? C.white : C.iceEdge, edgeWidth: 0.065, edgeLight: 0.35 + 0.6 * k, light: (a, b) => (Math.hypot(a - x, b - Y) > r * 0.6 ? 0.9 : 0), dir: (a, b) => Math.atan2(b - Y, a - x) + 1.57 }); pen.line(curve([[x - r * 0.6, Y - r * 0.12], [x - r * 0.42, Y - r * 0.5], [x - r * 0.05, Y - r * 0.68]], false, 4), 0.075, C.white, k, 2); pen.lift(); }
  for (let i = 0; i < 4; i++) { const q = (t * 0.42 + i * 0.27) % 1, a = 0.09 * (1 - 0.5 * q) * (0.5 + 0.5 * k), X = x + 0.36 * Math.sin(i * 2.4 + t * 1.4) * (0.5 + q * 0.6), l = oval(X, Y + 0.5 - q * 1.5, a, a, 0, 7); pen.line([...l, l[0]], 0.035, C.iceEdge, 0.9 * (1 - q), i); } pen.lift();
}
/** A lantern on a bent stick. Unlit it is only iron; lit, everything about it is yellow. */
function lamp(pen: Pen, x: number, y: number, lit: boolean, t: number): void {
  const s = 0.035 * Math.sin(t * 1.6 + x), Y = y - 1.72, L = (u: number, v: number): Pt => [x + u + s * (v + 0.6), Y + v];
  pen.shape(limb([[x - 0.52, y + 0.08], [x - 0.50, y - 1.2], [x - 0.42, y - 2.16], [x - 0.12, y - 2.42], [x + 0.02, y - 2.30]], (u) => 0.075 - 0.035 * u, 5), { fill: C.wood, much: 1, rub: 0.45, step: 0.07, edge: C.woodEdge, edgeWidth: 0.04, halo: 0.05, dir: () => 1.5 }); pen.line([[x + 0.02, y - 2.3], L(0, -0.38)], 0.04, C.ironEdge, 0.9, 3); pen.lift();
  pen.shape([L(-0.20, -0.26), L(0.20, -0.26), L(0.27, 0.24), L(-0.27, 0.24)], { fill: lit ? C.lamp : FEATHER, much: lit ? 2 : 0.4, rub: lit ? 0.9 : 0.8, step: 0.07, edge: lit ? C.lampEdge : C.ironEdge, edgeWidth: 0.055, halo: 0.06 });
  if (lit) { const f = 0.03 * Math.sin(t * 13) + 0.02 * Math.sin(t * 21); pen.shape(curve([L(-0.09, 0.17), L(-0.10, 0.02), L(0.0 + f, -0.19 - f), L(0.10, 0.03), L(0.08, 0.17)], true, 4), { fill: C.white, much: 1.2, rub: 0.9, step: 0.05, edge: C.thornEdge, edgeWidth: 0.03 }); }
  pen.shape([L(-0.31, -0.24), L(-0.12, -0.42), L(0.12, -0.42), L(0.31, -0.24)], { fill: C.iron, much: 1, rub: 0.6, step: 0.06, edge: C.ironEdge, edgeWidth: 0.045 }); pen.line([L(-0.29, 0.27), L(0.29, 0.27)], 0.07, C.ironEdge, 0.95, 5); if (!lit) pen.line(curve([L(-0.22, -0.33), L(-0.05, -0.45), L(0.18, -0.38)], false, 3), 0.09, C.white, 0.95, 2); pen.lift();
}

/* ---------- water ---------- */
/** How far the skin of the water is below the top of its tile. */
export function skin(x: number, y: number, t: number): number {
  let h = 0.13 + 0.05 * Math.sin(x * 1.7 + t * 2.1) + 0.035 * Math.sin(x * 0.83 - t * 1.5 + y); for (const r of rings) { const a = t - r.t; if (a < 0 || a > 2.4 || Math.abs(r.y - y) > 2) continue; const d = Math.abs(x - r.x), e = d - a * 4.6; h -= 0.30 * r.p * Math.exp(-a * 1.7) * Math.cos(e * 3.4) * Math.exp(-e * e * 0.9); } return Math.max(-0.22, Math.min(0.42, h));
}
function water(pen: Pen, w: World, t: number, cam: View, half: number): void {
  const R = w.room, a = Math.max(0, Math.floor(cam.x - half - 1)), b = Math.min(R.cols, Math.ceil(cam.x + half + 1)), y0 = Math.max(0, Math.floor(cam.y - 8.4)), y1 = Math.min(R.rows, Math.ceil(cam.y + 8.4));
  const top = (x: number, y: number) => w.cell(x, y) === 'w' && w.cell(x, y - 1) === '.';
  for (let y = y0; y < y1; y++) for (let x = a; x < b; x++) {
    if (w.cell(x, y) !== 'w') continue; const f = R.air[y][x], v = f === '}' ? 1 : f === '{' ? -1 : 0, z = (x * 0.733 + y * 0.417) % 1;
    if (v) { // water that runs: long threads, thick at the head, and foam where it strikes
      for (let k = 0; k < 2; k++) { const s = (z + k * 0.47) % 1, u = (s + t * (1.05 + 0.3 * s)) % 1, X = x + (v > 0 ? u : 1 - u), Y = y + (0.22 + 0.5 * k + 0.22 * Math.sin(x * 1.9 + k * 2)) % 1 + 0.07 * Math.sin(X * 2.2 + t * 2), g = Math.sin(u * 3.14); pen.stroke(X, Y, 0.16 * Math.cos(X * 2.2 + t * 2) * v, 0.42 + 0.22 * s, 0.05, k ? C.wallEdge : C.iceEdge, 0.25 + 0.5 * g, s * 9); if (s > 0.55) pen.stroke(X + v * 0.45, Y, 0, 0.05, 0.085, C.white, 0.3 + 0.6 * g, s * 5); }
      const n = w.cell(x + v, y); if (n !== 'w' && n !== '.') for (let k = 0; k < 3; k++) { const q = (t * 1.7 + k / 3 + z) % 1; pen.stroke(x + (v > 0 ? 1 : 0) - v * (0.1 + 0.5 * q), y + 0.2 + 0.3 * k - 0.35 * q, -v * (0.7 + q), 0.07, 0.10 * (1 - q), C.white, 0.9 * (1 - q), k); }
    } else if (z < 0.42) { const q = noise(x * 1.3 + t * 0.22, y * 2.1 + t * 0.13); if (q > 0.05) pen.stroke(x + 0.5 + 0.6 * Math.sin(t * 0.31 + z * 40), y + 0.25 + z, 0, 0.14 + 0.2 * q, 0.045, C.wallEdge, 0.75 * q, z * 9); }
  }
  pen.lift();
  // the skin: one long live line from bank to bank, light under it
  for (let y = y0; y < y1; y++) for (let x = a; x < b; x++) {
    if (!top(x, y)) continue; let e = x; while (e < b && top(e, y)) e++; const v = R.air[y][x] === '}' ? 1 : R.air[y][x] === '{' ? -1 : 0, n = Math.round((e - x) * 3), g = v ? 1.35 : 1, up: Pt[] = Array.from({ length: n + 1 }, (_, i): Pt => { const X = x + i / 3; return [X, y + skin(X * g, y, t * (v ? 2.1 : 1))]; });
    const low: Pt[] = Array.from({ length: n + 1 }, (_, i): Pt => { const X = e - i / 3; return [X, y + 0.50 + 0.17 * noise(X * 1.3, y) + (i % 2 ? 0.05 : -0.03)]; }); pen.shape([...up, ...low], { fill: SKIN, much: 0.8, rub: 0.55, step: 0.12, seed: x, dir: () => 0, light: (_X, Y) => 1.1 - (Y - y) * 1.3 });
    pen.line(up, 0.085, C.iceEdge, 0.97, y + 3); for (let i = 1; i < n; i++) { const X = x + i / 3, k = noise(X * 1.1 - t * (0.5 + v * 1.6), y + 4); if (k > 0.18) pen.stroke(X + 0.1, y + skin(X * g, y, t * (v ? 2.1 : 1)) + 0.15 + 0.06 * Math.sin(X * 5), 0, 0.09 + 0.16 * k, 0.05, i % 3 ? glint : C.white, 0.35 + 0.8 * k, i); }
    if (v) for (let i = 0; i < (e - x) * 1.6; i++) { const u = (i * 0.618 + (t * 3.3 * v) / Math.max(1, e - x)) % 1, X = x + (u < 0 ? u + 1 : u) * (e - x), s = 0.5 + 0.5 * Math.abs(noise(i * 2.7, 3)); pen.stroke(X, y + skin(X * g, y, t * 2.1) - 0.03, 0.3 * noise(i, Math.floor(t * 6)), 0.06 * s, 0.13 * s, C.white, 0.95, i); }
    pen.lift(); x = e;
  }
  void half;
}
/** In front of him when he is in it. */
export function wade(pen: Pen, w: World, x: number, y: number, t: number): void {
  const m = w.me, cy = y - 0.33, top = Math.floor(cy), afloat = w.cell(Math.floor(x), top - 1) === '.' && w.cell(Math.floor(x), top) === 'w' && cy - top < 0.75;
  if (afloat) { const L = (u: number): Pt => [x + u, top + skin(x + u, top, t) + 0.04 * Math.exp(-u * u * 4)], u = [-0.85, -0.6, -0.35, -0.12, 0.12, 0.35, 0.6, 0.85].map(L); for (let k = 0; k < 9; k++) { const X = x + 0.6 * noise(k * 2.7, 3) + 0.06 * Math.sin(t * 3 + k); pen.stroke(X, top + 0.34 + k * 0.085, 0, 0.17, 0.085, k % 3 ? SKIN : C.wallEdge, 0.72, k); } pen.line(u, 0.10, C.white, 0.97, 5); for (const s of [-1, 1]) pen.stroke(x + s * (0.62 + 0.12 * Math.sin(t * 5)), top + 0.27, 0, 0.16, 0.055, C.white, 0.85, s); }
  else { const a = Math.atan2(m.vy, m.vx), c = Math.cos(a), s = Math.sin(a); for (let k = 0; k < 6; k++) { const u = ((k * 0.618 - t * 2.3) % 1 + 1) % 1, o = (k % 2 ? 1 : -1) * (0.26 + 0.13 * noise(k * 3, 2)), l = 0.8 - 1.7 * u; pen.stroke(x + c * l - s * o, cy + s * l + c * o, a, 0.16, 0.045, k % 3 ? C.wallEdge : C.iceEdge, 0.75 * Math.sin(u * 3.14), k); } }
  pen.lift();
}

/* ---------- ground that gives way ---------- */
/** Rotten snow and thin ice: outlined together, as they are now. */
const kept = new WeakMap<Room, { key: number; loops: Pt[][]; holes: [number, number, number][]; drips: [number, number][] }>();
function ground(pen: Pen, w: World, t: number, cam: View, half: number): void {
  const R = w.room; let key = 0; w.gone.forEach((_, g) => { if (R.groups[g].kind === 'm') key = (key * 31 + g + 1) | 0; }); let k = kept.get(R), near = (x: number, m: number) => Math.abs(x - cam.x) < half + m;
  if (!k || k.key !== key) {
    const is = (x: number, y: number) => { const g = x < 0 || y < 0 || x >= R.cols || y >= R.rows ? -1 : R.group[y * R.cols + x]; return g >= 0 && R.groups[g].kind === 'm' && !w.gone.has(g); }, holes: [number, number, number][] = [], drips: [number, number][] = [];
    for (const g of R.groups) if (g.kind === 'm') { const [x, y] = g.cells[0]; if (!is(x, y)) continue; const u = noise(x * 7.3, y * 5.1), v = noise(x * 3.7 + 9, y * 8.9); const q = noise(x * 0.9 + 4, y * 1.1), n = q > 0.35 ? 3 : q > -0.25 ? 1 : 0; for (let i = 0; i < n; i++) holes.push([x + 0.5 + 0.44 * noise(x * 5.3 + i * 9, y * 3.7), y + 0.5 + 0.40 * noise(x * 2.9, y * 6.1 + i * 7), 0.035 + 0.13 * Math.abs(noise(x * 7.7 + i, y * 4.3 + i * 3)) ** 1.5]); if (!is(x, y + 1) && w.cell(x, y + 1) === '.') drips.push([x + 0.5 + 0.3 * v, y + 1]); }
    kept.set(R, (k = { key, holes, drips, loops: trace(is, 0, 0, R.cols, R.rows).map((l) => soften(l, 0.34, 0.09, 17, (x, y, _nx, ny) => (ny < -0.5 ? 0.02 + 0.10 * noise(x * 1.3, y) : ny > 0.5 ? 0.04 + 0.13 * noise(x * 2.7, y) : 0.01))) }));
  }
  // rotten snow: grey, wet, full of holes; still snow, but not for long
  for (const l of k.loops) { if (!l.some(([x]) => near(x, 4))) continue; pen.shape(l, { fill: ROT, much: 0.85, rub: 0.42, step: 0.17, edge: ROTE, edgeWidth: 0.075, halo: 0.04, dir: (x, y) => 0.5 * noise(x * 0.8, y * 0.8), light: (x, y) => 0.55 + 0.55 * noise(x * 0.7, y * 1.6) }); }
  for (const [x, y, r] of k.holes) if (near(x, 1)) { pen.stroke(x, y, 0.5 * noise(x * 3, y), r * 1.1, r * 1.7, PAPER, 0.95, x); pen.stroke(x, y + r + 0.03, 0.1 * noise(x, y * 3), r * 1.2, 0.04, C.white, 0.85, y); }
  for (const [x, y] of k.drips) if (near(x, 1)) { const q = (t * 0.8 + x * 0.37) % 1; pen.stroke(x, y + 0.08, 1.57, 0.10, 0.08, ROTE, 0.95, x); pen.stroke(x, y + 0.15 + q * q * 1.5, 1.57, 0.04, 0.07 * (1 - q * 0.7), C.iceEdge, 0.95, x + 1); } pen.lift();
  // thin ice: a pane, three tiles at a time, and the black water just under it
  for (let id = 0; id < R.groups.length; id++) { const g = R.groups[id]; if (g.kind !== 'i' || !near(g.x, 3)) continue; const cells = g.cells.filter(([x, y]) => !g.cells.some(([a, b]) => a === x && b === y - 1)), y = Math.min(...cells.map((c) => c[1])), x0 = Math.min(...cells.map((c) => c[0])), x1 = Math.max(...cells.map((c) => c[0])) + 1;
    if (w.gone.has(id)) { const back = Math.max(0, 1 - w.gone.get(id)!); if (w.cell(x0, y) === 'w' || back > 0) for (let i = 0; i < 4; i++) { const u = (i + 0.5) / 4, X = x0 + (x1 - x0) * u + 0.1 * Math.sin(t + i * 2), Y = y + 0.24 + 0.05 * Math.sin(t * 2 + i), r = 0.16 + 0.24 * back; pen.shape([[X - r, Y], [X + r * 0.9, Y - 0.05], [X + r * 0.7, Y + 0.12], [X - r * 0.6, Y + 0.13]], { fill: THIN, much: 0.7, rub: 0.4, step: 0.08, edge: C.iceEdge, edgeWidth: 0.04 }); } continue; }
    const sh = w.shaky.get(id), c = sh === undefined ? 0 : 1 - sh / 0.5, over = w.cell(x0, y + 1) === 'w', low = over ? 0.34 : 0.96, sag = 0.13 * c, j = c ? 0.025 * Math.sin(t * 70) : 0, top = (u: number): Pt => [x0 + 0.03 + (x1 - x0 - 0.06) * u, y + 0.02 + sag * Math.sin(u * 3.14) + j], n = 8;
    pen.shape([...Array.from({ length: n + 1 }, (_, i) => top(i / n)), ...Array.from({ length: n + 1 }, (_, i): Pt => { const [a, b] = top(1 - i / n); return [a, b + low + 0.07 * noise(a * 2.6, y)]; })], { fill: THIN, much: over ? 0.7 : 0.4, rub: over ? 0.34 : 0.14, step: 0.11, seed: id, edge: C.iceEdge, edgeWidth: 0.05, dir: () => -0.7, light: (a, b) => 0.3 + 0.8 * Math.max(0, Math.sin((a * 1.3 + b) * 3)) });
    pen.line(Array.from({ length: 5 }, (_, i) => top(i / 4)), 0.075, C.white, 0.95, id); for (let i = 0; i < 2 + 3 * c; i++) { const u = 0.18 + ((i * 0.618 + id * 0.37) % 0.7), [a, b] = top(u), s = i % 2 ? 1 : -1, l = 0.7 + 1.3 * c; pen.line([[a, b + 0.04], [a + s * 0.09 * l, b + 0.13], [a + s * 0.05 * l, b + 0.2], [a + s * 0.24 * l, b + low - 0.04]], 0.03 + 0.045 * c, c ? C.white : C.rockDark, 0.95, i + id); }
    if (c) for (let i = 0; i < 4; i++) { const [a, b] = top(0.15 + 0.23 * i), q = (t * 3 + i * 0.3) % 1; pen.stroke(a, b - q * 0.5, 1.57, 0.05, 0.06 * (1 - q), C.thornEdge, 0.95, i); } pen.lift(); }
  void SLUSH;
}


/** Air and cold, only when they run short: a few marks around him, never a bar in a corner. */
export function gauges(pen: Pen, w: World, x: number, y: number, t: number): void {
  const m = w.me; if (!m.alive) return;
  if (m.swim && m.breath < 0.85) { // five breaths over his head; the last two are hot
    for (let i = 0; i < 5; i++) { const left = m.breath * 5 - i, r = 0.13 * Math.max(0, Math.min(1, left * 1.5)), hot = m.breath < 0.42, a = -1.57 + (i - 2) * 0.42, j = hot ? 0.035 * Math.sin(t * 34 + i * 2) : 0, X = x + Math.cos(a) * 1.12 + j, Y = y - 0.42 + Math.sin(a) * 1.12 + 0.04 * Math.sin(t * 3 + i); if (r > 0.02) { pen.shape(oval(X, Y, r, r, 0, 9), { fill: hot ? C.thorn : C.ice, much: 0, rub: hot ? 0.8 : 0.42, edge: hot ? C.thornEdge : C.white, edgeWidth: 0.045, halo: 0.04 }); if (!hot) pen.stroke(X - r * 0.35, Y - r * 0.35, -0.8, 0.02, 0.04, C.white, 1); } else pen.stroke(X, Y, 0, 0.008, 0.045, C.iceEdge, 0.6, i); } pen.lift(); }
  if (w.room.cold && m.cold > 0.2) { // frost grows on him from outside, and his breath shows
    const n = Math.round(m.cold * 18), hard = m.cold > 0.7; for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.92 - 0.22 * m.cold + 0.05 * Math.sin(t * 9 + i), X = x + Math.cos(a) * d * 0.72, Y = y - 0.72 + Math.sin(a) * d, l = 0.07 + 0.08 * m.cold; for (const s of [-0.45, 0.45]) pen.stroke(X + Math.cos(a + 3.14 + s) * l, Y + Math.sin(a + 3.14 + s) * l, a + s, l, 0.045, hard && Math.sin(t * 16 + i) > 0 ? C.white : C.iceEdge, 0.95, i); }
    for (let i = 0; i < 3; i++) { const q = (t * 0.8 + i / 3) % 1, X = x + m.face * (0.5 + q * 0.7), Y = y - 1.05 - q * 0.35, r = 0.06 + 0.13 * q; if (Math.floor(t * 0.8 + i / 3) % 2) continue; pen.line(oval(X, Y, r, r * 0.8, 0, 8), 0.05, C.snow, 0.8 * (1 - q), i, true); } pen.lift(); }
}
