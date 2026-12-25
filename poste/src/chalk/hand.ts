// What a hand does before the chalk touches the paper: curves, limbs, ovals, and chance that can be repeated.
export type Pt = readonly [number, number];
export function rng(seed: number): () => number { let s = Math.imul((seed | 0) + 0x51ed, 0x9e3779b1) >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hash = (i: number, j: number): number => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return (((h ^ (h >>> 16)) >>> 0) / 4294967296) * 2 - 1; };
/** Soft chance, -1 to 1. */
export const noise = (x: number, y = 0): number => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
export function curve(p: readonly Pt[], closed = true, k = 8): Pt[] {
  const n = p.length, o: Pt[] = [], g = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < k; j++) { const t = j / k, f = (q: 0 | 1) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q]))); o.push([f(0), f(1)]); } }
  if (!closed) o.push(p[n - 1]); return o;
}
/** A line with a thickness, round at both ends. */
export function limb(p: readonly Pt[], w: (t: number) => number, k = 8): Pt[] {
  const c = curve(p, false, k), l: Pt[] = [], r: Pt[] = [], n = c.length;
  for (let i = 0; i < n; i++) { const q = c[i], a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, s = w(i / (n - 1)); l.push([q[0] + nx * s, q[1] + ny * s]); r.push([q[0] - nx * s, q[1] - ny * s]); }
  const cap = (at: Pt, from: Pt, s: number): Pt[] => { const v = Math.atan2(at[1] - from[1], at[0] - from[0]); return [1.15, 0.7, 0.25, -0.25, -0.7, -1.15].map((t) => [at[0] + Math.cos(v + t) * s, at[1] + Math.sin(v + t) * s]); };
  return [...l, ...cap(c[n - 1], c[n - 2], w(1)), ...r.reverse(), ...cap(c[0], c[1], w(0))];
}
export const oval = (x: number, y: number, a: number, b = a, t = 0, n = 22): Pt[] => Array.from({ length: n }, (_, i) => { const g = (i / n) * 6.28318, u = Math.cos(g) * a, v = Math.sin(g) * b; return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; });
export const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
