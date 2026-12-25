// Hortense. She has lived alone in the hollow tree for so long that she only sees what moves. Four ways to hunt, one after the other:
//  0 by eye    she takes whatever stirs; when she misses, her claws stay in the deep snow. Once fooled, she stops half way down and looks again.
//  1 by ear    her wing has baked the snow into a crust, he is heard at every step, her claws slide on it. A load that falls from the branches is louder than a hare, and makes a soft place.
//  2 by wing   the snow is gone. Her feathers are knives; they stay in the bark, where he was. Wherever he was, there is a step. The second time they bend and drop him.
//  3 by night  nothing but eyes. One pair is hers. She does not see what does not move: a stump, for instance, between them.
//              The last time, she changes places in full sight.
import { T } from '../tune.ts';
import { hit } from './hit.ts';
import type { Boss, Hands, Place, Rules } from './index.ts';

/** The place: snow from TOP to BASE between two banks, two old stumps that stand out of it, and the great trunk behind. */
export const FLY = 12.5, TOP = 9, BASE = 12, MID = 13, STUMPS = [[7, 9], [17, 19]] as const, STUMP = 7, FEET = 1.3, TRUNK = 4.5;
export const SNOW: readonly number[] = Array.from({ length: 26 }, (_, x) => x).filter((x) => x > 2 && x < 23 && !STUMPS.some(([a, b]) => x >= a && x < b));
/** Where she sits, by daylight; and in the dark every place from which eyes look, hers among them. */
export const PERCH = [4.5, 21.5] as const, HIGH = 3.2, HOVER = 2.1, SPOTS = [[4.5, 3.2], [8.9, 1.9], [13, 4.75], [17.1, 1.9], [21.5, 3.2]] as const;
/** The loads on the two branches. */
export const LOADS = [10, 15] as const;
/** Under the snow, when there is some, nobody sees them. */
export const thorny = (x: number): boolean => x === 4 || x === 5 || x === 20 || x === 21;
/** Which of her four ways, after so many blows. */
export const WAY = [0, 0, 1, 2, 2, 3, 3, 3], way = (b: Boss): number => WAY[b.hits];
/** The last time her eyes leave one place for another, between these seconds, and a small pair goes the other way. */
export const SWAP = [1.15, 1.85] as const;
export const SHOTS = 5, EVERY = 0.95, KEEP = 6, /** How long one of them carries him, the second time. */ BEND = 0.75;
const RATE = { stoop: 27, rake: 14.5, feather: FLY }, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), dice = (n: number) => { const v = Math.sin(n * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); };

export const owl: Rules = {
  fresh: (p: Place, hits) => ({ need: 7, state: WAY[hits] < 2 ? 'perch' : WAY[hits] === 2 ? 'hover' : 'night', x: WAY[hits] === 2 ? MID : PERCH[1], y: WAY[hits] === 2 ? HOVER : HIGH, dir: -1, m: { again: hits ? 1 : 0, laid: 0, see: 0, side: 1, dark: 0, k: 0, base: p.floor } }),
  step, after,
};
const tile = (h: Hands, x: number, y: number) => h.cell(Math.floor(x), Math.floor(y));
const go = (b: Boss, state: string) => { b.state = state; b.t = 0; b.fx = b.x; b.fy = b.y; };
const noise = (h: Hands, id: string, x: number, y: number, power = 1) => h.say('boss', { id, x, y, power });

/* the ground: how many tiles of snow are left in each column, and where it has a crust */
const own = (b: Boss, x: number, y: number) => { const d = b.m[`d${x}`] ?? 3; return y < TOP || !SNOW.includes(x) || y >= BASE - d ? null : d === 0 && y === BASE - 1 && thorny(x) ? '^' as const : '.' as const; };
function lay(b: Boss, h: Hands, x: number, d: number): void { if ((b.m[`d${x}`] ?? 3) === d) return; b.m[`d${x}`] = d; b.m[`c${x}`] = 0; for (let y = TOP; y < BASE; y++) h.put(x, y, own(b, x, y)); }
function bake(b: Boss, h: Hands, x: number, on: boolean): void { if (!!b.m[`c${x}`] === on) return; b.m[`c${x}`] = on ? 1 : 0; h.put(x, TOP, on ? 'c' : own(b, x, TOP)); }
/** A hole in the crust, three tiles wide. */
function open(b: Boss, h: Hands, x: number, wide = 1): void { const c = Math.floor(x); let some = false; for (let i = c - wide; i <= c + wide; i++) if (b.m[`c${i}`]) { bake(b, h, i, false); some = true; } if (some) noise(h, 'owl-crust', x, TOP); }

function step(b: Boss, h: Hands): void {
  const m = h.me, q = b.m, cy = m.y - (m.swim ? T.curl : 0.62), near = (x: number, y: number, r: number) => m.alive && Math.hypot(m.x - x, cy - y) < r;
  if (!q.laid) { q.laid = 1; if (way(b) === 1) for (const x of SNOW) bake(b, h, x, true); if (way(b) === 2) for (const x of SNOW) lay(b, h, x, 0); if (way(b) > 1) for (const x of LOADS) h.take(x, 2); }
  loads(b, h); if (way(b) === 1) crust(b, h); feathers(b, h); if (!m.alive) return;
  // caught in the snow, or stunned: she can be touched, but only by someone who means it
  if (b.state === 'stuck' || b.state === 'dazed') {
    if (near(b.x, b.y + 0.35, 1.45) && b.t > 0.1) { if (h.quick || m.swim) return struck(b, h); }
    if (b.t > (b.state === 'stuck' ? (way(b) ? 1.75 : 1.6) : 2.5)) { noise(h, 'owl-free', b.x, b.y); go(b, 'rise'); } return;
  }
  if (b.state === 'rise') { const s = b.x < MID ? 1 : 0; if (b.t === 0 || !q.up) { q.up = 1; q.side = s; } const k = Math.min(1, b.t / 0.85), e = k * k * (3 - 2 * k); b.x = b.fx + (PERCH[q.side] - b.fx) * e; b.y = b.fy + (HIGH - b.fy) * (1 - (1 - e) ** 1.6) - 0.9 * Math.sin(k * 3.14); b.dir = q.side ? -1 : 1; if (k >= 1) { q.up = 0; q.see = 0; q.k++; go(b, way(b) === 3 ? 'gone' : 'perch'); } return; }
  if (b.state === 'reel') { b.x += b.vx * h.step; b.y += b.vy * h.step; b.vx *= 1 - 2.2 * h.step; b.vy += 9 * h.step; if (b.t > 0.75) go(b, way(b) === WAY[b.hits - 1] && way(b) !== 2 ? 'rise' : 'climb'); return; }
  if (b.state === 'climb') { const k = Math.min(1, b.t / 0.95), e = k * k * (3 - 2 * k), up = way(b) === 3 ? -4 : HOVER; b.x = b.fx + (MID - b.fx) * e; b.y = b.fy + (up - b.fy) * e; if (k >= 1) { go(b, way(b) === 3 ? 'night' : 'swell'); q.beats = 0; if (way(b) === 3) for (let i = 0; i < KEEP; i++) if (q[`fx${i}`]) pull(b, h, i); } return; }
  if (b.state === 'stoop') return stoop(b, h, near);
  if (b.state === 'skim') { b.x += b.dir * 13 * h.step; b.y -= 26 * b.t * h.step; if (b.t < 0.3 && !m.swim && near(b.x, b.y + 0.5, 0.85)) return h.die(); if (b.t > 0.5) go(b, 'rise'); return; }
  if (b.state === 'swell' || b.state === 'beat') return beat(b, h);
  if (way(b) < 2) hunt(b, h, near); else if (way(b) === 2) wings(b, h, near); else night(b, h);
}

function struck(b: Boss, h: Hands): void {
  const m = h.me, s = m.x < b.x ? -1 : 1; if (m.swim) h.say('burst', { dx: 0, dy: -1, power: 1 }); const high = way(b) === 2; hit(b, h, 'reel'); h.toss(high ? Math.sign(MID - m.x) * 3 || 3 : s * 8, high ? -9 : -14); b.vx = -s * 7; b.vy = -9; b.sparks.length = 0; b.m.up = 0; b.m.k = -1; b.m.twice = 0;
}

/** Eye and ear: she sits, she takes the air, she falls. */
function hunt(b: Boss, h: Hands, near: (x: number, y: number, r: number) => boolean): void {
  const m = h.me, q = b.m, ear = way(b) === 1;
  if (b.state === 'perch') {
    const p = PERCH[q.side]; b.x += (p - b.x) * h.step * 6; b.y += (HIGH - b.y) * h.step * 6; if (m.since < 1.1) { b.t = 0; return; }
    const stir = Math.hypot(m.vx, m.vy) > 1.2; if (ear) { heard(b, h); q.see = clamp(q.see + h.step * (h.time - q.nt < 0.12 ? 2.6 : -0.9), 0, 1); } else q.see = clamp(q.see + h.step * (m.swim ? -1.6 : stir ? 1.7 : -1.1), 0, 1);
    if (b.t < (ear ? 0.55 : 0.9)) return; if (!ear && q.k === 0) { go(b, 'crouch'); noise(h, 'owl-call', b.x, b.y); return; } if (q.load) { q.load = 0; q.tx = q.lx; q.sure = 1; return take(b, h); }
    if (q.see >= 1) { q.sure = 0; return take(b, h); }
    // she has waited long enough: whatever stands out of the snow, she mows. Or, if he is below, she listens and strikes there
    if (b.t > (ear ? 2.6 : q.k ? 1.9 : 1.5)) { if (m.swim && !ear) { q.sure = 0; noise(h, 'owl-listen', b.x, b.y); return take(b, h); } go(b, 'crouch'); noise(h, 'owl-call', b.x, b.y); }
  } else if (b.state === 'crouch') { if (b.t > 0.55) { b.dir = q.side ? -1 : 1; go(b, 'rake'); } }
  else if (b.state === 'rake') {
    b.x += b.dir * RATE.rake * Math.min(1, 0.45 + b.t * 1.6) * h.step; const far = Math.abs(b.x - b.fx), low = Math.min(1, far / 4.2), e = low * low * (3 - 2 * low); let y = b.fy + (TOP - 1.3 - b.fy) * e; for (const [a, c] of STUMPS) { const d = Math.abs(b.x - (a + c) / 2); if (d < 2.3) y = Math.min(y, STUMP - 1.75 + 2.5 * Math.max(0, (d - 1.1) / 1.2) ** 1.5); } b.y = y;
    if (near(b.x, b.y + 0.55, 0.92)) return h.die(); if (b.dir < 0 ? b.x < 1.2 : b.x > h.cols - 1.2) { q.side = b.dir < 0 ? 0 : 1; if (b.hits === 1 && !q.twice) { q.twice = 1; go(b, 'turn'); } else { q.twice = 0; q.up = 1; go(b, 'rise'); } }
  } else if (b.state === 'turn') { const k = b.t / 0.62; b.x += (PERCH[q.side] - b.x) * h.step * 5; b.y += (HIGH + 1.4 - b.y) * h.step * 5; b.dir = k > 0.5 ? (q.side ? -1 : 1) : b.dir; if (k >= 1) go(b, 'rake');
  } else if (b.state === 'aim') {
    // off the branch, up over the place; for a moment she hangs there and takes its measure
    if (!q.sure && (!q.set || b.t < q.set + 0.02 || b.t < 0.42)) { if (ear) { heard(b, h); q.tx = q.nx; } else { q.tx = m.x + m.vx * 0.1; b.ty = m.swim ? cyOf(m) : TOP - 0.5; } } q.tx = clamp(q.tx, 1, h.cols - 1); if (ear) b.ty = TOP - 0.5;
    if (!q.set) { let s = b.x < q.tx ? -1 : 1; if (blocked(q.tx + s * 3.4, 2.7, q.tx, TOP - 0.5)) s = -s as 1 | -1; if (!q.from) q.from = s; else if (blocked(q.tx + q.from * 3.4, 2.7, q.tx, TOP - 0.5)) q.from = s; }
    const X = clamp(q.tx + q.from * 3.4, 1.5, h.cols - 1.5), dx = X - b.x, dy = 2.7 - b.y, l = Math.hypot(dx, dy), pace = Math.min(19, 5 + b.t * 40, 3 + l * 9); if (l > 0.02) { const u = Math.min(1, pace * h.step / l); b.x += dx * u; b.y += dy * u; } b.dir = q.tx > b.x ? 1 : -1;
    if (l < 0.9 && !q.set) q.set = b.t; if (q.set && b.t > q.set + (q.sure ? 0.3 : 0.17) && b.t > (ear ? 0.55 : 0.6)) { q.from = 0; q.set = 0; b.tx = q.tx; q.hang = b.hits === 1 && q.k % 2 === 1 ? 1 : 0; go(b, 'stoop'); noise(h, 'owl-stoop', b.x, b.y); }
  } else if (b.state === 'hang') { // she opened her wings half way down: now she looks where he went
    if (b.t < 0.3) { b.tx = m.x + m.vx * 0.08; b.ty = m.swim ? cyOf(m) : TOP - 0.5; } b.y -= 1.2 * h.step; if (b.t > 0.46) { b.tx = clamp(b.tx, 1, h.cols - 1); go(b, 'stoop'); }
  } else if (b.state === 'skid') { const v = 15 * Math.max(0, 1 - b.t / 0.62); b.x += b.dir * v * h.step; b.y = TOP - 1.05; if (b.t < 0.5 && near(b.x, b.y + 0.55, 0.95)) return h.die(); if (b.t > 0.62 || b.x < 1.4 || b.x > h.cols - 1.4 || tile(h, b.x + b.dir * 0.8, TOP - 1) === '#') go(b, 'rise'); }
  else go(b, 'perch');
}
const cyOf = (m: { y: number }) => m.y - T.curl;
function take(b: Boss, h: Hands): void { go(b, 'aim'); b.m.from = 0; b.m.set = 0; if (way(b) === 0) b.m.tx = h.me.x; else if (!b.m.sure) b.m.tx = b.m.nx; b.ty = TOP - 0.5; noise(h, 'owl-rustle', b.x, b.y); }
/** Does a stump stand on this line? Counted with her width. */
export function blocked(x0: number, y0: number, x1: number, y1: number, wide = 0.42): boolean { for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40, y = y0 + ((y1 - y0) * i) / 40; if (y > STUMP - wide) for (const [a, c] of STUMPS) if (x > a - wide && x < c + wide) return true; } return false; }

function stoop(b: Boss, h: Hands, near: (x: number, y: number, r: number) => boolean): void {
  const q = b.m, m = h.me, dark = way(b) === 3, l = Math.hypot(b.tx - b.fx, b.ty - b.fy) || 1, k = Math.min(1, (b.t * RATE.stoop * Math.min(1, 0.55 + b.t * 3)) / l); b.x = b.fx + (b.tx - b.fx) * k; b.y = b.fy + (b.ty - b.fy) * k; b.dir = b.tx > b.fx ? 1 : -1;
  if (q.hang && k > 0.42) { q.hang = 0; go(b, 'hang'); noise(h, 'owl-brake', b.x, b.y); return; }
  if (dark && b.y > STUMP - 0.55) for (const [a, c] of STUMPS) if (b.x > a - 0.5 && b.x < c + 0.5) { const s = b.fx < (a + c) / 2 ? -1 : 1; b.x = s < 0 ? a - 1 : c + 1; b.y = TOP - 1.0; b.dir = -s as 1 | -1; go(b, 'dazed'); noise(h, 'owl-crash', s < 0 ? a : c, STUMP + 0.4); return; }
  if (dark && m.swim && k > 0.72) { b.y = Math.min(b.y, TOP - 1.4); noise(h, 'owl-brake', b.x, b.y); go(b, 'skim'); return; }
  if (near(b.x, b.y, 0.95)) return h.die(); if (k < 1) return;
  const under = tile(h, b.x, TOP); if (!dark && under === 's' && tile(h, b.x, TOP - 1) !== '#') { b.y = Math.max(TOP - 0.75, Math.min(b.ty, TOP - 0.45)); h.say('strike', { x: b.x, y: TOP, power: 1 }); go(b, 'stuck'); return; }
  b.y = TOP - 1.05; if (under === 'c') { h.say('strike', { x: b.x, y: TOP, power: 0 }); noise(h, 'owl-skid', b.x, TOP); go(b, 'skid'); return; } h.say('strike', { x: b.x, y: b.y + 1, power: 0 }); go(b, 'skim');
}

/** What she hears: felt feet on the crust, a fall, a dive. Who stands still or is in the air makes no noise. */
function heard(b: Boss, h: Hands): void { const m = h.me, q = b.m; if ((m.ground && Math.abs(m.vx) > 2) || (m.swim && Math.hypot(m.vx, m.vy) > 5) || (m.ground && !q.was && q.wy > 5)) { q.nx = m.x; q.nt = h.time; } }
/** The crust: he goes through it when he falls with the dive held, or pushes from below. */
function crust(b: Boss, h: Hands): void {
  const m = h.me, q = b.m, c = b.m[`c${Math.floor(m.x)}`]; if (q.nx === undefined) { q.nx = m.x; q.nt = -9; }
  if (m.alive && c) { if (m.swim) { q.push = m.y - T.curl * 2 < TOP + 1.1 ? (q.push ?? 0) + h.step : 0; if (q.push > (h.held.dive ? 0.02 : 0.25) || tile(h, m.x, m.y - T.curl) === 'c') { open(b, h, m.x); q.push = 0; } } else if (m.ground && h.held.dive && q.wy > 9 && Math.abs(m.y - TOP) < 0.05) { open(b, h, m.x); m.ground = false; } }
  q.was = m.ground ? 1 : 0; q.wy = m.vy;
}
/** What lies on the branches falls when it is touched: here comes the lump, and the noise. */
function loads(b: Boss, h: Hands): void {
  const q = b.m; LOADS.forEach((x, i) => {
    const there = h.cell(x, 2) === 's' ? 1 : 0; if (q[`l${i}`] === 1 && !there && way(b) < 2) { q[`y${i}`] = 4; q[`v${i}`] = 1; } q[`l${i}`] = there;
    if (q[`y${i}`]) { q[`v${i}`] += 40 * h.step; q[`y${i}`] += q[`v${i}`] * h.step; if (q[`y${i}`] >= TOP) { q[`y${i}`] = 0; noise(h, 'owl-load', x + 0.5, TOP); if (way(b) === 1) { for (const c of [x - 1, x, x + 1]) bake(b, h, c, false); q.load = 1; q.lx = x + 0.5; } } }
  });
}

/** One beat of both wings. The first bakes the snow; later ones carry it away, and everything that is not held. */
function beat(b: Boss, h: Hands): void {
  const m = h.me, q = b.m, strip = way(b) === 2, first = q.beats === 0; b.x += (MID - b.x) * h.step * 3; b.y += (HOVER + (b.state === 'swell' ? -0.3 : 0.35) - b.y) * h.step * 7;
  if (b.state === 'swell') { if (b.t === h.step || !q.breath) { q.breath = 1; noise(h, 'owl-swell', b.x, b.y); } if (b.t > (first ? 0.8 : 0.7)) { q.breath = 0; go(b, 'beat'); noise(h, 'owl-gust', MID, TOP - 2); } return; }
  const r = b.t * 24, before = r - 24 * h.step - 0.5; for (const x of SNOW) { const d = Math.abs(x + 0.5 - MID); if (d <= r && d > before) { if (!strip) { if (!(m.swim && Math.abs(m.x - x - 0.5) < 1.3)) bake(b, h, x, true); } else if ((q[`d${x}`] ?? 3) > 0) lay(b, h, x, Math.max(0, (q[`d${x}`] ?? 3) - 1)); } }
  if (strip && b.t < 0.1) for (const x of LOADS) h.take(x, 2);
  if (b.hits !== 3) for (let i = 0; i < KEEP; i++) if (q[`fx${i}`] && Math.abs(q[`fx${i}`] - MID) < r - 1.5) pull(b, h, i);
  if (b.t < 0.62 && !m.swim) { const s = m.x < MID ? -1 : 1, most = strip ? 14.5 : 8; m.vx += s * (m.ground ? 150 : 95) * h.step * (strip ? 1 : 0.6); if (Math.abs(m.vx) > most) m.vx = Math.sign(m.vx) * most; }
  if (b.t > 0.85) { q.beats++; if (!strip) { q.side = m.x < MID ? 1 : 0; go(b, 'rise'); q.up = 1; } else if (SNOW.some((x) => (q[`d${x}`] ?? 3) > 0)) go(b, 'swell'); else go(b, 'hover'); }
}

/** Her feathers. In the air: x, y, angle, seconds left. In the bark: fx, fy (the row one stands on), ft. */
function feathers(b: Boss, h: Hands): void {
  const m = h.me, q = b.m, s = b.sparks; for (let i = 0; i < KEEP; i++) if (q[`fx${i}`]) { q[`ft${i}`] += h.step; if (b.hits === 4 && m.ground && Math.abs(m.y - q[`fy${i}`]) < 0.05 && Math.abs(m.x - Math.floor(q[`fx${i}`]) - 0.5) < 1.9) { q[`fb${i}`] += h.step; if (q[`fb${i}`] > BEND) pull(b, h, i); } }
  for (let i = 0; i < s.length; i += 4) {
    s[i] += Math.cos(s[i + 2]) * RATE.feather * h.step; s[i + 1] += Math.sin(s[i + 2]) * RATE.feather * h.step; s[i + 3] -= h.step; const y = clamp(s[i + 1], m.y - (m.swim ? 0.5 : 1.1), m.y - 0.15);
    if (m.alive && Math.hypot(m.x - s[i], y - s[i + 1]) < 0.36) return h.die(); if (s[i + 3] > 0) continue;
    const x = s[i]; let row = Math.round(s[i + 1]); if (tile(h, x, row) === '=' && row > 5) row--; s.splice(i, 4); i -= 4; if (Math.abs(x - MID) < TRUNK && row > 2 && row < BASE && tile(h, x, row) === '.') plant(b, h, x, row); else noise(h, 'owl-miss', x, row);
  }
}
/** The highest step that can be climbed to from the bottom: the next one is never out of a jump's reach. */
function stair(b: Boss): number { let top = BASE; for (let n = 0; n < KEEP; n++) for (let i = 0; i < KEEP; i++) if (b.m[`fx${i}`] && b.m[`fy${i}`] < top && b.m[`fy${i}`] >= top - 2) top = b.m[`fy${i}`]; return top; }
function plant(b: Boss, h: Hands, x: number, row: number): void {
  const q = b.m; let at = 0; for (let i = 0; i < KEEP; i++) { if (!q[`fx${i}`]) { at = i; break; } if (q[`ft${i}`] > q[`ft${at}`]) at = i; } if (q[`fx${at}`]) pull(b, h, at);
  x = clamp(x, 10.02, 15.98); q[`fx${at}`] = x; q[`fy${at}`] = row; q[`ft${at}`] = 0; q[`fb${at}`] = 0; for (let c = Math.floor(x) - 1; c <= Math.floor(x) + 1; c++) h.put(c, row, '='); noise(h, 'owl-plant', x, row);
}
function pull(b: Boss, h: Hands, i: number): void { const q = b.m, x = Math.floor(q[`fx${i}`]), y = q[`fy${i}`]; q[`fx${i}`] = 0; for (let c = x - 1; c <= x + 1; c++) { let held = false; for (let j = 0; j < KEEP; j++) if (q[`fx${j}`] && q[`fy${j}`] === y && Math.abs(Math.floor(q[`fx${j}`]) - c) < 2) held = true; if (!held) h.put(c, y, own(b, c, y)); } noise(h, 'owl-pull', x + 0.5, y); }

function wings(b: Boss, h: Hands, near: (x: number, y: number, r: number) => boolean): void {
  const m = h.me, q = b.m; q.drift = (q.drift ?? h.time * 1.7) + h.step * (b.state === 'pant' ? 0.45 : 1); b.x += (MID + 2.1 * Math.sin(q.drift * 0.8) - b.x) * h.step * 3; b.y += (HOVER + 0.16 * Math.sin(b.t * 3) - b.y) * h.step * 4; b.dir = m.x > b.x ? 1 : -1;
  if (h.quick && near(b.x, b.y + 0.1, 1.5)) return struck(b, h); if (near(b.x, b.y, 0.95)) { h.toss(m.x < b.x ? -9 : 9, 4); noise(h, 'owl-slap', b.x, b.y); }
  if (b.state === 'hover') { if (m.since < 0.9) { b.t = 0; return; } if (b.t > 0.7) { q.shot = 0; go(b, 'volley'); } }
  else if (b.state === 'volley') { // one feather after the other, each to where he is at that moment
    const at = 0.45 + q.shot * EVERY; if (b.t > at) { const s = q.shot % 2 ? 1 : -1, x = b.x + s * 1.5, y = b.y - 0.1, tx = clamp(m.x, MID - 9, MID + 9), ty = clamp(Math.round(m.y - 0.6), Math.max(5, stair(b) - 2), BASE - 1), l = Math.hypot(tx - x, ty - y); b.sparks.push(x, y, Math.atan2(ty - y, tx - x), l / RATE.feather); q.shot++; noise(h, 'owl-throw', x, y); }
    if (q.shot >= SHOTS && b.t > at) go(b, 'pant'); }
  else if (b.state === 'pant') { if (b.t > 2.3) { q.beats = 9; go(b, 'swell'); } }
  else go(b, 'hover');
}

/** The dark. Every pair of eyes shuts, opens elsewhere; one of them is hers, and comes. */
function night(b: Boss, h: Hands): void {
  const q = b.m, m = h.me;
  if (b.state === 'night') { // the firs let go of what they carry, and the light goes
    q.dark = Math.min(1, b.t / (q.again ? 0.5 : 1.5)); b.y = -4; if (!q.again) for (const x of SNOW) { const at = 0.5 + 1.5 * dice(x), d = Math.min(3, Math.max(0, Math.ceil((b.t - at) / 0.12))); if (d > (q[`d${x}`] ?? 3)) { if (d === 1) noise(h, 'owl-fall', x + 0.5, BASE - 1, 0.5); lay(b, h, x, d); } }
    if (b.t > (q.again ? 1.0 : 2.5) && m.since > 1) { q.dark = 1; for (const x of SNOW) lay(b, h, x, 3); q.turn = q.turn ?? 0; q.seed = Math.floor(h.time * 8) % 64; go(b, 'gone'); noise(h, 'owl-hoot', MID, 2, 0.8); } return;
  }
  q.dark = 1; if (b.state === 'gone') { b.y = -4; if (b.t > 0.5) { const l = SPOTS.map((_, i) => i).filter((i) => i !== q.spot); q.spot = l[Math.floor(dice(q.turn * 3 + 1 + (q.turn || q.again ? q.seed : 0)) * l.length)]; q.turn++; const o = l.filter((i) => i !== q.spot); q.old = o[Math.floor(dice(q.turn * 7 + 2 + q.seed) * o.length)]; [b.x, b.y] = SPOTS[b.hits === 6 ? q.old : q.spot]; go(b, 'eyes'); } return; }
  if (b.state === 'eyes' && b.hits === 6 && b.t > SWAP[0] && b.t < SWAP[1]) { const k = (b.t - SWAP[0]) / (SWAP[1] - SWAP[0]), e = k * k * (3 - 2 * k), o = SPOTS[q.old], n = SPOTS[q.spot]; b.x = o[0] + (n[0] - o[0]) * e; b.y = o[1] + (n[1] - o[1]) * e - 1.1 * Math.sin(k * 3.14); return; }
  [b.x, b.y] = SPOTS[b.state === 'eyes' && b.hits === 6 && b.t <= SWAP[0] ? q.old : q.spot]; b.dir = m.x > b.x ? 1 : -1;
  if (b.state === 'eyes') { if (b.t > (b.hits === 6 ? SWAP[1] + 1.3 : Math.max(2.1, 3.1 - 0.25 * q.turn))) { go(b, 'lock'); noise(h, 'owl-hush', b.x, b.y, 0.8); } }
  else if (b.state === 'lock') { if (b.t < 0.36) { b.tx = m.x; b.ty = m.swim ? TOP - 0.4 : m.y - 0.62; } if (b.t > 0.5) { q.hang = 0; go(b, 'stoop'); noise(h, 'owl-stoop', b.x, b.y); } }
  else go(b, 'gone');
}

/** She has had enough. The light comes back, and she lands beside him. */
function after(b: Boss, h: Hands): void {
  const q = b.m; q.dark = Math.max(0, (q.dark ?? 0) - h.step * 0.9); if (b.t < 0.1) { b.dir = h.me.x > MID ? -1 : 1; for (const x of SNOW) lay(b, h, x, 3); }
  if (b.t < 0.9) { let x = h.me.x + b.dir * 2.9; for (const [a, c] of STUMPS) if (x > a - 1.1 && x < c + 1.1) x = b.dir > 0 ? c + 1.2 : a - 1.2; b.tx = clamp(x, 1.6, h.cols - 1.6); }
  b.x += (b.tx - b.x) * Math.min(1, h.step * 3); b.y += (TOP - FEET - b.y) * Math.min(1, h.step * 2.4);
}
