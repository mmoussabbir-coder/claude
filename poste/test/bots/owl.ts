import { STILL, type Input, type World } from '../../src/sim/world.ts';
import { toward } from './index.ts';
/** Hide, listen, let her fall into the snow where he was, then go to her. */
export function owl(w: World): Input {
  const b = w.boss!, m = w.me, F = w.room.floor, mid = w.room.cols / 2; if (b.won || !m.alive) return STILL;
  if (!m.swim) return m.ground ? { x: Math.sign(mid - m.x) * 0.2, y: 1, jump: false, dive: Math.floor(w.time / 0.1) % 2 === 0 } : { x: 0, y: 1, jump: false, dive: false };
  if (b.state === 'stuck') return toward(w, b.x, b.y + 0.2); if (b.state === 'dive' || (b.state === 'mark' && b.t > 0.2)) return toward(w, b.tx + (b.tx > mid ? -6 : 6), F + 2.2);
  return toward(w, mid + 3 * Math.sin(w.time * 3), F + 1.6);
}
