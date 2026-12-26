// The forest: trees that were old before the village, and the little that people have left between their roots.
import { curve, limb, noise, oval, rect, rng, type Pt } from '../hand.ts';
import { ink, PAPER, type Colour, type Pen } from '../pen.ts';
import { C } from '../things.ts';
import type { Decor } from './index.ts';

export const BARK = ink('#6a5548'), BARKE = ink('#a88d74'), DEEP = ink('#4a3d3a'), FOX = ink('#5fc79a'), FOXE = ink('#c4ffdc'), STEM = ink('#d8e6cf'), OLD = ink('#55494a'), SOOT = ink('#4d4a52'), SOOTE = ink('#8d8790');
type Edge = readonly Pt[];
/** Bark between two edges, from the top down. The strokes follow the wood; the light comes from the left. */
export function bark(pen: Pen, l: Edge, r: Edge, o: { seed?: number; much?: number; step?: number; cracks?: number; edge?: Colour; edgeLight?: number; halo?: number; fill?: Colour } = {}): void {
  const L = curve(l, false, 6), R = curve(r, false, 6), s = o.seed ?? 1, much = o.much ?? 0.75, at = (e: Edge, y: number) => { let b = 1; while (b < e.length - 1 && e[b][1] < y) b++; const p = e[b - 1], q = e[b], k = Math.max(0, Math.min(1, (y - p[1]) / (q[1] - p[1] || 1))); return p[0] + (q[0] - p[0]) * k; };
  pen.shape([...L, ...[...R].reverse()], { fill: o.fill ?? BARK, much, step: o.step ?? 0.15, rub: 0.10, edge: o.edge ?? BARKE, edgeWidth: 0.055, edgeLight: o.edgeLight ?? 0.75, seed: s, halo: o.halo ?? 0.04,
    dir: (x, y) => { const a = at(L, y), b = at(R, y), k = (x - a) / (b - a || 1), sl = (at(L, y + 0.6) - a) * (1 - k) + (at(R, y + 0.6) - b) * k; return 1.571 - Math.atan2(sl, 0.6) + 0.35 * noise(x * 0.8 + s, y * 0.5); },
    light: (x, y) => { const a = at(L, y), b = at(R, y), k = (x - a) / (b - a || 1), n = noise(k * (b - a) * 1.6 + s * 3, y * 0.16), ridge = Math.abs(Math.sin((k * (b - a) * 2.1 + n * 1.5) * 3.14)); return 0.18 + 0.62 * ridge * ridge * (1.05 - 0.75 * k) + 0.10 * noise(x * 3, y * 3); } });
  const g = rng(s * 37 + 5), y0 = l[0][1], y1 = l[l.length - 1][1]; for (let i = 0; i < (o.cracks ?? Math.round((y1 - y0) * 0.9)); i++) { const k = 0.08 + 0.84 * g(), y = y0 + (y1 - y0) * g() * 0.92, h = 0.5 + 1.4 * g(), p: Pt[] = [0, 0.33, 0.66, 1].map((q) => { const Y = Math.min(y1 - 0.05, y + h * q), a = at(L, Y), b = at(R, Y); return [a + (b - a) * k + 0.09 * noise(i * 5 + q * 4, s), Y]; }); pen.line(curve(p, false, 3), 0.07, i % 3 ? PAPER : BARKE, i % 3 ? 0.9 : 0.35 * much / 0.75, i + s); } pen.lift();
}
/** Those that shine by themselves on dead wood. x, y is where the stem holds. */
export function mushroom(pen: Pen, x: number, y: number, h: number, lean = 0, lit = 1, seed = 1): void {
  const t: Pt = [x + lean * h * 0.5, y - h]; pen.shape(limb([[x, y], [x + lean * h * 0.1, y - h * 0.55], t], (k) => h * (0.10 - 0.035 * k), 3), { fill: STEM, edge: STEM, much: 1, rub: 0.4 * lit, step: 0.05, edgeWidth: 0.02, edgeLight: lit, seed });
  const w = h * 0.52, d = lean * 0.35, P = (u: number, v: number): Pt => [t[0] + u * Math.cos(d) - v * Math.sin(d), t[1] + u * Math.sin(d) + v * Math.cos(d)]; pen.shape(curve([P(-w, 0.05 * h), P(-w * 0.72, -0.27 * h), P(0, -0.44 * h), P(w * 0.72, -0.27 * h), P(w, 0.05 * h), P(w * 0.4, 0.10 * h), P(-w * 0.4, 0.10 * h)], true, 4), { fill: FOX, edge: FOXE, much: 1.3 * lit, rub: 0.45 * lit, step: 0.055, edgeWidth: 0.03, edgeLight: lit, seed, halo: 0.03, light: (_x, yy) => 0.9 - (yy - t[1]) / h * -0.6 });
  for (const u of [-0.5, 0.1, 0.55]) pen.stroke(...P(u * w, -0.2 * h - 0.05 * h * (1 - Math.abs(u))), 0.2, 0.01, 0.045 * h + 0.015, FOXE, 0.9 * lit); pen.lift();
}
const snowOn = (pen: Pen, p: readonly Pt[], w: (k: number) => number, s = 1) => { const q = curve(p, false, 5), n = q.length, top = q.map(([x, y], i): Pt => [x, y - w(i / (n - 1)) * (1 + 0.35 * noise(i * 0.8, s))]), low = q.map(([x, y], i): Pt => [x, y + 0.05 + 0.05 * noise(i * 1.3, s + 4)]); pen.shape([...top, ...low.reverse()], { fill: C.snow, edge: C.white, much: 1.05, rub: 0.12, step: 0.11, edgeWidth: 0.045, seed: s, light: () => 0.75 }); };
/** A bough of the great tree, bark below and snow above; its upper side is where the points say. */
function bough(pen: Pen, p: readonly Pt[], a: number, b: number, s: number): void {
  pen.shape(limb(p.map(([x, y], i): Pt => [x, y + a + (b - a) * (i / (p.length - 1))]), (k) => a + (b - a) * k, 6), { fill: BARK, edge: BARKE, much: 0.8, rub: 0.1, step: 0.13, edgeWidth: 0.05, edgeLight: 0.8, seed: s, halo: 0.05, dir: (x) => { let i = 1; const up = p[p.length - 1][0] > p[0][0]; while (i < p.length - 1 && (up ? p[i][0] < x : p[i][0] > x)) i++; return Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]); }, light: (x, y) => 0.45 + 0.4 * Math.sin(y * 9 + noise(x * 0.7, s) * 5) });
}
/** Two small lamps in a hole. */
const hollow = (pen: Pen, x: number, y: number, a: number, b: number, s: number, lit = 0.8) => { pen.shape(curve(oval(x, y, a, b, 0, 11).map(([u, v], i): Pt => [u + a * 0.14 * noise(i * 2.1, s), v + b * 0.12 * noise(i * 2.7, s + 6)]), true, 4), { fill: PAPER, rub: 1, much: 0, edge: BARKE, edgeWidth: 0.075, edgeLight: lit, halo: 0.06 }); const o = curve(oval(x, y, a * 1.32, b * 1.2, 0.05, 11).map(([u, v], i): Pt => [u + a * 0.2 * noise(i * 2.1, s + 2), v + b * 0.15 * noise(i * 2.7, s + 9)]), true, 4); pen.line(o, 0.06, BARKE, 0.5 * lit, s, true); pen.lift(); };

/** The kind that grows on old trunks like a shelf, one ring a year; its upper side is flat, at y. */
function bracket(pen: Pen, x: number, y: number, a: number, d: number, s: number): void {
  pen.shape(curve([[x - a, y + 0.02], [x - a * 0.5, y - 0.05], [x + a * 0.5, y - 0.05], [x + a, y + 0.03], [x + a * 0.8, y + d * 0.55], [x + a * 0.3, y + d], [x - a * 0.35, y + d * 0.96], [x - a * 0.82, y + d * 0.5]], true, 5), { fill: BARK, edge: BARKE, much: 0.6, rub: 0.06, step: 0.1, edgeWidth: 0.04, edgeLight: 0.5, halo: 0.06, seed: s, dir: (X) => -0.5 * ((X - x) / a), light: (X, Y) => 0.35 + 0.5 * Math.abs(Math.sin(((Y - y) / d + 0.35 * ((X - x) / a) ** 2) * 7)) }); pen.line(curve([[x - a * 0.9, y + 0.12], [x - a * 0.4, y + 0.2 + d * 0.18], [x + a * 0.4, y + 0.2 + d * 0.18], [x + a * 0.9, y + 0.12]], false, 5), 0.04, BARKE, 0.45, s); pen.lift();
}
/** Her tree. x is its middle, y the snow; the two great boughs are her perches. */
export function greatTree(pen: Pen, x: number, y: number): void {
  const X = (u: number) => x + u, Y = (v: number) => y + v;
  bough(pen, [[X(-3.6), Y(-3.7)], [X(-5.6), Y(-4.05)], [X(-7.6), Y(-4.55)], [X(-9.6), Y(-4.35)], [X(-12.6), Y(-5.3)], [X(-15.5), Y(-5.0)]], 0.42, 0.09, 3); bough(pen, [[X(3.6), Y(-3.6)], [X(5.4), Y(-4.0)], [X(7.4), Y(-4.5)], [X(9.5), Y(-4.42)], [X(12.4), Y(-5.4)], [X(15.5), Y(-5.3)]], 0.42, 0.09, 5);
  for (const [a, b, c, d, w] of [[-9.0, -4.35, -10.6, -7.0, 0.16], [-6.4, -4.25, -5.4, -6.9, 0.14], [9.2, -4.4, 10.9, -7.2, 0.16], [6.2, -4.25, 5.6, -6.8, 0.14], [-11.6, -5.0, -13.2, -3.2, 0.10], [11.4, -5.1, 12.8, -3.4, 0.10]]) bough(pen, [[X(a), Y(b)], [X((a + c) / 2 + 0.3), Y((b + d) / 2)], [X(c), Y(d)]], w, 0.04, Math.round(a * 3));
  bark(pen, [[X(-6.4), Y(-13)], [X(-4.7), Y(-9.4)], [X(-4.35), Y(-6)], [X(-4.5), Y(-3)], [X(-4.95), Y(-1.1)], [X(-6.3), Y(0.5)]], [[X(6.2), Y(-13)], [X(4.6), Y(-9.4)], [X(4.3), Y(-6)], [X(4.5), Y(-3)], [X(5.0), Y(-1.1)], [X(6.3), Y(0.5)]], { seed: 4, much: 0.5, cracks: 26, step: 0.17, fill: OLD, edgeLight: 0.6 });
  for (const [u, v, w] of [[-3.3, -1.6, 0.5], [3.4, -2.1, 0.45], [-2.0, -6.6, 0.0]]) if (w) { const o = oval(X(u), Y(v), w, w * 0.62, 0.2, 14); for (const k of [1, 0.66, 0.34]) pen.line(o.map(([a, b]): Pt => [X(u) + (a - X(u)) * k, Y(v) + (b - Y(v)) * k]), 0.05, BARKE, 0.5, k * 9, true); } pen.lift();
  // the shelves the loads lie on, and her front door between them
  bracket(pen, X(-2.5), Y(-4.96), 1.7, 0.5, 2); bracket(pen, X(2.5), Y(-4.96), 1.7, 0.5, 5); bracket(pen, X(3.6), Y(-7.9), 0.7, 0.3, 7); bracket(pen, X(3.15), Y(-7.35), 0.5, 0.24, 8);
  hollow(pen, X(0), Y(-6.4), 0.98, 1.5, 7); hollow(pen, X(-3.2), Y(-8.0), 0.32, 0.4, 3, 0.6);
  snowOn(pen, [[X(-5.6), Y(-4.02)], [X(-6.6), Y(-4.3)]], () => 0.12, 3); snowOn(pen, [[X(-9.7), Y(-4.38)], [X(-11.2), Y(-4.85)], [X(-12.6), Y(-5.26)], [X(-15), Y(-5.04)]], (k) => 0.2 * Math.sin(0.3 + k * 2.5), 5); snowOn(pen, [[X(9.6), Y(-4.44)], [X(11), Y(-4.9)], [X(12.5), Y(-5.38)], [X(15), Y(-5.33)]], (k) => 0.2 * Math.sin(0.3 + k * 2.5), 8);
}
export const decor: Decor = (pen, kind, x, y, n, glows) => {
  if (kind === '1') greatTree(pen, x, y);
  void rect; void SOOT; void SOOTE; void FOX; void glows; void n; void DEEP;
};
