// Someone who has understood, and plays plainly: used to prove that the bosses can be beaten without luck.
import { createWorld, STEP, STILL, type Input, type Room, type World } from '../src/sim/world.ts';
const toward = (w: World, x: number, y: number, dive = true): Input => { const dx = x - w.me.x, dy = y - (w.me.y - 0.4), l = Math.hypot(dx, dy) || 1; return { x: dx / l, y: dy / l, jump: false, dive }; };
/** Stay deep, let the blade pass overhead, come up behind it under the bell. */
export function plough(w: World, go = 1.6): Input {
  const b = w.boss!, m = w.me, F = w.room.floor, mid = w.room.cols / 2; if (b.won || !m.alive) return STILL;
  if (!m.swim) return m.ground ? { x: Math.sign(mid - m.x) * 0.2, y: 1, jump: false, dive: Math.floor(w.time / 0.1) % 2 === 0 } : { x: Math.sign(mid - m.x), y: 0, jump: false, dive: false };
  const r = (m.x - b.x) * b.dir; if (b.state === 'come' && r < go && r > -4) return toward(w, b.x - b.dir * 1.2, F - 6);
  return toward(w, mid + 2 * Math.sin(w.time * 4), F + 2.1);
}
/** Hide, listen, let her fall into the snow where he was, then go to her. */
export function owl(w: World): Input {
  const b = w.boss!, m = w.me, F = w.room.floor, mid = w.room.cols / 2; if (b.won || !m.alive) return STILL;
  if (!m.swim) return m.ground ? { x: Math.sign(mid - m.x) * 0.2, y: 1, jump: false, dive: Math.floor(w.time / 0.1) % 2 === 0 } : { x: 0, y: 1, jump: false, dive: false };
  if (b.state === 'stuck') return toward(w, b.x, b.y + 0.2); if (b.state === 'dive' || (b.state === 'mark' && b.t > 0.2)) return toward(w, b.tx + (b.tx > mid ? -6 : 6), F + 2.2);
  return toward(w, mid + 3 * Math.sin(w.time * 3), F + 1.6);
}
export function fight(R: Room, bot: (w: World) => Input, most = 90): { won: boolean; seconds: number; falls: number } { const w = createWorld(R); let falls = 0; while (w.time < most && !w.boss!.won) { w.step(bot(w)); for (const e of w.events) if (e.type === 'die') falls++; w.events.length = 0; } return { won: w.boss!.won, seconds: w.time, falls }; }
export { STEP };
