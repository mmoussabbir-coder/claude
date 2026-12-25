// The snowplough: its driver is asleep. wait → come → (dazed) → wait …
import { T } from '../tune.ts';
import { hit } from './hit.ts';
import type { Boss, Hands, Rules } from './index.ts';

/** Where the bell hangs, and what the blade covers. */
export const BELL = { back: 2.4, up: 5.2 }, BLADE = { from: 2.3, to: 3.9, up: 2.3 };
export const bladeDepth = (hits: number) => (hits === 0 ? 0.15 : 1.15), ploughSpeed = (hits: number) => 9 + hits * 1.5;
export const plough: Rules = { fresh: (p) => ({ state: 'wait', x: p.cols + 8, y: p.floor }), step };

function step(b: Boss, h: Hands): void {
  const m = h.me, v = ploughSpeed(b.hits), far = 8.5;
  if (b.state === 'wait') { b.x = b.dir < 0 ? h.cols + far : -far; if (b.t > 1.35 - b.hits * 0.2) { b.state = 'come'; b.t = 0; h.say('horn', { x: b.x, y: b.y }); } }
  else if (b.state === 'come') {
    b.x += b.dir * v * h.step; if (b.hits > 0 && b.x > 1 && b.x < h.cols - 1) { b.n += h.step; if (b.n > (b.hits > 1 ? 0.45 : 0.7)) { b.n = 0; b.sparks.push(b.x + b.dir * 2.4, h.floor - 0.4, b.dir * (v + 1.5 + (b.sparks.length % 3) * 2.5), -12.5 - (b.sparks.length % 2) * 2.5); } }
    if (b.dir < 0 ? b.x < -far : b.x > h.cols + far) { b.dir = -b.dir as 1 | -1; b.state = 'wait'; b.t = 0; }
  } else if (b.state === 'dazed') { b.x += b.dir * v * Math.max(0, 0.5 - b.t) * h.step; if (b.t > 1.5) { b.state = 'come'; b.t = 0; } }
  for (let i = 0; i < b.sparks.length; i += 4) { b.sparks[i] += b.sparks[i + 2] * h.step; b.sparks[i + 1] += b.sparks[i + 3] * h.step; b.sparks[i + 3] += 30 * h.step; if (b.sparks[i + 1] > h.floor + 0.1) { b.sparks.splice(i, 4); i -= 4; } else if (m.alive && !m.swim && Math.hypot(b.sparks[i] - m.x, b.sparks[i + 1] - m.y + 0.6) < 0.62) return h.die(); }
  if (!m.alive) return; const cy = m.y - (m.swim ? T.curl : 0.62), a = b.x + b.dir * BLADE.from, c = b.x + b.dir * BLADE.to;
  if (b.state === 'come' && m.x > Math.min(a, c) - 0.25 && m.x < Math.max(a, c) + 0.25 && cy > h.floor - BLADE.up - 0.2 && cy - 0.3 < h.floor + bladeDepth(b.hits)) return h.die();
  if (b.state !== 'dazed' && b.x > -1 && b.x < h.cols + 1 && !m.swim && Math.hypot(m.x - (b.x - b.dir * BELL.back), cy - (h.floor - BELL.up)) < 1.25) { hit(b, h, 'dazed'); h.toss(-b.dir * 5, -13); }
}
