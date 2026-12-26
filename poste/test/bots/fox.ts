import { STILL, type Input, type World } from '../../src/sim/world.ts';
import { LANE } from '../../src/sim/boss/fox.ts';
/** Let her hear him, be elsewhere when she falls, come out and strike her legs. Then stay above and take her at the top of her leap. Then the heaps; then the branch. */
export function fox(w: World): Input {
  const b = w.boss!, m = w.me, S = w.room.floor, side = m.x < b.x ? -1 : 1; if (b.won || !m.alive) return STILL;
  const pulse = Math.floor(w.time / 0.05) % 2 === 0, cy = m.y - (m.swim ? 0.33 : 0.62), out = (x: number, y: number, dive: boolean): Input => { const l = Math.hypot(x, y) || 1; return { x: x / l, y: y / l, jump: false, dive }; }, walk = (x: number, jump = false): Input => ({ x: Math.abs(x - m.x) < 0.3 ? 0 : Math.sign(x - m.x), y: 0, jump, dive: false });
  /** A lunge at a place, when it is near enough and he may. */
  const strike = (x: number, y: number, near = 3.7): Input | null => (!m.ground && !m.swim && m.ready && Math.hypot(x - m.x, y - cy) < near && y > cy - 0.9 ? out(x - m.x, Math.max(0, y - cy), pulse) : null);
  const legs = (top: number): Input => { const y = top - 0.7; if (m.swim) return Math.abs(m.x - b.x) < 2 ? out(side, -0.25, true) : out(-side * 0.35, -1, true); if (m.lunge > 0) return out(b.x - m.x, y - cy, false); return strike(b.x, y) ?? (m.ground ? (Math.abs(m.x - b.x) < 3.4 ? { x: -side, y: 0, jump: true, dive: false } : walk(b.x)) : walk(b.x)); };
  /** Down through the first roof: planks hold who walks. */
  const through = (): Input => (m.x < LANE.ledge + 0.9 ? { x: 1, y: 0, jump: false, dive: false } : { x: 0, y: 1, jump: false, dive: pulse });
  if (b.hits === 0) {
    if (b.state === 'stuck') return legs(S); if (m.x < LANE.ledge + 0.4 && !m.swim) return walk(9);
    if (b.state === 'dash' || b.state === 'crouch') return { x: -side, y: 0, jump: m.ground ? b.state === 'dash' && pulse : true, dive: false }; if (b.state === 'tumble' || b.state === 'shake') return walk(16);
    if (!m.swim) return m.ground ? { x: 0, y: 1, jump: false, dive: pulse } : { x: 0, y: 1, jump: false, dive: true };
    if (b.state === 'leap') { const s = b.tx < 11.5 ? 1 : -1; return out(b.tx + s * 3.4 - m.x, S + 1.2 - cy, true); } if (b.state === 'bounce') return out(13.5 > m.x ? 1 : -1, 0, true);
    return out(13.5 + 2.5 * Math.sin(w.time * 3) - m.x, S + 1.6 - cy, true);
  }
  if (b.hits === 1) {
    if (m.swim) return out(Math.sign(b.x - m.x) * -0.3, -1, true); if (m.x < LANE.ledge + 0.4) return walk(9);
    if (b.state === 'burst') { const u = b.t / b.m.T; if (u > 0.2) { const s = strike(b.x, b.y - 0.8); if (s && u > 0.3) return s; if (u < 0.75) return { x: Math.abs(m.x - b.x) > 1.9 ? -side : 0, y: 0, jump: true, dive: false }; } return { x: side, y: 0, jump: false, dive: false }; }
    if (b.state === 'bulge') { const goal = b.tx + (m.x < b.tx ? -2.6 : 2.6); return walk(goal > 24.5 || goal < 5 ? b.tx - (goal - b.tx) : goal, Math.abs(m.x - 8) < 2.2 || Math.abs(m.x - 20) < 2.2); }
    if (b.state === 'duck') return strike(b.x, b.y - 0.8) ?? { x: -side, y: 0, jump: true, dive: false }; return walk(13.7 + 2.5 * Math.sin(w.time * 1.7));
  }
  if (!m.swim) for (let i = 0; i < b.sparks.length; i += 4) { // a snowball that would find him where he is
    const [x, y, vx, vy] = b.sparks.slice(i, i + 4); for (let t = 0.04; t < 0.42; t += 0.04) { const bx = x + vx * t, by = y + vy * t + 15 * t * t; if (Math.hypot(bx - m.x, by - cy) < 1.15) { const s = m.x < LANE.ledge + 1 ? 1 : m.x > 24 ? -1 : bx > m.x + 0.1 ? -1 : 1; return { x: s, y: 0, jump: false, dive: !m.ground && m.ready && pulse }; } }
  }
  if (b.m.k < 2) {
    if (b.state === 'stuck') return legs(LANE.heap); if (b.state === 'swoop' || b.state === 'again') { if (m.y < LANE.roof + 0.5 && m.x < 7) return through(); return { x: m.x < 7 ? 1 : m.x > 23 ? -1 : side, y: 0, jump: false, dive: b.state === 'swoop' && b.t > b.m.T * 0.6 && pulse }; } if (b.state === 'leap') return m.swim ? out(b.tx < 12 ? -0.6 : 0.6, -1, true) : walk(b.tx + (b.tx < 12 ? -3 : 3));
    if (m.y < LANE.roof + 0.5) return m.x < 7 ? through() : walk(12.5); const h = LANE.heaps.slice(0, 2).map(([a, c]) => (a + c + 1) / 2).find((x) => w.cell(Math.floor(x), LANE.heap) === 's') ?? 24.5; if (m.swim) return out(h - m.x, LANE.heap + 1.2 - cy, true); return Math.abs(m.x - h) > 1.1 ? walk(h, true) : { x: 0, y: 1, jump: m.ground && pulse, dive: !m.ground };
  }
  // she does not come down any more: up to her, by the branch
  if (b.state === 'cross' || b.state === 'home') { const s = strike(b.x, b.y - 0.8, 3.4); if (s) return s; } if (m.swim) return out(0, -1, true);
  if (m.y > LANE.roof + 0.4 && m.ground) { const h = LANE.heaps.slice(0, 2).map(([a, c]) => (a + c + 1) / 2).find((x) => w.cell(Math.floor(x), LANE.heap) === 's') ?? 24.5; return Math.abs(m.x - h) > 1 ? walk(h, true) : { x: 0, y: 1, jump: pulse, dive: false }; }
  return { ...walk(LANE.fir, true), jump: !m.ground || pulse, x: Math.abs(m.x - LANE.fir) < 0.2 ? 0 : Math.sign(LANE.fir - m.x) * Math.min(1, Math.abs(m.x - LANE.fir) + 0.35) };
}
