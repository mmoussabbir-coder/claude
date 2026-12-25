// The sky is alive: thousands of strokes turning slowly round the low sun. And behind the play, the valley.
import { noise, rng } from './hand.ts';
import { ink, Pen } from './pen.ts';
import { C, cloud, fir, hill, house, lantern, peak } from './things.ts';
import type { Chalk, Sheet } from './index.ts';

const N = 3400, near = ink('#ff9a62'), warm = ink('#c98a8f'), cold = ink('#4f86ad'), deep = ink('#28507e');
export interface Sun { x: number; y: number; r: number }
export function drawSky(pen: Pen, t: number, sun: Sun, half: number): void {
  pen.clear();
  for (let i = 0; i < N; i++) {
    const u = i / N, R = sun.r * 1.2 + 24 * Math.sqrt(u), a = i * 2.39996 + (t * 0.16) / (0.6 + R * 0.22), wob = 0.25 * noise(i * 0.31, t * 0.15), x = sun.x + Math.cos(a) * (R + wob) * 1.12, y = sun.y + Math.sin(a) * (R + wob) * 0.84; if (y > 7.8 || y < -7.9 || x < -half - 0.6 || x > half + 0.6) continue;
    const l = Math.exp(-(R - sun.r) / 4.2), low = Math.max(0, (y + 1) / 9) * 0.16, q = 0.3 + 0.35 * Math.abs(noise(i, 3)), d = Math.atan2(Math.cos(a) * 0.84, -Math.sin(a) * 1.12) + 0.1 * noise(x, y);
    pen.stroke(x, y, d, q * 1.05, 0.075, l > 0.55 ? near : l > 0.3 ? warm : l > 0.13 ? cold : deep, 0.36 + 0.45 * l + 0.22 * noise(x * 0.35, y * 0.5 + t * 0.05) + low, i);
  }
  const p = Array.from({ length: 48 }, (_, i): [number, number] => { const g = (i / 48) * 6.28318; return [sun.x + Math.cos(g) * sun.r, sun.y + Math.sin(g) * sun.r]; });
  pen.shape(p, { fill: C.sun, much: 1.7, rub: 0.72, step: 0.15, edge: C.sunEdge, edgeWidth: 0.07, light: () => 0.7, dir: () => 0.08, seed: Math.floor(t * 5) % 3 });
}
/** The far drawings, from the horizon to the trees just behind him. `long`: how far the room goes. */
export function drawFar(chalk: Chalk, seed: number, long: number, deepY: number): Sheet[] {
  const w = chalk.wide, out: Sheet[] = [], r = rng(seed * 97 + 3), X = (n: number): [number, number] => [-w / 2 - 1, long * n + w / 2 + 2];
  const layer = (n: number, dim: number, f: (pen: Pen, a: number, b: number, mid: number) => void) => { const pen = new Pen(), [a, b] = X(n), mid = deepY * n; f(pen, a, b, mid); out.push(chalk.sheet(pen, [a - 1, mid - 11, b + 1, mid + 12], n, dim)); };
  layer(0.06, 0.82, (p, a, b, m) => { for (let x = a + 2, i = 0; x < b; x += 6 + r() * 5, i++) cloud(p, x, m - 5.2 + r() * 2.4, 3 + r() * 4, seed * 7 + i, 0.8); for (let x = a - 1, i = 0; x < b + 4; x += 4.5 + r() * 2.5, i++) { const big = i % 3 === 1; peak(p, x, m + (big ? -3.4 : -1.0) + r() * 0.9, big ? 6 : 4, big ? 6.4 : 4.4, m + 4.4, seed * 13 + i, big ? 0.48 : 0.34, big ? 0.9 : 0.7); } });
  layer(0.16, 0.66, (p, a, b, m) => { const f = (x: number) => m + 2.6 + 0.8 * Math.sin(x * 0.28 + seed) + 0.15 * noise(x * 0.8, seed); hill(p, a - 1, b + 1, f, m + 13, seed, 0.75, 0.15);
    for (let x = a, i = 0; x < b; x += 0.8 + r() * 1.3, i++) { const y = f(x) + 0.35 + r() * 0.9, k = noise(x * 0.17, seed * 3); if (k > 0.05) { if (r() < 0.55) house(p, x, y, 0.42 + r() * 0.25, { far: 0.5, seed: i, smoke: r() < 0.35, tint: r() < 0.5 ? C.brown : C.wall }); else fir(p, x, y, 1.1 + r() * 0.8, i + seed, 0.6, r() < 0.15); } else if (r() < 0.7) fir(p, x, y, 1.2 + r() * 1.3, i + seed, 0.6, r() < 0.08); } });
  layer(0.38, 0.5, (p, a, b, m) => { const f = (x: number) => m + 4.4 + 0.7 * Math.sin(x * 0.21 + seed * 2) + 0.2 * noise(x * 0.6, seed + 4); hill(p, a - 1, b + 1, f, m + 13, seed + 5, 0.55, 0.17);
    for (let x = a, i = 0; x < b; x += 1.4 + r() * 3.2, i++) fir(p, x, f(x) + 0.3 + r() * 0.8, 2.4 + r() * 2.8, i * 3 + seed, 0.35, r() < 0.1); for (let x = a + 6; x < b; x += 13 + r() * 9) { house(p, x, f(x) + 0.7, 1.05, { far: 0.3, seed: Math.floor(x), smoke: true, tint: C.brown, tintEdge: C.brownEdge }); lantern(p, x + 1.9, f(x + 1.9) + 0.6, 1.5); } });
  return out;
}
