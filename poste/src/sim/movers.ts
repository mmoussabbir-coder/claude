// What moves by itself: crows, snowballs, icicles, floes. Each one is only a function of the time: nothing to remember, nothing to copy.
export interface Mover { kind: 'crow' | 'ball' | 'ice' | 'floe'; id: string; x: number; y: number; /** Ends of its way. */ a: number; b: number; up: boolean; dir: 1 | -1; /** Seconds before it does the same again. */ every: number; late: number; /** A ball's way, a point every TICK. */ path: [number, number][] }
export const FLOE = 1.6, BALL = 0.55, TICK = 1 / 30; const CROW = 4.6, DRIFT = 2.7, ROLL = 8.2, FALL = 46;
export const ICE = { rest: 1.35, shake: 0.5 };
const hard = (c: string | undefined) => c !== undefined && '#%sco=im'.includes(c);

export function mover(c: string, x: number, y: number, n: number, id: string, map: string[]): Mover {
  const at = (X: number, Y: number) => map[Y]?.[X], cols = map[0].length, cx = Math.floor(x), cy = Math.floor(y - 0.5), m: Mover = { kind: 'crow', id, x, y, a: 0, b: 0, up: false, dir: 1, every: 1, late: (n * 0.37) % 1, path: [] };
  if (c === 'V') { let a = cx, b = cx; while (a > 0 && a > cx - 5 && !hard(at(a - 1, cy))) a--; while (b < cols - 1 && b < cx + 5 && !hard(at(b + 1, cy))) b++; Object.assign(m, { a: a + 0.5, b: b + 0.5, y: y - 0.5 }); m.every = Math.max(0.6, (2 * (m.b - m.a)) / CROW); m.late = (x - m.a) / Math.max(0.1, 2 * (m.b - m.a)); }
  else if (c === 'F') { let a = cx, b = cx; while (a > 0 && a > cx - 12 && !hard(at(a - 1, cy))) a--; while (b < cols - 1 && b < cx + 12 && !hard(at(b + 1, cy))) b++; Object.assign(m, { kind: 'floe', a: a + FLOE + 0.05, b: b + 1 - FLOE - 0.05, y: y - 1 }); m.every = Math.max(1, (2 * (m.b - m.a)) / DRIFT); m.late = Math.max(0, Math.min(1, (x - m.a) / Math.max(0.1, m.b - m.a))) / 2; }
  else if (c === 'E') { let a = cy, b = cy; while (a > 1 && a > cy - 9 && !hard(at(cx, a - 1))) a--; while (b < map.length - 1 && b < cy + 9 && !hard(at(cx, b + 1))) b++; Object.assign(m, { kind: 'floe', up: true, a: a + 2, b: b + 0.4, y: y - 1 }); m.every = Math.max(1, (2 * (m.b - m.a)) / DRIFT); m.late = Math.max(0, Math.min(1, (m.y - m.a) / Math.max(0.1, m.b - m.a))) / 2; }
  else if (c === 'X') { let f = cy; while (f < map.length && !hard(at(cx, f))) f++; Object.assign(m, { kind: 'ice', y: y - 1, a: y - 1, b: f }); m.every = ICE.rest + ICE.shake + Math.sqrt((2 * Math.max(0.5, f - m.y - 1)) / FALL) + 0.75; m.late = ((cx * 0.13) % 1); }
  else { // a snowball: it rolls along the ground, drops where there is none, and breaks on a wall
    m.kind = 'ball'; m.dir = c === 'N' ? 1 : -1; let X = x, Y = y - BALL, v = 0; for (let k = 0; k < 420; k++) { m.path.push([X, Y]); const nx = X + m.dir * ROLL * TICK; if (hard(at(Math.floor(nx + m.dir * BALL * 0.8), Math.floor(Y))) || nx < 0 || nx > cols) break; X = nx; v += FALL * TICK; let ny = Y + v * TICK; const r = Math.floor(ny + BALL); if (hard(at(Math.floor(X), r))) { ny = r - BALL; v = 0; } Y = ny; if (Y > map.length + 2) break; }
    m.every = Math.max(1.9, Math.min(3.2, m.path.length * TICK * 0.75)); }
  return m;
}
export interface Spot { x: number; y: number; /** Seconds it takes one tile sideways, for what carries him. */ vx: number; vy: number; /** Icicle: about to fall. Ball: how far it has turned. */ k: number }
/** Where it is at this time; a ball may be there more than once. */
export function where(m: Mover, time: number, out: Spot[] = []): Spot[] {
  out.length = 0; const u = (((time / m.every + m.late) % 1) + 1) % 1;
  if (m.kind === 'crow' || m.kind === 'floe') { const w = m.b - m.a, f = u < 0.5 ? u * 2 : 2 - u * 2, d = u < 0.5 ? 1 : -1, v = w > 0 ? (d * 2 * w) / m.every : 0, bob = m.kind === 'crow' ? 0.22 * Math.sin(time * 4.4 + m.late * 9) : 0; out.push(m.up ? { x: m.x, y: m.a + w * f, vx: 0, vy: v, k: 0 } : { x: m.a + w * f, y: m.y + bob, vx: v, vy: 0, k: 0 }); }
  else if (m.kind === 'ice') { const s = u * m.every, d = s - ICE.rest - ICE.shake; if (d < 0) out.push({ x: m.x, y: m.a, vx: 0, vy: 0, k: Math.max(0, s - ICE.rest) / ICE.shake }); else { const y = m.a + 0.5 * FALL * d * d; if (y + 1 < m.b) out.push({ x: m.x, y, vx: 0, vy: FALL * d, k: 1 }); } }
  else { const life = m.path.length * TICK; for (let s = u * m.every; s < life; s += m.every) { const i = Math.min(m.path.length - 1, Math.floor(s / TICK)), p = m.path[i], q = m.path[Math.min(m.path.length - 1, i + 1)], f = s / TICK - i; out.push({ x: p[0] + (q[0] - p[0]) * f, y: p[1] + (q[1] - p[1]) * f, vx: m.dir * ROLL, vy: 0, k: s * ROLL / BALL * m.dir }); } }
  return out;
}
