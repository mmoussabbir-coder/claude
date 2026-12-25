// The sky is alive, and it is never twice the same: a low sun, a full moon, curtains of green light, the morning. And behind the play, the valley.
import { limb, noise, rect, rng, type Pt } from './hand.ts';
import { ink, Pen, type Colour } from './pen.ts';
import { C, cloud, fir, hill, house, lantern, peak } from './things.ts';
import type { Chalk, Sheet } from './index.ts';
import { along } from '../rooms/index.ts';
import { dayFar, daySky, type Far } from './day.ts';
export { wash, type Far } from './day.ts';

export interface Sun { x: number; y: number; r: number }
export interface Theme { sun: Sun; fill: Colour; edge: Colour; /** Strokes, from the light outward. */ near: Colour; warm: Colour; cold: Colour; deep: Colour; kind: 'whirl' | 'curtain' | 'dawn' | 'thaw' | 'noon' | 'storm' | 'dusk'; glow: Colour; power: number; snowfall: number; land: 'village' | 'road' | 'forest' | 'line' | 'meadow' | 'lake' | 'ridge' | 'mill'; /** How far the chapter has gone, 0 to 1. */ hour?: number }
const N = 3400;
export const THEMES: Theme[] = [
  { sun: { x: 7.2, y: -3.1, r: 1.35 }, fill: C.sun, edge: C.sunEdge, near: ink('#ff9a62'), warm: ink('#c98a8f'), cold: ink('#4f86ad'), deep: ink('#28507e'), kind: 'whirl', glow: [1, 0.42, 0.18], power: 0.26, snowfall: 1, land: 'village' },
  { sun: { x: -6.4, y: -4.0, r: 1.15 }, fill: ink('#f6e6b4'), edge: ink('#fffbe6'), near: ink('#ffe9a0'), warm: ink('#9cc4b8'), cold: ink('#3f8fae'), deep: ink('#1f5a80'), kind: 'whirl', glow: [0.85, 0.85, 0.55], power: 0.20, snowfall: 1.35, land: 'road' },
  { sun: { x: 3, y: -9, r: 0 }, fill: C.green, edge: C.greenEdge, near: ink('#8dffc8'), warm: ink('#3fd0a4'), cold: ink('#25808f'), deep: ink('#1b4a66'), kind: 'curtain', glow: [0.12, 0.6, 0.45], power: 0.10, snowfall: 0.7, land: 'forest' },
  { sun: { x: 8.0, y: 1.6, r: 1.7 }, fill: ink('#ffc25a'), edge: ink('#fff1c4'), near: ink('#ffcf7a'), warm: ink('#ff9f7a'), cold: ink('#7fb8cc'), deep: ink('#3a6f98'), kind: 'dawn', glow: [1, 0.62, 0.28], power: 0.34, snowfall: 0.45, land: 'line' },
  // the way back: morning on the thaw, noon on the lake, the storm, the evening (src/chalk/day.ts)
  { sun: { x: -6.6, y: -2.9, r: 1.1 }, fill: ink('#ffe27e'), edge: ink('#fffbe0'), near: ink('#ffe9a0'), warm: ink('#a8dccc'), cold: ink('#6ab8cc'), deep: ink('#3b84a4'), kind: 'thaw', glow: [1, 0.9, 0.6], power: 0.30, snowfall: 0, land: 'meadow' },
  { sun: { x: 3.4, y: -5.0, r: 1.0 }, fill: ink('#fffbe4'), edge: ink('#ffffff'), near: ink('#fff0b0'), warm: ink('#9fe4ec'), cold: ink('#5fb4d4'), deep: ink('#2f7ca6'), kind: 'noon', glow: [0.95, 0.95, 0.8], power: 0.26, snowfall: 0, land: 'lake' },
  { sun: { x: -5.2, y: -3.6, r: 0.85 }, fill: ink('#a9b9c6'), edge: ink('#d6e2ec'), near: ink('#c4d2de'), warm: ink('#8fa3b6'), cold: ink('#5d7690'), deep: ink('#35506e'), kind: 'storm', glow: [0.6, 0.7, 0.8], power: 0.10, snowfall: 2.4, land: 'ridge' },
  { sun: { x: 5.4, y: 1.9, r: 1.9 }, fill: ink('#ff6a3c'), edge: ink('#ffd0a0'), near: ink('#ffb060'), warm: ink('#ff7a48'), cold: ink('#46749c'), deep: ink('#234668'), kind: 'dusk', glow: [1, 0.4, 0.18], power: 0.34, snowfall: 0.5, land: 'mill' },
];
/** Each room has its hour: the morning comes with every room of chapter 4, the evening with every room of chapter 8. `hour` is the room's own, when it has one. */
export function themeOf(id: string, hour?: number): Theme {
  const c = Number(id.split('-')[0]) || 1, T = THEMES[c - 1] ?? THEMES[0], h = hour ?? along(id), s = T.sun, r = 1 + 5 * h;
  if (c === 4) return { ...T, sun: { ...s, y: 2.6 - r * 0.85 }, power: 0.2 + r * 0.035 };
  if (c === 5) return { ...T, hour: h, sun: { ...s, x: s.x + 2.4 * h, y: s.y - 1.7 * h } }; if (c === 6) return { ...T, hour: h, sun: { ...s, x: s.x - 7 * h, y: s.y + 1.1 * h * h } }; if (c === 7) return { ...T, hour: h, power: 0.1 * (1 - h) };
  return c === 8 ? { ...T, hour: h, sun: { ...s, y: s.y + 4.2 * h }, power: 0.34 * (1 - h) ** 1.5, near: h > 0.5 ? ink('#ff8a4a') : T.near } : T;
}

export function drawSky(pen: Pen, t: number, T: Theme, half: number): void {
  pen.clear(); const sun = T.sun; if (T.kind === 'thaw' || T.kind === 'noon' || T.kind === 'storm' || T.kind === 'dusk') return daySky(pen, t, T, half);
  if (T.kind === 'curtain') {
    // green light hanging in folds; few stars behind
    for (let i = 0; i < 110; i++) pen.stroke((noise(i * 3.1, 1) * 1.6) * half, noise(i * 5.7, 2) * 8 - 1.5, i, 0.012, 0.05 + 0.04 * Math.abs(noise(i, t * 0.6)), C.white, 0.5 + 0.4 * noise(i, t * 0.8));
    for (let b = 0; b < 3; b++) for (let i = 0; i < 520; i++) { const u = (i / 520) * 2 - 1, x = u * (half + 1.5), fold = Math.sin(x * 0.42 + t * 0.11 * (b + 1) + b * 2.1) + 0.55 * Math.sin(x * 1.07 - t * 0.17 + b), y = -3.4 + b * 1.5 + fold * 1.25, l = 1.5 + 1.5 * Math.abs(noise(x * 0.8 + t * 0.12, b * 7)) + 0.5 * noise(i * 0.9, t * 0.4), g = 0.5 + 0.5 * Math.sin(x * 1.07 - t * 0.17 + b + 0.8), k = (0.34 + 0.5 * g) * (b === 1 ? 1 : 0.7);
      pen.stroke(x + 0.12 * noise(i, 4), y - l * 0.5, 1.5 + 0.12 * fold, l * 0.5, 0.055, g > 0.75 ? T.near : g > 0.4 ? T.warm : T.cold, k, i); if (i % 2) pen.stroke(x, y - l * 1.25, 1.52, l * 0.42, 0.05, T.deep, k * 0.75, i + 9); if (g > 0.45 && i % 2 === 0) pen.stroke(x, y + 0.03, 0.42 * Math.cos(x * 0.42), 0.09, 0.07, T.near, k + 0.2, i); }
    return;
  }
  if (T.kind === 'dawn') {
    // long bands lying on the horizon, warm below, cold above
    for (let i = 0; i < 2500; i++) { const r = noise(i * 1.37, 5), y = -7.6 + 13.5 * ((i * 0.61803) % 1), sp = 0.10 + 0.12 * ((i * 0.37) % 1), x = ((((i * 7.913 + t * sp) % (2 * half + 3)) + 2 * half + 3) % (2 * half + 3)) - half - 1.5, bow = 0.16 * Math.sin(x * 0.25 + y), d = Math.hypot((x - sun.x) * 0.55, (y - sun.y) * 1.25), l = Math.exp(-d / 3.4), low = (y + 7.6) / 13.5, band = 0.5 + 0.5 * Math.sin(y * 2.3 + 1.4 * noise(x * 0.14, y * 0.2 + 3)); if (band < 0.28 - l * 0.4) continue;
      pen.stroke(x, y + bow, 0.04 * Math.cos(x * 0.25 + y) + 0.05 * r, 0.32 + 0.5 * ((i * 0.77) % 1), 0.07 + 0.035 * l, l > 0.42 ? T.near : low + l * 0.6 > 0.58 ? T.warm : low > 0.28 ? T.cold : T.deep, 0.24 + 0.5 * l + 0.34 * band * (0.35 + low * 0.7), i); }
  } else for (let i = 0; i < N; i++) {
    const u = i / N, R = sun.r * 1.2 + 24 * Math.sqrt(u), a = i * 2.39996 + (t * 0.16) / (0.6 + R * 0.22), wob = 0.25 * noise(i * 0.31, t * 0.15), x = sun.x + Math.cos(a) * (R + wob) * 1.12, y = sun.y + Math.sin(a) * (R + wob) * 0.84; if (y > 7.8 || y < -7.9 || x < -half - 0.6 || x > half + 0.6) continue;
    const l = Math.exp(-(R - sun.r) / 4.2), low = Math.max(0, (y + 1) / 9) * 0.16, q = 0.3 + 0.35 * Math.abs(noise(i, 3)), d = Math.atan2(Math.cos(a) * 0.84, -Math.sin(a) * 1.12) + 0.1 * noise(x, y);
    pen.stroke(x, y, d, q * 1.05, 0.075, l > 0.55 ? T.near : l > 0.3 ? T.warm : l > 0.13 ? T.cold : T.deep, 0.36 + 0.45 * l + 0.22 * noise(x * 0.35, y * 0.5 + t * 0.05) + low, i);
  }
  const p = Array.from({ length: 48 }, (_, i): Pt => { const g = (i / 48) * 6.28318; return [sun.x + Math.cos(g) * sun.r, sun.y + Math.sin(g) * sun.r]; });
  pen.shape(p, { fill: T.fill, much: 1.7, rub: 0.72, step: 0.15, edge: T.edge, edgeWidth: 0.07, light: () => 0.7, dir: () => 0.08, seed: Math.floor(t * 5) % 3 });
  if (T.land === 'road') { const s = sun; for (const [u, v, r] of [[-0.35, -0.2, 0.22], [0.3, 0.25, 0.28], [0.15, -0.45, 0.13], [-0.3, 0.45, 0.15]]) pen.shape(Array.from({ length: 12 }, (_, i): Pt => [s.x + u + Math.cos(i * 0.5236) * r, s.y + v + Math.sin(i * 0.5236) * r * 0.9]), { fill: T.warm, much: 0.8, rub: 0.2, step: 0.08, edge: T.warm, edgeWidth: 0.02, edgeLight: 0.5 }); }
}
/** The line on its arches: the train runs on top, in the same distance as the play. */
export function viaduct(pen: Pen, x0: number, x1: number, deck: number, foot: number): void {
  const st: Colour = ink('#6d7488'), ed: Colour = ink('#a9b4ca'), W = 6.4;
  for (let x = Math.floor(x0 / W) * W; x < x1; x += W) { const r = W / 2 - 0.62, top = deck + 1.05, arch: Pt[] = Array.from({ length: 15 }, (_, i) => { const a = 3.14159 - (i / 14) * 3.14159; return [x + W / 2 + Math.cos(a) * r, top + r * 0.86 - Math.sin(a) * r * 0.86]; }); pen.shape([[x, deck], [x + W, deck], [x + W, foot], [x + W / 2 + r, foot], ...arch.reverse(), [x + W / 2 - r, foot], [x, foot]], { fill: st, much: 0.62, step: 0.17, seed: Math.floor(x), edge: ed, edgeWidth: 0.045, edgeLight: 0.6, light: (a, b) => 0.95 - (b - deck) * 0.07 + 0.25 * noise(a, b), dir: () => 0.04 }); pen.line(arch.map(([a, b]) => [a, b - 0.22] as Pt), 0.045, ed, 0.6, x); pen.lift(); }
  pen.shape(rect(x0, deck - 0.12, x1, deck + 0.2), { fill: C.snow, much: 0.95, step: 0.1, edge: C.white, edgeWidth: 0.05, edgeLight: 0.8 });
}
/** The far drawings, from the horizon to the trees just behind him. `long`: how far the room goes. */
export function drawFar(chalk: Chalk, seed: number, long: number, deepY: number, T: Theme = THEMES[0], lights: Far[] = []): Sheet[] {
  if (T.land === 'meadow' || T.land === 'lake' || T.land === 'ridge' || T.land === 'mill') return dayFar(chalk, seed, long, deepY, T, lights);
  const w = chalk.wide, out: Sheet[] = [], r = rng(seed * 97 + 3), X = (n: number): [number, number] => [-w / 2 - 1, long * n + w / 2 + 2], L = T.land;
  const topOf = (m: number) => Math.min(m - 11, 7.2 * 0.62 - 8); const layer = (n: number, dim: number, f: (pen: Pen, a: number, b: number, mid: number) => void) => { const pen = new Pen(), [a, b] = X(n), mid = deepY * n; f(pen, a, b, mid); out.push(chalk.sheet(pen, [a - 1, n > 0.5 ? topOf(mid) : mid - 11, b + 1, mid + 12], n, dim)); };
  layer(0.06, L === 'forest' ? 0.55 : L === 'line' ? 0.95 : 0.82, (p, a, b, m) => {
    if (L !== 'forest') for (let x = a + 2, i = 0; x < b; x += (L === 'road' ? 8.5 : 6) + r() * 5, i++) cloud(p, x, m - 5.2 + r() * 2.4, 3 + r() * 4, seed * 7 + i, L === 'line' ? 1 : 0.8);
    for (let x = a - 1, i = 0; x < b + 4; x += 4.5 + r() * 2.5, i++) { const big = L === 'line' ? i % 4 === 2 : i % 3 === 1, h = L === 'forest' ? 1.4 : L === 'line' ? 1.2 : 0; peak(p, x, m + (big ? -3.4 : -1.0) + h + r() * 0.9, big ? 6 : 4, big ? 6.4 : 4.4, m + 4.4, seed * 13 + i, big ? 0.48 : 0.34, big ? 0.9 : 0.7); } });
  layer(0.16, 0.66, (p, a, b, m) => { const f = (x: number) => m + 2.6 + 0.8 * Math.sin(x * 0.28 + seed) + 0.15 * noise(x * 0.8, seed); hill(p, a - 1, b + 1, f, m + 13, seed, 0.75, 0.15);
    if (L === 'road') { // the road climbs the hill, one lantern after another
      const z = (x: number): number => f(x) + 1.0 + 0.55 * Math.sin(x * 0.7); p.line(Array.from({ length: 90 }, (_, i): Pt => { const x = a + ((b - a) * i) / 89; return [x, z(x)]; }), 0.16, C.stoneEdge, 0.7, 3); p.lift(); for (let x = a + 1; x < b; x += 2.6) lantern(p, x, z(x), 0.75); }
    for (let x = a, i = 0; x < b; x += 0.8 + r() * 1.3, i++) { const y = f(x) + 0.35 + r() * 0.9, k = noise(x * 0.17, seed * 3); if (k > (L === 'village' ? 0.05 : L === 'line' ? 0.28 : 2)) { if (r() < 0.55) house(p, x, y, 0.42 + r() * 0.25, { far: 0.5, seed: i, smoke: r() < 0.35, tint: r() < 0.5 ? C.brown : C.wall }); else fir(p, x, y, 1.1 + r() * 0.8, i + seed, 0.6, r() < 0.15); } else if (r() < (L === 'road' ? 0.35 : L === 'forest' ? 1 : 0.7)) fir(p, x, y + (L === 'road' ? 1 : 0), (L === 'forest' ? 1.9 : 1.2) + r() * 1.3, i + seed, 0.6, r() < 0.08); } });
  layer(0.38, 0.5, (p, a, b, m) => { const f = (x: number) => m + 4.4 + 0.7 * Math.sin(x * 0.21 + seed * 2) + 0.2 * noise(x * 0.6, seed + 4); hill(p, a - 1, b + 1, f, m + 13, seed + 5, 0.55, 0.17); const big = L === 'forest' ? 2.6 : 0;
    for (let x = a, i = 0; x < b; x += (L === 'forest' ? 0.9 : L === 'line' ? 2.6 : 1.4) + r() * (L === 'forest' ? 1.5 : 3.2), i++) fir(p, x, f(x) + 0.3 + r() * 0.8, 2.4 + big + r() * 2.8, i * 3 + seed, 0.35, r() < 0.1); if (L === 'village' || L === 'road') for (let x = a + 6; x < b; x += (L === 'road' ? 21 : 13) + r() * 9) { house(p, x, f(x) + 0.7, 1.05, { far: 0.3, seed: Math.floor(x), smoke: true, tint: C.brown, tintEdge: C.brownEdge }); lantern(p, x + 1.9, f(x + 1.9) + 0.6, 1.5); } });
  if (L === 'forest') layer(0.62, 0.30, (p, a, b, m) => { for (let x = a, i = 0; x < b; x += 2.3 + r() * 3.4, i++) { const h = 9 + r() * 3; p.shape(limb([[x, m + 9], [x + 0.1, m + 1], [x + 0.05, topOf(m) - 1]], (t) => 0.42 - 0.2 * t, 5), { fill: C.brown, much: 0.7, step: 0.14, dir: () => 1.57, edge: C.brownEdge, edgeWidth: 0.05, edgeLight: 0.7 }); const s = i % 2 ? 1 : -1; for (let k = 0; k < 3; k++) { const y = m + 2.2 - k * 2.7 - r() * 1.4, l = 0.55 + r() * 0.5; p.shape(limb([[x + s * 0.2, y], [x + s * l, y - l * 0.75]], (t) => 0.13 - 0.06 * t, 4), { fill: C.brown, much: 0.8, step: 0.1, edge: C.brownEdge, edgeWidth: 0.04, edgeLight: 0.7 }); p.shape(limb([[x + s * 0.3, y - 0.18], [x + s * l, y - l * 0.75 - 0.12]], () => 0.07, 3), { fill: C.snow, much: 1.1, step: 0.07, edge: C.white, edgeWidth: 0.025 }); } for (let q = topOf(m); q < m + 4; q += 0.55) p.line([[x - 0.22 + 0.2 * r(), q], [x - 0.2 + 0.2 * r(), q + 0.3 + 0.3 * r()]], 0.04, C.brownEdge, 0.55, q); p.lift(); void h; } });
  return out;
}
