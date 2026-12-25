// What moves in the rooms: crows, snowballs, icicles, floes, bent branches, bubbles, lamps; and the ground that changes: water, thin ice, rotten snow.
import type { View } from '../chalk/index.ts';
import { trace } from '../chalk/ground.ts';
import { curve, noise, oval, type Pt } from '../chalk/hand.ts';
import { PAPER, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { BALL, FLOE, where, type Mover, type Spot } from '../sim/movers.ts';
import type { Room, World } from '../sim/world.ts';

const spots: Spot[] = [];
export function drawLife(pen: Pen, w: World, t: number, boil: number, cam: View, half: number): void {
  const R = w.room, near = (x: number, m = 2) => Math.abs(x - cam.x) < half + m;
  if (R.wet) water(pen, w, t, cam, half);
  if (R.groups.some((g) => g.kind === 'm' || g.kind === 'i')) ground(pen, w, t, boil, cam, half);
  for (const d of R.things) if (near(d.x)) { if (d.kind === 'spring') branch(pen, d.x, d.y, t); else if (d.kind === 'bubble') bubble(pen, d.x, d.y, t, w.flakes.has(d.id)); else if (d.kind === 'lamp') lamp(pen, d.x, d.y, w.flakes.has(d.id)); }
  for (const m of R.movers) { if (w.flakes.has(m.id)) continue; for (const p of where(m, w.time, spots)) { if (!near(p.x)) continue; if (m.kind === 'crow') crow(pen, p, m, t); else if (m.kind === 'ball') ball(pen, p); else if (m.kind === 'ice') icicle(pen, p, t); else floe(pen, p.x, p.y, m.x); } }
}

function crow(pen: Pen, p: Spot, m: Mover, t: number): void {
  const d = p.vx >= 0 ? 1 : -1, f = Math.sin(t * 13 + m.late * 6), P = (u: number, v: number): Pt => [p.x + u * d, p.y + v];
  pen.shape(curve([P(-0.62, 0.02), P(-0.2, -0.2), P(0.22, -0.26), P(0.45, -0.12), P(0.3, 0.12), P(-0.15, 0.2)], true, 5), { fill: C.stone, much: 0.8, rub: 0.5, step: 0.08, edge: C.stoneEdge, edgeWidth: 0.05, halo: 0.07 });
  pen.shape([P(-0.05, -0.12), P(-0.5, -0.75 * f - 0.1), P(-0.12, -0.55 * f), P(0.18, -0.12)], { fill: C.stone, much: 0.7, rub: 0.4, step: 0.08, edge: C.stoneEdge, edgeWidth: 0.05, halo: 0.05 });
  pen.shape([P(0.42, -0.2), P(0.74, -0.06), P(0.42, -0.02)], { fill: C.thorn, much: 1.6, rub: 0.8, step: 0.06, edge: C.thornEdge, edgeWidth: 0.04 }); pen.stroke(...P(0.3, -0.14), 0, 0.01, 0.09, C.lampEdge, 1); pen.lift();
}
function ball(pen: Pen, p: Spot): void {
  const o = oval(p.x, p.y, BALL + 0.05, BALL + 0.05, p.k, 16).map(([x, y], i): Pt => [x + 0.05 * noise(i * 2, 3), y + 0.05 * noise(i * 2, 7)]);
  pen.shape(o, { fill: C.snow, much: 1.1, rub: 0.4, step: 0.11, edge: C.white, edgeWidth: 0.08, halo: 0.08, dir: (x, y) => Math.atan2(y - p.y, x - p.x) + 1.8, light: (x, y) => 0.55 + 0.4 * Math.sin(Math.atan2(y - p.y, x - p.x) * 2 - p.k * 2) });
  for (const k of [0, 2.1, 4.2]) pen.stroke(p.x + Math.cos(p.k + k) * 0.32, p.y + Math.sin(p.k + k) * 0.32, p.k + k + 1.5, 0.12, 0.08, C.snowDeep, 0.9); pen.lift();
}
function icicle(pen: Pen, p: Spot, t: number): void {
  const j = p.vy ? 0 : 0.06 * Math.min(1, p.k * 1.4) * Math.sin(t * 58), x = p.x + j; pen.shape([[x - 0.3, p.y], [x + 0.3, p.y], [x + 0.13, p.y + 0.55], [x + 0.01, p.y + 1.02], [x - 0.12, p.y + 0.5]], { fill: C.ice, much: 1, rub: 0.35, step: 0.09, edge: C.iceEdge, edgeWidth: 0.06, halo: 0.05, dir: () => 1.5 });
  if (p.k > 0 && !p.vy) for (const s of [-0.35, 0.35]) pen.stroke(p.x + s, p.y + 0.15 + p.k * 0.3, 1.57, 0.06, 0.05, C.thornEdge, 0.9); pen.lift();
}
function floe(pen: Pen, x: number, y: number, seed: number): void {
  pen.shape([[x - FLOE, y + 0.02], [x + FLOE, y], [x + FLOE - 0.12, y + 0.3], [x + 0.5, y + 0.5], [x - 0.6, y + 0.44], [x - FLOE + 0.15, y + 0.32]], { fill: C.ice, much: 1, rub: 0.35, step: 0.11, edge: C.iceEdge, edgeWidth: 0.07, halo: 0.07, seed: Math.round(seed) });
  pen.shape(curve([[x - FLOE - 0.02, y + 0.1], [x - 0.7, y - 0.07], [x + 0.4, y - 0.03], [x + FLOE + 0.02, y + 0.1], [x + 0.2, y + 0.14]], true, 4), { fill: C.snow, much: 1.2, step: 0.08, edge: C.white, edgeWidth: 0.05 });
}
function branch(pen: Pen, x: number, y: number, t: number): void {
  const b = 0.05 * Math.sin(t * 2.3 + x); pen.line(curve([[x - 0.75, y], [x - 0.6, y - 0.45], [x - 0.1, y - 0.72 + b], [x + 0.7, y - 0.6 + b]], false, 5), 0.13, C.wood, 0.95, 2); pen.lift();
  for (let i = 0; i < 9; i++) { const u = i / 8, X = x - 0.55 + 1.25 * u, Y = y - 0.52 - 0.18 * Math.sin(u * 3) + b; pen.stroke(X, Y - 0.07, -1.2 + u, 0.17, 0.07, i % 2 ? C.green : C.greenEdge, 0.95); pen.stroke(X, Y + 0.08, 1.2 - u, 0.14, 0.06, C.green, 0.9); } pen.lift();
}
function bubble(pen: Pen, x: number, y: number, t: number, gone: boolean): void { const k = gone ? 0.3 : 1; for (let i = 0; i < 5; i++) { const a = i * 1.26 + t * 0.4, d = 0.26 * k, o = oval(x + Math.cos(a) * d, y + Math.sin(a) * d + 0.05 * Math.sin(t * 3 + i), 0.17 * k, 0.17 * k, 0, 10); pen.line([...o, o[0]], 0.05, i % 2 ? C.iceEdge : C.white, gone ? 0.4 : 0.95, i); } pen.lift(); }
function lamp(pen: Pen, x: number, y: number, lit: boolean): void {
  pen.line([[x, y], [x, y - 1.35]], 0.1, C.wood, 0.95, 3); pen.line([[x, y - 1.3], [x + 0.02, y - 2.15]], 0.05, C.ironEdge, 0.9, 5); pen.lift();
  pen.shape(oval(x, y - 1.72, 0.27, 0.34, 0, 12), { fill: lit ? C.lamp : PAPER, much: lit ? 2 : 0, rub: lit ? 0.8 : 1, step: 0.07, edge: lit ? C.lampEdge : C.ironEdge, edgeWidth: 0.07, halo: 0.05 });
}

function water(pen: Pen, w: World, t: number, cam: View, half: number): void {
  const R = w.room, a = Math.max(0, Math.floor(cam.x - half - 1)), b = Math.min(R.cols, Math.ceil(cam.x + half + 1));
  for (let y = 0; y < R.rows; y++) for (let x = a; x < b; x++) {
    if (w.cell(x, y) !== 'w') continue; const f = R.air[y][x], v = f === '}' ? 3.4 : f === '{' ? -3.4 : 0.25, open = w.cell(x, y - 1) === '.';
    for (let k = 0; k < 3; k++) { const s = (x * 0.733 + y * 0.417 + k * 0.33) % 1, X = x + (((s + (t * v) / 3) % 1) + 1) % 1, Y = y + ((k + 0.5) / 3 + 0.12 * Math.sin(t * 0.9 + x + k)) % 1; pen.stroke(X, Y, 0.1 * Math.sin(X + t), f === '.' ? 0.22 : 0.42, 0.05, k === 1 ? C.snowDeep : C.wallEdge, 0.28 + 0.12 * Math.sin(t + x * 2 + y)); }
    if (open) pen.line([0, 0.25, 0.5, 0.75, 1].map((u): Pt => [x + u, y + 0.06 + 0.07 * Math.sin((x + u) * 1.7 + t * 2.4)]), 0.09, C.iceEdge, 0.95, x);
  } pen.lift();
}
/** Thin ice and rotten snow: outlined together, as they are now. */
const kept = new WeakMap<Room, { key: string; loops: { kind: 'm' | 'i'; l: Pt[] }[] }>();
function ground(pen: Pen, w: World, t: number, _boil: number, cam: View, half: number): void {
  const R = w.room, key = [...w.gone.keys()].join(); let k = kept.get(R);
  if (!k || k.key !== key) { const loops: { kind: 'm' | 'i'; l: Pt[] }[] = []; for (const kind of ['m', 'i'] as const) for (const l of trace((x, y) => { const g = R.group[y * R.cols + x]; return x >= 0 && y >= 0 && x < R.cols && y < R.rows && g >= 0 && R.groups[g].kind === kind && !w.gone.has(g); }, 0, 0, R.cols, R.rows)) loops.push({ kind, l: l.map(([x, y], i): Pt => [x + 0.04 * noise(i * 1.3, 2), y + 0.05 * noise(i * 1.7, 5)]) }); kept.set(R, (k = { key, loops })); }
  for (const { kind, l } of k.loops) { if (!l.some(([x]) => Math.abs(x - cam.x) < half + 6)) continue; pen.shape(l, kind === 'm' ? { fill: C.snowBlue, much: 0.75, rub: 0.3, step: 0.16, edge: C.white, edgeWidth: 0.07, halo: 0.04, dir: (x, y) => 1.3 + noise(x, y), light: (x, y) => 0.35 + 0.5 * noise(x * 1.3, y * 1.3) + 0.2 } : { fill: C.ice, much: 0.6, rub: 0.14, step: 0.14, edge: C.iceEdge, edgeWidth: 0.07, dir: () => -0.8, light: (x, y) => Math.max(0.1, Math.sin((x + y) * 2.4)) }); }
  w.shaky.forEach((v, id) => { const g = R.groups[id]; if (g.kind === 'o' || g.kind === 'c') return; for (const [x, y] of g.cells) if (g.kind === 'i') pen.line([[x + 0.1, y + 0.1], [x + 0.45, y + 0.4], [x + 0.35, y + 0.7], [x + 0.85, y + 0.9]], 0.05 + 0.04 * (1 - v / 0.5), C.white, 1, x + Math.floor(t * 20)); else pen.stroke(x + 0.5, y + 1.05 + 0.3 * (1 - v / 0.3), 1.57, 0.08, 0.08, C.iceEdge, 0.95); }); pen.lift();
}
/** Air and cold, only when they run short: a few marks around him, never a bar in a corner. */
export function gauges(pen: Pen, w: World, x: number, y: number, t: number): void {
  const m = w.me; if (!m.alive) return; if (m.swim && m.breath < 0.85) { const n = Math.ceil(m.breath * 8); for (let i = 0; i < 8; i++) { const a = -1.57 + (i - 3.5) * 0.36, on = i < n, o = oval(x + Math.cos(a) * 1.15, y - 0.4 + Math.sin(a) * 1.15, 0.075, 0.075, 0, 7); if (on || Math.sin(t * 16) > 0) pen.line([...o, o[0]], 0.05, m.breath < 0.35 ? C.thornEdge : C.iceEdge, on ? 0.95 : 0.25, i); } pen.lift(); }
  if (w.room.cold && m.cold > 0.25) { const n = Math.round(m.cold * 14); for (let i = 0; i < n; i++) { const a = i * 2.4, d = 0.75 + 0.1 * Math.sin(t * 9 + i); pen.stroke(x + Math.cos(a) * d * 0.75, y - 0.7 + Math.sin(a) * d, a, 0.09, 0.05, m.cold > 0.7 && i % 2 ? C.white : C.iceEdge, 0.95); } pen.lift(); }
}
