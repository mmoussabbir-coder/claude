import { STILL, type Input, type World } from '../../src/sim/world.ts';
import { toward } from './index.ts';
/** Stay deep, let the blade pass overhead, come up behind it under the bell. */
export function plough(w: World, go = 1.6): Input {
  const b = w.boss!, m = w.me, F = w.room.floor, mid = w.room.cols / 2; if (b.won || !m.alive) return STILL;
  if (!m.swim) return m.ground ? { x: Math.sign(mid - m.x) * 0.2, y: 1, jump: false, dive: Math.floor(w.time / 0.1) % 2 === 0 } : { x: Math.sign(mid - m.x), y: 0, jump: false, dive: false };
  const r = (m.x - b.x) * b.dir; if (b.state === 'come' && r < go && r > -4) return toward(w, b.x - b.dir * 1.2, F - 6);
  return toward(w, mid + 2 * Math.sin(w.time * 4), F + 2.1);
}
