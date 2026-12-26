import { blocked, EVERY, FLY, MID, STUMPS, TOP, way } from '../../src/sim/boss/owl.ts';
import { STILL, type Input, type World } from '../../src/sim/world.ts';
import type { Boss } from '../../src/sim/boss/index.ts';
import { toward } from './index.ts';

/** Was he on a stump last? A hand remembers. */ const stood = new WeakMap<World, number>();
const press = (w: World) => Math.floor(w.time / 0.07) % 2 === 0;
/** On foot, over the stumps when there is one in the way; a jump is held to its top. */
function walk(w: World, x: number, o: { stop?: number } = {}): Input {
  const m = w.me, d = x - m.x, s = Math.sign(d); if (m.swim) return { x: s * 0.6, y: -1, jump: false, dive: true }; if (Math.abs(d) < (o.stop ?? 0.18)) return STILL;
  const wall = [0.45, 0.9].some((a) => '#'.includes(w.cell(Math.floor(m.x + s * a), Math.floor(m.y - 0.5)))) || w.cell(Math.floor(m.x + s * 0.9), Math.floor(m.y - 0.3)) === '^' || w.cell(Math.floor(m.x + s * 0.9), Math.floor(m.y + 1.4)) === '^' || w.cell(Math.floor(m.x + s * 1.2), 11) === '^' && m.y > 10; return { x: s, y: 0, jump: wall ? m.ground ? press(w) : true : m.vy < 0, dive: false };
}
/** Into the snow, now; then away. */
const under = (w: World, x: number, y = 1.6): Input => (w.me.swim ? toward(w, x, TOP + y) : { x: Math.sign(x - w.me.x) * 0.7, y: 1, jump: false, dive: press(w) });
/** Someone who has understood what she sees, what she hears, where her feathers stay, and which eyes are hers. */
export function owl(w: World): Input {
  const b = w.boss!, m = w.me, q = b.m; if (m.ground) stood.set(w, m.y); if (b.won || !m.alive) return STILL; const at = b.x - m.x, room = (x: number) => (x > MID ? -1 : 1);
  if (b.state === 'stuck' || b.state === 'dazed') { // go to her, and mean it
    if (m.swim) return toward(w, b.x, b.y + 0.9); if (Math.abs(at) < 3 && Math.abs(b.y - m.y + 0.6) < 1.2 && m.ready) return { x: Math.sign(at), y: 0.2, jump: m.ground || m.vy < 0, dive: !m.ground && press(w) }; return walk(w, b.x);
  }
  if (b.state === 'swell' || b.state === 'beat') { if (way(b) === 2) return walk(w, m.x < MID ? 9.4 : 16.6); return STILL; }
  if (way(b) === 0) {
    if (b.state === 'perch') return m.swim ? walk(w, m.x) : walk(w, MID + 2.5 * Math.sin(w.time * 1.6));
    if ((b.state === 'crouch' || b.state === 'turn' || b.state === 'rake') && !m.swim && w.cell(Math.floor(m.x), Math.floor(m.y + 0.1)) !== 's') return walk(w, MID); if (b.state === 'crouch' || b.state === 'turn') return m.swim ? toward(w, MID, TOP + 1.6) : under(w, MID); if (b.state === 'rake') return Math.abs(at) < 9 && at * b.dir < 1 ? under(w, MID + Math.sin(w.time * 5)) : walk(w, m.x);
    if (b.state === 'aim' && b.t < 0.36) return walk(w, MID + 2.5 * Math.sin(w.time * 1.6)); if (b.state === 'aim' || b.state === 'stoop' || b.state === 'hang') { const x = b.state === 'aim' ? q.tx : b.tx; return under(w, x + room(x) * 5, 2.0); } return m.swim ? walk(w, m.x) : STILL;
  }
  if (way(b) === 1) {
    if (b.state === 'crouch' || b.state === 'rake') return walk(w, m.x < MID ? 9.4 : 16.6); if (q.load || q.sure && (b.state === 'aim' || b.state === 'stoop')) return walk(w, q.lx + (Math.abs(m.x - 8) < 1.4 ? -2.2 : room(q.lx) * 3)); if (q.y0 || q.y1) { const x = q.y0 ? 10.5 : 15.5; return Math.abs(m.x - x) < 1.8 ? walk(w, x + (m.x > x ? 3.2 : -2.6)) : STILL; }
    if ((b.state === 'aim' || b.state === 'stoop' || b.state === 'skid') && m.ground && m.y > 8) { const x = b.state === 'aim' ? q.tx : b.tx; if (Math.abs(m.x - x) < 1.6) return walk(w, x + room(x) * 5); }
    // up on the stump, then a full jump under the load
    const left = m.x < MID, up = (m.ground ? m.y : stood.get(w) ?? 9) < 7.6, x = left ? 8.55 : 17.45; if (up && m.ground) return Math.abs(m.x - x) < 0.3 || (left ? m.x > x : m.x < x) ? { x: left ? 0.6 : -0.6, y: 0, jump: press(w), dive: false } : walk(w, x, { stop: 0.1 }); if (!m.ground && up) return { x: (left ? m.x < 10 : m.x > 16) ? (left ? 1 : -1) : 0, y: 0, jump: true, dive: false }; return walk(w, x, { stop: 0.1 });
  }
  if (way(b) === 2) return climb(w);
  // the night: which pair, and what stands between
  if (b.state === 'eyes' || b.state === 'lock') { let best = MID, far = 99; for (const [a, c] of STUMPS) for (const x of [a - 0.55, c + 0.55]) if (blocked(b.x, b.y, x, TOP - 0.62, 0.3) && Math.abs(x - m.x) < far) { far = Math.abs(x - m.x); best = x; } if (b.state === 'lock' && far > 0.8) return under(w, m.x < MID ? 6 : 20); return walk(w, best, { stop: 0.12 }); }
  if (b.state === 'stoop') return Math.abs(b.tx - m.x) < 1 && !blocked(b.fx, b.fy, b.tx, b.ty) ? under(w, m.x + room(m.x) * 4) : STILL; return m.swim ? walk(w, m.x) : STILL;
}
/** She builds the stairs: be somewhere high when she throws, be elsewhere when it lands, come back to it. */
function climb(w: World): Input {
  const b = w.boss!, m = w.me, q = b.m, steps: [number, number][] = []; for (let i = 0; i < 6; i++) if (q[`fx${i}`]) steps.push([q[`fx${i}`], q[`fy${i}`]]);
  if ((m.x < 9 || m.x > 17) && m.y > 7.5 || m.x < 6 || m.x > 20) { const f = safe(w, m.x < MID ? 1 : -1); if (f) return f; const s = m.x < MID ? 1 : -1; return m.y < 9.1 ? { x: s, y: 0, jump: m.ground ? (m.x > 2.3 && m.x < 23.7 && press(w)) : true, dive: false } : walk(w, m.x < MID ? 10.5 : 15.5); }
  // close enough: jump, and strike
  if (Math.abs(b.x - m.x) < 4.4 && Math.abs(b.y - m.y + 0.62) < 1.2 && m.ready && !m.ground) return { x: Math.sign(b.x - m.x), y: 0, jump: true, dive: press(w) };
  const next = steps.filter(([, y]) => y < m.y - 0.4 && y > m.y - 2.7).sort((p, r) => p[1] - r[1])[0], below = steps.filter(([, y]) => y >= m.y - 0.3).sort((p, r) => p[1] - r[1])[0];
  const goal = next?.[0] ?? (m.y < 6.6 ? b.x : below?.[0] ?? 11.5), d = goal - m.x, dir = Math.abs(d) < 0.3 ? 0 : Math.sign(d), f = safe(w, dir); if (f) return f;
  if (m.ground) { const shot = b.state === 'volley' ? 0.45 + q.shot * EVERY - b.t : 9, high = m.y < 6.6 && Math.abs(b.x - m.x) < 5; if (m.y < 7.6 && shot > 0.05 && shot < 0.5) return STILL; return { x: dir, y: 0, jump: (next && Math.abs(d) < 3.2) || high ? press(w) : shot < 0.16 && shot > 0, dive: false }; }
  return { x: dir, y: 0, jump: m.vy < 0, dive: false };
}
/** Where will I be, where will it be? The way that is nearest to the one wanted and that no feather crosses; null when none comes. */
function safe(w: World, want: number): Input | null {
  const b = w.boss!, m = w.me; if (!b.sparks.length) return null; const base = m.ground ? m.y : 12, cost = (x: number, jump: boolean): number => {
    let X = m.x, Y = m.y, v = m.ground && jump ? -17.4 : m.vy, vx = m.vx, worst = 9; const f = [...b.sparks];
    for (let k = 0; k < 30; k++) { const t = 1 / 60; vx += Math.max(-1.1, Math.min(1.1, x * 9.2 - vx)); const nx = X + vx * t; if (w.cell(Math.floor(nx + Math.sign(vx) * 0.34), Math.floor(Y - 0.5)) !== '#') X = nx; v = Math.min(19.5, v + 54 * t); const ny = Y + v * t; if (v > 0 && '#='.includes(w.cell(Math.floor(X), Math.floor(ny))) && Math.floor(ny) >= Y - 0.01) { v = 0; Y = Math.floor(ny); } else Y = ny; for (let i = 0; i < f.length; i += 4) { if (f[i + 3] < 0) continue; f[i] += Math.cos(f[i + 2]) * FLY * t; f[i + 1] += Math.sin(f[i + 2]) * FLY * t; f[i + 3] -= t; worst = Math.min(worst, Math.hypot(f[i] - X, f[i + 1] - Math.max(Y - 1.1, Math.min(Y - 0.15, f[i + 1])))); } }
    return Math.min(0.75, worst) * 3 - (worst < 0.55 ? 3 : 0) - Math.max(0, Math.min(3, Y - Math.min(base, m.y + 2.5))) * 0.35; };
  let best: Input | null = null, much = -9; for (const x of [0, 1, -1]) for (const jump of m.ground ? [false, true] : [m.vy < 0]) { const c = cost(x, jump) + (x === want ? 0.3 : 0) + (jump && m.ground ? -0.1 : 0); if (c > much) { much = c; best = { x, y: 0, jump, dive: false }; } } return best;
}
/** Someone who has not: he sees her a quarter of a second late, now and then he stops to think, and at night he believes the first eyes he sees. */
export function poor(seed: number): (w: World) => Input {
  const seen: Boss[] = []; let fooled = false, n = seed, eyes: World | null = null; return (w) => {
    const b = w.boss!; if (!w.me.alive) { if (w.me.deadFor < 0.01) n += 1.37; seen.length = 0; } if (b.state === 'gone' && b.t < 0.01) fooled = Math.abs(Math.sin(++n * 12.9)) < 0.5; seen.push({ ...b, m: { ...b.m }, sparks: [...b.sparks] }); if (seen.length > 30) seen.shift();
    eyes ??= Object.create(w, { boss: { get: () => { const o = seen[0], l = (seen.length - 1) / 120, f = o.sparks.map((v, i) => (i % 4 === 0 ? v + Math.cos(o.sparks[i + 2]) * FLY * l : i % 4 === 1 ? v + Math.sin(o.sparks[i + 1]) * FLY * l : i % 4 === 3 ? v - l : v)); return { ...( fooled && (o.state === 'eyes' || o.state === 'lock') ? { ...o, state: 'eyes', x: 26 - o.x } : o), sparks: f }; } } }) as World; const i = owl(eyes); return Math.sin(w.time * 1.7 + n) + Math.sin(w.time * 0.73 + n * 2) > 1.6 ? STILL : i; };
}
