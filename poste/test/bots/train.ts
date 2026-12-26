import { ARM, BREATH, HEAD, phaseOf, roofed, STACK, steaming, VALVE, breathOf, WHEELS } from '../../src/sim/boss/train.ts';
import { STILL, type Input, type World } from '../../src/sim/world.ts';

const at = (w: World, x: number, y: number, dive = true, jump = false): Input => { const dx = x - w.me.x, dy = y - (w.me.y - 0.5), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l, jump, dive }; };
/** What he sees coming at this place within so many seconds: a lamp on its arm, or stone. */
const soon = (w: World, x: number, s: number, arm = s): boolean => { const m = w.boss!.m, d = m.v * s; for (const k of ['arm0', 'arm1', 'arm2']) if (m[k] > x - 1.3 && m[k] < x + m.v * arm + 1) return true; for (let u = 0; u <= d; u += 1) if (roofed(w.boss!, x + u)) return true; return false; };
/** A lamp that will be where the wheel throws him, just when it does. */
const lampAfter = (w: World): boolean => ['arm0', 'arm1', 'arm2'].some((k) => { const m = w.boss!.m, x = w.me.x < 14.5 ? 6.5 : 21.5, t = (m[k] - x) / m.v; return m[k] > -5 && t > 0.35 && t < 1.25; });
/** Cinders that will pass near him. */
const hot = (w: World, x: number, y: number, s: number): number => { const k = w.boss!.sparks; for (let i = 0; i < k.length; i += 4) for (let t = 0; t < s; t += 0.06) if (Math.hypot(k[i] + k[i + 2] * t - x, k[i + 1] + k[i + 3] * t + (k[i + 2] ? 7.5 * t * t : 0) - y) < 1.0) return Math.sign(x - k[i] - k[i + 2] * t) || 1; return 0; };
/** To and fro in the snow, near the floor. */
function hide(w: World, x: number, wide: number, dive = false): Input { const m = w.me, d = m.x > x + wide ? -1 : m.x < x - wide ? 1 : m.vx < 0 ? -1 : 1; return { x: d, y: m.y < 10.2 ? 0.9 : 0, jump: false, dive }; }
/** Press again and again: one press, one dive. */
const tap = (w: World) => Math.floor(w.time / 0.07) % 2 === 0;
/** In the air: over the wheel, then down on it. */
function fall(w: World): Input { const [X, Y] = WHEELS[phaseOf(w.boss!)], m = w.me, dx = X - m.x, dy = Y - (m.y - 0.62); if (Math.hypot(dx, dy) < 3.6 && dy > -0.3 && m.ready && m.vy > -9) return at(w, X, Y); return { x: Math.abs(dx) > 0.3 ? Math.sign(dx) : 0, y: 1, jump: m.vy < 0, dive: false }; }
/** Changes his mind in the air: a dive brings him over the gap. */
function back(w: World, edge: number, home: number): Input { const m = w.me, d = Math.sign(home - m.x), gone = (edge - m.x) * d < 0; if (gone && m.y > 3) return { x: 0, y: 1, jump: false, dive: tap(w) }; const far = Math.abs(edge - m.x); return { x: d, y: far < 3 ? 0.35 : 0, jump: false, dive: far < 3.6 && m.y > 5 && m.ready && tap(w) }; }
/** Those who understood the train: hide in the snow when something comes, go for the wheel when nothing does. */
export function train(w: World): Input {
  const b = w.boss!, m = w.me, p = phaseOf(b); if (!m.alive || b.won) return b.won && b.m.stop ? { ...STILL, x: 1 } : STILL; if (b.state === 'lurch') return STILL;
  return [open, over, inside, engine][p](w);
}
function open(w: World): Input {
  const m = w.me, b = w.boss!, gust = b.m.gust < 2.2, bad = (x: number, s: number) => soon(w, x, s, Math.min(s, 0.7)) || gust || !!hot(w, 14.5, 7.2, 0.8), left = m.x < 14.5, home = left ? 5 : 21.5;
  if (m.swim) { if (bad(home, 2.3) || b.m.sore > 0) return hide(w, home, 1); return left ? { x: 0.75, y: -0.66, jump: false, dive: m.x > 4 } : { x: -0.75, y: -0.66, jump: false, dive: true }; }
  if (m.ground) { const roof = m.x > 9.5 && m.x < 17.6; if (roof) { if (!bad(m.x, 1.3)) return { x: Math.sign(14.5 - m.x) * (Math.abs(14.5 - m.x) > 1 ? 1 : 0), y: 0, jump: true, dive: false }; const go = left ? -1 : 1; return { x: go, y: 0, jump: left ? m.x < 10.8 : m.x > 16.2, dive: false }; } if (bad(m.x, 1.5)) return { x: Math.sign(home - m.x) * 0.4, y: 1, jump: false, dive: tap(w) }; const d = left ? 1 : -1; return { x: d, y: 0, jump: left ? m.x > 6.6 : m.x < 21.4, dive: false }; }
  if (!m.ready || bad(m.x, 1.5) || (lampAfter(w) && Math.abs(m.x - 14.5) > 1.2)) return back(w, left ? 7.6 : 20.4, home); return fall(w);
}
function over(w: World): Input {
  const m = w.me, b = w.boss!, c = m.y - 0.6, h = hot(w, m.x, c, 0.7), push = b.m.gust > 0.6 && b.m.gust < 2.2;
  if (m.x < 19.6) { // onward, over the tank
    if (m.swim) return { x: 0.8, y: -0.6, jump: false, dive: true }; const low = m.x > 14.8 && m.y > 9;
    if (m.ground) { if (low) return b.m.sore > 0 || Math.abs(m.x - 15.75) > 0.8 ? { x: 1, y: 0, jump: m.x > 16.8, dive: false } : { x: -1, y: 0, jump: false, dive: tap(w) }; if (soon(w, m.x + 1, 0.75) && m.x > 9.2) return { x: 1, y: 0, jump: true, dive: false }; const edge = (m.x > 5.6 && m.x < 8.2) || (m.x > 13.2 && m.x < 15) || m.x > 16.9; return { x: 1, y: 0, jump: edge, dive: false }; }
    const [X, Y] = WHEELS[1]; if (m.x > 17.3 && m.y > 10 && b.m.sore <= 0 && m.ready && m.x < 19.6) return { x: -1, y: 0.05 * Math.sign(Y - c), jump: false, dive: true }; if (m.x < 17.6 && m.y > 9.4) return { x: -1, y: 0, jump: false, dive: true }; return { x: 1, y: 0, jump: m.vy < 0, dive: m.x > 7 && m.x < 9 && m.y > 7.8 && m.ready };
  }
  if (h) return { x: h, y: 0, jump: m.ground && m.x < 21.5 && h < 0, dive: false };
  if (push) return { x: 1, y: 0, jump: false, dive: false };
  if (m.ground) { if (m.x > 20.7) return { x: -1, y: 0, jump: false, dive: false }; return { x: -1, y: 0, jump: true, dive: false }; }
  if (b.m.sore > 0) return { x: m.x < 22 ? 1 : 0, y: 0, jump: false, dive: false }; if (m.x < 20.6 && m.y > 9.6 && m.vy > 0 && m.ready) return { x: -1, y: 0.02, jump: false, dive: true }; return { x: m.x > 20 ? -1 : 0, y: 0, jump: m.vy < 0 && m.y > 9.6, dive: false };
}
function inside(w: World): Input {
  const m = w.me, b = w.boss!, k = b.m, left = m.x < 13.5, lit = k.to > -5, a = left ? 1.4 : 18.4, z = left ? 7.6 : 24.4, rest = left ? 5 : 20.6;
  if (m.swim) {
    let d = k.drop >= 0 ? k.dropX : -99; for (let i = 0; i < b.sparks.length; i += 4) if (b.sparks[i + 2] === 0 && Math.abs(b.sparks[i] - m.x) < 4) d = b.sparks[i];
    const go = lit && b.m.sore <= 0 && (left ? k.from < 9.2 && k.to > 22 && m.x > 4 : k.from < 15.5 && k.to > 26 && m.x < 22); if (go) return { x: left ? 0.8 : -0.8, y: -0.6, jump: false, dive: true };
    let x = rest; if (Math.abs(x - d) < 1.9) x = d + (m.x > d ? 1 : -1) * 2.2; if (x < a) x = d + 2.2; if (x > z) x = d - 2.2; return hide(w, x, 0.5, Math.abs(m.x - x) > 1.2); }
  if (m.ground) { if (m.x > 10 && m.x < 17) return { x: left ? -1 : 1, y: 0, jump: true, dive: false }; /* a hole burnt in the snow: into its side */ if (m.y > 8.3) return { x: Math.sign(rest - m.x) || 1, y: 0, jump: false, dive: tap(w) }; return { x: 0.1, y: 1, jump: false, dive: tap(w) }; }
  if (b.m.sore <= 0 && k.mouth < 5 && k.to > 14.5 && k.from < 14) { const [X, Y] = WHEELS[2]; return (Math.hypot(X - m.x, Y - m.y + 0.62) < 5 || m.vy > -13) && m.ready ? at(w, X, Y - 0.12) : { x: Math.sign(X - m.x), y: 1, jump: false, dive: false }; } return back(w, left ? 8.6 : 18.4, left ? 5 : 21);
}
function engine(w: World): Input {
  const m = w.me, b = w.boss!, c = breathOf(b), h = hot(w, m.x, m.y - 0.6, 0.4);
  if (m.x > 21.3) { if (m.ground) return h ? { x: h, y: 0, jump: false, dive: false } : { x: Math.sign(23.6 - m.x) * (Math.abs(m.x - 23.6) > 0.5 ? 1 : 0), y: 0, jump: true, dive: false }; return fall(w); }
  if (m.x < 11.2 && m.y > 7.2 && m.x > 6.5) return { x: -1, y: 0, jump: m.wall !== 0 || m.ground ? tap(w) : m.vy < 0, dive: false };
  if (m.x < 11.2 || (m.ground && m.y < 6.1)) { const wait = h && m.ground; if (m.ground) return { x: wait ? h : 1, y: 0, jump: !wait && m.x > 5 && m.x < 7, dive: false }; return { x: 1, y: 0, jump: m.vy < 0, dive: false }; }
  const X = (VALVE[0] + VALVE[1]) / 2; if (steaming(b) && m.x > VALVE[0] && m.x < VALVE[1] && m.y > 3.6) return { x: Math.sign(X - m.x) * (Math.abs(X - m.x) > 0.4 ? 0.5 : 0), y: 0, jump: false, dive: false };
  if (m.y < 4.4 && m.x > VALVE[0] - 0.3) return m.x > STACK[1] + 0.3 ? fall(w) : { x: 1, y: 0, jump: false, dive: m.ready && m.vy > 4 && m.x > 17 }; if (h) return { x: h, y: 0, jump: false, dive: false }; const goal = (b.m.mouth < 22 + b.m.v * 1.1 && b.m.end - b.m.v * 0.35 > 14) || c > BREATH.off - 0.7 && c < BREATH.end ? 12 : X; return { x: Math.abs(goal - m.x) > 0.35 ? Math.sign(goal - m.x) : 0, y: 0, jump: false, dive: false };
}
void ARM; void HEAD;
/** Somebody who is not good at it: sees what comes a quarter of a second late, and every so often does nothing for half a second. */
export function clumsy(seed: number): (w: World) => Input {
  let past: NonNullable<World['boss']>[] = [], n = 0, idle = 2 + seed; return (w) => {
    if (n++ % 6 === 0) { past.push(structuredClone(w.boss!)); if (past.length > 6) past.shift(); } const old = past[0], now = w.boss!; if (old.hits !== now.hits || old.state !== now.state || now.won || old.m.c > now.m.c) past = [structuredClone(now)];
    if (w.time > idle) { if (w.time > idle + 0.5) idle = w.time + 2.5 + 3 * Math.abs(Math.sin(idle * 7.7 + seed)); return { ...STILL, dive: w.me.swim }; }
    const b = past[0]; return train({ ...w, me: w.me, time: w.time, boss: { ...b, m: { ...b.m, sore: now.m.sore, knock: now.m.knock } } } as World);
  };
}
