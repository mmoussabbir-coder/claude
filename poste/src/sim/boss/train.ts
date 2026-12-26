// The ten past six, its brakes frozen. He stands on the roofs, the valley goes by. Four brake wheels in their ice, each on another part of the train:
// the open wagons, the viaduct, the long tunnel, the engine. The train does not mean any harm: it is only the ride that wants to be rid of him.
import { hit } from './hit.ts';
import type { Boss, Hands, Rules } from './index.ts';

/** The train as it stands under him, phase by phase, from row 5 down. 's' snow in an open wagon, '#' anything that carries. Everything else is a fall on the track. */
export const TRAIN: readonly string[][] = [
  ['..........................', '..........................', '..........................', '#sssssss#..#######..#ssss#', '#sssssss#..#######..#ssss#', '#sssssss#..#######..#ssss#', '#########..#######..######'],
  ['..........................', '..........................', '...............###........', '#sssss#..######...........', '#sssss#..######...........', '#sssss#..######.....######', '#######..#########..######'],
  ['..........................', '..........................', '..........................', '#ssssssss#.......#sssssss#', '#ssssssss#.#####.#sssssss#', '#ssssssss#########sssssss#', '##########################'],
  ['..................####....', '.......#####.......##.....', '...........#.......##.....', '######.....##########.....', '######.....##########.....', '######.....###############', '######.###################'],
];
export const ROW = 5, WIDE = 26, ROOF = 8, /** Under this one must be, or in the snow, when stone passes overhead. */ HEAD = 6.95, /** Footbridges over the engine: only for those who fly. */ HIGH = 4.3, TRACK = 12.9;
/** The frozen wheels, and how many times each must be struck. */
export const WHEELS = [[14.5, 7.35], [15.75, 10.1], [13.5, 8.35], [23.6, 9.25]] as const, KNOCKS = [3, 3, 3, 4];
/** How fast the valley goes by. */
export const PACE = [13, 16, 13.5, 21];
/** Lurch: the brake bites, he goes on alone through the air while the wagons pass under him. */
export const LURCH = 1.55, SLID = 30, /** The rear wagon: last tile that belongs to it, seconds it warns. */ TAIL = 6, WARN = 1.5;
/** Safety valve and chimney, on one breath. */
export const BREATH = { all: 3.1, warn: 0.4, on: 0.4, off: 1.6, puff: 2.3, end: 2.8 }, VALVE = [13.9, 16.1] as const, STACK = [18, 22] as const;
export const GUST = { warn: 0.75, blow: 1.35 }, DROP = 0.75, FLING = -13, ARM = { y: 6.35, r: 0.6 }, /** Length of an opening in the vault. */ HOLE = 25;
/** What comes, and when it is announced. Seconds; then again from the start of the round. */
const SCORE: readonly { round: number; list: readonly (readonly [number, string])[] }[] = [
  { round: 12.6, list: [[0.3, 'arm'], [2.3, 'tunnel'], [5.9, 'gust'], [8.2, 'arm'], [9.2, 'cinders'], [10.2, 'arm'], [10.75, 'arm']] },
  { round: 11.0, list: [[0.3, 'loose'], [3.2, 'cinders'], [4.4, 'gust'], [5.6, 'bridge'], [7.3, 'cinders'], [8.3, 'gust'], [9.4, 'arm'], [10.2, 'cinders']] },
  { round: 99, list: [[0.1, 'mountain']] },
  { round: 12.4, list: [[1.9, 'bridge'], [4.9, 'gust'], [8.1, 'bridge']] },
];
export const phaseOf = (b: Boss): number => Math.min(3, b.hits);
/** Is there stone above this place now? */
export const roofed = (b: Boss, x: number): boolean => x > b.m.mouth && x < b.m.end && !(x > b.m.from && x < b.m.to);
export const breathOf = (b: Boss): number => b.m.c % BREATH.all;
export const steaming = (b: Boss): boolean => { if (b.won) return false; const c = breathOf(b); return c > BREATH.on && c < BREATH.off; };
export const puffing = (b: Boss): boolean => { const c = breathOf(b); return !b.won && c > BREATH.puff && c < BREATH.end; };

const cell = (h: Hands, x: number, y: number) => h.cell(Math.floor(x), Math.floor(y));
const start = (p: number): Record<string, number> => ({ laid: 0, /** Clock of the phase. */ c: 0, /** Next line of the score. */ k: 0, /** When its round began. */ base: 0, /** Strokes this wheel has had. */ knock: 0, sore: 0, v: PACE[p], way: 0, /** Stone overhead: from, to, and the hole where light falls in. */ mouth: 999, end: 999, from: -99, to: -99, holes: 0, arm0: -99, arm1: -99, arm2: -99, /** Seconds since the gust was announced. */ gust: 99, loose: -1, off: 0, drop: -1, dropX: 0, /** The wheel runs back and throws him over the chimney. */ fling: 0, wait: 1.2, x0: 0, y0: 0, stop: 0, /** Where the country changed. */ way0: -999 });
export const train: Rules = {
  fresh: (_p, hits) => { const p = Math.min(3, hits); return { need: 4, state: 'ride', x: WHEELS[p][0], y: WHEELS[p][1], m: start(p) }; }, step,
  /** The wheels are bitten at last. Weight does not stop at once. */
  after(b, h) {
    const m = b.m, me = h.me; if (cell(h, 0, 14) !== '#') lay(b, h, 3); m.c += h.step; m.v = Math.max(0, m.v - h.step * (m.v > 9 ? 5.2 : 1.6 + m.v * 0.42)); roll(b, h);
    // nobody steps off a train that still runs: all its weight leans forward, he holds on to the wheel
    if (m.v > 0) { if (me.x > 25) { me.x = 25; me.vx = Math.min(0, me.vx); } } else if (!m.stop) { m.stop = 1; h.say('boss', { x: 13, y: 11, id: 'train-stop', power: 1 }); }
  },
};

function lay(b: Boss, h: Hands, p: number): void {
  const T = TRAIN[p]; for (let y = 0; y < h.rows; y++) for (let x = 0; x < WIDE; x++) { const c = T[y - ROW]?.[x]; h.put(x, y, c === '#' || c === 's' ? c : null); } h.put(0, 14, '#'); b.m.laid = 1; if (b.won) for (let x = 6; x < 7; x++) h.put(x, 11, '#');
}
const snowAt = (h: Hands, x: number): number => { for (let y = ROOF; y < 11; y++) if (cell(h, x, y) === 's') return y; return 11; };
/** Wind takes the top layer of every open wagon. */
function empty(b: Boss, h: Hands): void { const T = TRAIN[phaseOf(b)]; for (let x = 0; x < WIDE; x++) if (T[3][x] === 's') { const y = snowAt(h, x); if (y < 10) h.put(x, y, null); } }
function fill(b: Boss, h: Hands): void { const T = TRAIN[phaseOf(b)]; for (let x = 0; x < WIDE; x++) for (let y = 0; y < 3; y++) if (T[3 + y][x] === 's') h.put(x, ROOF + y, 's'); }

/** So much further: and the wheels tell each joint of the rail. */
function roll(b: Boss, h: Hands): void { const m = b.m, was = Math.floor(m.way / 13); m.way += m.v * h.step; if (Math.floor(m.way / 13) !== was) h.say('boss', { x: h.me.x, y: 13, id: 'train-rail', power: 0.6 }); }
function step(b: Boss, h: Hands): void {
  const m = b.m, me = h.me, dt = h.step, p = phaseOf(b); if (!m.laid || cell(h, 0, 14) !== '#') lay(b, h, p); m.c += dt; m.sore = Math.max(0, m.sore - dt);
  if (b.state === 'lurch') return lurch(b, h); m.v += (PACE[p] - m.v) * dt * 1.6; roll(b, h);
  /* the score */
  const S = SCORE[p], next = S.list[m.k]; if (next && m.c - m.base > next[0]) { m.k++; announce(b, h, next[1]); if (m.k >= S.list.length) { m.k = p === 1 ? 1 : 0; m.base += S.round; } }
  stone(b, h, p); arms(b, h); wind(b, h); if (m.loose >= 0) tail(b, h); if (p === 2) embers(b, h); if (p === 3) steam(b, h); cinders(b, h);
  if (m.fling > 0) { m.fling -= dt; if (me.alive) { me.vx = FLING; me.lunge = 0; } }
  if (!me.alive) return; const cy = me.y - (me.swim ? 0.33 : 0.62);
  if (me.y > 12.35) { me.vx = -24; me.vy = -3; h.say('boss', { x: me.x, y: 12.6, id: 'train-track', power: 0.8 }); return h.die(); }
  /* the wheel: only a dive breaks ice */
  if (m.sore <= 0 && (h.quick || (h.held.dive && me.vy > 6)) && Math.hypot(me.x - b.x, cy - b.y) < 1.12) {
    m.knock++; m.sore = p === 3 ? 1.3 : 0.4; const s = me.x < b.x ? -1 : 1; if (m.knock < KNOCKS[p]) { h.say('boss', { x: b.x, y: b.y, id: 'train-ice', power: 0.7 + 0.15 * m.knock }); if (p === 0) h.toss(s * 14.5, -16); else if (p === 1) h.toss(22, -12); else if (p === 2) { h.toss(-19, -9); b.sparks.length = 0; m.drop = -1.3; } else { h.toss(FLING, -29); m.fling = 0.95; b.sparks.length = 0; m.c += BREATH.all - breathOf(b) - 0.15; m.base = m.c; m.k = 0; if (m.mouth > 24 && m.mouth < 900) { m.mouth += 26; m.end += 26; } } if (p !== 2) me.ready = false; if (p === 1 && m.gust > GUST.warn + GUST.blow) m.gust = 0.3; return; }
    m.x0 = me.x; m.y0 = me.y; m.way0 = m.way; hit(b, h, 'lurch'); h.toss(p === 3 ? 0 : 6, p === 3 ? -10 : -20); b.sparks.length = 0; h.say('boss', { x: b.x, y: 11.5, id: b.won ? 'train-long' : 'train-squeal', power: 1 }); }
}
function announce(b: Boss, h: Hands, what: string): void {
  const m = b.m, far = WIDE + 1; if (what === 'arm') { const k = ['arm0', 'arm1', 'arm2'].find((q) => m[q] < -5); if (k) { m[k] = far + m.v * 0.35; h.say('boss', { x: far, y: ARM.y, id: 'train-bell', power: 0.6 }); } }
  else if (what === 'tunnel' || what === 'bridge' || what === 'mountain') { m.mouth = far + m.v * (what === 'mountain' ? 1.2 : 1.45); m.end = m.mouth + (what === 'tunnel' ? 27 : what === 'bridge' ? 5 : 9999); m.from = m.to = -99; m.holes = 0; m.wait = 1.1; h.say('boss', { x: far, y: 5, id: 'train-whistle', power: 1 }); }
  else if (what === 'gust') { m.gust = 0; h.say('boss', { x: far, y: 5, id: 'train-gust', power: 0.9 }); }
  else if (what === 'loose') { m.loose = 0; h.say('boss', { x: 8, y: 11, id: 'train-chain', power: 1 }); }
  else if (what === 'cinders') { const p = phaseOf(b), at = h.me.x + h.me.vx * 0.35; h.say('boss', { x: far, y: 3, id: 'train-chuff', power: 0.8 });
    // under the tin roof he is not out of reach: they come in flat, from the front
    if (p === 1 && h.me.x > 13.8 && h.me.x < 18 && h.me.y > 8.2) { for (const i of [0, 1]) throwTo(b, far + 4 + i * 6, 6.2, 15.4 + i * 1.1, 10.5, -3); return; }
    for (const [i, o] of (p === 0 ? [-3, 3.5] : [-4.5, 0, 4]).entries()) throwTo(b, far + i * 1.2, 2.6 - i * 0.7, Math.max(1, Math.min(25, at + o)), 9.2, -4 - i * 1.5); }
}
/** A cinder that comes down there: one can see it all the way. */
const FALL = 15; function throwTo(b: Boss, x: number, y: number, tx: number, ty: number, vy: number): void { const t = (-vy + Math.sqrt(vy * vy + 2 * FALL * (ty - y))) / FALL; b.sparks.push(x, y, (tx - x) / t, vy); }
function cinders(b: Boss, h: Hands): void {
  const s = b.sparks, me = h.me, cy = me.y - (me.swim ? 0.33 : 0.62); for (let i = 0; i < s.length; i += 4) {
    s[i] += s[i + 2] * h.step; s[i + 1] += s[i + 3] * h.step; const through = s[i + 2] === 0; if (!through) s[i + 3] += FALL * h.step; const c = cell(h, s[i], s[i + 1] + 0.2), hard = c === '#' || (c === 's' && !through);
    // one that falls straight goes down through the snow, and takes it along
    if (through && c === 's') h.put(s[i], s[i + 1] + 0.2, null);
    if (hard || s[i + 1] > 13 || s[i] < -2) { h.say('boss', { x: s[i], y: s[i + 1], id: 'train-ember', power: 0.45 }); s.splice(i, 4); i -= 4; continue; } if (me.alive && (through || !me.swim) && Math.hypot(s[i] - me.x, s[i + 1] - cy) < 0.6) return h.die(); }
}
/** Tunnel, bridge, mountain: stone that arrives, and tiles that stand where it is. */
function stone(b: Boss, h: Hands, p: number): void {
  const m = b.m, me = h.me, d = m.v * h.step; if (m.mouth < 900) { const was = m.end; m.mouth = Math.max(-40, m.mouth - d); m.end -= d; if (p === 2) { m.end = 9999; if (m.to > -5) { m.from -= d; m.to -= d; } else if (m.mouth < 2) { m.wait -= h.step; if (m.wait <= 0) { m.from = WIDE + 2; m.to = m.from + HOLE; m.holes++; m.wait = 1.1; h.say('boss', { x: WIDE, y: 5, id: 'train-light', power: 0.7 }); if (m.holes % 2 === 0) fill(b, h); } } }
    if (was > WIDE - 1 && m.end <= WIDE - 1 && m.end > 0 && p === 0) { fill(b, h); h.say('boss', { x: 23, y: 7, id: 'train-dump', power: 0.8 }); } if (m.end < -3) { m.mouth = m.end = 999; } }
  if (p !== 3) for (let x = 0; x < WIDE; x++) { const on = roofed(b, x + 0.5), is = cell(h, x, 6) === '#'; if (TRAIN[p][1][x] === '#') continue; if (on !== is) h.put(x, 6, on ? '#' : null); }
  if (me.alive && !me.swim && m.fling <= 0 && me.y - 1.25 < (p === 3 ? HIGH : HEAD) - 0.08 && (roofed(b, me.x + 0.3) || roofed(b, me.x - 0.1))) { me.vx = -m.v; h.say('boss', { x: me.x, y: me.y - 1, id: 'train-scrape', power: 0.8 }); h.die(); }
}
/** Round lamps on a bent arm, just above the roofs. */
function arms(b: Boss, h: Hands): void { const m = b.m, me = h.me; for (const k of ['arm0', 'arm1', 'arm2']) { if (m[k] < -5) continue; m[k] -= m.v * h.step; if (me.alive && !me.swim && Math.hypot(m[k] - me.x, ARM.y - me.y + 0.62) < ARM.r + 0.42) { h.say('boss', { x: me.x, y: me.y - 0.6, id: 'train-bell', power: 1 }); return h.die(); } } }
/** 0 to 1. */
export const blowing = (b: Boss): number => { const g = b.m.gust - GUST.warn; return g < 0 || g > GUST.blow ? 0 : Math.min(1, g / 0.18, (GUST.blow - g) / 0.25); };
function wind(b: Boss, h: Hands): void {
  const m = b.m, me = h.me; if (m.gust < 9) { const was = m.gust; m.gust += h.step; if (was < GUST.warn + 0.35 && m.gust >= GUST.warn + 0.35) { empty(b, h); h.say('boss', { x: 12, y: 8, id: 'train-dump', power: 0.5 }); } }
  const p = blowing(b), q = p * 6.4 + (phaseOf(b) === 3 && me.y < 7 ? 2 : 0); if (!q || !me.alive || me.swim || me.lunge > 0) return;
  // behind something solid there is none
  const y = Math.floor(me.y - 0.62); for (let x = Math.floor(me.x) + 1; x < Math.min(WIDE, me.x + 3); x++) if (cell(h, x, y) === '#') return; push(h, -q * h.step);
}
function push(h: Hands, dx: number): void { const me = h.me, x = me.x + dx + Math.sign(dx) * 0.34; for (const v of [1.2, 0.7, 0.05]) { const c = cell(h, x, me.y - v); if (c === '#' || c === 's') return; } me.x += dx; }
/** The last wagon has had enough. */
function tail(b: Boss, h: Hands): void {
  const m = b.m, me = h.me; m.loose += h.step; if (m.loose < WARN) return; if (m.loose - h.step < WARN) h.say('boss', { x: 8, y: 11, id: 'train-snap', power: 1 });
  const t = m.loose - WARN, off = 1.3 * t + 2.6 * t * t, d = off - m.off, was = Math.round(m.off), on = me.x < TAIL + 1.3 - m.off && me.y > ROOF - 0.1; m.off = off; const now = Math.round(off);
  if (now !== was) { const T = TRAIN[1]; for (let y = 0; y < 4; y++) for (let x = 0; x <= TAIL; x++) { const s = x + now, c = s <= TAIL ? T[3 + y][s] : '.'; h.put(x, ROOF + y, c === '.' ? null : (c as '#' | 's')); } }
  if (on && me.alive && off < 9) { me.x -= d; if (me.x < 0.36) { me.vx = -8; m.loose = 9; return h.die(); } } if (off > 9) m.loose = -1;
}
/** In the tunnel the smoke lies under the vault, and what glows in it falls where he hides. */
function embers(b: Boss, h: Hands): void {
  const m = b.m, me = h.me; if (m.mouth > 2) return; if (m.drop < 0) { m.drop += h.step; if (m.drop >= 0) { m.dropX = Math.max(1.5, Math.min(24.5, me.x + (me.swim ? me.vx * 0.12 : 0))); h.say('boss', { x: m.dropX, y: 7, id: 'train-glow', power: 0.6 }); } }
  else { m.drop += h.step; if (m.drop > DROP) { b.sparks.push(m.dropX, 7.05, 0, 13); m.drop = -1.05 + 0.15 * m.knock; } }
}
function steam(b: Boss, h: Hands): void {
  const m = b.m, me = h.me, c = breathOf(b), was = (m.c - h.step) % BREATH.all; if (!b.won) { if (was < BREATH.puff - 0.55 && c >= BREATH.puff - 0.55 && me.x < 12) h.say('boss', { x: 10.9, y: 10.3, id: 'train-glow', power: 1 }); if (was > c) h.say('boss', { x: 15, y: 7.6, id: 'train-valve', power: 0.7 }); if (was < BREATH.puff && c >= BREATH.puff) { h.say('boss', { x: 20, y: 4.6, id: 'train-chuff', power: 1 }); const front = me.x > 21, n = Math.floor(m.c / BREATH.all), more = m.knock > 0 ? [front ? 23.8 : 9 + ((n * 3.7) % 6)] : []; for (const [i, o] of (front ? [22.6, 25.2] : [Math.max(1, Math.min(16.5, me.x + 0.4)), 3 + ((n * 5.3) % 13)]).concat(more).entries()) throwTo(b, 20 + (i ? -0.6 : 0.6), 4.4, o, 8.6, -6 - i * 1.1); } }
  if (!me.alive) return; if (steaming(b) && me.x > VALVE[0] && me.x < VALVE[1] && me.y < ROOF + 0.05 && me.y > 2.2 && me.lunge <= 0) { me.vy = Math.max(-12, me.vy - 130 * h.step); if (me.vy < -1) me.ground = false; me.ready = true; }
  // the fire door bangs open with every puff: the cab is a shelter for as long as one breath
  if (puffing(b) && c > BREATH.puff + 0.1 && me.x > 6.9 && me.x < 11.2 && me.y > 7.2) h.die();
  if (puffing(b) && me.x > STACK[0] + 0.35 && me.x < STACK[1] - 0.35 && me.y < 5.6) h.die();
}
function lurch(b: Boss, h: Hands): void {
  const m = b.m, me = h.me, p = phaseOf(b), u = Math.min(1, b.t / LURCH), e = u * u * (3 - 2 * u); m.v += (PACE[p] * (u < 0.55 ? 0.35 : 1) - m.v) * h.step * 5; roll(b, h); const d = m.v * h.step; for (const k of ['arm0', 'arm1', 'arm2']) if (m[k] > -5) m[k] -= d; if (m.mouth < 900) { m.mouth -= d; if (m.end < 900) m.end -= d; else m.end = m.mouth + 60; if (m.to > -5) { m.from -= d; m.to -= d; } } if (!me.alive) return;
  if (cell(h, 3, 11) === '#' && b.t < h.step * 3) for (let y = 0; y < 14; y++) for (let x = 0; x < WIDE; x++) h.put(x, y, null);
  const X = 4.4, was = me.y; me.x = m.x0 + (X - m.x0) * e; me.y = m.y0 + (ROOF - m.y0) * u - 4 * (m.y0 - 1.9 + (ROOF - m.y0) * 0.5) * u * (1 - u); me.vy = (me.y - was) / h.step; me.vx = 5; me.face = 1; me.swim = false; me.ground = false; me.lunge = 0;
  if (u >= 1) { const keep = { v: m.v, way: m.way, way0: m.way0 }; b.m = { ...start(p), ...keep }; b.state = 'ride'; b.t = 0; b.x = WHEELS[p][0]; b.y = WHEELS[p][1]; me.y = ROOF; me.vy = 0; me.vx = 0; lay(b, h, p); }
}
