import { STILL, type Input, type World } from '../../src/sim/world.ts';
import { actOf, bellAt, facing, PIT, ROLL, SLABS } from '../../src/sim/boss/plough.ts';
import { toward } from './index.ts';
const go = (x: number, more: Partial<Input> = {}): Input => ({ x: Math.abs(x) < 0.12 ? 0 : Math.sign(x), y: 0, jump: false, dive: false, ...more }), beat = (w: World, s = 0.14): boolean => Math.floor(w.time / s) % 2 === 0;
/** Follows it under the snow and comes up under the bell; lets the heap carry him over; breaks the ice in front of the wheels. `early`: how he judges the time to come up, `side`: where he waits. */
export function plough(w: World, early = 0.3, side = 0): Input { const i = dodge(w, think(w, early, side)); return typeof w.copy === 'function' ? wary(w, i) : i; }
/** He looks half a second ahead: if what he was going to do ends badly, he does the next thing that does not. */
function wary(w: World, i: Input): Input {
  if (!w.me.alive || w.boss!.state === 'wait' || w.boss!.won) return i; const lives = (k: Input): number => { const c = w.copy(); for (let n = 0; n < 11; n++) { for (let q = 0; q < 5; q++) c.step(k); if (!c.me.alive) return n; } return 99; };
  let best = i, long = lives(i); if (long === 99) return i; const m = w.me, all: Input[] = m.swim ? [[1, 1], [-1, 1], [1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, y]) => ({ x, y, jump: false, dive: true })) : [[1, 0], [-1, 0], [0, 0], [1, 1], [-1, 1], [0, 1]].flatMap(([x, y]) => [{ x, y, jump: y === 0, dive: y === 1 }, { x, y, jump: false, dive: false }]);
  for (const k of all) { const l = lives(k); if (l > long) { long = l; best = k; if (l === 99) break; } } return best;
}
/** What flies or rolls toward him: under the snow, over it, or a step aside. */
function dodge(w: World, i: Input): Input {
  const m = w.me, s = w.boss!.sparks; if (m.swim || !m.alive || w.boss!.m.safe > 0.3) return i;
  for (let k = 0; k < s.length; k += 4) { if (s[k + 3] === ROLL) { const d = (m.x - s[k]) * Math.sign(s[k + 2]); if (d > -0.6 && d < 3.6 && m.ground) return d < 2.6 ? { ...i, jump: true } : i; if (d > -1 && d < 2.6) return { ...i, jump: true }; continue; }
    for (let t = 0.05; t < 0.6; t += 0.08) { const x = s[k] + s[k + 2] * t, y = s[k + 1] + s[k + 3] * t + 13.5 * t * t; if (Math.hypot(x - m.x - m.vx * t * 0.5, y - m.y + 0.6) < 1.25) return { ...i, x: x > m.x + 0.2 ? -1 : 1 }; } }
  return i;
}
function think(w: World, early: number, side: number): Input {
  const b = w.boss!, m = w.me, F = PIT.top, mid = w.room.cols / 2; if (b.won || !m.alive) return STILL;
  const [bx, by] = bellAt(b), r = (m.x - b.x) * Math.sign(facing(b)), here = b.state !== 'wait' && b.x > -3 && b.x < w.room.cols + 3, a = actOf(b), rings = b.state !== 'dazed' && b.m.deaf <= 0.05;
  /** Into the snow, or through the ice. */ const down = (x: number): Input => (m.ground ? { ...go(x - m.x, { jump: w.boss!.hits >= 4 && beat(w) }), y: 1, dive: (w.boss!.hits < 4 || m.y > F + 0.4) && beat(w) } : { x: Math.sign(x - m.x) * 0.3, y: 1, jump: false, dive: m.vy > -6 });
  /** In the air: to the bell, and through it when it is iced. */ const air = (): Input => { const d = Math.hypot(bx + b.vx * 0.1 - m.x, by - m.y + 0.6); return { ...go(bx + b.vx * 0.12 - m.x), y: by > m.y ? 1 : 0, jump: m.vy < 0, dive: b.m.ice > 0 && d < 1.9 && beat(w, 0.05) }; };
  if (b.hits < 2) {
    if (!m.swim) return m.ground ? down(mid) : here && rings && m.y < F - 0.5 && r < 2 ? air() : down(mid);
    if (here && rings && r < 2.2 && Math.abs(bx - mid) < 12) { const x = bx + b.vx * early; if (x > 2.4 && x < 23.6) return Math.abs(x - m.x) < 0.9 ? toward(w, x, F - 6) : toward(w, x, F + 2.4); }
    return toward(w, mid + side + 2 * Math.sin(w.time * 4), F + 2.3);
  }
  if (b.hits < 4 || b.m.level > F) {
    const before = r > 3.2, wall = b.dir < 0 ? 1.2 : w.room.cols - 1.2;
    if (!here) return m.swim ? toward(w, mid - b.dir * 2, F - 3) : go(mid + b.dir * (4 + side) - m.x);
    if (a === 'leave' && !before === false) return m.swim ? toward(w, m.x + 2, F + 2.3) : down(m.x);
    if (before && a !== 'turn') return m.swim ? toward(w, m.x + b.dir, F - 6) : go(wall - m.x, { jump: Math.abs(m.x - wall) > 1.5 && Math.abs(m.vx) < 2 && beat(w) });
    if (a === 'turn') { const x = Math.max(1, Math.min(w.room.cols - 1, b.x + (Math.sign(m.x - b.x) || 1) * 6.8)); return m.swim ? toward(w, x, F - 3) : go(x - m.x, { jump: Math.abs(m.vx) < 2 && beat(w) }); }
    if (rings) return m.swim ? toward(w, bx + b.vx * 0.3, F - 6) : m.ground ? go(bx + b.vx * 0.33 - m.x, { jump: Math.abs(bx + b.vx * 0.33 - m.x) < 1.1 && beat(w, 0.4) }) : { ...air(), jump: true };
    return m.swim ? toward(w, m.x - b.dir * 3, F - 3) : go(b.x - b.dir * 9.5 - m.x, { jump: Math.abs(m.vx) < 2 && beat(w) });
  }
  if (b.hits > 5) { if (!m.swim) return m.ground ? down(m.x + (m.x > mid ? -1 : 1)) : here && b.m.turn > 0 && m.y < F - 1.5 ? go(b.x + b.vx * 0.1 - m.x, { jump: true }) : down(m.x); const x = b.x + b.vx * 0.35; return here && b.m.turn > 0.6 && Math.abs(x - m.x) < 1.2 ? toward(w, x, F - 6) : toward(w, here ? x : mid, F + 2.4); }
  const stuck = a === 'stuck', i = b.dir < 0 ? 2 : 3, open = b.m[`s${i}`] > 0, middle = (SLABS[i] + SLABS[i + 1]) / 2 + side * 0.5, beside = b.dir < 0 ? SLABS[i + 1] + 2.4 : SLABS[i] - 2.4;
  if (stuck && rings) { if (!m.swim) return m.ground ? go(bx - m.x, { jump: Math.abs(bx - m.x) < 1.6 && beat(w, 0.35) }) : air(); return Math.abs(bx - m.x) < 1.5 && r < 1.4 ? toward(w, bx, F - 6) : toward(w, bx, F + 2.4); }
  if (m.swim) return open ? toward(w, beside, F + 2.4) : a === 'slam' || (a === 'charge' && r > 9) ? toward(w, middle, Math.abs(m.x - middle) < 1 ? F - 3 : F + 2.2) : toward(w, middle, F + 2.4);
  if (here && r < 0 && m.y < F - 1 && rings && b.m.ice === 0) return air(); return down(middle);
}
/** Someone who has not understood everything: what changes he sees a quarter of a second late (what goes straight he can follow), he hesitates, and comes up a little anywhere. */
export function poor(late = 0.25, seed = 1): (w: World) => Input {
  const seen: World[] = []; let next = 0; return (w) => { if (w.time >= next) { next = w.time + 0.05; seen.push(w.copy()); if (seen.length > late / 0.05 + 1) seen.shift(); } const n = Math.floor(w.time / 0.9), h = Math.sin(n * 12.9898 + seed * 78.233) * 43758.5453, q = h - Math.floor(h); if (q < 0.14) return { ...STILL, dive: w.me.swim }; const o = seen[0], g = o.boss!, dt = (w.time - o.time) * 0.7, boss = { ...g, x: g.x + g.vx * dt, sparks: g.sparks.map((v, i) => (i % 4 < 2 && g.sparks[i - (i % 4) + 3] !== ROLL ? v + g.sparks[i + 2] * dt : i % 4 === 0 ? v + g.sparks[i + 2] * dt : v)) }; return plough({ ...o, boss, me: w.me, time: w.time, cell: w.cell } as World, 0.3 + (q - 0.5) * 0.35, (q - 0.5) * 5); };
}
