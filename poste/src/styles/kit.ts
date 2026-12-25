import { noise, rng } from '../render/mesh';
import type { Pt, Shape } from './scene';
export type Ctx = CanvasRenderingContext2D;
export const sheet = (w: number, h: number): Ctx => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c.getContext('2d', { willReadFrequently: true })!; };
export function trace(c: Ctx, p: readonly Pt[], close = true): void { c.beginPath(); p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); if (close) c.closePath(); }
export const box = (p: readonly Pt[]) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, y] of p) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [Math.max(-0.5, a), Math.max(-0.5, b), Math.min(32.5, c), Math.min(18.5, d)] as const; };
export function inside(p: readonly Pt[], x: number, y: number): boolean { let o = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const a = p[i], b = p[j]; if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) o = !o; } return o; }
/** Places strokes all over a shape, along its surface, in staggered rows. */
export function over(s: Shape, step: number, seed: number, f: (x: number, y: number, a: number, light: number, r: () => number) => void): void {
  const [x0, y0, x1, y1] = box(s.p), r = rng(seed); let k = 0;
  for (let y = y0 - step; y < y1 + step; y += step, k++) for (let x = x0 - step * 2 + (k % 2) * step * 1.4; x < x1 + step * 2; x += step * 2.8) { const X = x + (r() - 0.5) * step * 0.9, Y = y + (r() - 0.5) * step * 0.5; if (inside(s.p, X, Y)) f(X, Y, s.dir(X, Y), s.light(X, Y), r); }
}
/** One push of the gouge: it enters thin, opens, and stops short. */
export function gouge(c: Ctx, x: number, y: number, a: number, l: number, w: number, bend = 0): void {
  const u = Math.cos(a), v = Math.sin(a), P = (t: number, s: number): Pt => { const b = bend * Math.sin(t * 3.14) * l; return [x + u * (t - 0.5) * l - v * (s + b), y + v * (t - 0.5) * l + u * (s + b)]; };
  const e = P(0, 0), m = P(0.55, w), n = P(1, w * 0.45), o = P(1, -w * 0.45), q = P(0.55, -w); c.beginPath(); c.moveTo(e[0], e[1]); c.quadraticCurveTo(m[0], m[1], n[0], n[1]); c.lineTo(o[0], o[1]); c.quadraticCurveTo(q[0], q[1], e[0], e[1]); c.fill();
}
/** A line whose thickness lives. */
export function line(c: Ctx, p: readonly Pt[], w: number, live = 0.3, seed = 1): void { for (let i = 1; i < p.length; i++) { c.lineWidth = w * (1 + live * noise(i * 0.35, seed)); c.beginPath(); c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke(); } }
export const hex = (h: string): [number, number, number] => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
/** Fine seamless grain, 0 to 1. */
export function grain(w: number, h: number, f: number, seed: number): Float32Array { const o = new Float32Array(w * h), n = 256, g = new Float32Array(n * n), r = rng(seed); for (let i = 0; i < g.length; i++) g[i] = r(); for (let y = 0; y < h; y++) { const v = y * f, j = Math.floor(v), b = v - j, a = (j % n) * n, d = ((j + 1) % n) * n; for (let x = 0; x < w; x++) { const u = x * f, i = Math.floor(u), t = u - i, p = i % n, q = (i + 1) % n; o[y * w + x] = (g[a + p] * (1 - t) + g[a + q] * t) * (1 - b) + (g[d + p] * (1 - t) + g[d + q] * t) * b; } } return o; }
