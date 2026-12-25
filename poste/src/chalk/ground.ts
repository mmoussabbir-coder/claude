// The room itself. Earth stays black inside, only its skin is drawn. White means one thing everywhere: you can dive there.
import type { Cell, Room } from '../sim/world.ts';
import { noise, rng, type Pt } from './hand.ts';
import type { Pen } from './pen.ts';
import { ink, type Colour } from './pen.ts';
import { C } from './things.ts';

/** Goes round every group of tiles, outside one way and holes the other. */
export function trace(within: (x: number, y: number) => boolean, x0: number, y0: number, x1: number, y1: number): [number, number][][] {
  const inside = (x: number, y: number) => x >= x0 && y >= y0 && x < x1 && y < y1 && within(x, y);
  const next = new Map<string, [number, number][]>(), key = (x: number, y: number) => `${x},${y}`, add = (ax: number, ay: number, bx: number, by: number) => { const k = key(ax, ay), l = next.get(k); if (l) l.push([bx, by]); else next.set(k, [[bx, by]]); };
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (inside(x, y)) { if (!inside(x, y - 1)) add(x, y, x + 1, y); if (!inside(x + 1, y)) add(x + 1, y, x + 1, y + 1); if (!inside(x, y + 1)) add(x + 1, y + 1, x, y + 1); if (!inside(x - 1, y)) add(x, y + 1, x, y); }
  const out: [number, number][][] = [];
  for (const [k, l] of next) while (l.length) { const s = k.split(',').map(Number) as [number, number], loop: [number, number][] = [s]; let from = s, at = l.pop()!; for (let g = 0; g < 20000 && !(at[0] === s[0] && at[1] === s[1]); g++) { loop.push(at); const c = next.get(key(...at))!, dx = at[0] - from[0], dy = at[1] - from[1]; let i = 0, best = -9; c.forEach((b, j) => { const turn = dx * (b[1] - at[1]) - dy * (b[0] - at[0]); if (turn > best) { best = turn; i = j; } }); from = at; at = c.splice(i, 1)[0]; } out.push(loop); }
  return out;
}
/** The straight tile outline, as a hand would follow it: corners go round, lines waver. What the feet touch stays where the rules say. */
export function soften(loop: [number, number][], round: number, wave: number, seed: number, lift: (x: number, y: number, nx: number, ny: number) => number): Pt[] {
  const n = loop.length, c: [number, number][] = []; for (let i = 0; i < n; i++) { const a = loop[(i + n - 1) % n], b = loop[i], d = loop[(i + 1) % n]; if ((b[0] - a[0]) * (d[1] - b[1]) - (b[1] - a[1]) * (d[0] - b[0]) !== 0) c.push(b); }
  const o: Pt[] = [], m = c.length;
  for (let i = 0; i < m; i++) {
    const p = c[(i + m - 1) % m], a = c[i], b = c[(i + 1) % m], e = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / e, uy = (b[1] - a[1]) / e, nx = uy, ny = -ux, pe = Math.hypot(a[0] - p[0], a[1] - p[1]), px = (a[0] - p[0]) / pe, py = (a[1] - p[1]) / pe, r = Math.min(round, e * 0.45, pe * 0.45);
    for (const t of [0.15, 0.5, 0.85]) { const s = 1 - t, q0 = [a[0] - px * r, a[1] - py * r], q1 = [a[0] + ux * r, a[1] + uy * r]; o.push([s * s * q0[0] + 2 * s * t * a[0] + t * t * q1[0], s * s * q0[1] + 2 * s * t * a[1] + t * t * q1[1]]); }
    const k = Math.max(1, Math.round((e - 2 * r) / 0.34)); for (let j = 0; j <= k; j++) { const t = r + ((e - 2 * r) * j) / k, x = a[0] + ux * t, y = a[1] + uy * t, w = wave * noise(x * 1.7 + seed, y * 1.7 - seed) * (ny < -0.5 ? 0.45 : 1) + lift(x, y, nx, ny); o.push([x + nx * w, y + ny * w]); }
  }
  return o;
}
const WET = { black: ink('#0a1a2c'), deep: ink('#17456a'), mid: ink('#2a6f98'), light: ink('#4fa3c4'), skin: ink('#9ad8e6'), weed: ink('#2c7a68'), weedEdge: ink('#57b394') };
/** The body of the water: deep, level, almost black below, with the day falling into it aslant. It hides the valley. Laid with the room, before the earth that holds it;
 *  what moves on it (the skin, the currents, the lights) is drawn with what moves. Under thin ice there is water too. */
export function drawWater(pen: Pen, R: Room, light: Colour = WET.light): void {
  const X = R.cols, Y = R.rows, pad = 14, at = (x: number, y: number): string => (y < 0 ? '.' : R.map[Math.min(Y - 1, y)][Math.max(0, Math.min(X - 1, x))]), W = (x: number, y: number): boolean => { const c = at(x, y); return c === 'w' || (c === 'i' && at(x, y + 1) === 'w' && y + 1 < Y); };
  const loops = trace((x, y) => W(x, y), -pad, 0, X + pad, Y + 6).map((l) => soften(l, 0.25, 0.05, 21, (x, y, _nx, ny) => (ny < -0.5 ? (at(Math.floor(x), Math.floor(y - 0.5)) === '.' ? -0.17 : 0.02) : 0.16))); if (!loops.length) return;
  const up = (x: number, y: number) => { let k = y; const c = Math.floor(x); for (let j = Math.floor(y); j >= 0 && W(c, j); j--) k = j; return y - k; };
  pen.shape(loops, { fill: WET.black, rub: 0.97 }, (_o, put) => { const r = rng(43); let k = 0; for (let y = -1; y < Y + 5; y += 0.105, k++) for (let x = -pad + (k % 2) * 0.17; x < X + pad; x += 0.36) {
    const a = x + (r() - 0.5) * 0.3, b = y + (r() - 0.5) * 0.07, q = r(), z = r(); if (!W(Math.floor(a), Math.floor(b))) continue; const u = up(a, b), v = Math.exp(-u * 0.36), bed = Math.max(0, Math.sin((b + 0.25 * noise(a * 0.22, b * 0.6)) * 3.6)), l = 0.72 * v + 0.42 * bed * (0.35 + 0.65 * v) + 0.25 * noise(a * 0.35, b * 1.3); if (l < 0.26 + 0.2 * q) continue;
    put(a, b, 0.05 * noise(a, b), 0.14 + 0.26 * z, 0.05 + 0.05 * q, u < 0.35 + 0.3 * q ? WET.skin : u < 1.2 + q ? light : u < 3 + 2 * q ? WET.mid : WET.deep, Math.min(0.92, 0.2 + l * 0.72)); } });
  // the day goes down into it in slanting blades, and grass stands on the bottom
  const r = rng(71); for (let y = 0; y < Y; y++) for (let x = -8; x < X + 8; x++) { if (!W(x, y)) continue;
    if (!W(x, y - 1) && r() < 0.34) { const l = 1.6 + r() * 2.6, o = x + r(); for (let k = 0; k < l * 3.4; k++) { const d = 0.35 + k * 0.29, a = o - d * 0.42; if (!W(Math.floor(a), Math.floor(y + d)) || !W(Math.floor(a - 0.3), Math.floor(y + d + 0.3))) break; for (const w of [0, 0.16]) if (r() < 0.8) pen.stroke(a + w, y + d, 1.97, 0.14, 0.055, light, 0.55 * (1 - d / (l + 0.6)), k + o); } pen.lift(); }
    if (!W(x, y + 1) && '#%s'.includes(at(x, y + 1)) && r() < 0.4) for (let k = 0; k < 3; k++) { const X0 = x + 0.2 + r() * 0.6, h = Math.min(up(x + 0.5, y + 0.9) - 0.5, 0.45 + r() * 0.95); if (h < 0.3) continue; pen.line([0, 0.25, 0.5, 0.75, 1].map((t): Pt => [X0 + 0.13 * Math.sin(t * 5 + X0 * 3) * t, y + 1.05 - h * t]), 0.06, k % 2 ? WET.weed : WET.weedEdge, 0.8, x + k); pen.lift(); } }
}
export interface Skin { seed: number }
export function drawGround(pen: Pen, R: Room): void {
  const X = R.cols, Y = R.rows, pad = 16, raw = (x: number, y: number): Cell => (x < 0 ? (R.map[Math.max(0, Math.min(Y - 1, y))][0] as Cell) : x >= X ? (R.map[Math.max(0, Math.min(Y - 1, y))][X - 1] as Cell) : y < 0 ? (R.map[0][x] === '#' ? '#' : '.') : y >= Y ? (R.map[Y - 1][x] === 's' ? 's' : R.map[Y - 1][x] === '.' || R.map[Y - 1][x] === '^' ? '.' : '#') : (R.map[y][x] as Cell));
  // how deep each tile is: earth in earth, snow in snow
  const depth = (like: (c: Cell) => boolean) => { const w = X + pad * 2, h = Y + pad * 2, d = new Float32Array(w * h), I = (x: number, y: number) => (y + pad) * w + x + pad; for (let y = -pad; y < Y + pad; y++) for (let x = -pad; x < X + pad; x++) d[I(x, y)] = like(raw(x, y)) ? 99 : 0; for (let k = 0; k < 2; k++) { for (let y = -pad + 1; y < Y + pad; y++) for (let x = -pad + 1; x < X + pad - 1; x++) d[I(x, y)] = Math.min(d[I(x, y)], d[I(x - 1, y)] + 1, d[I(x, y - 1)] + 1, d[I(x - 1, y - 1)] + 1.4, d[I(x + 1, y - 1)] + 1.4); for (let y = Y + pad - 2; y >= -pad; y--) for (let x = X + pad - 2; x >= -pad; x--) d[I(x, y)] = Math.min(d[I(x, y)], d[I(x + 1, y)] + 1, d[I(x, y + 1)] + 1); }
    return (x: number, y: number) => { const u = Math.max(-pad, Math.min(X + pad - 2, x - 0.5)), v = Math.max(-pad, Math.min(Y + pad - 2, y - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; return (d[I(i, j)] * (1 - a) + d[I(i + 1, j)] * a) * (1 - b) + (d[I(i, j + 1)] * (1 - a) + d[I(i + 1, j + 1)] * a) * b; }; };
  const box = [-pad, -pad, X + pad, Y + pad] as const, isE = (c: Cell) => c === '#', isS = (c: Cell) => c === 's', isI = (c: Cell) => c === '%';
  const strew = (st: number, seed: number, f: (x: number, y: number, r: () => number) => void) => { const r = rng(seed); let k = 0; for (let y = -3; y < Y + 5; y += st, k++) for (let x = -pad + (k % 2) * st * 1.4; x < X + pad; x += st * 2.8) f(x + (r() - 0.5) * st * 0.9, y + (r() - 0.5) * st * 0.5, r); };

  /* earth */
  const eLoops = trace((x, y) => isE(raw(x, y)), ...box).map((l) => soften(l, 0.3, 0.11, 3, () => 0)), dE = depth(isE);
  pen.shape(eLoops, { edge: C.earthEdge, edgeWidth: 0.055, edgeLight: 0.8 }, (_o, put) => strew(0.13, 5, (x, y, r) => {
    const d = dE(x, y); if (d <= 0.05) return; const bed = 0.3 * noise(x * 0.4, y * 0.5) + 0.12 * Math.sin(x * 0.55), band = Math.max(0, Math.sin((y + bed) * 2.6)) ** 3, v = Math.exp(-d * 0.75) * 0.62 + band * 0.42 * Math.exp(-d * 0.22) * (0.6 + 0.6 * noise(x * 0.5, y)); if (v < 0.12 + 0.1 * r()) return;
    put(x, y, 0.35 * noise(x * 0.4, y * 0.5) + (r() - 0.5) * 0.25, 0.13 * (1.4 + r() * 1.6), 0.13 * (0.5 + 0.5 * r()), band > 0.4 ? C.stone : C.earth, 0.22 + v * 0.7);
  }));
  // stones caught in it
  { const r = rng(91); for (let y = 0; y < Y + 3; y++) for (let x = -8; x < X + 8; x++) if (r() < 0.055 && dE(x + 0.5, y + 0.5) > 1.3) { const a = 0.14 + r() * 0.26, X1 = x + 0.5, Y1 = y + 0.5, t = r() * 0.6; pen.shape(Array.from({ length: 9 }, (_, i): Pt => { const g = (i / 9) * 6.28 + t, q = a * (0.8 + r() * 0.35); return [X1 + Math.cos(g) * q * 1.25, Y1 + Math.sin(g) * q]; }), { fill: C.stone, much: 0.8, step: 0.08, dir: () => 0.5, light: (u, v) => 0.45 + (u - X1) / a * 0.3 - (v - Y1) / a * 0.4, edge: C.stoneEdge, edgeWidth: 0.03, edgeLight: 0.6 }); } }
  // where one walks: a pale line of frost, a few dry blades
  { const r = rng(37); for (let y = 0; y < Y; y++) for (let x = -8; x < X + 8; x++) if (isE(raw(x, y)) && raw(x, y - 1) === '.') { pen.line([[x, y + 0.02 * noise(x * 3, 1)], [x + 0.5, y + 0.03 * noise(x * 3 + 1.5, 1)], [x + 1, y + 0.02 * noise(x * 3 + 3, 1)]], 0.075, C.stoneEdge, 0.85, x); if (r() < 0.4) { const g = x + r(); for (let k = 0; k < 3 + r() * 3; k++) { const a = -1.57 + (r() - 0.5) * 1.1, l = 0.16 + r() * 0.24; pen.stroke(g + k * 0.07 + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, a, l * 0.5, 0.03, r() < 0.3 ? C.gold : C.stoneEdge, 0.8); } } } pen.lift(); }

  /* ice */
  const iLoops = trace((x, y) => isI(raw(x, y)), ...box).map((l) => soften(l, 0.12, 0.03, 5, () => 0));
  if (iLoops.length) { const dI = depth(isI); pen.shape(iLoops, { fill: C.ice, rub: 0.12, edge: C.iceEdge, edgeWidth: 0.065 }, (_o, put) => strew(0.13, 9, (x, y, r) => { if (dI(x, y) <= 0) return; const v = Math.max(0, Math.sin((x * 0.9 + y) * 2.1 + noise(x, y))) ** 4 + 0.10; if (v < 0.13) return; put(x, y, -0.84, 0.26, 0.09, C.ice, 0.25 + v * 0.6); })); }

  /* snow: a thick white body, blue where it is deep, with a soft back */
  const back = (x: number, y: number, _nx: number, ny: number) => (ny < -0.5 ? 0.07 + 0.07 * noise(x * 0.9, y) : ny > 0.5 ? 0.05 + 0.10 * noise(x * 1.9, y + 3) : 0.05), sLoops = trace((x, y) => isS(raw(x, y)), ...box).map((l) => {
    // a heap that hangs alone has no corners left
    const free = l.length < 60 && !l.some(([x, y]) => [[0, 0], [-1, 0], [0, -1], [-1, -1]].some(([a, b]) => { const c = raw(x + a, y + b); return isE(c) || isI(c); })); let o = soften(l, free ? 0.5 : 0.42, 0.07, 11, back); if (free) for (let k = 0; k < 3; k++) { const n = o.length; o = o.map((_, i): Pt => { let x = 0, y = 0; for (let j = -2; j <= 2; j++) { const q = o[(i + j + n) % n]; x += q[0]; y += q[1]; } return [x / 5, y / 5]; }); } return o; });
  if (sLoops.length) {
    const dS = depth(isS), up = (x: number, y: number) => { let k = 0; const c = Math.floor(x); for (let j = Math.floor(y); j >= 0 && isS(raw(c, j)); j--) k = y - j; return k; };
    pen.shape(sLoops, { fill: C.snowBlue, rub: 0.34, edge: C.white, edgeWidth: 0.085, edgeLight: 1, halo: 0.05 }, (_o, put) => strew(0.115, 7, (x, y, r) => {
      const d = dS(x, y), u = up(x, y), top = Math.exp(-u * 0.75), v = 0.42 + 0.75 * top + 0.22 * noise(x * 0.7, y * 1.3), a = 0.22 * noise(x * 0.45, y * 0.45) + (r() - 0.5) * 0.2; if (d < -0.5) return; const q = r();
      put(x, y, a, 0.115 * (1.6 + r() * 1.7), 0.115 * (0.6 + 0.5 * r()), top > 0.45 + 0.35 * q ? C.white : u > 2.6 + 2 * q ? C.snowDeep : C.snowBlue, Math.min(0.95, 0.3 + v * 0.6));
    }));
    // drops of light in the mass
    strew(0.75, 13, (x, y, r) => { if (dS(x, y) > 0.7 && r() < 0.5) pen.stroke(x, y, r() * 3, 0.02, 0.06, C.white, 0.95); }); pen.lift();
  }

  /* planks */
  for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (raw(x, y) === '=' && raw(x - 1, y) !== '=') { let e = x; while (raw(e, y) === '=') e++; pen.shape([[x + 0.02, y], [e - 0.03, y + 0.02], [e, y + 0.27], [x, y + 0.3]], { fill: C.wood, much: 1.0, step: 0.08, light: () => 0.7, edge: C.woodEdge, edgeWidth: 0.05, halo: 0.05 }); for (const p of [x + 0.35, e - 0.35]) pen.line([[p, y + 0.28], [p + 0.02, y + 0.62]], 0.06, C.wood, 0.8, p); pen.lift(); }

  /* brambles: hot, hooked, never white */
  { const r = rng(53); for (let y = 0; y < Y; y++) for (let x = 0; x < X; x++) if (raw(x, y) === '^') {
    const foot = [[0, 1], [0, -1], [-1, 0], [1, 0]].find(([a, b]) => { const c = raw(x + a, y + b); return isE(c) || isS(c) || isI(c) || c === '='; }) ?? [0, 1], cx = x + 0.5, cy = y + 0.5, a0 = Math.atan2(-foot[1], -foot[0]), bx = cx + foot[0] * 0.55, by = cy + foot[1] * 0.55, tx = -foot[1], ty = foot[0];
    for (let k = 0; k < 3; k++) { const o = (k - 1) * 0.32 + (r() - 0.5) * 0.1, a = a0 + (r() - 0.5) * 0.9, l = 0.62 + r() * 0.36, sx = bx + tx * o, sy = by + ty * o, bend = (r() - 0.5) * 0.7, p: Pt[] = [[sx, sy], [sx + Math.cos(a) * l * 0.5, sy + Math.sin(a) * l * 0.5], [sx + Math.cos(a + bend) * l, sy + Math.sin(a + bend) * l]];
      pen.line(p, 0.085, C.thorn, 0.95, x * 3 + k); for (let q = 1; q < 5; q++) { const t = q / 5, i = t < 0.5 ? 0 : 1, f = (t - i * 0.5) * 2, px = p[i][0] + (p[i + 1][0] - p[i][0]) * f, py = p[i][1] + (p[i + 1][1] - p[i][1]) * f, g = a + (q % 2 ? 1 : -1) * 1.05; pen.line([[px, py], [px + Math.cos(g) * 0.17, py + Math.sin(g) * 0.17]], 0.045, C.thornEdge, 0.95, q); } } } pen.lift(); }
}
