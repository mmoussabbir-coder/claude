// The way back, by daylight. The paper stays black: day is said by how much chalk there is on it. Whole surfaces are rubbed with the side of the stick,
// once, on a sheet of their own (`wash`); a few hundred strokes live on top. Four skies, four hands: dabs in rows, rays of noon, slanting storm, a fan of embers.
import { curve, limb, noise, oval, rect, rng, type Pt } from './hand.ts';
import { ink, PAPER, Pen, type Colour } from './pen.ts';
import { C, fir, house } from './things.ts';
import type { Chalk, Sheet } from './index.ts';
import type { Theme } from './sky.ts';

/** A light in the distance: x, y, radius, colour, power, and how near its layer is. */
export type Far = [number, number, number, Colour, number, number];
export const HORIZON = 0.9; // where the lake begins, on the sheet that never moves

const mix = (a: Colour, b: Colour, k: number): Colour => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
/** Points laid evenly without any row to be seen: `u` and `v` go from 0 to 1. */
const strew = (n: number, f: (u: number, v: number, i: number) => void): void => { for (let i = 0; i < n; i++) f((0.5 + i * 0.7548776662) % 1, (0.5 + i * 0.569840291) % 1, i); };
const rubbed = (pen: Pen, p: Pt[], c: Colour, k: number): void => pen.shape(p, { fill: c, much: 0, rub: k });
/** A long band across the sky with two living edges. */
const band = (x0: number, x1: number, a: (x: number) => number, b: (x: number) => number, n = 40): Pt[] => { const o: Pt[] = []; for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; o.push([x, a(x)]); } for (let i = n; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / n; o.push([x, b(x)]); } return o; };

/* ---------- the skies: what is rubbed once, then what lives ---------- */
const K = { cloud: ink('#d6f1ee'), milk: ink('#d8f0f2'), pale: ink('#9ed2e0'), blue: ink('#5aa3c2'), deep: ink('#2f6f94'), straw: ink('#f4e2a4'), butter: ink('#fff2bd'), noon: ink('#c8eef6'), water: ink('#4d9fc0'), waterDeep: ink('#22587c'), pine: ink('#2f7f70'), pineEdge: ink('#6cc4ac'), slate: ink('#4a6076'), slateEdge: ink('#93a8ba'), night: ink('#1f4468'),
  moss: ink('#6d9a4c'), mossEdge: ink('#b4d67a'), fresh: ink('#8fc06a'), ochre: ink('#b98a3c'), ochreEdge: ink('#e6c070'), reed: ink('#c49a48'), reedEdge: ink('#f0d08a'), ember: ink('#ff7240'), red: ink('#e2452f'), rust: ink('#a8382c'), amber: ink('#ffae5a') };

export function wash(chalk: Chalk, T: Theme): Sheet | null {
  const half = chalk.wide / 2 + 1, pen = new Pen(), s = T.sun, X0 = -half - 1, X1 = half + 1, h = T.hour ?? 0;
  if (T.kind === 'thaw') {
    // pale morning: the side of the stick, drawn level across the whole sky, lighter and lighter down to the horizon; between two passes the paper stays
    strew(5600, (u, v, i) => { const x = X0 + (X1 - X0) * u, y = -7.9 + 11.6 * v, d = Math.hypot((x - s.x) * 0.6, y - s.y), l = Math.exp(-d / 1.9), low = Math.max(0, (y + 1.1) / 3), g = noise(x * 0.085 + 3, y * 0.5) + 0.42 * Math.sin(y * 1.75 + 0.35 * Math.sin(x * 0.19)) + (y > -1.1 ? 0.28 : 0); if (g < 0.02 - l * 0.5 || Math.hypot(x - s.x, y - s.y) < s.r + 0.75) return; const q = (i * 0.37) % 1, z = (i * 0.77) % 1, e = y + 0.9 * (z - 0.5);
      pen.stroke(x, y, 0.09 * Math.sin(x * 0.2 + y * 0.4), 0.4 + 0.7 * q, 0.075 + 0.05 * z, l > 0.42 ? K.butter : e < -5.4 ? K.deep : e < -3.3 ? K.blue : e < -0.9 ? K.pale : z < 0.3 ? K.milk : K.straw, 0.32 + 0.3 * l + 0.2 * Math.min(1, Math.max(0, g)) - 0.1 * Math.min(1, low), i); });
  } else if (T.kind === 'noon') {
    // noon: nothing moves. The flat of the stick, dome over dome, pale on the water and black at the top; the finger has softened where two of them meet
    const dome = (y: number, q: number) => (x: number) => y - 1.1 * Math.cos((x - s.x) * 0.075) + 0.12 * noise(x * 0.9, q), D = [[-6.3, K.deep, 0.42], [-4.7, K.blue, 0.48], [-2.7, K.pale, 0.50], [-0.7, K.noon, 0.50]] as const;
    for (const [y, c, k] of D) rubbed(pen, band(X0, X1, dome(y, y), () => HORIZON, 70), c, k);
    strew(3600, (u, v, i) => { const x = X0 + (X1 - X0) * u + 0.3 * noise(i * 1.3, 1), n = Math.floor(v * 4), q = (i * 0.37) % 1, z = (i * 0.917) % 1, y = dome(D[n][0], D[n][0])(x) + (z * z * (n === 3 ? 1.6 : 2.2) - 0.42) * 0.9; if (y > HORIZON) return; pen.stroke(x, y, 0.075 * Math.sin((x - s.x) * 0.075) + 0.05 * noise(i, 4), 0.22 + 0.4 * q, 0.07 + 0.04 * q, D[n][1], 0.62 - 0.3 * z, i); });
    pen.lift(); rubbed(pen, oval(s.x, s.y, s.r + 0.62, s.r + 0.62, 0, 40).map(([x, y], i): Pt => [x + 0.09 * noise(i * 0.9, 2), y + 0.09 * noise(i * 0.9, 7)]), ink('#ffdc82'), 0.72);
    tower(pen, s.x - 9.6, HORIZON - 1.6, 7.6, 4.6, 3); tower(pen, s.x + 6.6, HORIZON - 2.4, 6.0, 3.2, 8);
    lake(pen, X0, X1, T);
  } else if (T.kind === 'storm') {
    // no sky any more: slanting hatches, thick then thin, and a hollow of light where the sun is being eaten
    const A = 2.18, ux = Math.cos(A), uy = Math.sin(A), low = (x: number, y: number) => noise(x * 0.16 + y * 0.10, x * 0.05 - y * 0.12 + 5);
    for (let i = 0; i < 9; i++) { const c = -half * 1.5 + i * (half * 3) / 8 + 1.2 * noise(i, 3), w = 0.9 + 1.1 * Math.abs(noise(i * 1.7, 8)); rubbed(pen, [[c - w - ux * 10, -9], [c + w - ux * 10, -9], [c + w * 1.4 + ux * 11, 9], [c - w * 0.8 + ux * 11, 9]], i % 2 ? K.slate : K.deep, 0.24 + 0.08 * (i % 3)); }
    strew(5200, (u, v, i) => { const x = X0 + (X1 - X0) * u, y = -8 + 14 * v, l = Math.exp(-Math.hypot((x - s.x) * 0.8, y - s.y) / 2.3), g = low(x, y) + 0.3 * Math.sin((x * uy - y * ux) * 1.7); if (g < -0.12 - l) return; const q = 0.4 + 0.6 * ((i * 0.37) % 1);
      pen.stroke(x, y, A + 0.10 * noise(x * 0.3, y * 0.3), q, 0.07 + 0.05 * l, l > 0.55 ? T.near : l > 0.25 || g > 0.42 ? T.warm : g > 0.05 ? T.cold : T.deep, 0.26 + 0.4 * l + 0.36 * Math.max(0, g), i); });
  } else if (T.kind === 'dusk') {
    // the last light opens like a fan; blade after blade it goes out, from the edges
    const n = 17, open = 1 - 0.75 * h; for (let i = 0; i < n; i++) { const a = -3.02 + (2.9 * i) / (n - 1), m = Math.abs(i / (n - 1) - 0.5) * 2, w = 0.052 + 0.02 * noise(i * 3.3, 2), R = (9 + 9 * Math.abs(noise(i * 1.9, 6))) * open * (1.15 - 0.45 * m), k = (i % 2 ? 0.46 : 0.32) * (1 - 0.72 * h); if (k < 0.08) continue; const P = (r: number, b: number): Pt => [s.x + Math.cos(b) * r, s.y + Math.sin(b) * r * 0.8], c = i % 2 ? K.ember : i % 4 ? K.red : K.amber;
      rubbed(pen, [P(0.6, a - w), P(0.6, a + w), P(R * 0.45, a + w * 1.05), P(R * 0.45, a - w * 1.05)], mix(c, K.amber, 0.35 * (1 - h)), k + 0.08); rubbed(pen, [P(R * 0.47, a - w), P(R * 0.47, a + w), P(R * 0.8, a + w), P(R * 0.8, a - w)], c, k); rubbed(pen, [P(R * 0.82, a - w * 0.9), P(R * 0.82, a + w * 0.9), P(R, a + w * 0.8), P(R, a - w * 0.8)], K.rust, k - 0.06); }
    strew(3400, (u, v, i) => { const x = X0 + (X1 - X0) * u, y = -8 + 12 * v, r = Math.hypot(x - s.x, (y - s.y) / 0.8), a = Math.atan2((y - s.y) / 0.8, x - s.x), l = Math.exp(-r / (7.5 - 4 * h)), blade = Math.sin((a + 3.02) / 2.9 * 16 * 3.14159), up = (4 - y) / 12; if (l < 0.22) { if (noise(x * 0.12, y * 0.5 + 9) + 0.3 * Math.sin(y * 1.7) < -0.05 - 0.2 * h) return; pen.stroke(x, y, 0.06 * Math.sin(x * 0.3), 0.3 + 0.4 * ((i * 0.77) % 1), 0.07, up > 0.55 ? K.night : i % 3 ? T.cold : T.deep, 0.30 + 0.12 * h, i); return; } if (blade < 0) return;
      pen.stroke(x, y, Math.atan2((y - s.y) * 0.8, x - s.x), 0.3 + 0.35 * ((i * 0.77) % 1), 0.075, l > 0.62 ? K.amber : l > 0.4 ? K.ember : K.red, (0.35 + 0.5 * l) * (1 - 0.6 * h), i); });
    // at night: the river of stars, laid in small slanting strokes over the valley
    if (h > 0.55) strew(1500, (u, _v, i) => { const x = X0 + (X1 - X0) * u, m = -3.6 - 0.23 * x + 0.8 * Math.sin(x * 0.3), o = (((i * 0.917) % 1) + ((i * 0.533) % 1) - 1) * 2.3, g = noise(x * 0.4, o * 0.9 + 4); if (g < -0.12 + 0.12 * Math.abs(o)) return; pen.stroke(x, m + o, -0.32 + 0.3 * noise(x * 0.5, o), 0.05 + 0.11 * ((i * 0.37) % 1), 0.05, i % 5 ? K.blue : i % 2 ? K.milk : K.pale, (h - 0.55) * 1.6 * (0.45 + 0.6 * Math.max(0, g)), i); });
  } else return null;
  return chalk.sheet(pen, [-half - 1, -8.2, half + 1, 8.2], 0, T.kind === 'noon' ? 0.8 : T.kind === 'thaw' ? 0.9 : 1);
}

/** A summer cloud that has grown since the morning: heaps on heaps, each one rubbed round. */
function tower(pen: Pen, x: number, y: number, w: number, h: number, s: number): void {
  const B = [[-0.42, 0.02, 0.13], [-0.27, 0.16, 0.18], [-0.12, 0.42, 0.20], [0.03, 0.72, 0.21], [0.17, 0.46, 0.19], [0.31, 0.18, 0.17], [0.44, 0.03, 0.12]].map(([u, v, q], i) => [x + u * w, y - v * h, q * w * (0.92 + 0.12 * noise(i * 3, s))]), top: Pt[] = [];
  for (let i = 0; i <= 80; i++) { const X = x - w * 0.56 + (w * 1.12 * i) / 80; let Y = y; for (const [a, b, q] of B) { const k = Math.abs(X - a); if (k < q) Y = Math.min(Y, b - Math.sqrt(q * q - k * k)); } top.push([X, Y + 0.05 * noise(i, s)]); }
  const by = (a: number, b: number) => { let m = B[0], d = 99; for (const c of B) { const e = Math.hypot(a - c[0], b - c[1]) / c[2]; if (e < d) { d = e; m = c; } } return [m, d] as const; };
  pen.shape([...top, [x + w * 0.56, y + 0.3], [x - w * 0.56, y + 0.3]], { fill: K.cloud, much: 1.1, rub: 0.52, step: 0.12, seed: s, edge: ink('#effdfb'), edgeWidth: 0.07, dir: (a, b) => { const [c] = by(a, b); return Math.atan2(b - c[1], a - c[0]) + 1.57; }, light: (a, b) => { const [c, d] = by(a, b); return 0.56 + 0.5 * d * (0.4 - 0.75 * ((b - c[1]) / c[2])) - 0.5 * Math.max(0, (b - y + h * 0.4) / h); } });
}
/** Water to the end of the world, the mountains standing in it on their heads. */
function lake(pen: Pen, X0: number, X1: number, T: Theme): void {
  const H = HORIZON;
  rubbed(pen, band(X0, X1, () => H, () => 8.6, 4), K.waterDeep, 0.34);
  const M = [[-14.5, 3.6, 5.0, 4.6], [-9.6, 5.0, 4.6, 5.4], [-1.9, 2.6, 4.0, 3.2], [2.6, 4.3, 3.8, 6.0], [9.4, 6.0, 5.6, 5.2], [15.4, 3.8, 4.6, 5.0]] as const;
  // first upside down, in level strokes only, then the real ones
  for (const [x, h, l, r] of M) { const at = (u: number, v: number): Pt => [x + u + 0.25 * noise(v * 2.3, x), H + v * 0.78]; pen.shape([at(-l, 0), ...Array.from({ length: 9 }, (_, i): Pt => at(-l * (1 - i / 9), (h * i) / 9)), at(0, h), ...Array.from({ length: 9 }, (_, i): Pt => at((r * (i + 1)) / 9, h * (1 - (i + 1) / 9)))], { fill: ink('#2f6a8c'), rub: 0.34, much: 0.9, step: 0.15, seed: Math.round(x), dir: () => 0, light: (a, b) => (a < x ? 0.5 : 0.85) + 0.3 * Math.sin(b * 7 + noise(a, 2)) }); strew(64, (u, v, i) => { const f = 0.42 + 0.56 * v, w = (1 - f) * r; pen.stroke(x + 0.15 + u * w, H + h * f * 0.78, 0, 0.10 + 0.22 * ((i * 0.37) % 1), 0.055, K.pale, 0.55 * (0.4 + 0.6 * v), i); }); pen.lift(); }
  for (const [x, h, l, r] of M) mount(pen, x, H - h, l, r, H, Math.round(x * 3), { dark: ink('#2f6a8c'), darkEdge: ink('#4f93b4'), light: ink('#5c9db8'), lightEdge: ink('#a8dcea'), snow: 0.52, a: 0.5, white: ink('#dff5f2') });
  // the far shore: a thread of straw and firs no taller than a nail
  pen.shape(band(X0, X1, (x) => H - 0.16 - 0.12 * Math.abs(noise(x * 0.6, 7)), () => H + 0.03, 60), { fill: K.ochre, much: 1.1, step: 0.07, edge: K.ochreEdge, edgeWidth: 0.03, edgeLight: 0.8 });
  for (let x = X0; x < X1; x += 0.13 + 0.09 * Math.abs(noise(x * 7, 5))) if (noise(x * 0.45, 12) > 0.02) { const q = (0.16 + 0.36 * Math.abs(noise(x * 5, 3))) * Math.min(1, 0.4 + 3 * noise(x * 0.45, 12)); pen.stroke(x, H - 0.1 - q * 0.3, 1.57, q * 0.3, 0.17, K.pine, 0.95, x); pen.stroke(x, H - 0.12 - q * 0.75, 1.57, q * 0.32, 0.07, K.pine, 0.95, x); pen.stroke(x, H + 0.07 + q / 2, 1.57, q / 2, 0.1, K.pine, 0.4, x); }
  strew(1500, (u, v, i) => { const y = H + 0.06 + 7.4 * v ** 1.5, f = (y - H) / 7.4, x = X0 + (X1 - X0) * u, g = noise(x * 0.12 + 7, y * 1.6); if (g < -0.1) return; pen.stroke(x, y, 0, 0.12 + 0.9 * f, 0.035 + 0.05 * f, f < 0.2 ? K.milk : i % 3 ? K.water : K.pale, 0.25 + 0.4 * g, i); });
}
interface Rock { dark: Colour; darkEdge: Colour; light: Colour; lightEdge: Colour; /** How far down the snow comes, 0 to 1. */ snow: number; /** Direction of the hatches: 0 follows the slope, 1 upright. */ a?: number; rough?: number; d?: number; white?: Colour; whiteDark?: Colour }
/** A mountain with a spine and ribs, two faces, and what is left of the snow in its gullies. */
function mount(pen: Pen, x: number, y: number, l: number, r: number, base: number, s: number, k: Rock): void {
  const H = base - y, N = 16, q = k.rough ?? 0.3, d = k.d ?? 1, up = k.a ?? 0, side = (w: number, z: number): Pt[] => Array.from({ length: N + 1 }, (_, i): Pt => { const t = i / N, b = Math.sin(t * 3.14); return [x + w * (t ** 1.12) + noise(i * 0.8, z) * 0.1 * b * Math.abs(w), y + H * t + noise(i * 1.1 + 9, z) * q * b * (i % 2 ? 1 : -0.6)]; }), A = side(-l, s), B = side(r, s + 7), spine: Pt[] = Array.from({ length: N + 1 }, (_, i): Pt => { const t = i / N; return [x + (r - l) * 0.16 * t + (i % 2 ? 1 : -1) * 0.06 * (1 + t * 6) + noise(i * 0.6, s + 3) * 0.8 * t, y + H * t]; });
  const lean = (w: number) => { const a = Math.atan2(H, w); return () => a + (1.57 - a) * up; };
  pen.shape([...A, ...[...spine].reverse()], { fill: k.dark, much: 0.8 * d, rub: 0.24, step: 0.14, seed: s, edge: k.darkEdge, edgeWidth: 0.035, edgeLight: 0.7 * d, dir: lean(-l), light: (a, b) => 0.5 + 0.35 * noise(a * 1.1 + s, b * 0.7) });
  pen.shape([...spine, ...[...B].reverse()], { fill: k.light, much: 0.9 * d, rub: 0.24, step: 0.14, seed: s + 1, edge: k.lightEdge, edgeWidth: 0.04, edgeLight: 0.8 * d, dir: lean(r), light: (a, b) => 0.75 - 0.3 * ((b - y) / H) + 0.3 * noise(a * 1.2, b * 0.8 + s) });
  if (k.snow <= 0) return; const cut = (e: Pt[], z: number): Pt[] => { const n = Math.max(2, Math.round(k.snow * N)), a = e.slice(0, n + 1), b = spine.slice(0, n), p = a[a.length - 1], c = b[b.length - 1], o: Pt[] = []; for (let i = 1; i < 9; i++) { const t = i / 9; o.push([p[0] + (c[0] - p[0]) * t, p[1] + (c[1] - p[1]) * t + (i % 2 ? 0.9 : -0.8) * (0.4 + 0.6 * Math.abs(noise(i * 2.3, z))) * H * 0.16]); } return [...a, ...o, ...b.reverse()]; };
  pen.shape(cut(A, s + 2), { fill: k.whiteDark ?? ink('#7fb2cc'), much: 0.9 * d, rub: 0.3, step: 0.12, seed: s + 2, edge: k.darkEdge, edgeWidth: 0.025, dir: lean(-l), light: () => 0.65 }); pen.shape(cut(B, s + 5), { fill: k.white ?? C.white, much: 1.15 * d, rub: 0.42 * d, step: 0.12, seed: s + 3, edge: k.white ?? C.white, edgeWidth: 0.04, edgeLight: d, dir: lean(r), light: (a, b) => 0.85 + 0.2 * noise(a, b) });
}

/** What moves up there: called a few times a second. The strokes that do not change were rubbed on the wash. */
export function daySky(pen: Pen, t: number, T: Theme, half: number): void {
  const s = T.sun, h = T.hour ?? 0, W = 2 * half + 3, round = (x: number) => ((((x + half + 1.5) % W) + W) % W) - half - 1.5;
  const disc = (r: number, fill: Colour, edge: Colour, rub: number): void => pen.shape(Array.from({ length: 40 }, (_, i): Pt => [s.x + Math.cos(i * 0.15708) * r, s.y + Math.sin(i * 0.15708) * r]), { fill, much: 1.5, rub, step: 0.15, edge, edgeWidth: 0.08, light: () => 0.7, dir: () => 0.08, seed: Math.floor(t * 5) % 3 });
  if (T.kind === 'thaw') {
    disc(s.r, T.fill, T.edge, 0.85); for (let i = 0; i < 26; i++) { const a = i * 0.2417 + 0.02 * Math.sin(t + i), r = s.r + 0.42 + 0.12 * Math.sin(t * 0.9 + i * 1.7) + (i % 2) * 0.2; pen.stroke(s.x + Math.cos(a) * r, s.y + Math.sin(a) * r, a, 0.16 + 0.08 * (i % 3), 0.085, T.near, 0.95, i); }
    // a mackerel sky: small fat dabs in close rows that drift, all bent the same way
    for (let k = 0; k < 9; k++) for (let i = 0; i < 62; i++) { const x = round(i * 0.61 + (k % 2) * 0.3 + 0.16 * noise(i * 1.9, k) + t * 0.11), y = -7.1 + k * 0.38 + 0.95 * Math.sin(x * 0.15 + 0.6) + 0.05 * k * Math.sin(x * 0.4) + 0.09 * noise(i * 2.3, k + 5), g = noise(x * 0.17 - t * 0.012, k * 0.34 + 2) + 0.12 + 0.25 * noise(i * 3.1, k * 2); if (g < 0.02) continue; const m = Math.min(1, g * 2.2), d = Math.hypot(x - s.x, y - s.y); if (d < s.r + 0.7) continue;
      pen.stroke(x, y, -0.5 + 0.3 * Math.cos(x * 0.15 + 0.6), 0.03 + 0.10 * m, 0.10 + 0.13 * m, d < 4 ? T.near : C.white, 0.6 + 0.35 * m, i); }
  } else if (T.kind === 'noon') {
    disc(s.r, T.fill, T.edge, 0.9);
    for (let i = 0; i < 36; i++) { const a = i * 0.17453 + t * 0.012, r = s.r + 0.95 + 0.07 * Math.sin(t * 1.1 + i * 2.1); pen.stroke(s.x + Math.cos(a) * (r + 0.1 * (i % 3)), s.y + Math.sin(a) * (r + 0.1 * (i % 3)), a, 0.12 + 0.07 * (i % 3), 0.085, i % 3 ? T.near : C.white, 0.95, i); }
    // the sun again, in pieces, under itself
    for (let i = 0; i < 230; i++) { const v = (i * 0.61803) % 1, y = HORIZON + 0.12 + 6.6 * v ** 1.35, f = (y - HORIZON) / 6.6, w = (0.55 + 1.5 * f) * (0.5 + 0.7 * Math.abs(noise(y * 2.2, Math.floor(t * 1.5)))), x = s.x + (((i * 0.7549) % 1) * 2 - 1) * w + 0.12 * Math.sin(t * 2.2 + y * 5); pen.stroke(x, y, 0, 0.10 + 0.34 * f, 0.05 + 0.05 * f, i % 4 ? T.near : C.white, 0.55 + 0.4 * noise(i, t * 1.6), i); }
    for (let i = 0; i < 150; i++) { const v = (i * 0.61803) % 1, y = HORIZON + 0.1 + 6.8 * v ** 1.4, f = (y - HORIZON) / 6.8, x = round(i * 5.37 + t * 0.22 * (0.3 + f)), k = noise(i * 1.3, t * 0.7); if (k < 0.1) continue; pen.stroke(x, y, 0, 0.12 + 0.5 * f, 0.04 + 0.045 * f, C.white, 0.35 + 0.8 * k, i); }
  } else if (T.kind === 'storm') {
    disc(s.r, T.fill, T.warm, 0.34); const A = 2.18, ux = Math.cos(A), uy = Math.sin(A);
    for (let i = 0; i < 420; i++) { const k = (i * 0.61803 + t * (0.16 + 0.10 * ((i * 0.37) % 1))) % 1, c = (((i * 0.7549) % 1) * 2 - 1) * (half + 8), x = c - ux * 9 + ux * 20 * k, y = -8.6 + uy * 20 * k; if (x < -half - 1 || x > half + 1 || y > 7.5) continue; const g = 0.5 + 0.5 * noise(c * 0.3 + t * 0.25, k * 3); pen.stroke(x, y, A, 0.35 + 0.75 * g, 0.045 + 0.04 * g, i % 4 ? T.warm : T.near, 0.22 + 0.6 * g * g, i); }
  } else {
    const set = s.y; if (h < 0.75) disc(s.r, T.fill, T.edge, 0.9);
    const n = Math.round(300 * Math.min(1, 3 * (1 - h)) * (1 - 0.7 * h)); for (let i = 0; i < n; i++) { const b = Math.floor(i * 0.61803 * 9) % 9, a = -3.02 + (2.9 * (b * 2 + 1)) / 16 + 0.05 * (((i * 0.37) % 1) * 2 - 1), r = s.r + 0.6 + ((i * 0.7549 + t * 0.018) % 1) * (11 - 6 * h), x = s.x + Math.cos(a) * r, y = set + Math.sin(a) * r * 0.8; if (Math.abs(x) > half + 0.8 || y < -7.8) continue; const l = Math.exp(-r / 6); pen.stroke(x, y, Math.atan2(Math.sin(a) * 0.8, Math.cos(a)), 0.22 + 0.3 * ((i * 0.77) % 1), 0.085, l > 0.5 ? T.near : l > 0.25 ? T.warm : K.red, (0.45 + 0.5 * l) * (1 - 0.5 * h), i); }
    // the stars come one by one, the highest first
    const m = Math.round(230 * Math.max(0, h - 0.12) / 0.88); for (let i = 0; i < m; i++) { const x = (((i * 0.7549) % 1) * 2 - 1) * (half + 0.5), y = -7.4 + 8.2 * ((i * 0.5698) % 1) * (0.35 + 0.65 * h), b = i % 13 === 0 ? 2.2 : i % 5 === 0 ? 1.5 : 1; pen.stroke(x, y, i, 0.012, (0.055 + 0.03 * Math.abs(noise(i, t * 0.6))) * b, i % 5 ? C.white : C.lampEdge, 0.6 + 0.35 * noise(i * 1.7, t * 0.9), i); }
  }
}

/* ---------- the lands ---------- */
const topOf = (m: number) => Math.min(m - 11, 7.2 * 0.62 - 8);
export function dayFar(chalk: Chalk, seed: number, long: number, deepY: number, T: Theme, lights: Far[]): Sheet[] {
  const w = chalk.wide, out: Sheet[] = [], r = rng(seed * 97 + 3), h = T.hour ?? 0;
  const layer = (n: number, dim: number, f: (pen: Pen, a: number, b: number, mid: number) => void) => { const pen = new Pen(), a = -w / 2 - 1, b = long * n + w / 2 + 2, mid = deepY * n; f(pen, a, b, mid); out.push(chalk.sheet(pen, [a - 1, topOf(mid), b + 1, mid + 12], n, dim)); };
  if (T.land === 'meadow') meadow(layer, r, seed, h); else if (T.land === 'lake') shores(layer, r, seed, lights, h); else if (T.land === 'ridge') ridges(layer, r, seed, h, lights); else embers(layer, r, seed, h, lights);
  return out;
}
type Layer = (n: number, dim: number, f: (pen: Pen, a: number, b: number, mid: number) => void) => void;

/** Chapter 5. Everything lies down: long hills with the snow going, water in every fold, the first green. */
function meadow(layer: Layer, r: () => number, seed: number, h: number): void {
  layer(0.06, 0.92, (p, a, b, m) => { for (let x = a - 2, i = 0; x < b + 5; x += 7.5 + r() * 3, i++) mount(p, x, m - 0.9 + r() * 1.3, 7 + r() * 2, 7.5 + r() * 2, m + 4.6, seed * 11 + i, { dark: ink('#39708f'), darkEdge: ink('#5f9cb8'), light: ink('#6aa6bc'), lightEdge: ink('#b7e0e6'), snow: 0.6, rough: 0.16 }); });
  layer(0.16, 0.86, (p, a, b, m) => {
    const f = (x: number) => m + 2.3 + 0.55 * Math.sin(x * 0.23 + seed) + 0.12 * noise(x * 0.7, seed); slope(p, a - 1, b + 1, f, m + 13, seed, { fill: ink('#a9cbe0'), edge: C.white, much: 0.95, rub: 0.3 });
    // the grass comes back in long pools, the sunny side first
    for (let i = 0, x = a; x < b; x += 2.2 + r() * 2.2, i++) for (let q = 0; q < 2; q++) { const y = f(x) + 0.7 + q * 1.5 + r() * 0.9, l = 1.3 + r() * 1.9 + h; pool(p, x + q * 1.3, y, l, 0.22 + r() * 0.2, i * 3 + q + seed, i % 3 === 2 ? K.ochre : K.moss, i % 3 === 2 ? K.ochreEdge : K.mossEdge); }
    brook(p, a, b, (x) => f(x) + 1.35 + 0.42 * Math.sin(x * 0.8 + seed) + 0.25 * Math.sin(x * 1.9), 0.17, seed);
    for (let x = a + r() * 2, i = 0; x < b; x += 1.6 + r() * 3.2, i++) { const y = f(x) + 0.25 + r() * 0.5, k = r(); if (k < 0.42) willow(p, x, y, 0.75 + r() * 0.35, i + seed); else if (k < 0.55) barn(p, x, y + 0.1, 0.62 + r() * 0.15, i); else if (k < 0.8) fir(p, x, y, 0.9 + r() * 0.7, i + seed, 0.45); } });
  layer(0.38, 0.8, (p, a, b, m) => {
    const f = (x: number) => m + 4.5 + 0.55 * Math.sin(x * 0.19 + seed * 2) + 0.15 * noise(x * 0.6, seed + 4); slope(p, a - 1, b + 1, f, m + 13, seed + 5, { fill: K.moss, edge: K.mossEdge, much: 0.6, rub: 0.16 });
    for (let x = a, i = 0; x < b; x += 2.6 + r() * 3, i++) pool(p, x, f(x) + 0.5 + r() * 1.6, 1.4 + r() * 1.6, 0.24 + r() * 0.2, i + seed * 5, C.snow, C.white);
    brook(p, a, b, (x) => f(x) + 2.4 + 0.5 * Math.sin(x * 0.45 + seed), 0.3, seed + 3);
    for (let x = a + r() * 3, i = 0; x < b; x += 2.4 + r() * 4.6, i++) { const y = f(x) + 0.25 + r() * 0.5; if (r() < 0.68) birch(p, x, y, 3.3 + r() * 2.1, i + seed); else willow(p, x, y, 1.5 + r() * 0.5, i + seed); } for (let x = a; x < b; x += 0.7 + r()) tuft(p, x, f(x) + 0.05, 0.3 + r() * 0.25, i32(x), r() < 0.5 ? K.fresh : K.ochreEdge); });
}
const i32 = (x: number) => Math.round(x * 17);
function slope(p: Pen, x0: number, x1: number, f: (x: number) => number, base: number, s: number, k: { fill: Colour; edge: Colour; much: number; rub?: number; a?: number }): void {
  const n = Math.ceil((x1 - x0) * 1.6), top = Array.from({ length: n + 1 }, (_, i): Pt => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; });
  p.shape([...top, [x1, base], [x0, base]], { fill: k.fill, much: k.much, rub: k.rub, step: 0.16, seed: s, edge: k.edge, edgeWidth: 0.055, edgeLight: 0.85, dir: (x) => k.a ?? Math.atan2(f(x + 0.2) - f(x), 0.2), light: (x, y) => 0.95 - (y - f(x)) * 0.15 + 0.35 * noise(x * 0.3, y * 1.4) });
}
function pool(p: Pen, x: number, y: number, l: number, h: number, s: number, fill: Colour, edge: Colour): void { p.shape(curve(oval(x, y, l, h, 0, 14).map(([a, b], i): Pt => [a + 0.35 * noise(i * 1.9, s), b + h * 0.6 * noise(i * 1.3, s + 4)]), true, 3), { fill, much: 1.05, rub: 0.26, step: 0.10, seed: s, edge, edgeWidth: 0.035, edgeLight: 0.75, light: (a, b) => 0.65 + 0.3 * noise(a, b * 3), dir: () => 0.03 }); }
function brook(p: Pen, a: number, b: number, f: (x: number) => number, w: number, s: number): void {
  const n = Math.ceil((b - a) * 2), at = (o: number, e: number): Pt[] => Array.from({ length: n + 1 }, (_, i): Pt => { const x = a + ((b - a) * i) / n; return [x, f(x) + o + e * noise(x * 1.3, s)]; }); p.shape([...at(-w * 0.5, 0.08), ...at(w * 0.5, 0.1).reverse()], { fill: K.deep, rub: 0.72, much: 0.5, step: 0.10, seed: s, edge: K.milk, edgeWidth: 0.045, edgeLight: 0.9, light: () => 0.6 });
  for (let x = a; x < b; x += 0.42) if (noise(x * 1.7, s) > -0.1) p.stroke(x, f(x) + w * 0.2 * noise(x * 3, 1), Math.atan2(f(x + 0.1) - f(x), 0.1), 0.13, 0.045, x % 1 > 0.5 ? C.white : K.butter, 0.95, x); p.lift();
}
/** A willow cut every winter: a fist on a stump, and the new shoots straight up, already yellow. */
function willow(p: Pen, x: number, y: number, h: number, s: number): void {
  p.shape(limb([[x, y + 0.08], [x + 0.05 * h * noise(s, 1), y - h * 0.3], [x + 0.03, y - h * 0.58]], (t) => h * (0.085 + 0.05 * t * t), 4), { fill: C.brown, much: 0.9, rub: 0.3, step: 0.07, dir: () => 1.5, edge: C.brownEdge, edgeWidth: 0.035 });
  for (let i = 0; i < 13; i++) { const a = -1.57 + (i - 6) * 0.17 + 0.08 * noise(i * 3, s), l = h * (0.5 + 0.2 * Math.abs(noise(i * 2.3, s + 2))), X = x + (i - 6) * 0.018 * h; p.line([[X, y - h * 0.6], [X + Math.cos(a) * l * 0.6, y - h * 0.6 + Math.sin(a) * l * 0.62], [X + Math.cos(a) * l * 0.95, y - h * 0.6 + Math.sin(a) * l]], 0.045, i % 3 ? K.ochreEdge : K.mossEdge, 0.9, i); } p.lift();
}
function birch(p: Pen, x: number, y: number, h: number, s: number): void {
  const lean = 0.25 * noise(s * 1.7, 4), B = (t: number): Pt => [x + lean * h * 0.5 * t * t + 0.06 * Math.sin(t * 5 + s), y - h * t]; const spread: [Pt, number][] = [];
  for (let i = 0; i < 9; i++) { const t = 0.34 + 0.068 * i, d = i % 2 ? 1 : -1, l = h * (0.30 - 0.19 * t) * (0.8 + 0.4 * Math.abs(noise(i, s))), c = B(t), e: Pt = [c[0] + d * l * 0.8, c[1] - l * 0.85], f: Pt = [c[0] + d * l * 1.12, c[1] - l * 0.62]; p.line(curve([c, [c[0] + d * l * 0.35, c[1] - l * 0.55], e, f], false, 3), 0.05, C.stoneEdge, 0.8, i); spread.push([e, l], [f, l], [[c[0] + d * l * 0.4, c[1] - l * 0.6], l]); }
  p.lift(); p.shape(limb([B(0), B(0.35), B(0.7), B(1)], (t) => 0.024 * h * (1 - t) + 0.02, 5), { fill: C.snow, much: 1.4, rub: 0.55, step: 0.07, edge: C.white, edgeWidth: 0.035, dir: () => 1.5 }); for (let i = 0; i < 9; i++) { const c = B(0.06 + i * 0.085); p.stroke(c[0] + 0.03 * noise(i, s), c[1], 0.1, 0.045 + 0.03 * Math.abs(noise(i * 3, s)), 0.045, PAPER, 0.95, i); }
  for (const [[X, Y], l] of spread) for (let k = 0; k < 4; k++) p.stroke(X + l * 0.35 * noise(k * 3 + X, s), Y + l * 0.35 * noise(k * 5, X + s), k * 1.3, 0.035, 0.085, k % 2 ? K.fresh : K.mossEdge, 0.95, k); p.lift();
}
function barn(p: Pen, x: number, y: number, w: number, s: number): void {
  p.shape(rect(x - w, y - w * 0.55, x + w, y + 0.04), { fill: C.wood, much: 0.8, rub: 0.25, step: 0.07, seed: s, edge: C.woodEdge, edgeWidth: 0.03, dir: () => 1.57 }); p.shape([[x - w * 1.18, y - w * 0.5], [x - w * 0.62, y - w * 1.12], [x + w * 0.62, y - w * 1.12], [x + w * 1.18, y - w * 0.5]], { fill: C.brown, much: 0.9, rub: 0.3, step: 0.07, seed: s, edge: C.brownEdge, edgeWidth: 0.035, dir: () => 1.57 });
  p.shape(curve([[x - w * 0.9, y - w * 0.82], [x - w * 0.6, y - w * 1.18], [x + w * 0.05, y - w * 1.16], [x - w * 0.15, y - w * 0.92], [x - w * 0.5, y - w * 0.86]], true, 4), { fill: C.snow, much: 1.2, rub: 0.4, step: 0.06, edge: C.white, edgeWidth: 0.03 }); p.shape(rect(x - w * 0.22, y - w * 0.42, x + w * 0.22, y + 0.03), { fill: PAPER, much: 0, rub: 1, edge: C.woodEdge, edgeWidth: 0.02 });
}
function tuft(p: Pen, x: number, y: number, l: number, s: number, c: Colour): void { for (let k = 0; k < 5; k++) { const a = -1.57 + (k - 2) * 0.24 + 0.1 * noise(k * 3, s); p.stroke(x + (k - 2) * 0.05 + Math.cos(a) * l * 0.5, y + Math.sin(a) * l * 0.5, a, l * (0.35 + 0.18 * Math.abs(noise(k, s))), 0.04, c, 0.9, k); } p.lift(); }

/** Chapter 6. Almost nothing between him and the horizon: two points of land, the ferryman's hut on its legs, reeds. */
function shores(layer: Layer, r: () => number, seed: number, lights: Far[], h: number): void {
  layer(0.16, 0.85, (p, a, b, m) => {
    const L = m + 2.1; for (let x = a + 1 + r() * 4, i = 0; x < b + 3; x += 9 + r() * 6, i++) { const l = 2.3 + r() * 2.2, y = L + r() * 0.8; for (let k = 0; k < 5; k++) p.stroke(x + (k - 2) * l * 0.36, y + 0.55 + 0.2 * (k % 2), 0, l * 0.3, 0.09, K.waterDeep, 0.95, k); p.lift();
      p.shape(curve([[x - l, y + 0.1], [x - l * 0.6, y - 0.16], [x, y - 0.32], [x + l * 0.7, y - 0.2], [x + l, y + 0.1], [x, y + 0.18]], true, 4), { fill: K.ochre, much: 1, rub: 0.3, step: 0.09, seed: i, edge: K.ochreEdge, edgeWidth: 0.045 });
      const n = 3 + Math.floor(r() * 4); for (let k = 0; k < n; k++) { const X = x + (k / (n - 1) - 0.5) * l * 1.1, q = 0.9 + r() * 1.3; for (let j = 0; j < 5; j++) p.stroke(X + 0.05 * noise(j, k), y + 0.35 + j * q * 0.15, 0, q * 0.16 * (1 - j / 6), 0.07, K.pine, 0.75, j); p.lift(); fir(p, X, y - 0.1, q, seed * 5 + i * 7 + k, 0.35); } } });
  layer(0.38, 0.9, (p, a, b, m) => {
    const L = m + 3.6, hut = a + 9 + r() * 5; ferry(p, hut, L, lights); if (b - hut > 34) ferry(p, hut + 32, L + 0.3, lights);
    for (let x = a - 1, i = 0; x < b; x += 2.4 + r() * 5.5, i++) { if (Math.abs(x - hut) < 4.2 || Math.abs(x - hut - 32) < 4.2) continue; reeds(p, x, L + 0.9 + r() * 2.2, 1.6 + r() * 1.3, i * 7 + seed); } void h; });
}
function reeds(p: Pen, x: number, y: number, h: number, s: number): void {
  for (let i = 0; i < 7; i++) p.stroke(x + noise(i * 2, s) * 1.1, y + 0.05 + i * 0.09, 0, 0.35 - 0.02 * i, 0.05, i % 2 ? K.reed : K.waterDeep, 0.75, i);
  for (let i = 0; i < 15; i++) { const X = x + (i - 7) * 0.12 + 0.1 * noise(i * 2.7, s), l = h * (0.62 + 0.4 * Math.abs(noise(i * 1.9, s + 5))), b = (0.16 + 0.12 * noise(i, s)) * l + (i - 7) * 0.03, top: Pt = [X + b, y - l]; p.line(curve([[X, y + 0.05], [X + b * 0.25, y - l * 0.5], top], false, 3), 0.055, i % 3 ? K.reed : K.mossEdge, 0.9, i); if (i % 4 === 1) { const c: Pt = [X + b * 0.9, y - l * 0.94]; p.shape(limb([[c[0], c[1] + 0.22], c, [c[0] + 0.03, c[1] - 0.2]], () => 0.065, 3), { fill: C.brown, much: 1.2, rub: 0.6, step: 0.06, edge: C.brownEdge, edgeWidth: 0.03 }); } else if (i % 4 === 3) p.line([[X + b * 0.7, y - l * 0.8], [X + b * 0.7 + 0.35, y - l * 0.92], [X + b * 0.7 + 0.5, y - l * 0.78]], 0.045, K.reedEdge, 0.9, i); } p.lift();
}
/** The ferry: a hut on legs, a landing, a flat boat on its rope. */
function ferry(p: Pen, x: number, y: number, lights: Far[]): void {
  for (const [u, k] of [[-1.5, 1], [-0.5, 0.9], [0.6, 1], [1.6, 0.9]]) { p.shape(limb([[x + u, y + 0.25], [x + u + 0.03, y - 1.0]], () => 0.07, 3), { fill: C.wood, much: 0.9, rub: 0.3, step: 0.06, dir: () => 1.57, edge: C.woodEdge, edgeWidth: 0.03 }); for (let j = 0; j < 4; j++) p.stroke(x + u + 0.05 * noise(j, u), y + 0.4 + j * 0.2, 0, 0.14 * k, 0.06, C.brown, 0.8, j); } p.lift();
  p.shape(rect(x - 2.0, y - 1.08, x + 3.9, y - 0.86), { fill: C.wood, much: 1, rub: 0.35, step: 0.07, edge: C.woodEdge, edgeWidth: 0.04 }); for (const u of [2.7, 3.6]) p.shape(limb([[x + u, y + 0.25], [x + u, y - 0.95]], () => 0.055, 3), { fill: C.wood, much: 0.9, step: 0.06, dir: () => 1.57, edge: C.woodEdge, edgeWidth: 0.03 });
  p.shape(rect(x - 1.55, y - 2.65, x + 1.35, y - 1.06), { fill: ink('#4a8c86'), much: 0.95, rub: 0.3, step: 0.08, edge: ink('#9adacb'), edgeWidth: 0.045, dir: () => 1.57, light: (a) => 0.6 + 0.3 * noise(Math.floor(a / 0.3), 3) });
  p.shape([[x - 2.0, y - 2.5], [x - 1.1, y - 3.6], [x + 1.0, y - 3.6], [x + 1.8, y - 2.5]], { fill: C.brown, much: 0.95, rub: 0.3, step: 0.08, edge: C.brownEdge, edgeWidth: 0.045, dir: () => 1.57 }); p.shape(curve([[x - 1.75, y - 2.86], [x - 1.12, y - 3.7], [x - 0.1, y - 3.74], [x + 0.2, y - 3.3], [x - 0.5, y - 3.05], [x - 1.2, y - 2.8]], true, 4), { fill: C.snow, much: 1.2, rub: 0.4, step: 0.08, edge: C.white, edgeWidth: 0.045 });
  p.shape(rect(x - 1.1, y - 2.2, x - 0.4, y - 1.6), { fill: C.lamp, much: 1.6, rub: 0.6, step: 0.07, edge: C.lampEdge, edgeWidth: 0.045 }); p.shape(rect(x + 0.25, y - 2.3, x + 0.9, y - 1.08), { fill: PAPER, much: 0, rub: 0.9, edge: C.woodEdge, edgeWidth: 0.04 });
  // her boat, and the rope that goes under
  p.shape(curve([[x + 3.7, y - 0.28], [x + 6.6, y - 0.32], [x + 6.3, y + 0.14], [x + 4.0, y + 0.16]], true, 3), { fill: C.red, much: 1.1, rub: 0.45, step: 0.08, edge: C.redEdge, edgeWidth: 0.045 }); p.line(curve([[x + 3.8, y - 0.8], [x + 4.6, y - 0.5], [x + 5.1, y - 0.3]], false, 4), 0.035, K.reedEdge, 0.9, 3); for (let j = 0; j < 7; j++) p.stroke(x + 5.1 + 0.8 * noise(j * 2, 1), y + 0.3 + j * 0.1, 0, 0.5 - j * 0.05, 0.055, j % 2 ? C.redDark : K.waterDeep, 0.8, j); p.lift(); void lights;
}

/** Chapter 7. Walls of rock, one before the other, all leaning the same way; and far above, one window. */
function ridges(layer: Layer, r: () => number, seed: number, h: number, lights: Far[]): void {
  const R = (d: number): Rock => ({ dark: ink('#1c3148'), darkEdge: ink('#48627c'), light: ink('#3c5870'), lightEdge: ink('#93abc0'), white: ink('#d3e1ee'), whiteDark: ink('#51708e'), snow: 0.5, rough: 0.7, a: 0.45, d });
  layer(0.06, 0.95, (p, a, b, m) => {
    const c = (a + b) / 2 + 3.2, top = m - 4.7 + 1.5 * h; for (let x = a - 2, i = 0; x < b + 3; x += 3.2 + r() * 2, i++) if (Math.abs(x - c) > 3) mount(p, x, m - 2.6 + r() * 2.6, 1.7 + r() * 1.2, 3.6 + r() * 1.8, m + 5, seed * 7 + i, { ...R(0.8), snow: 0.35 });
    mount(p, c, top, 3.4, 6.6, m + 5, seed + 40, { ...R(1), snow: 0.62 }); refuge(p, c + 0.25, top + 0.6 + 0.3 * h, 0.40 + 0.34 * h); lights.push([c + 0.3, top + 0.1, 2.4 + 1.2 * h, [1, 0.66, 0.24], 0.75, 0.06]); });
  layer(0.16, 0.8, (p, a, b, m) => { for (let x = a - 2, i = 0; x < b + 4; x += 4.4 + r() * 3.6, i++) mount(p, x, m - 0.2 + r() * 2.4, 2.2 + r() * 1.6, 6 + r() * 2.6, m + 13, seed * 5 + i, { ...R(0.9), snow: 0.4 }); });
  layer(0.38, 0.62, (p, a, b, m) => {
    const f = (x: number) => { const u = (((x + seed * 3.1) / 9.5) % 1 + 1) % 1; return m + 5.6 - 3.0 * (u < 0.22 ? u / 0.22 : 1 - (u - 0.22) / 0.78) + 0.35 * noise(x * 1.7, seed); };
    const n = Math.ceil((b - a + 2) * 3), top = Array.from({ length: n + 1 }, (_, i): Pt => { const x = a - 1 + ((b - a + 2) * i) / n; return [x, f(x)]; }); p.shape([...top, [b + 1, m + 13], [a - 1, m + 13]], { fill: ink('#33485e'), much: 0.6, rub: 0.12, step: 0.17, seed, edge: ink('#a9bccd'), edgeWidth: 0.06, dir: () => 2.18, light: (x, y) => 0.85 - (y - f(x)) * 0.2 + 0.5 * noise(x * 0.8, y * 0.6) });
    // snow holds on the ledges only
    for (let i = 0; i + 4 < top.length; i += 5) if (noise(i * 0.9, seed) > -0.1) { const q = top.slice(i, i + 5); p.shape([...q.map(([x, y]): Pt => [x, y - 0.12]), ...[...q].reverse().map(([x, y], j): Pt => [x, y + 0.18 + 0.2 * (j % 2)])], { fill: C.snow, much: 1.2, rub: 0.35, step: 0.09, seed: i, edge: C.white, edgeWidth: 0.045, dir: () => 0.4 }); }
    for (let x = a + r() * 4, i = 0; x < b; x += 4 + r() * 6, i++) bent(p, x, f(x) + 0.25, 1.5 + r() * 1.3, i + seed); });
}
function refuge(p: Pen, x: number, y: number, s: number): void {
  p.shape([[x - s * 1.12, y], [x + s * 1.15, y - 0.02], [x + s * 1.5, y + s * 0.8], [x + s * 2.0, y + s * 1.7], [x + s * 1.0, y + s * 1.3], [x + s * 0.4, y + s * 2.0], [x - s * 0.3, y + s * 1.4], [x - s * 1.0, y + s * 1.8], [x - s * 1.3, y + s * 0.8]], { fill: C.snow, much: 1.2, rub: 0.5, step: 0.07, edge: C.white, edgeWidth: 0.04 });
  p.shape(limb([[x + s * 0.62, y - s * 1.45], [x + s * 0.2, y - s * 2.1], [x - s * 0.9, y - s * 2.35], [x - s * 2.1, y - s * 2.25]], (t) => s * (0.08 + 0.12 * t), 5), { fill: C.smoke, much: 0.7, step: 0.07, edge: C.smoke, edgeWidth: 0.03, edgeLight: 0.6 }); p.shape(rect(x + s * 0.5, y - s * 1.55, x + s * 0.75, y - s * 0.9), { fill: C.stone, much: 1, rub: 0.5, step: 0.05, edge: C.stoneEdge, edgeWidth: 0.03 });
  p.shape(rect(x - s, y - s * 0.75, x + s, y + 0.06), { fill: C.brown, much: 1, rub: 0.6, step: 0.05, edge: C.brownEdge, edgeWidth: 0.035 }); p.shape([[x - s * 1.3, y - s * 0.62], [x - s * 0.55, y - s * 1.35], [x + s * 0.65, y - s * 1.35], [x + s * 1.35, y - s * 0.62], [x + s * 0.6, y - s * 0.8], [x - s * 0.5, y - s * 0.78]], { fill: C.snow, much: 1.3, rub: 0.6, step: 0.06, edge: C.white, edgeWidth: 0.04 });
  for (const u of [-0.45, 0.35]) p.shape(rect(x + s * (u - 0.2), y - s * 0.58, x + s * (u + 0.2), y - s * 0.2), { fill: C.lamp, much: 2, rub: 1, step: 0.05, edge: C.lampEdge, edgeWidth: 0.03 });
}
/** A tree the wind has always pushed the same way. */
function bent(p: Pen, x: number, y: number, h: number, s: number): void {
  const T = (t: number): Pt => [x - h * 0.75 * t * t, y - h * (t - 0.18 * t * t)]; p.shape(limb([T(0), T(0.4), T(0.75), T(1)], (t) => 0.075 * (1 - 0.7 * t) * Math.max(1, h * 0.6), 5), { fill: C.brown, much: 0.8, rub: 0.2, step: 0.07, edge: C.brownEdge, edgeWidth: 0.04, dir: () => 2 });
  for (let i = 0; i < 5; i++) { const c = T(0.4 + i * 0.145), l = h * (0.52 - 0.06 * i); p.shape(curve([[c[0] + 0.12, c[1] + 0.04], [c[0] - l * 0.4, c[1] - 0.24], [c[0] - l, c[1] - 0.02 + 0.05 * noise(i, s)], [c[0] - l * 0.6, c[1] + 0.13], [c[0] - l * 0.3, c[1] + 0.10]], true, 4), { fill: C.green, much: 0.8, rub: 0.15, step: 0.08, seed: i + s, edge: C.greenEdge, edgeWidth: 0.04, dir: () => 0.2 }); p.line(curve([[c[0] + 0.02, c[1] - 0.09], [c[0] - l * 0.4, c[1] - 0.29], [c[0] - l * 0.85, c[1] - 0.10]], false, 3), 0.07, C.white, 0.9, i); p.lift(); }
}

/** Chapter 8. Paper cut-outs before a fire that goes out: first the forest that was felled, then the mill, then home. */
function embers(layer: Layer, r: () => number, seed: number, h: number, lights: Far[]): void {
  const glow = (c: Colour) => (h < 0.45 ? mix(c, ink('#9a6a3c'), h / 0.45) : mix(ink('#9a6a3c'), ink('#4a7ba2'), Math.min(1, (h - 0.45) / 0.35))), rim = glow(ink('#ff8a52')), dim = glow(ink('#a8442f')), body = mix(ink('#3a1f16'), ink('#16283c'), h);
  layer(0.06, 0.95, (p, a, b, m) => { for (let x = a - 2, i = 0; x < b + 4; x += 4.6 + r() * 3, i++) mount(p, x, m - 0.4 + r() * 2.2 - (i % 3 === 1 ? 1.8 : 0), 4 + r() * 2, 4.6 + r() * 2, m + 5, seed * 9 + i, { dark: body, darkEdge: dim, light: mix(body, dim, 0.4), lightEdge: rim, snow: 0.34, rough: 0.35, white: mix(ink('#ffd09a'), ink('#a9c4de'), h), whiteDark: mix(ink('#8f5c3c'), ink('#4b6d92'), h) }); });
  const home = h > 0.62; layer(0.16, 0.9, (p, a, b, m) => {
    const f = (x: number) => m + 2.6 + 0.6 * Math.sin(x * 0.26 + seed) + 0.12 * noise(x * 0.8, seed); slope(p, a - 1, b + 1, f, m + 13, seed, { fill: mix(ink('#7a5238'), ink('#3d6288'), Math.min(1, 0.15 + h)), edge: mix(ink('#ffc080'), ink('#8fb4d4'), h), much: 0.7 });
    if (home) { let n = 0; for (let x = a + 0.5, i = 0; x < b; x += 1.1 + r() * 1.6, i++) { const y = f(x) + 0.35 + r() * 0.9; if (noise(x * 0.2, seed) > -0.35) { dark(p, x, y, 0.45 + r() * 0.3, i); if (n++ === 3 && h < 0.97) { p.shape(oval(x + 0.95, y - 1.05, 0.16, 0.2, 0, 10), { fill: C.lamp, much: 2, rub: 1, step: 0.06, edge: C.lampEdge, edgeWidth: 0.05 }); p.line([[x + 0.95, y + 0.1], [x + 0.95, y - 0.85]], 0.05, C.ironEdge, 0.8, 2); p.lift(); lights.push([x + 0.95, y - 1.05, 2.6, [1, 0.62, 0.22], 0.75, 0.16]); } } else fir(p, x, y, 1.1 + r(), i + seed, 0.6); } }
    else { const c = a + 14 + 4 * r(); for (let x = a, i = 0; x < b; x += 0.8 + r() * 1.4, i++) { const y = f(x) + 0.4 + r() * 1.0, k = noise(x * 0.15, seed * 2); if (Math.abs(x - c) < 4.6) continue; if (k > 0) stump(p, x, y, 0.16 + r() * 0.08, rim, i); else fir(p, x, y, 1.0 + r() * 1.1, i + seed, 0.6); } mill(p, c, f(c) + 0.5, 0.8 + 0.75 * h, rim, body); } });
  layer(0.38, 0.6, (p, a, b, m) => { const f = (x: number) => m + 4.6 + 0.6 * Math.sin(x * 0.21 + seed * 2) + 0.2 * noise(x * 0.6, seed + 4); slope(p, a - 1, b + 1, f, m + 13, seed + 5, { fill: mix(ink('#5e4433'), ink('#2f5076'), Math.min(1, 0.2 + h)), edge: mix(ink('#e0a070'), ink('#7fa6c8'), h), much: 0.55 });
    for (let x = a + r() * 2, i = 0; x < b; x += 1.6 + r() * 3.6, i++) { const y = f(x) + 0.35 + r() * 0.7; if (home) { if (r() < 0.6) fir(p, x, y, 2.6 + r() * 2.4, i * 3 + seed, 0.4); else dark(p, x, y, 1.0 + r() * 0.3, i); } else if (r() < 0.42) logs(p, x, y, 0.24 + r() * 0.06, 2 + Math.floor(r() * 2.5), rim, i); else if (r() < 0.6) stump(p, x, y, 0.32 + r() * 0.12, rim, i); else fir(p, x, y, 2.8 + r() * 2.6, i * 3 + seed, 0.4); } });
}
const dark = (p: Pen, x: number, y: number, w: number, s: number): void => house(p, x, y, w, { far: 0.5, seed: s, lit: false, smoke: s % 4 === 0, tint: s % 2 ? C.brown : C.rock, tintEdge: s % 2 ? C.brownEdge : C.rockEdge, gable: C.brown });
function stump(p: Pen, x: number, y: number, w: number, rim: Colour, s: number): void { p.shape([[x - w * 1.25, y + 0.05], [x - w, y - w * 1.6], [x + w, y - w * 1.7], [x + w * 1.3, y + 0.05]], { fill: C.brown, much: 0.9, rub: 0.3, step: 0.07, seed: s, edge: C.brownEdge, edgeWidth: 0.035, dir: () => 1.57 }); p.shape(oval(x, y - w * 1.68, w, w * 0.36, 0, 12), { fill: rim, much: 1.1, rub: 0.5, step: 0.06, edge: rim, edgeWidth: 0.035 }); }
function logs(p: Pen, x: number, y: number, r: number, n: number, rim: Colour, s: number): void { for (let j = 0; j < n; j++) for (let i = 0; i < n + 1 - j; i++) { const X = x + (i - (n - j) / 2) * r * 2.02, Y = y - r - j * r * 1.75; p.shape(oval(X, Y, r, r, 0, 12), { fill: C.wood, much: 0.9, rub: 0.35, step: 0.06, seed: s + i, edge: rim, edgeWidth: 0.04 }); p.line(oval(X + r * 0.1, Y, r * 0.45, r * 0.45, 0, 8), 0.025, C.brown, 0.9, i, true); } p.lift(); }
/** The sawmill: closed for thirty years. Saw-toothed roofs, a chimney that does not smoke, planks nailed level over the windows. */
function mill(p: Pen, x: number, y: number, s: number, rim: Colour, body: Colour): void {
  const P = (u: number, v: number): Pt => [x + u * s, y - v * s], k = (q: Pt[], o = {}) => p.shape(q, { fill: body, rub: 0.95, much: 0.35, step: 0.08, edge: rim, edgeWidth: 0.05, dir: () => 1.57, ...o });
  k([P(2.35, 0), P(2.45, 4.3), P(2.3, 4.32), P(2.3, 4.5), P(2.98, 4.5), P(2.98, 4.32), P(2.85, 4.3), P(2.95, 0)]); k([P(-3.4, -0.2), P(-3.4, 1.7), P(-3.4, 2.6), P(-2.2, 1.75), P(-2.2, 2.6), P(-1.0, 1.75), P(-1.0, 2.6), P(0.2, 1.75), P(0.2, 2.6), P(1.4, 1.75), P(1.4, 3.3), P(2.5, 2.4), P(3.4, 1.7), P(3.4, -0.2)]);
  for (let i = 0; i < 4; i++) p.shape([P(-3.4 + i * 1.2, 2.66), P(-2.2 + i * 1.2, 1.8), P(-2.25 + i * 1.2, 1.72), P(-3.4 + i * 1.2, 2.46)], { fill: C.snowBlue, much: 1, rub: 0.4, step: 0.06, edge: C.snow, edgeWidth: 0.03 });
  for (const u of [-2.9, -1.7, -0.5, 0.7]) { k([P(u - 0.32, 0.55), P(u - 0.32, 1.25), P(u + 0.32, 1.25), P(u + 0.32, 0.55)], { fill: PAPER, much: 0, edgeWidth: 0.03 }); for (const v of [0.7, 0.9, 1.1]) p.line([P(u - 0.4, v), P(u + 0.4, v + 0.03)], 0.055 * s, C.brownEdge, 0.7, v); p.lift(); } k([P(1.75, -0.1), P(1.75, 1.3), P(2.7, 1.3), P(2.7, -0.1)], { fill: PAPER, much: 0, edgeWidth: 0.035 });
  // the slide the trunks came down
  p.line([P(-3.4, 1.3), P(-6.2, 3.0)], 0.10 * s, rim, 0.8, 1); p.line([P(-3.4, 1.05), P(-6.2, 2.75)], 0.06 * s, C.brown, 0.9, 2); for (const [u, v] of [[-4.2, 1.6], [-5.1, 2.15], [-5.9, 2.6]]) p.line([P(u, v), P(u - 0.05, -0.2)], 0.06 * s, C.brownEdge, 0.7, u); p.lift();
}
