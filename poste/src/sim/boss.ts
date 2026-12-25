// Those who stand in his way. None of them is wicked, none of them is hurt: one has to be woken, the other has to be heard out.
import { T } from './tune.ts';
import type { Event, Me } from './world.ts';

export type BossKind = 'plough' | 'owl';
/** state: wait → come → (dazed) → wait … for the plough; perch → mark → dive → stuck/skim → rise for the owl. */
export interface Boss { kind: BossKind; hits: number; need: number; state: string; t: number; x: number; y: number; dir: 1 | -1; tx: number; ty: number; fx: number; fy: number; n: number; /** Blows she only pretends before the true one. */ feint: number; won: boolean; sparks: number[] }
/** Before the first blow of a stranger: time to look, and to read a line. */
export const CALM = 2.8;
export const newBoss = (kind: BossKind, cols: number, floor: number): Boss => ({ kind, hits: 0, need: 3, state: kind === 'plough' ? 'wait' : 'perch', t: -CALM, x: kind === 'plough' ? cols + 8 : cols * 0.5, y: kind === 'plough' ? floor : 3.6, dir: -1, tx: 0, ty: 0, fx: 0, fy: 0, n: 0, feint: 0, won: false, sparks: [] });
export const copyBoss = (b: Boss | null): Boss | null => (b ? { ...b, sparks: [...b.sparks] } : null);
/** After a fall the blows already given still count. */
export function calmBoss(b: Boss, cols: number, floor: number): void { if (b.won) return; Object.assign(b, newBoss(b.kind, cols, floor), { hits: b.hits, dir: b.dir, t: b.hits ? 0 : -CALM }); if (b.kind === 'plough') b.x = b.dir < 0 ? cols + 8 : -8; }

/** Where the bell hangs, and what the blade covers. */
export const BELL = { back: 2.4, up: 5.2 }, BLADE = { from: 2.3, to: 3.9, up: 2.3 };
export const bladeDepth = (hits: number) => (hits === 0 ? 0.15 : 1.15), ploughSpeed = (hits: number) => 9 + hits * 1.5;
export interface Hands { step: number; cols: number; floor: number; me: Me; quick: boolean; say(type: Event['type'], more?: Partial<Event>): void; die(): void; toss(vx: number, vy: number): void }

export function stepBoss(b: Boss, h: Hands): void {
  if (b.won) { b.t += h.step; if (b.kind === 'owl') { if (b.t < 0.1) b.dir = h.me.x > h.cols / 2 ? -1 : 1; if (b.t < 1.1) b.tx = Math.max(2, Math.min(h.cols - 2, h.me.x + b.dir * 2.7)); b.x += (b.tx - b.x) * h.step * 3; b.y += (h.floor - 1.36 - b.y) * h.step * 2.2; } return; }
  b.t += h.step; if (b.kind === 'plough') plough(b, h); else owl(b, h);
}
function hit(b: Boss, h: Hands, state: string): void { b.hits++; b.t = 0; b.state = state; h.say('hit', { x: b.x, y: b.y, power: b.hits }); if (b.hits >= b.need) { b.won = true; b.state = 'won'; b.sparks.length = 0; h.say('won', { x: b.x, y: b.y }); } }

function plough(b: Boss, h: Hands): void {
  const m = h.me, v = ploughSpeed(b.hits), far = 8.5;
  if (b.state === 'wait') { b.x = b.dir < 0 ? h.cols + far : -far; if (b.t > 1.35 - b.hits * 0.2) { b.state = 'come'; b.t = 0; h.say('horn', { x: b.x, y: b.y }); } }
  else if (b.state === 'come') {
    b.x += b.dir * v * h.step; if (b.hits > 0 && b.x > 1 && b.x < h.cols - 1) { b.n += h.step; if (b.n > (b.hits > 1 ? 0.45 : 0.7)) { b.n = 0; b.sparks.push(b.x + b.dir * 2.4, h.floor - 0.4, b.dir * (v + 1.5 + (b.sparks.length % 3) * 2.5), -12.5 - (b.sparks.length % 2) * 2.5); } }
    if (b.dir < 0 ? b.x < -far : b.x > h.cols + far) { b.dir = -b.dir as 1 | -1; b.state = 'wait'; b.t = 0; }
  } else if (b.state === 'dazed') { b.x += b.dir * v * Math.max(0, 0.5 - b.t) * h.step; if (b.t > 1.5) { b.state = 'come'; b.t = 0; } }
  for (let i = 0; i < b.sparks.length; i += 4) { b.sparks[i] += b.sparks[i + 2] * h.step; b.sparks[i + 1] += b.sparks[i + 3] * h.step; b.sparks[i + 3] += 30 * h.step; if (b.sparks[i + 1] > h.floor + 0.1) { b.sparks.splice(i, 4); i -= 4; } else if (m.alive && !m.swim && Math.hypot(b.sparks[i] - m.x, b.sparks[i + 1] - m.y + 0.6) < 0.62) return h.die(); }
  if (!m.alive) return; const cy = m.y - (m.swim ? T.curl : 0.62), a = b.x + b.dir * BLADE.from, c = b.x + b.dir * BLADE.to;
  if (b.state === 'come' && m.x > Math.min(a, c) - 0.25 && m.x < Math.max(a, c) + 0.25 && cy > h.floor - BLADE.up - 0.2 && cy - 0.3 < h.floor + bladeDepth(b.hits)) return h.die();
  if (b.state !== 'dazed' && b.x > -1 && b.x < h.cols + 1 && !m.swim && Math.hypot(m.x - (b.x - b.dir * BELL.back), cy - (h.floor - BELL.up)) < 1.25) { hit(b, h, 'dazed'); h.toss(-b.dir * 5, -13); }
}

/** She sees everything that shows on the snow, and only hears what is under it. */
function owl(b: Boss, h: Hands): void {
  const m = h.me, cy = m.y - (m.swim ? T.curl : 0.62), wait = [1.5, 1.15, 0.9][b.hits] ?? 0.9, mark = [0.62, 0.5, 0.42][b.hits] ?? 0.42, held = [1.7, 1.4, 1.15][b.hits] ?? 1.1, touch = Math.hypot(m.x - b.x, cy - b.y) < 1.15;
  if (b.state === 'perch') { const gx = h.cols * (b.dir < 0 ? 0.24 : 0.76); b.x += (gx - b.x) * h.step * 3; b.y += (3.4 + 0.25 * Math.sin(b.t * 3) - b.y) * h.step * 4; if (m.alive && b.t > wait && m.since > 1.2) { b.state = 'mark'; b.t = 0; h.say('screech', { x: b.x, y: b.y }); } }
  else if (b.state === 'mark') { if (b.t < mark - 0.2) { b.tx = m.x + m.vx * 0.12; b.ty = Math.min(cy, h.floor + 0.35); b.n = m.swim && b.feint <= 0 ? 1 : 0; if (b.feint > 0) b.ty = Math.min(cy, h.floor - 0.2); } if (b.t > mark) { b.state = 'dive'; b.t = 0; b.fx = b.x; b.fy = b.y; b.tx = Math.max(1.5, Math.min(h.cols - 1.5, b.tx)); } }
  else if (b.state === 'dive') {
    const l = Math.hypot(b.tx - b.fx, b.ty - b.fy) || 1, k = Math.min(1, (b.t * 27) / l); b.x = b.fx + (b.tx - b.fx) * k; b.y = b.fy + (b.ty - b.fy) * k; if (m.alive && Math.hypot(m.x - b.x, cy - b.y) < 0.95) return h.die();
    if (k >= 1) { h.say('strike', { x: b.x, y: b.y, power: b.n }); b.t = 0; if (b.n) { b.state = 'stuck'; } else { b.feint = Math.max(0, b.feint - 1); b.state = 'skim'; b.fx = b.x; b.fy = b.y; } }
  } else if (b.state === 'stuck') {
    if (m.alive && touch && b.t > 0.12 && (h.quick || m.swim)) { hit(b, h, 'rise'); b.feint = b.hits; if (m.swim) h.say('burst', { dx: 0, dy: -1, power: 1 }); h.toss(m.x < b.x ? -7 : 7, -15); b.fx = b.x; b.fy = b.y; b.dir = -b.dir as 1 | -1; }
    else if (b.t > held) { b.state = 'rise'; b.t = 0; b.feint = b.hits; b.fx = b.x; b.fy = b.y; b.dir = -b.dir as 1 | -1; }
  } else if (b.state === 'skim') { b.x += b.dir * 15 * h.step; b.y -= 7 * h.step * b.t * 3; if (m.alive && b.t < 0.35 && Math.hypot(m.x - b.x, cy - b.y) < 0.85) return h.die(); if (b.t > 0.55) { b.state = 'rise'; b.t = 0; b.fx = b.x; b.fy = b.y; b.dir = -b.dir as 1 | -1; } }
  else if (b.state === 'rise') { const k = Math.min(1, b.t / 0.8), e = k * k * (3 - 2 * k), gx = h.cols * (b.dir < 0 ? 0.24 : 0.76); b.x = b.fx + (gx - b.fx) * e; b.y = b.fy + (3.4 - b.fy) * e; if (k >= 1) { b.state = 'perch'; b.t = b.feint < b.hits ? wait * 0.6 : 0; } }
}
