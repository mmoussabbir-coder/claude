import { plough as machine } from '../../cast/big.ts';
import { C } from '../../chalk/things.ts';
import type { Look } from './index.ts';

export const plough: Look = {
  behind(pen, w, b, h) { machine(pen, b, w.room.floor, h.t, h.boil); }, draw() {},
  glow(chalk, w, q, { t }) { if (q.won) return; const F = w.room.floor; if (q.state === 'wait') chalk.glow(q.dir < 0 ? w.room.cols + 0.5 : -0.5, F - 1.2, 3 + 3.5 * Math.max(0, Math.min(1, q.t)), [1, 0.75, 0.35], 0.75); else { chalk.glow(q.x + q.dir * 2.2, F - 1.2, 2, [1, 0.8, 0.4], 0.8); chalk.glow(q.x + q.dir * 5.8, F - 0.9, 4.6, [1, 0.72, 0.32], 0.42); chalk.glow(q.x - q.dir * 0.2, F - 2.6, 1.8, [1, 0.6, 0.2], 0.4); } chalk.glow(q.x - q.dir * 2.4, F - 5.2, 1.9, [1, 0.8, 0.25], 0.5 + 0.12 * Math.sin(t * 6)); },
  event(e, h) { if (e.type !== 'hit') return false; for (let i = 0; i < 40; i++) { const a = Math.random() * 6.28, v = 3 + 9 * Math.random(); h.bit(e.x, e.y - 5.2, Math.cos(a) * v, Math.sin(a) * v - 2, 0.06 + Math.random() * 0.06, 0.6 + Math.random() * 0.5, i % 2 ? C.box : C.boxEdge, 9, i % 3 ? 0 : 0.6); } return true; },
};
