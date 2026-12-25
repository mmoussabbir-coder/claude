// Gaspard drives the snowplough, and Gaspard sleeps. Ring the bell at its back, seven times.
// 1: it crosses, lurches, backs, spins; one passes under the snow. 2: the blade goes down, the snow runs out, and what it pushes is the only shelter and the only springboard.
// 3: everything has frozen, the ground and the bell; it holds the machine up, unless someone has broken it in front of the wheels. 4, one blow: it has lost the road, and turns like a top.
import { T } from '../tune.ts';
import { hit } from './hit.ts';
import type { Boss, Hands, Rules } from './index.ts';

export const BELL = { back: 2.6, up: 4.75, r: 1.3 }, BLADE = { from: 2.3, to: 3.9, up: 2.3 };
/** Rear and front wheel, from the middle. It tips on the rear one. */
export const AXLE = [-1.9, 1.75] as const;
/** Between two thresholds of stone, the snow; under it the road. */
export const PIT = { from: 2, to: 24, top: 11, road: 14 };
/** Where the ice splits, in the last phase. */
export const SLABS = [2, 6, 9, 13, 17, 20, 24], slabAt = (x: number): number => { for (let i = 0; i < 6; i++) if (x >= SLABS[i] && x < SLABS[i + 1]) return i; return -1; };
export const phaseOf = (hits: number): number => (hits < 2 ? 1 : hits < 4 ? 2 : hits < 6 ? 3 : 4);
/** In the place of a falling speed: this lump rolls. */ export const ROLL = 999; const GRAVITY = 27, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), to = (v: number, goal: number, by: number) => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));

/** 1 looks right, -1 left, and all there is between while it turns round. */
export const facing = (b: Boss): number => b.dir * Math.cos(Math.PI * b.m.turn);
/** A place on the machine: u toward its nose, v downward from its wheels. */
export function on(b: Boss, u: number, v: number): [number, number] { const a = b.m.a, w = u - AXLE[0], c = Math.cos(a), s = Math.sin(a); return [b.x + (AXLE[0] + w * c + v * s) * facing(b), b.y - w * s + v * c]; }
export const bellAt = (b: Boss): [number, number] => on(b, -BELL.back, -BELL.up);

/** How many blows the ice on the bell takes. */
const cased = (hits: number): number => [0, 0, 0, 0, 1, 2, 0][hits] ?? 0;
/** What it does in a crossing of the first phase, one after the other. */
const DREAMS = [['plain', 'gas', 'back', 'gas', 'spin'], ['spin', 'back', 'gas', 'spin', 'plain']];
export const plough: Rules = {
  fresh: (p, hits) => ({ need: 7, state: 'wait', x: p.cols + 9, y: PIT.top, dir: -1, m: { a: 0, tip: 0, turn: 0, yr: PIT.top, yf: PIT.top, vr: 0, vf: 0, ax: 0, spin: 0, depth: 0.1, act: 0, k: 0, deaf: 0, safe: 0, level: PIT.top, old: PIT.top, heap: 0, at: 0, tall: 0, ice: cased(hits), frost: hits >= 4 ? 0 : -1, nod: 0, nodT: 0, push: 0, tick: 0, again: 1, once: 0, lurch: 0, fill: 0, left: 0, hole: -1, goal: 0, rolled: 0, s0: -1, s1: -1, s2: -1, s3: -1, s4: -1, s5: -1 } }),
  step,
  /** Awake: he brakes, and it dies where one can talk. */
  after(b, h) {
    const m = b.m; if (b.t < h.step * 1.5) { m.goal = clamp(b.x + b.dir * 1.5, 7, 19); m.nod = 3; b.m.heap = 0; mend(b, h); for (let y = 5; y < PIT.top; y++) for (let x = 0; x < h.cols; x++) h.put(x, y, null); for (let y = PIT.top; y < PIT.road; y++) for (let x = PIT.from; x < PIT.to; x++) h.put(x, y, null); if (b.hits >= 4) for (let i = 0; i < 6; i++) { m[`s${i}`] = 0; lay(h, i, true); } h.say('boss', { id: 'plough-stop', x: b.x, y: b.y }); }
    const was = b.x; b.x += (m.goal - b.x) * Math.min(1, h.step * 6); b.vx = (b.x - was) / h.step; m.spin += b.vx * h.step; m.tip += (0 - m.tip) * h.step * 5; m.depth = to(m.depth, 0.1, h.step * 2); wheels(b, h);
  },
};
const ACTS = ['plain', 'gas', 'back', 'spin', 'push', 'jam', 'turn', 'horn', 'leave', 'enter', 'rear', 'blow', 'slam', 'charge', 'stuck', 'free', 'top'] as const; export type Act = (typeof ACTS)[number];
export const actOf = (b: Boss): Act => ACTS[b.m.act]; const act = (b: Boss, a: Act): void => { b.m.act = ACTS.indexOf(a); b.m.k = 0; b.m.once = 0; };
/** Something that happens only once inside an act. */
const once = (b: Boss, n: number): boolean => { if (b.m.once >= n) return false; b.m.once = n; return true; };
const nod = (b: Boss, n: number): void => { b.m.nod = n; b.m.nodT = 0; };
const lay = (h: Hands, i: number, ice: boolean): void => { for (let x = SLABS[i]; x < SLABS[i + 1]; x++) h.put(x, PIT.top, ice ? 'c' : null); };
/** All the broken ice is forgotten. */
function mend(b: Boss, h: Hands): void { for (let i = 0; i < 6; i++) if (b.m[`s${i}`] > 0) { if (near(h, i)) b.m[`s${i}`] = 0.2; else { b.m[`s${i}`] = 0; lay(h, i, true); } } }

/** How high the ground is for a wheel. */
function ground(b: Boss, h: Hands, x: number): number {
  if (x < PIT.from || x >= PIT.to) return PIT.top; const i = slabAt(x); if (b.m[`s${i}`] > 0 && actOf(b) === 'stuck') return 12.2;
  for (let y = PIT.top; y < PIT.road; y++) if (h.cell(Math.floor(x), y) !== '.') return y; return PIT.road;
}
/** Each axle stands on what is under it: this is what gives it weight. */
function wheels(b: Boss, h: Hands): void {
  const m = b.m, f = facing(b), drop = (y: string, v: string, u: number) => { const g = ground(b, h, b.x + u * f); if (m[y] < g - 1e-3) { m[v] += 62 * h.step; m[y] += m[v] * h.step; if (m[y] >= g) { if (m[v] > 5) h.say('boss', { id: 'plough-thump', x: b.x + u * f, y: g, power: Math.min(1, m[v] / 14) }); m[y] = g; m[v] = 0; } } else { m[y] = Math.max(g, m[y] - 13 * h.step); m[v] = 0; } };
  drop('yr', 'vr', AXLE[0]); drop('yf', 'vf', AXLE[1]); b.y = m.yr; m.a = Math.atan2(m.yr - m.yf, AXLE[1] - AXLE[0]) + m.tip;
}
/** Goes toward this speed; its nose rises or dips with what it is asked. */
function drive(b: Boss, h: Hands, goal: number, rate: number): void {
  const m = b.m, was = b.vx; b.vx = to(b.vx, goal * b.dir, rate * h.step); const a = ((b.vx - was) / h.step) * b.dir; b.x += b.vx * h.step; m.spin += b.vx * h.step; m.ax += (a - m.ax) * Math.min(1, h.step * 14); if (actOf(b) !== 'rear' && actOf(b) !== 'blow' && actOf(b) !== 'slam') m.tip += (clamp(m.ax * 0.0042, -0.1, 0.09) - m.tip) * Math.min(1, h.step * 12);
}

/* the heap: tiles that go before the blade, one column at a time */
const HEAP = 3.95;
/** How high it stands, `j` columns before the blade. */
export const heapAt = (tall: number, j: number): number => Math.max(0, Math.round(tall - j * 0.95 + 0.2));
function heap(b: Boss, h: Hands): void {
  const m = b.m, e = b.x + b.dir * HEAP, at = Math.floor(e), tall = Math.min(4, 0.8 + m.heap * 0.13);
  for (let x = PIT.from; x < PIT.to; x++) if (b.dir < 0 ? x + 0.5 > e : x + 0.5 < e) for (let y = m.old; y < m.level; y++) if (h.cell(x, y) === 's') { h.put(x, y, '.'); m.heap++; }
  const key = at * 100 + Math.round(tall * 10); if (key === m.at) return; m.at = key; m.tall = tall; clear(b, h);
  for (let j = 0; j < 6; j++) { const x = at + j * b.dir, n = heapAt(tall, j); if (x < 0 || x >= h.cols) continue; const base = x < PIT.from || x >= PIT.to ? PIT.top : m.old; for (let y = Math.max(5, m.old - n); y < base; y++) h.put(x, y, 's'); }
}
/** No heap any more; what is cut stays cut. */
function clear(b: Boss, h: Hands): void { for (let x = 0; x < h.cols; x++) for (let y = 5; y < b.m.old; y++) if (h.cell(x, y) === 's') h.put(x, y, y < PIT.top ? null : '.'); }

/** Ice breaks as crust does everywhere: under who falls or lunges on it with the dive held, and from below. */
function ice(b: Boss, h: Hands): void {
  const m = h.me, M = b.m; for (let i = 0; i < 6; i++) { const k = `s${i}`; if (M[k] > 0) { M[k] -= h.step; if (M[k] <= 0) { if (near(h, i)) M[k] = 0.2; else { M[k] = 0; lay(h, i, true); h.say('boss', { id: 'plough-freeze', x: (SLABS[i] + SLABS[i + 1]) / 2, y: PIT.top, power: 0.5 }); } } } }
  if (!m.alive) return; const fast = m.lunge > 0 || (h.held.dive && Math.abs(m.vy) > 9), low = m.y, high = m.y - (m.swim ? T.curl * 2 : T.tall); let hitIt = false;
  if (m.swim) { const up = high > PIT.top + 0.9 && high < PIT.top + 1.25; M.push = up ? M.push + h.step : 0; hitIt = up && ((h.held.dive && m.vy < -4) || M.push > 0.25); } else hitIt = fast && ((m.vy > 0 && low > PIT.top - 0.4 && low < PIT.top + 0.3) || (m.vy < 0 && high > PIT.top + 0.8 && high < PIT.top + 1.35));
  if (hitIt) for (const x of [m.x - T.half, m.x, m.x + T.half]) crack(b, h, slabAt(x));
}
const near = (h: Hands, i: number): boolean => h.me.alive && h.me.x > SLABS[i] - 0.6 && h.me.x < SLABS[i + 1] + 0.6 && h.me.y > PIT.top + 0.05 && h.me.y < PIT.top + 1.8;
function crack(b: Boss, h: Hands, i: number): void { if (i < 0 || b.m[`s${i}`] !== 0) return; b.m[`s${i}`] = b.hits > 5 ? 3 : 9; lay(h, i, false); h.say('boss', { id: 'plough-crack', x: (SLABS[i] + SLABS[i + 1]) / 2, y: PIT.top, dx: SLABS[i + 1] - SLABS[i] }); }

function step(b: Boss, h: Hands): void {
  const m = b.m, me = h.me, phase = phaseOf(b.hits), far = 9, mid = h.cols / 2; m.nodT += h.step; m.deaf = Math.max(0, m.deaf - h.step); m.safe = Math.max(0, m.safe - h.step); m.k += h.step;
  if (m.nod !== 0 && m.nodT > 1.3) nod(b, 0);
  if (phase > 2 && m.frost >= 0) frost(b, h); if (phase > 2) ice(b, h);
  if (b.state === 'wait') {
    if (m.again) { m.again = 0; b.dir = -1; } b.x = b.dir < 0 ? h.cols + far : -far; b.vx = 0; if (phase === 2) b.x -= -b.dir * 2.6; m.yr = m.yf = PIT.top; m.tip = m.ax = 0; m.turn = 0; m.deaf = 0; const first = phase === 2 ? 1.35 : phase > 2 ? 1.5 : 1.15;
    if (phase === 2 && m.level === PIT.top && b.t > 0.35 && once(b, 1)) h.say('strike', { x: b.dir < 0 ? h.cols - 0.5 : 0.5, y: 9.5, power: 0 });
    if (b.t > first - 0.6 && once(b, 2)) { h.say('horn', { x: b.x, y: b.y }); nod(b, 1); }
    if (b.t > first) { b.state = 'come'; b.t = 0; if (phase === 1) { const l = DREAMS[b.hits]; act(b, l[b.n % l.length] as Act); b.vx = b.dir * 11; } else if (phase === 2) { act(b, 'push'); m.old = PIT.top; m.level = 13; m.heap = 0; m.at = 0; b.vx = b.dir * 6; } else if (phase === 4) { act(b, 'top'); b.vx = b.dir * 11; m.tx = b.dir; } else { act(b, b.hits === 5 && b.n % 2 === 1 ? 'charge' : 'enter'); b.vx = b.dir * 11; } b.n++; }
  } else if (b.state === 'dazed') { // the bell: he starts, and his foot goes down
    drive(b, h, 3, 16); if (m.level === PIT.top) m.depth = to(m.depth, 0.1, h.step); if (m.level > PIT.top) heap(b, h); if (b.t > 0.55) { b.state = 'come'; b.t = 0; nod(b, 1); h.say('horn', { x: b.x, y: b.y }); if (m.level > PIT.top) act(b, 'push'); else act(b, 'leave'); m.lurch = 1; }
  } else play(b, h, phase, mid);
  // cut or not, it stands on what is there
  if (b.state !== 'wait') { wheels(b, h); if ((b.dir < 0 ? b.x < -far : b.x > h.cols + far) && m.turn === 0) { b.dir = -b.dir as 1 | -1; b.state = 'wait'; b.t = 0; m.once = 0; m.lurch = 0; m.hole = -1; m.old = m.level = PIT.top; if (phase > 2) { m.ice = Math.max(m.ice, cased(b.hits)); if (m.s0 < 0 && m.frost < 0) m.frost = 0; } } }
  lumps(b, h); if (!me.alive) return; touch(b, h, phase);
}

function play(b: Boss, h: Hands, phase: number, mid: number): void {
  const m = b.m, a = actOf(b), past = (b.x - mid) * b.dir, say = (id: string, power = 1) => h.say('boss', { id: `plough-${id}`, x: b.x, y: b.y, power, dx: b.dir }), deep = phase === 1 && b.hits === 1 ? 0.85 : 0.1;
  if (a !== 'push') m.rolled = 0;
  if (a === 'push') {
    const e = b.x + b.dir * HEAP, wall = b.dir < 0 ? e - PIT.from : PIT.to - e; m.depth = to(m.depth, clamp(m.level + 0.12 - (m.yf + (m.yr - m.yf) * -0.3), 0.1, 2.2), 9 * h.step); drive(b, h, m.lurch ? 11.5 : b.hits === 2 ? 5.8 : 6.8, m.lurch ? 34 : 9); heap(b, h);
    m.tick -= h.step; if (m.tick <= 0 && wall < 21.5) { m.tick = 0.3; say('scrape', m.level === PIT.road ? 1 : 0.6); }
    if (m.k > (m.rolled ? 2.7 : 0.9) && wall > 4 && wall < 19 && !m.lurch) { m.k = 0; m.rolled = 1; const x = e + b.dir * (m.tall + 0.6); b.sparks.push(x, m.old - 1.3, b.dir * 10.5, ROLL); say('roll', 0.8); }
    if (wall < 0.35) { act(b, 'jam'); burst(b, h); m.deaf = b.hits >= 4 ? 99 : m.lurch ? 2.4 : 0; m.lurch = 0; b.vx = -b.dir * 2.6; m.ax = -30; nod(b, 3); }
  } else if (a === 'jam') { // backs away from the wall, bell first
    drive(b, h, m.k > 0.55 ? -4.2 : 0, 14); if (m.k > 0.6 && once(b, 1)) say('beep'); if (m.k > 0.95 && once(b, 2)) say('beep'); if (m.k > 1.25) { if (m.level === PIT.road || b.hits >= 4) act(b, 'horn'); else act(b, 'turn'); }
  } else if (a === 'turn') { if (once(b, 1)) say('skid'); drive(b, h, 0, 20); m.turn = Math.min(1, m.k / 0.8); if (m.turn >= 1) { m.turn = 0; b.dir = -b.dir as 1 | -1; b.vx = 0; m.heap = 0; m.at = 0; if (m.level === PIT.top) act(b, 'leave'); else { m.old = m.level; m.level = PIT.road; act(b, 'push'); } }
  } else if (a === 'horn') { // his forehead on the horn, and the mountain answers
    drive(b, h, 0, 20); m.depth = to(m.depth, 0.1, h.step * 2); if (once(b, 1)) { m.fill = 0; nod(b, 1); h.say('horn', { x: b.x, y: b.y }); } if (m.k > 0.55 && once(b, 2)) say('fall'); m.nodT = Math.min(m.nodT, 0.9);
    while (m.fill < 3 && m.k > 0.95 + m.fill * 0.3) { for (let x = PIT.from; x < PIT.to; x++) h.put(x, PIT.road - 1 - m.fill, null); m.fill++; }
    if (m.k > 1.9) { m.fill = 0; m.level = m.old = PIT.top; act(b, 'turn'); }
  } else if (a === 'leave') { m.depth = to(m.depth, 0.1, h.step * 3); drive(b, h, 12.5, 26); }
  else if (a === 'plain') { m.depth = to(m.depth, deep, h.step * 3); drive(b, h, 11.5, 20); }
  else if (a === 'gas') { m.depth = to(m.depth, deep, h.step * 3); if (past > -6.5 && once(b, 1)) { nod(b, 1); h.say('horn', { x: b.x, y: b.y }); say('rev'); } drive(b, h, past > -4.5 ? 17 : 6.6, past > -4.5 ? 26 : 16); }
  else if (a === 'back') { // brakes, thinks, comes back, goes again
    m.depth = to(m.depth, deep, h.step * 3); if (past < -1 && !m.once) drive(b, h, 13, 22); else if (m.once < 3) { if (once(b, 1)) { say('skid'); nod(b, 2); m.k = 0; } drive(b, h, m.k > 0.95 ? -9 : 0, m.k > 0.95 ? 22 : 27); if (m.k > 0.95 && once(b, 2)) say('beep'); if (m.k > 1.3 && past < -5.5) { m.once = 3; nod(b, 1); say('rev'); } if (m.k > 1.4 && Math.floor(m.k / 0.35) !== Math.floor((m.k - h.step) / 0.35)) say('beep', 0.7); } else drive(b, h, 16, 30); }
  else if (a === 'spin') { m.depth = to(m.depth, deep, h.step * 3); if (past < -2.5 && !m.once) drive(b, h, 13.5, 22); else if (m.once < 2) { if (once(b, 1)) { say('skid'); nod(b, 2); m.k = 0; } drive(b, h, 0, 17); m.turn = clamp((m.k - 0.28) / 0.62, 0, 1); if (m.turn >= 1) { m.turn = 0; b.dir = -b.dir as 1 | -1; b.vx = 0; m.once = 2; nod(b, 1); say('rev'); m.was = b.dir; } } else drive(b, h, 14, 24); }
  else if (a === 'top') top(b, h, say);
  else third(b, h, a, say);
}
/** The last dream: it stands up like a horse, throws the snow, falls back and charges. */
function third(b: Boss, h: Hands, a: Act, say: (id: string, power?: number) => void): void {
  const m = b.m, me = h.me, last = b.hits === 5, stop = b.dir < 0 ? h.cols - 4.4 : 4.4; m.depth = to(m.depth, 0.05, h.step * 2);
  if (a === 'enter') { const left = (stop - b.x) * b.dir; drive(b, h, left > 1.4 ? 11 : left > 0 ? 3 : 0, 30); if (left <= 0) { act(b, 'rear'); say('rev'); nod(b, 2); } }
  else if (a === 'rear') { drive(b, h, 0, 40); const k = m.k; m.tip += ((k < 0.3 ? -0.07 : 0.5) - m.tip) * Math.min(1, h.step * (k < 0.3 ? 14 : 7)); if (k > 0.8) { act(b, 'blow'); m.left = last ? 6 : 4; } }
  else if (a === 'blow') { drive(b, h, 0, 40); m.tip = 0.5 + 0.03 * Math.sin(m.k * 40); if (m.k > 0.26) { m.k = 0; m.left--; const [x, y] = on(b, 3.4, -1.6), n = m.left % 3, aim = me.x + me.vx * 0.5 + (n === 0 ? 0 : n === 1 ? 3.4 : -3.4), vy = -15.5, t = (-vy + Math.sqrt(vy * vy + 2 * GRAVITY * Math.max(0, PIT.top - 0.4 - y))) / GRAVITY; b.sparks.push(x, y, clamp((clamp(aim, 1.5, h.cols - 1.5) - x) / t, -17, 17), vy); say('blow'); if (m.left <= 0) act(b, 'slam'); } }
  else if (a === 'slam') { drive(b, h, 0, 40); if (m.k > 0.3) { m.tip = Math.max(0, m.tip - m.k * m.k * 60 * h.step); if (m.tip <= 0 && once(b, 1)) { h.say('strike', { x: on(b, 3.6, 0)[0], y: PIT.top, power: 0 }); h.say('horn', { x: b.x, y: b.y }); nod(b, 1); } } if (m.once && m.k > 0.95) act(b, 'charge'); }
  else if (a === 'charge') { if (once(b, 1)) say('rev'); drive(b, h, last ? 15 : 13.5, 24); const w = b.x + b.dir * AXLE[1], i = slabAt(w); if (i >= 0 && i !== m.hole && m[`s${i}`] > 0) { act(b, 'stuck'); b.state = 'stuck'; b.t = 0; m.hole = i; nod(b, 3); h.say('strike', { x: w, y: PIT.top, power: 1 }); } }
  else if (a === 'stuck') { // the nose in the hole, the wheels in the air
    drive(b, h, 0, 60); m.spin += b.dir * h.step * 9 * (Math.sin(m.k * 5) > -0.2 ? 1 : 0); const [x, y] = on(b, 3.7, m.depth); if (y > PIT.top + 0.2) crack(b, h, slabAt(x)); for (let i = 0; i < 6; i++) if (m[`s${i}`] > 0) m[`s${i}`] = Math.max(m[`s${i}`], 0.6); m.tick -= h.step; if (m.tick <= 0) { m.tick = 0.42; say('rev', 0.55); } m.tip = 0.012 * Math.sin(m.k * 34);
    if (m.k > (last ? 2.7 : 3.3)) { act(b, 'free'); say('beep'); }
  } else if (a === 'free') { drive(b, h, m.k < 0.75 ? -5 : 0, 20); if (m.k > 0.35 && once(b, 1)) b.state = 'come'; if (m.k > 1.0) { mend(b, h); act(b, 'charge'); } }
}
/** Nobody steers any more: it glides from one end to the other, turning, and throws what it has in the blade. In the middle of the wheel nothing moves. */
function top(b: Boss, h: Hands, say: (id: string, power?: number) => void): void {
  const m = b.m; m.depth = to(m.depth, 0.05, h.step * 2); if (!m.once) { drive(b, h, 11, 24); if ((b.dir < 0 ? b.x < h.cols - 5.4 : b.x > 5.4) && once(b, 1)) { say('skid'); nod(b, 2); m.k = 0; m.tick = 0.9; } return; }
  const goal = m.tx * 5; b.vx = to(b.vx, goal, 16 * h.step); b.x += b.vx * h.step; m.spin += b.vx * h.step; m.tip += (0.03 * Math.sin(m.k * 9) - m.tip) * h.step * 10; m.turn += h.step * Math.min(1.3, 0.3 + m.k * 1.2);
  if ((m.tx < 0 && b.x < 5.2) || (m.tx > 0 && b.x > h.cols - 5.2)) { m.tx = -m.tx; h.say('strike', { x: b.x + b.vx * 0.5, y: PIT.top, power: 0 }); }
  m.tick -= h.step; if (m.tick <= 0) { m.tick = 0.6; const f = Math.sign(facing(b)) || 1, [x, y] = on(b, 3.6, -1.8), n = m.left++; b.sparks.push(x, y, f * (3.5 + (n % 4) * 2.6), -11.5 - (n % 3) * 2); say('blow', 0.7); if (n % 4 === 3) { nod(b, 1); h.say('horn', { x: b.x, y: b.y }); } if (n % 3 === 1) say('skid', 0.5); }
}
/** Frost runs over the snow from the side it left by. */
function frost(b: Boss, h: Hands): void { const m = b.m; m.frost += h.step; let left = 0; for (let i = 0; i < 6; i++) { if (m[`s${i}`] >= 0) continue; const n = b.dir < 0 ? 5 - i : i; if (m.frost > 0.25 + n * 0.14 && !near(h, i)) { m[`s${i}`] = 0; lay(h, i, true); h.say('boss', { id: 'plough-freeze', x: (SLABS[i] + SLABS[i + 1]) / 2, y: PIT.top, dx: SLABS[i + 1] - SLABS[i] }); } else left++; } if (!left) m.frost = -1; }

/** What one stands on at this place, heap or not. */
const skin = (h: Hands, x: number): number => { for (let y = 5; y < PIT.road; y++) if (h.cell(Math.floor(x), y) !== '.') return y; return PIT.road; };
/** The heap against the wall: it flies back over the machine, and he with it if he was inside. */
function burst(b: Boss, h: Hands): void {
  const m = b.m, me = h.me, n = b.hits > 2 ? 7 : 5, x = b.x + b.dir * (HEAP + 0.6), y = m.old - Math.min(3, m.tall); h.say('strike', { x, y: m.old, power: 1 }); h.say('boss', { id: 'plough-heap', x, y, dx: -b.dir, power: 1 }); for (let i = 0; i < n; i++) b.sparks.push(x - b.dir * i * 0.1, y - 0.3, -b.dir * (4.5 + i * (15 / n)), -14.5 - ((i * 7) % 5) * 0.9);
  if (me.alive && (b.dir < 0 ? me.x < b.x + b.dir * 3.4 : me.x > b.x + b.dir * 3.4)) { m.safe = 1.1; h.say('burst', { dx: -b.dir, dy: -1, power: 1 }); me.y = Math.min(me.y, m.old - 1); h.toss(-b.dir * 13, -19.5); }
  m.heap = 0; m.tall = 0; m.at = 0; clear(b, h);
}
function lumps(b: Boss, h: Hands): void {
  const s = b.sparks, me = h.me; for (let i = 0; i < s.length; i += 4) {
    if (s[i + 3] === ROLL) { const d = Math.sign(s[i + 2]), y = skin(h, s[i]) - 0.55, wall = skin(h, s[i] + d * 0.6) < y; s[i] += s[i + 2] * h.step; s[i + 1] = Math.min(y, s[i + 1] + 14 * h.step); if (wall || s[i] < 0.5 || s[i] > h.cols - 0.5) { h.say('boss', { id: 'plough-lump', x: s[i], y: s[i + 1], power: 0.6 }); s.splice(i, 4); i -= 4; } else if (me.alive && !me.swim && b.m.safe <= 0 && Math.hypot(s[i] - me.x, s[i + 1] - me.y + 0.6) < 0.9) { h.die(); return; } continue; }
    s[i] += s[i + 2] * h.step; s[i + 1] += s[i + 3] * h.step; s[i + 3] += GRAVITY * h.step; const low = h.cell(Math.floor(s[i]), Math.floor(s[i + 1] + 0.4)); if (s[i + 3] > 0 && (low !== '.' || s[i + 1] > PIT.road + 1)) { h.say('boss', { id: 'plough-lump', x: s[i], y: s[i + 1] + 0.4, power: 0.7 }); s.splice(i, 4); i -= 4; } else if (me.alive && !me.swim && b.m.safe <= 0 && Math.hypot(s[i] - me.x, s[i + 1] - me.y + 0.6) < 0.82) { h.die(); return; } }
}
/** Only the blade is hot. The roof is a drum, the bell is a bell. */
function touch(b: Boss, h: Hands, phase: number): void {
  if (b.state === 'wait') return; const m = b.m, me = h.me, cy = me.y - (me.swim ? T.curl : 0.62), f = facing(b), side = Math.abs(f);
  const [ax, ay] = on(b, 3.15, m.depth - 2.1), [bx, by] = on(b, 3.72, m.depth - 0.1), ys = me.swim ? [cy] : [me.y - 0.25, cy, me.y - 1.0];
  if (side > 0.36) for (const y of ys) { const l = (bx - ax) ** 2 + (by - ay) ** 2 || 1, k = clamp(((me.x - ax) * (bx - ax) + (y - ay) * (by - ay)) / l, 0, 1); if (Math.hypot(ax + (bx - ax) * k - me.x, ay + (by - ay) * k - y) < 0.56) return h.die(); }
  // he lands on it: tin
  if (!me.swim && me.vy > 2 && side > 0.5) for (const [u0, u1, v] of [[0.95, 2.5, -2.05], [-1.35, 0.95, -3.75]]) { const u = (me.x - b.x) / f, [, y] = on(b, clamp(u, u0, u1), v); if (u > u0 - 0.3 && u < u1 + 0.3 && me.y > y - 0.05 && me.y < y + 0.55) { h.toss(clamp(me.vx * 0.5 + b.vx * 0.55, -9, 9), -16.2); h.say('boss', { id: 'plough-roof', x: me.x, y }); return; } }
  if (m.deaf > 0 || b.state === 'dazed') return; const [x, y] = bellAt(b), d = Math.hypot(me.x - x, cy - y); if (me.swim || d > BELL.r + (m.ice ? 0.15 : 0)) return;
  if (x < 0.2 || x > h.cols - 0.2) return; const away = me.x > x ? 1 : -1;
  if (m.ice > 0) { if (me.lunge > 0 || (h.held.dive && Math.abs(me.vy) > 9)) { m.ice--; m.deaf = 0.16; h.say('boss', { id: m.ice ? 'plough-chip' : 'plough-shatter', x, y }); h.toss(away * 4, -13.5); } else { m.deaf = 0.3; h.say('boss', { id: 'plough-tink', x, y }); h.toss(away * 7, Math.min(-6, me.vy * 0.5)); } return; }
  h.say('boss', { id: 'plough-bell', x, y }); const stuck = b.state === 'stuck'; b.dir = f < 0 ? -1 : 1; m.turn = 0; hit(b, h, 'dazed'); m.deaf = 99; nod(b, 3); if (!b.won) { h.toss(-Math.sign(f || 1) * 6, -13); if (stuck) mend(b, h); }
}
