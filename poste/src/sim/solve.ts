// Finds a way through a room by trying: a wide search over real keys, on the real rules. A room nobody can cross never reaches the game.
import { createWorld, STEP, type Input, type Room, type World } from './world.ts';

const HOLD = 10, TRY: Input[] = []; // each choice is held for 10 steps
for (const x of [1, 0, -1]) for (const y of [0, -1, 1]) for (const jump of [false, true]) for (const dive of [false, true]) { if (y && !dive) continue; TRY.push({ x, y, jump, dive }); }
/** How far each place is from the goal, going round what is hard. */
function field(R: Room, to?: { x: number; y: number }): (x: number, y: number) => number {
  const X = R.cols, Y = R.rows, d = new Float32Array(X * Y).fill(999), q: number[] = [], open = (x: number, y: number) => !'#%^'.includes(R.map[y][x]);
  if (to) { const i = Math.floor(to.y) * X + Math.floor(to.x); d[i] = 0; q.push(i); } else for (let y = 0; y < Y; y++) if (open(X - 1, y)) { d[y * X + X - 1] = 0; q.push(y * X + X - 1); }
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % X, y = (i - x) / X; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = x + a, v = y + b; if (u < 0 || v < 0 || u >= X || v >= Y || !open(u, v) || d[v * X + u] < 999) continue; d[v * X + u] = d[i] + 1; q.push(v * X + u); } }
  return (x, y) => { const u = Math.max(0, Math.min(X - 1, Math.floor(x))), v = Math.max(0, Math.min(Y - 1, Math.floor(y))); return d[v * X + u]; };
}
/** What is gone; of rotten snow only how much. */
function ids(R: Room, w: World): string { let s = '', n = 0; for (const k of w.gone.keys()) if (R.groups[k].kind === 'm') n++; else s += `${k},`; s += '/'; for (const k of w.shaky.keys()) if (R.groups[k].kind !== 'm') s += `${k},`; return `${s}${n >> 1}`; }
export interface Way { ok: boolean; seconds: number; far: number; keys: number[]; looked: number }
export function solve(R: Room, o: { from?: { x: number; y: number }; reach?: (w: World) => boolean; to?: { x: number; y: number }; most?: number; /** Another idea of being near. */ near?: (w: World) => number; world?: World } = {}): Way {
  const start = o.world?.copy() ?? createWorld(R, o.from ?? R.start), done = o.reach ?? ((w: World) => w.done), seen = new Set<string>(), most = o.most ?? 400000;
  const left = field(R, o.to), clock = Math.max(1, ...R.movers.map((m) => m.every));
  type N = { w: World; up: N | null; k: number; score: number; t: number }; let far = start.me.x, looked = 0;
  // a heap on distance still to go, with a small price for time
  const heap: N[] = [], push = (n: N) => { heap.push(n); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].score <= heap[i].score) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = (): N => { const a = heap[0], b = heap.pop()!; if (heap.length) { heap[0] = b; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c].score < heap[m].score) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return a; };
  push({ w: start, up: null, k: -1, score: 0, t: 0 });
  while (heap.length && looked < most) {
    const n = pop();
    for (let k = 0; k < TRY.length; k++) {
      const w = n.w.copy(); w.events.length = 0; looked++; let hit = false; for (let s = 0; s < HOLD && w.me.alive; s++) { w.step(TRY[k]); if (done(w)) { hit = true; break; } }
      if (hit) { const keys = [k]; for (let p: N | null = n; p && p.k >= 0; p = p.up) keys.push(p.k); return { ok: true, seconds: w.time, far: R.cols, keys: keys.reverse(), looked }; }
      if (!w.me.alive) continue; const m = w.me; far = Math.max(far, m.x);
      const id = `${Math.round(m.x * 2.2)},${Math.round(m.y * 2.2)},${Math.round(m.vx / 5)},${Math.round(m.vy / 6)},${m.swim ? 1 : 0}${m.ready ? 1 : 0}${m.ground ? 1 : 0}${R.slide ? Math.round((m.x - w.slide) / 3) : ''}${w.gone.size || w.shaky.size ? ids(R, w) : ''}${R.movers.length ? `m${Math.round((w.time % clock) * 3)}` : ''}${R.wet ? `a${Math.round(m.breath * 5)}` : ''}${R.cold ? `c${Math.round(m.cold * 5)}` : ''}${R.watch ? `w${Math.round(w.seen * 4)}` : ''}${R.train ? `t${Math.round((m.x - w.train) / 3)}` : ''}${R.gust ? `g${Math.round((w.time % (R.gust[0] + R.gust[1])) * 4)}` : ''}${w.boss ? `b${w.boss.state}${Math.round(w.boss.t * 5)}` : ''}${TRY[k].jump ? 1 : 0}${TRY[k].dive ? 1 : 0}`; if (seen.has(id)) continue; seen.add(id);
      push({ w, up: n, k, t: n.t + 1, score: (o.near ? o.near(w) : left(m.x, m.y - 0.6)) * 1.5 + n.t * 0.35 });
    }
  }
  return { ok: false, seconds: 0, far, keys: [], looked };
}
export const replay = (keys: number[]): Input[] => keys.flatMap((k) => Array<Input>(HOLD).fill(TRY[k]));
export { STEP };
