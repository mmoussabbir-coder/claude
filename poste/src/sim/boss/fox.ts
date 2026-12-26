// Rousse, the first time. She dives too, and she does it better: it is how foxes hunt mice.
//   The hunt     prowl → crouch → dash → skid, at what she sees; listen → wiggle → leap → (bounce) → stuck, at what she hears. Head in the snow, legs in the air: that is when.
//   From below   under → bulge → burst → under …  Up she comes with her teeth first; at the top of the leap there are none.
//   On the roofs she has dug everything away: perch → throw, or down again nose first where a heap is left; then she stays up there, and goes from chimney to chimney.
import { T } from '../tune.ts';
import { hit } from './hit.ts';
import type { Boss, Hands, Rules } from './index.ts';

/** The lane above the village, buried up to its chimneys. Known to the picture too. */
export const LANE = { ledge: 4, roof: 10, low: 14, roofs: [[4, 9], [15, 22]], tops: [[8, 7], [20, 5]], heaps: [[10, 11], [13, 14], [23, 25]], heap: 12, fir: 12.5, seat: 15.9 } as const;
/** Touches for each phase before the blow is given: every one empties the bag a little. */
export const TOUCHES = [3, 3, 3];
export const heapAt = (x: number): number => LANE.heaps.findIndex(([a, b]) => x >= a && x < b + 1);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), toward = (v: number, goal: number, by: number) => (v < goal ? Math.min(goal, v + by) : Math.max(goal, v - by));
const sign = (v: number): 1 | -1 => (v < 0 ? -1 : 1);

export const fox: Rules = {
  fresh: (p, hits): Partial<Boss> => (hits === 0 ? { state: 'rummage', x: 15.5, y: p.floor, m: { k: 0 } } : hits === 1 ? { state: 'under', x: 17, y: p.floor + 2, m: { k: 0 } } : { state: 'perch', x: LANE.tops[1][0], y: LANE.tops[1][1], m: { k: 0, p: 1 } }),
  step(b, h) { if (b.hits === 0) hunt(b, h); else if (b.hits === 1) below(b, h); else { if (!b.m.bare && b.state !== 'fall' && b.state !== 'dig') bare(b, h, 0); roofs(b, h); } },
  after,
};

const now = (b: Boss, state: string): void => { b.state = state; b.t = 0; }, cry = (b: Boss, h: Hands, id: string, power = 1): void => h.say('boss', { x: b.x, y: b.y - 0.8, id: `fox-${id}`, power, dx: b.vx, dy: b.vy });
/** A leap: from here to there in so many seconds, that much higher than the straight way. */
function leap(b: Boss, state: string, x: number, y: number, time: number, up: number): void { b.fx = b.x; b.fy = b.y; b.tx = x; b.ty = y; b.m.T = time; b.m.H = up; if (Math.abs(x - b.x) > 0.3) b.dir = sign(x - b.x); now(b, state); }
function fly(b: Boss, h: Hands): number { const u = Math.min(1, b.t / b.m.T), x = b.fx + (b.tx - b.fx) * u, y = b.fy + (b.ty - b.fy) * u - 4 * b.m.H * u * (1 - u); b.vx = (x - b.x) / h.step; b.vy = (y - b.y) / h.step; b.x = x; b.y = y; return u; }
const middle = (h: Hands) => h.me.y - (h.me.swim ? T.curl : 0.62), away = (b: Boss, h: Hands, up = 0.8) => Math.hypot(h.me.x - b.x, middle(h) - (b.y - up));
const kill = (h: Hands): void => { if (h.me.alive) h.die(); };
/** Snow one can come out of, never the inside of a chimney. */
const soft = (h: Hands, x: number): number => { x = clamp(x, LANE.ledge + 0.7, h.cols - 0.9); for (const [c] of LANE.tops) if (Math.abs(x - c) < 1.7) x = c + 1.7 * sign(x - c); return x; };
/** What she can stand on, when the snow is still there. */
const top = (h: Hands, x: number): number => { let y = h.floor; for (const [c, t] of LANE.tops) if (Math.abs(x - c) < 1.25) y = t; return y; };

/** He has touched her where she could not see him. Letters fly. */
function touch(b: Boss, h: Hands): void {
  const s = sign(b.x - h.me.x || -b.dir), last = b.m.k + 1 >= TOUCHES[b.hits]; b.m.k++; b.feint = 0; cry(b, h, 'yelp', b.m.k); h.toss(-s * 6.5, -13.5); b.m.s = s;
  if (last) { b.m.k = 0; hit(b, h, 'fall'); if (b.won) return; const x = b.hits === 1 ? soft(h, b.x + s * 5) : h.cols - 1.4; leap(b, 'fall', x, h.floor, 0.95, 3.4); }
  else if (b.hits === 2) { melt(b, h); home(b, h, 'tumble'); } else { const x = soft(h, b.x + s * 5.5); leap(b, 'tumble', Math.abs(x - b.x) < 2.5 ? soft(h, b.x - s * 6) : x, h.floor, b.hits ? 0.6 : 0.75, b.hits ? 0.8 : 3); }
}

/* what she sees, she dashes at; what she hears, she falls on */
function hunt(b: Boss, h: Hands): void {
  const m = h.me, S = h.floor, dx = m.x - b.x, k = b.m.k;
  switch (b.state) {
    case 'rummage': if (m.since < 1) { now(b, 'prowl'); break; } if (b.t > 2.6 || Math.abs(dx) < 6 || m.swim) { b.dir = sign(dx); cry(b, h, 'laugh'); now(b, 'prowl'); } break;
    case 'prowl': {
      b.dir = sign(dx); const s = sign(b.x - m.x); let to = clamp(m.x + s * 6, 5, h.cols - 1.2); if (Math.abs(to - m.x) < 3.6) to = clamp(m.x - s * 6, 5, h.cols - 1.2); go(b, h, to, 8.2);
      if (!m.alive || m.since < 0.9) break; if (m.swim && b.t > 0.3 && b.y > S - 0.1) { b.vx = 0; now(b, 'listen'); cry(b, h, 'sniff'); } else if (b.t > 0.95 - k * 0.12 && Math.abs(dx) < 9 && b.vy === 0) { b.vx = 0; now(b, 'crouch'); } break; }
    case 'crouch': b.dir = sign(dx); if (b.t < 0.34) { b.tx = m.x + m.vx * 0.1; b.ty = Math.min(m.y, S); if (m.swim) { now(b, 'listen'); cry(b, h, 'sniff'); break; } } if (b.t > 0.46) dash(b, h); break;
    case 'dash': case 'skid': run(b, h, 'prowl'); break;
    case 'listen': case 'wiggle': case 'leap': case 'bounce': case 'stuck': case 'pop': pounce(b, h, S); break;
    case 'tumble': if (fly(b, h) >= 1) { b.vx = b.vy = 0; b.dir = sign(dx); cry(b, h, 'shake'); now(b, 'shake'); } break;
    case 'shake': if (b.t > 0.6) now(b, 'prowl'); break;
    default: now(b, 'prowl');
  }
}
/** She walks and jumps like anybody: she has weight, and chimneys are in her way. */
function go(b: Boss, h: Hands, to: number, speed: number): void {
  const d = to - b.x, want = Math.abs(d) < 0.25 ? 0 : sign(d) * speed; b.vx = toward(b.vx, want, 60 * h.step); const ahead = top(h, b.x + sign(b.vx) * 1.3); if (b.vy === 0 && b.y >= top(h, b.x) - 0.05 && ahead < b.y - 0.3 && Math.abs(b.vx) > 1) b.vy = -Math.sqrt(120 * (b.y - ahead + 0.9)); fall(b, h);
}
function fall(b: Boss, h: Hands): void { const x = clamp(b.x + b.vx * h.step, 0.8, h.cols - 0.8); if (top(h, x) < b.y - 0.35) b.vx = 0; else b.x = x; b.vy += 60 * h.step; b.y += b.vy * h.step; const g = top(h, b.x); if (b.y >= g) { b.y = g; b.vy = 0; } }
function dash(b: Boss, h: Hands): void { const x = b.tx - b.x, y = b.ty - b.y, l = Math.hypot(x, y) || 1; b.vx = (x / l) * 24; b.vy = (y / l) * 24; b.m.left = clamp(l + 2.4, 4, 10); b.dir = sign(x); now(b, 'dash'); cry(b, h, 'dash'); }
/** The same blow as his: straight, flat, once. */
function run(b: Boss, h: Hands, then: string): void {
  if (b.state === 'dash') { const g = b.hits === 2 ? LANE.low : top(h, b.x); b.x = clamp(b.x + b.vx * h.step, 0.8, h.cols - 0.8); b.y = Math.min(g, b.y + b.vy * h.step); b.m.left -= 24 * h.step; if (away(b, h, 0.6) < 0.92 && !h.me.swim) kill(h); const ahead = h.cell(Math.floor(b.x + b.dir * 0.9), Math.floor(b.y - 0.6)); if (b.m.left <= 0 || ahead === '#') { if (ahead === '#') { b.vx = -b.dir * 4; b.vy = -6; cry(b, h, 'bonk'); } else { b.vx *= 0.4; b.vy = 0; } now(b, 'skid'); } return; }
  b.vx = toward(b.vx, 0, 26 * h.step); fall(b, h); if (b.t > 0.5 && b.vy === 0) now(b, then);
}
/** Ears, then hips, then the whole fox. `S`: the top of the snow she falls into. */
function pounce(b: Boss, h: Hands, S: number): void {
  const m = h.me, k = b.m.k, first = b.hits === 0, quick = b.feint > 0, long = quick ? 0.36 : first ? 0.52 - k * 0.04 : 0.46, hears = () => { if (m.swim) { b.tx = m.x + m.vx * (first ? [0, 0.32, 0.12][k] : 0.1); b.dir = sign(b.tx - b.x); } if (first) b.tx = soft(h, b.tx); else if (m.swim && heapAt(m.x) >= 0) { const [a, c] = LANE.heaps[heapAt(m.x)]; b.tx = clamp(b.tx, a + 0.4, c + 0.6); } };
  switch (b.state) {
    case 'listen': b.vx = b.vy = 0; if (first) b.y = top(h, b.x); hears(); if (b.t < 0.05 && !m.swim) b.tx = m.x; if (b.t > (first ? 0.5 : 0.34)) { now(b, 'wiggle'); cry(b, h, 'wiggle'); } break;
    case 'wiggle': if (b.t < long - 0.09) hears(); if (b.t > long) { const d = Math.abs(b.tx - b.x); b.m.S = S; cry(b, h, 'leap'); leap(b, 'leap', b.tx, S + 0.6, (quick ? 0.5 : 0.6) + d * 0.018, (first ? 3.6 : 2.6) + d * 0.08 - (quick ? 1 : 0)); } break;
    case 'leap': { const u = fly(b, h); if (u > 0.3 && away(b, h) < 0.95) return kill(h); if (u < 1) break; S = b.m.S; cry(b, h, 'plunge'); h.say('strike', { x: b.x, y: S, power: 1 }); if (Math.hypot(m.x - b.x, middle(h) - S - 0.9) < 1.4 || away(b, h) < 1.05) return kill(h);
      // the third time she comes down on her paws, and it was only to make him move
      if (first && k === 2 && !quick) { b.y = S; now(b, 'bounce'); } else now(b, 'stuck'); break; }
    case 'bounce': b.vx = b.vy = 0; if (b.t < 0.04) b.tx = m.x; if (b.t > 0.2) { b.feint = 1; cry(b, h, 'wiggle'); now(b, 'wiggle'); } break;
    case 'stuck': S = b.m.S; b.vx = b.vy = 0; b.feint = 0;
      if (m.alive && h.quick && !m.swim && Math.hypot(m.x - b.x, middle(h) - S + 0.7) < 1.4) return touch(b, h); if (m.swim && Math.hypot(m.x - b.x, middle(h) - S - 1) < 0.85) return kill(h); // the end that bites is down there
      if (b.t > (first ? 1.75 - k * 0.15 : 1.5)) { cry(b, h, 'pop'); b.y = S; now(b, 'pop'); } break;
    case 'pop': if (b.t > 0.55) { if (first) now(b, 'prowl'); else { melt(b, h); home(b, h); } } break;
  }
}

/* now it is he who is above */
const DEEP = 2.05;
function below(b: Boss, h: Hands): void {
  const m = h.me, S = h.floor, k = b.m.k, dx = m.x - b.x;
  switch (b.state) {
    case 'fall': if (fly(b, h) >= 1) { b.vx = b.vy = 0; b.dir = sign(dx); now(b, 'sulk'); } break;
    case 'sulk': if (b.t > 0.95) { cry(b, h, 'laugh'); now(b, 'sink'); } break;
    case 'tumble': if (fly(b, h) >= 1) { b.vx = b.vy = 0; cry(b, h, 'shake'); now(b, 'flop'); } break;
    case 'flop': if (b.t > 0.55) now(b, 'sink'); break;
    case 'sink': if (b.t < h.step * 1.5) cry(b, h, 'plunge', 0.7); b.y = S + DEEP * Math.min(1, b.t / 0.3); if (b.t > 0.32) now(b, 'under'); break;
    case 'under': {
      if (m.swim && m.alive) { // her house: she is slower than he is, but she sees him
        const y = clamp(middle(h), S + 0.7, LANE.low - 0.6) + 0.8 - b.y, l = Math.hypot(dx, y) || 1, v = 11 + k * 0.6; b.vx = toward(b.vx, (dx / l) * v, 70 * h.step); b.vy = toward(b.vy, (y / l) * v, 70 * h.step); b.x = clamp(b.x + b.vx * h.step, LANE.ledge + 0.6, h.cols - 0.7); b.y += b.vy * h.step; b.dir = sign(b.vx); b.m.bite = 1; if (away(b, h) < 0.88) return kill(h); if (b.t > 0.4) b.t = 0.4; break; }
      b.m.bite = 0; const aim = m.x + m.vx * 0.16, d = aim - b.x, far = k === 2 ? 3.4 : 0.7; b.vx = toward(b.vx, clamp(d * 7, -1, 1) * (11.5 + k), 60 * h.step); b.vy = 0; b.y = toward(b.y, S + DEEP, 8 * h.step); b.x = clamp(b.x + b.vx * h.step, LANE.ledge + 0.6, h.cols - 0.7); if (Math.abs(b.vx) > 1) b.dir = sign(b.vx);
      if (m.alive && m.since > 0.8 && b.t > (b.feint ? 0.12 : 0.55) && (Math.abs(d) < far || b.t > 1.7)) { swell(b, h); } break; }
    case 'bulge': { b.x += (b.tx - b.x) * Math.min(1, 16 * h.step); b.vx = 0; const long = b.m.count ? 0.24 : b.feint ? 0.38 : 0.56 - k * 0.05; if (b.t < long) break;
      if (k === 1 && !b.feint && !b.m.high) { b.feint = 1; cry(b, h, 'puff'); now(b, 'under'); break; }
      b.feint = 0; cry(b, h, 'burst'); if (b.m.high === 2) { const y = floorAt(h, m.x, m.y); leap(b, 'raid', m.x, y, 0.62, S - y + 3.4); break; } leap(b, 'burst', b.m.to, S + DEEP, b.m.time, b.m.up); break; }
    case 'burst': { const u = fly(b, h), d = away(b, h); if (m.alive && h.quick && !m.swim && u > 0.27 && u < 0.97 && d < 1.4) return touch(b, h); if ((u < 0.4 || u > 0.74) && d < 0.95) return kill(h); if (u < 1) break;
      h.say('strike', { x: b.x, y: S, power: 1 }); b.vx = b.vy = 0; b.y = S + DEEP; if (b.m.count > 0) { b.m.count--; swell(b, h); if (!b.m.count) b.m.up = 6.4; } else now(b, 'under'); break; }
    case 'raid': { const u = fly(b, h); if (u > 0.15 && away(b, h) < 0.95 && !m.swim) return kill(h); if (u >= 1) { b.vx = b.vy = 0; cry(b, h, 'land'); now(b, 'raided'); } break; }
    case 'raided': b.dir = sign(dx); if (b.t > 0.45) leap(b, 'duck', soft(h, b.x + (b.x < 7 ? 4 : b.x > 19 ? -4 : b.dir * 4)), S, 0.55, 1.4); break;
    case 'duck': { const u = fly(b, h); if (m.alive && h.quick && !m.swim && u < 0.95 && away(b, h) < 1.4) return touch(b, h); if (u >= 1) { b.vx = b.vy = 0; now(b, 'sink'); } break; }
    default: now(b, 'under');
  }
}
/** Where the snow swells she will come out. On a chimney or on the rock he is not safe: she goes over it. */
function swell(b: Boss, h: Hands): void {
  const m = h.me, S = h.floor, ground = h.cell(Math.floor(m.x), Math.floor(Math.min(m.y + 0.1, S + 0.1))), hard = ground === '#' || LANE.tops.some(([c]) => Math.abs(m.x - c) < 1.5) || m.x < LANE.ledge + 0.4;
  if (hard) { b.tx = soft(h, m.x + sign(b.x - m.x || 1) * 3.2); if (Math.abs(b.tx - m.x) < 1.6) b.tx = soft(h, m.x + 3); b.m.to = m.x; b.m.high = 2; }
  else if (b.m.k === 2) { if (!b.m.count) b.m.count = 2; else if (b.m.count < 0) b.m.count = 0; const s = sign(m.x - b.x); b.tx = soft(h, b.x); b.m.to = soft(h, clamp(m.x + s * 2.4, b.x - 6.5, b.x + 6.5)); b.m.up = 4.9; b.m.time = 0.9; b.m.high = 1; }
  else { b.tx = soft(h, m.x + m.vx * 0.12); b.m.to = b.tx + 0.3 * sign(m.x - b.x); b.m.up = 6.5; b.m.time = 1.08; b.m.high = 0; }
  b.dir = sign(b.m.to - b.tx); cry(b, h, 'swell'); now(b, 'bulge');
}

/* and now there is no snow left to speak of */
function bare(b: Boss, h: Hands, from: number): void {
  for (let x = Math.max(LANE.ledge, Math.floor(from)); x < h.cols; x++) for (let y = h.floor; y < LANE.low; y++) { const roof = y === LANE.roof && LANE.roofs.some(([a, c]) => x >= a && x <= c), heap = y >= LANE.heap && heapAt(x) >= 0; if (roof) h.put(x, y, '='); else if (!heap && h.cell(x, y) === 's') h.put(x, y, '.'); }
  if (from <= LANE.ledge) b.m.bare = 1;
}
/** The heap she fell into is trampled; another slides off the roof a little later. */
function melt(b: Boss, h: Hands): void { const i = heapAt(b.x); if (i < 0) return; const [a, c] = LANE.heaps[i]; for (let x = a; x <= c; x++) for (let y = LANE.heap; y < LANE.low; y++) h.put(x, y, '.'); b.m[`h${i}`] = 5; }
function home(b: Boss, h: Hands, state = 'home'): void { const p = Math.abs(LANE.tops[0][0] - h.me.x) > Math.abs(LANE.tops[1][0] - h.me.x) ? 0 : 1, [x, y] = LANE.tops[p]; b.m.p = p; leap(b, state, x, y, 0.75 + Math.abs(x - b.x) * 0.02, 1.6 + Math.max(0, b.y - y) * 0.25); }
function roofs(b: Boss, h: Hands): void {
  const m = h.me, k = b.m.k, dx = m.x - b.x; balls(b, h);
  for (let i = 0; i < LANE.heaps.length; i++) { const q = `h${i}`; if (b.m[q] > 0) { b.m[q] -= h.step; if (b.m[q] <= 0) { const [a, c] = LANE.heaps[i]; for (let x = a; x <= c; x++) for (let y = LANE.heap; y < LANE.low; y++) h.put(x, y, null); h.say('boss', { x: (a + c + 1) / 2, y: LANE.heap, id: 'fox-slip', power: 1 }); } } }
  switch (b.state) {
    case 'fall': if (fly(b, h) >= 1) { b.vx = b.vy = 0; b.dir = 1; b.m.front = h.cols; now(b, 'dig'); cry(b, h, 'growl'); } break;
    case 'dig': { b.dir = -1; if (b.t < 0.7) break; const was = Math.floor(b.m.front); b.m.front -= 13 * h.step; b.x = Math.max(LANE.ledge + 0.6, b.m.front - 0.6); b.y = top(h, b.x); b.vx = -13; if (Math.floor(b.m.front) !== was) { bare(b, h, b.m.front); if (was % 2) cry(b, h, 'dig'); } if (b.m.front <= LANE.ledge) { bare(b, h, 0); home(b, h); } break; }
    case 'home': case 'cross': case 'tumble': { const u = fly(b, h); if (b.state !== 'tumble' && m.alive && h.quick && !m.swim && u > 0.06 && u < 0.94 && away(b, h) < 1.4) return touch(b, h); if (u >= 1) { b.vx = b.vy = 0; if (b.state === 'tumble') cry(b, h, 'shake'); now(b, 'perch'); b.m.wait = b.m.k * -0.08; } break; }
    case 'perch': { b.dir = sign(dx); if (!m.alive || m.since < 0.8) { b.t = Math.min(b.t, 0.3); break; } if (k < 2 && m.swim && b.t > 0.3) { cry(b, h, 'sniff'); now(b, 'listen'); break; } if (b.t < 0.8 + (b.m.wait || 0)) break; b.n++;
      if (b.n % 2 || (k < 2 && b.n % 4 === 2 && m.y < 9)) { now(b, 'throw'); b.m.shots = 0; } else if (k < 2) now(b, 'aim'); else { now(b, 'poise'); cry(b, h, 'laugh'); } break; }
    case 'throw': b.dir = sign(-dx); if (b.m.shots < 3 && b.t > 0.55 + b.m.shots * 0.2) { const e = [0, m.vx * 0.45, -sign(dx) * 2.6][b.m.shots], f = 0.8 + 0.06 * b.m.shots, x = b.x - b.dir * 0.7, y = b.y - 0.5; b.m.shots++; b.sparks.push(x, y, (m.x + e - x) / f, (m.y - 0.6 - y - 15 * f * f) / f); cry(b, h, 'throw'); } if (b.t > 1.35) now(b, 'perch'); break;
    case 'aim': // she sees him: paws first, then once more
      b.dir = sign(dx); if (b.t < 0.3) { b.tx = clamp(m.x + m.vx * 0.12, 1, h.cols - 1); b.ty = floorAt(h, b.tx, m.y); if (m.swim) { now(b, 'listen'); break; } } if (b.t > 0.4) { cry(b, h, 'leap'); leap(b, 'swoop', b.tx, b.ty, 0.5 + Math.abs(b.tx - b.x) * 0.016, 1.4); } break;
    case 'swoop': { const u = fly(b, h); if (u > 0.25 && away(b, h) < 0.95 && !m.swim) return kill(h); if (u >= 1) { b.vx = b.vy = 0; cry(b, h, 'land'); now(b, 'again'); } break; }
    case 'again': b.dir = sign(dx); if (b.t > 0.42) { if (b.feint || m.swim) { b.feint = 0; home(b, h); } else { b.feint = 1; b.tx = clamp(m.x + m.vx * 0.15, 1, h.cols - 1); cry(b, h, 'leap'); leap(b, 'swoop', b.tx, floorAt(h, b.tx, m.y), 0.46 + Math.abs(b.tx - b.x) * 0.02, 1.8); } } break;
    case 'poise': b.dir = b.m.p ? -1 : 1; if (b.t > 0.55) { b.m.p = 1 - b.m.p; const [x, y] = LANE.tops[b.m.p]; cry(b, h, 'leap'); leap(b, 'cross', x, y, 1.2, 2.5); } break;
    case 'listen': case 'pop': case 'stuck': pounce(b, h, LANE.heap); break;
    case 'wiggle': { const i = heapAt(b.tx); if (k === 1 && !b.m.wall && b.t > 0.3) { b.m.wall = 1; const s = b.m.p ? -1 : 1, c = LANE.tops[1 - b.m.p][0] - s * 1.75; cry(b, h, 'leap'); leap(b, 'kick', c, 8.7, 0.62, 1.3); break; } pounce(b, h, i >= 0 ? LANE.heap : LANE.low); break; }
    // off the other chimney's side, as he does
    case 'kick': if (fly(b, h) >= 1) { b.vx = b.vy = 0; if (b.t > b.m.T + 0.16) { b.feint = 1; now(b, 'wiggle'); b.t = 0.25; cry(b, h, 'kick'); } } break;
    case 'leap': { const u = b.t / b.m.T; if (u >= 1) b.m.wall = 0; pounce(b, h, LANE.heap); if ((b.state as string) === 'stuck' && !(heapAt(b.x) >= 0 && h.cell(Math.floor(b.x), LANE.heap) === 's')) { b.y = LANE.low; b.feint = 0; cry(b, h, 'bonk'); now(b, 'again'); b.feint = 1; } break; }
    default: now(b, 'perch');
  }
}
/** What he stands on, or will. */
function floorAt(h: Hands, x: number, y: number): number { for (let r = Math.max(4, Math.floor(y - 0.2)); r <= LANE.low; r++) { const c = h.cell(Math.floor(x), r); if (c !== '.' && c !== '^') return r; } return LANE.low; }
function balls(b: Boss, h: Hands): void {
  const q = b.sparks, m = h.me; for (let i = 0; i < q.length; i += 4) { q[i] += q[i + 2] * h.step; q[i + 1] += q[i + 3] * h.step; q[i + 3] += 30 * h.step; const c = h.cell(Math.floor(q[i]), Math.floor(q[i + 1])); if (m.alive && !m.swim && Math.hypot(q[i] - m.x, q[i + 1] - middle(h)) < 0.72) { q.splice(i, 4); return kill(h); } if (c !== '.' || q[i + 1] > LANE.low) { h.say('boss', { x: q[i], y: q[i + 1], id: 'fox-splat', power: 0.8 }); q.splice(i, 4); i -= 4; } }
}

/** The bag is empty. She sits down where he can see her: on the roof if he is up there, on the lane if he is not. */
function after(b: Boss, h: Hands): void {
  const m = h.me, s = b.m; if (!s.seat) { s.seat = LANE.roof; s.clock = 0; b.fx = b.x; b.fy = b.y; b.tx = LANE.seat; b.ty = LANE.roof; s.T = 1; s.H = 1.6; }
  s.clock += h.step; const u = Math.min(1, s.clock / s.T); b.x = b.fx + (b.tx - b.fx) * u; b.y = b.fy + (b.ty - b.fy) * u - 4 * s.H * u * (1 - u); if (u < 1) { s.sit = 0; return; } s.sit = 1; if (s.clock < 1e6) b.dir = sign(m.x - b.x);
  if (!s.kept && m.ground) { const want = m.y > 12.1 ? LANE.low : LANE.roof; if (want !== s.seat) { s.seat = want; b.fx = b.x; b.fy = b.y; b.ty = want; s.T = 0.45; s.H = 0.9; s.clock = 0; } else if (b.t > 2.2) s.kept = 1; }
}
