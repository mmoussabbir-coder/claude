// Hortense. perch → mark → dive → stuck/skim → rise → perch …
import { T } from '../tune.ts';
import { hit } from './hit.ts';
import type { Boss, Hands, Rules } from './index.ts';

export const owl: Rules = { fresh: (p) => ({ state: 'perch', x: p.cols * 0.5, y: 3.6 }), step, after(b, h) { if (b.t < 0.1) b.dir = h.me.x > h.cols / 2 ? -1 : 1; if (b.t < 1.1) b.tx = Math.max(2, Math.min(h.cols - 2, h.me.x + b.dir * 2.7)); b.x += (b.tx - b.x) * h.step * 3; b.y += (h.floor - 1.36 - b.y) * h.step * 2.2; } };

/** She sees everything that shows on the snow, and only hears what is under it. */
function step(b: Boss, h: Hands): void {
  const m = h.me, cy = m.y - (m.swim ? T.curl : 0.62), wait = [1.5, 1.15, 0.9][b.hits] ?? 0.9, mark = [0.62, 0.5, 0.42][b.hits] ?? 0.42, held = [1.7, 1.4, 1.15][b.hits] ?? 1.1, touch = Math.hypot(m.x - b.x, cy - b.y) < 1.15;
  if (b.state === 'perch') { const gx = h.cols * (b.dir < 0 ? 0.24 : 0.76); b.x += (gx - b.x) * h.step * 3; b.y += (3.4 + 0.25 * Math.sin(b.t * 3) - b.y) * h.step * 4; if (m.alive && b.t > wait && m.since > 1.2) { b.state = 'mark'; b.t = 0; h.say('screech', { x: b.x, y: b.y }); } }
  else if (b.state === 'mark') { if (b.t < mark - 0.2) { b.tx = m.x + m.vx * 0.12; b.ty = Math.min(cy, h.floor + 0.35); b.n = m.swim && b.feint <= 0 ? 1 : 0; if (b.feint > 0) b.ty = Math.min(cy, h.floor - 0.2); } if (b.t > mark) { b.state = 'dive'; b.t = 0; b.fx = b.x; b.fy = b.y; b.tx = Math.max(1.5, Math.min(h.cols - 1.5, b.tx)); } }
  else if (b.state === 'dive') {
    const l = Math.hypot(b.tx - b.fx, b.ty - b.fy) || 1, k = Math.min(1, (b.t * 27) / l); b.x = b.fx + (b.tx - b.fx) * k; b.y = b.fy + (b.ty - b.fy) * k; if (m.alive && Math.hypot(m.x - b.x, cy - b.y) < 0.95) return h.die();
    if (k >= 1) { h.say('strike', { x: b.x, y: b.y, power: b.n }); b.t = 0; if (b.n) { b.state = 'stuck'; } else { b.feint = Math.max(0, b.feint - 1); b.state = 'skim'; b.fx = b.x; b.fy = b.y; } }
  } else if (b.state === 'stuck') {
    if (m.alive && touch && b.t > 0.12 && (h.quick || m.swim)) { hit(b, h, 'rise'); b.feint = b.hits; if (m.swim) h.say('burst', { dx: 0, dy: -1, power: 1 }); h.toss(m.x < b.x ? -7 : 7, -15); b.fx = b.x; b.fy = b.y; b.dir = -b.dir as 1 | -1; }
    else if (b.t > held) { b.state = 'rise'; b.t = 0; b.feint = b.hits; b.fx = b.x; b.fy = b.y; b.dir = -b.dir as 1 | -1; }
  } else if (b.state === 'skim') { b.x += b.dir * 15 * h.step; b.y -= 7 * h.step * b.t * 3; if (m.alive && b.t < 0.35 && Math.hypot(m.x - b.x, cy - b.y) < 0.85) return h.die(); if (b.t > 0.55) { b.state = 'rise'; b.t = 0; b.fx = b.x; b.fy = b.y; b.dir = -b.dir as 1 | -1; } }
  else if (b.state === 'rise') { const k = Math.min(1, b.t / 0.8), e = k * k * (3 - 2 * k), gx = h.cols * (b.dir < 0 ? 0.24 : 0.76); b.x = b.fx + (gx - b.fx) * e; b.y = b.fy + (3.4 - b.fy) * e; if (k >= 1) { b.state = 'perch'; b.t = b.feint < b.hits ? wait * 0.6 : 0; } }
}
