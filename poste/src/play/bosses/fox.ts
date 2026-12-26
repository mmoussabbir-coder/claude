// Rousse as she is seen in the fight: her body follows the rules, her swimming shows only as a swelling, and what she digs away is hollow.
import { Fox, type FoxAct, type FoxMood } from '../../cast/fox.ts';
import { curve, noise, oval, type Pt } from '../../chalk/hand.ts';
import type { Pen } from '../../chalk/pen.ts';
import { C } from '../../chalk/things.ts';
import type { Boss } from '../../sim/boss/index.ts';
import { heapAt, LANE, TOUCHES } from '../../sim/boss/fox.ts';
import type { World } from '../../sim/world.ts';
import type { Look } from './index.ts';

const ACT: Record<string, FoxAct> = { rummage: 'rummage', prowl: 'prowl', crouch: 'crouch', dash: 'dash', skid: 'skid', listen: 'listen', wiggle: 'wiggle', leap: 'leap', bounce: 'land', stuck: 'stuck', pop: 'pop', tumble: 'tumble', shake: 'shake', fall: 'tumble', sulk: 'proud', flop: 'flop', sink: 'dig', under: 'swim', bulge: 'swim', burst: 'leap', raid: 'leap', raided: 'land', duck: 'leap', dig: 'dig', home: 'leap', cross: 'leap', perch: 'sit', throw: 'throw', aim: 'crouch', swoop: 'leap', again: 'land', poise: 'wiggle', kick: 'cling' };
const MOOD: Record<string, FoxMood> = { tumble: 'hurt', fall: 'hurt', flop: 'cross', shake: 'cross', sulk: 'cross', dig: 'cross', poise: 'laugh', rummage: 'sly' };
const f = new Fox(), seen = { t: -1, room: null as World['room'] | null, x: 0, state: '', since: 0, walked: 0 };
function follow(w: World, b: Boss, t: number, talk: boolean): void {
  if (seen.t === t) return; const dt = t - seen.t, fresh = seen.room !== w.room || dt < 0 || dt > 0.3; seen.t = t; seen.room = w.room;
  const sits = b.won && !!b.m.sit, state = b.won ? (sits ? 'won' : 'home') : b.state; if (fresh || state !== seen.state) { seen.state = state; seen.since = b.won ? 0 : b.t; } else seen.since += dt;
  let act: FoxAct = b.won ? (sits ? 'sit' : 'leap') : ACT[b.state] ?? 'stand'; if (act === 'prowl' && Math.abs(b.vx) > 5.5) act = 'run'; if (act === 'prowl' && b.vy) act = 'leap'; if (act === 'prowl' && Math.abs(b.vx) < 0.4) act = 'stand';
  if (!fresh) seen.walked += Math.abs(b.x - seen.x); seen.x = b.x; const dx = w.me.x - b.x, dy = w.me.y - b.y; f.b = { x: b.x, y: b.y, vx: b.vx, vy: b.vy, face: b.dir, act, t: seen.since, walked: seen.walked, look: [dx, dy] };
  f.bag = b.won ? 0 : 1 - (b.hits + b.m.k / TOUCHES[Math.min(2, b.hits)]) / 3; f.mood = b.won ? 'sad' : MOOD[b.state] ?? 'sly'; f.talk = talk; f.whole = !b.won && (b.state === 'under' || b.state === 'bulge') ? 0.4 : 1; if (fresh) f.settle(t); else f.step(dt);
}
/** Where the snow has gone: the yards between the houses, their planks, and what is left in heaps. */
function yard(pen: Pen, w: World): void {
  const S = w.room.floor, open = (x: number) => x < w.room.cols && w.room.map[S + 1]?.[x] === 's' && w.cell(x, S + 1) !== 's', stack = (x: number) => w.room.map[S]?.[x] === '#'; let a = -1;
  for (let x = LANE.ledge; x <= w.room.cols; x++) { if (open(x) && (a < 0 || stack(x) === stack(a))) { if (a < 0) a = x; continue; } if (a < 0) continue; const z = x, y0 = stack(a) ? S + 1 : S - 0.22; pen.shape([[a - 0.1, y0], [z + 0.1, y0], [z + 0.1, LANE.low + 0.1], [a - 0.1, LANE.low + 0.1]], { fill: C.rockDark, much: 0.42, rub: 0.02, step: 0.2, seed: 5, dir: (X, y) => 1.5 + 0.2 * noise(X, y), light: (X, y) => 0.3 + 0.35 * noise(X * 0.7, y * 0.4) }); pen.line([[a, LANE.low], [(a + z) / 2, LANE.low + 0.05], [z, LANE.low]], 0.09, C.earthEdge, 0.9, a); pen.lift(); a = open(x) ? x : -1; }
  for (const [p, q] of LANE.roofs) { if (w.cell(p, LANE.roof) !== '=') continue; const y = LANE.roof; let e = p; while (e <= q && w.cell(e, y) === '=') e++; pen.shape([[p, y], [e, y + 0.02], [e - 0.05, y + 0.3], [p + 0.05, y + 0.32]], { fill: C.wood, much: 1, step: 0.09, edge: C.woodEdge, edgeWidth: 0.05, halo: 0.05, light: () => 0.7 }); for (let u = p + 0.7; u < e; u += 1.6) pen.line([[u, y + 0.32], [u + 0.03, y + 0.75]], 0.07, C.wood, 0.8, u); pen.lift(); pen.shape(curve([[p - 0.05, y + 0.04], [p + 0.8, y - 0.12], [(p + e) / 2, y - 0.05], [e - 0.7, y - 0.13], [e + 0.05, y + 0.04]], true, 4), { fill: C.snow, much: 1.1, step: 0.09, edge: C.white, edgeWidth: 0.05 }); }
  LANE.heaps.forEach(([p, q]) => { if (w.cell(p, LANE.heap) !== 's' || !open(p)) return; const h = LANE.heap, e = q + 1; pen.shape(curve([[p - 0.15, LANE.low], [p + 0.02, h + 0.6], [p + 0.45, h + 0.02], [(p + e) / 2, h - 0.12], [e - 0.45, h + 0.02], [e - 0.02, h + 0.6], [e + 0.15, LANE.low]], true, 4), { fill: C.snowBlue, much: 1, rub: 0.34, step: 0.13, edge: C.white, edgeWidth: 0.085, halo: 0.05, seed: p, light: (_x, y) => 0.95 - (y - h) * 0.25 }); });
}
/** The snow lifts over her back. */
function swell(pen: Pen, b: Boss, S: number, t: number): void {
  const at = b.state === 'bulge' ? b.tx : b.x, k = b.state === 'bulge' ? 0.35 + 0.5 * Math.min(1, b.t / 0.4) : 0.2 + 0.05 * Math.sin(t * 13), wide = b.state === 'bulge' ? 1.1 : 0.9; pen.shape(curve([[at - wide, S + 0.12], [at - wide * 0.5, S - k * 0.7], [at, S - k], [at + wide * 0.5, S - k * 0.7], [at + wide, S + 0.12]], true, 5), { fill: C.snow, much: 1.1, rub: 0.4, step: 0.1, edge: C.white, edgeWidth: 0.08 });
  for (const s of [-1, 1]) pen.line([[at + s * 0.2, S - k * 0.8], [at + s * 0.5, S - k * 0.35], [at + s * 0.8, S + 0.15]], 0.05, C.snowDeep, 0.9, s + 2); pen.lift();
}
const r = Math.random;
export const fox: Look = {
  who: 'rousse',
  behind(pen, w) { yard(pen, w); },
  draw(pen, w, b, h) {
    follow(w, b, h.t, h.talk); const S = w.room.floor; if (!b.won && (b.state === 'under' || b.state === 'bulge' || b.state === 'sink')) swell(pen, b, S, h.t); f.draw(pen, h.boil);
    if (b.state === 'stuck' && !b.won) { const y = b.m.S ?? S; pen.shape(curve([[b.x - 0.95, y + 0.12], [b.x - 0.45, y - 0.26], [b.x + 0.1, y - 0.14], [b.x + 0.55, y - 0.3], [b.x + 0.95, y + 0.12]], true, 5), { fill: C.snow, much: 1.2, rub: 0.5, step: 0.09, edge: C.white, edgeWidth: 0.07 }); }
    for (let i = 0; i < b.sparks.length; i += 4) { const [x, y] = [b.sparks[i], b.sparks[i + 1]], o: Pt[] = oval(x, y, 0.3, 0.28, h.t * 9, 12); pen.shape(o, { fill: C.snow, much: 1.4, rub: 0.6, step: 0.08, edge: C.white, edgeWidth: 0.07, halo: 0.08 }); pen.seg(x - b.sparks[i + 2] * 0.03, y - b.sparks[i + 3] * 0.03, x - b.sparks[i + 2] * 0.07, y - b.sparks[i + 3] * 0.07, 0.06, C.snowBlue, 0.7, i); } pen.lift(); void heapAt;
  },
  event(e, h) {
    if (e.type === 'boss') { const id = e.id ?? '';
      if (id === 'fox-yelp') for (let i = 0; i < 16; i++) h.bit(e.x, e.y, (r() - 0.5) * 14, -4 - r() * 9, 0.09 + r() * 0.05, 1 + r() * 0.8, i % 4 ? C.paper : C.thornEdge, 13, 0.3);
      else if (/burst|plunge|pop|slip|dig/.test(id)) h.spray(e.x, e.y + 0.7, 0, -1, id === 'fox-dig' ? 9 : 26, 8, 2, 0.13); else if (/splat/.test(id)) h.spray(e.x, e.y, 0, -1, 9, 4, 3, 0.1); return true; }
    if (e.type === 'hit' || e.type === 'won') { for (let i = 0; i < 34; i++) h.bit(e.x, e.y - 0.8, (r() - 0.5) * 18, -5 - r() * 12, 0.09 + r() * 0.06, 1.2 + r(), i % 4 ? C.paper : C.thornEdge, 12, 0.32); return true; } return false;
  },
};
