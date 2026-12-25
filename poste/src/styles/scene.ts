// The same drawing for every style: flat shapes, back to front. Each knows its light (0 dark, 1 lit) and the way its surface runs; a style decides what to do with them.
import { noise, rng } from '../render/mesh';

export type Pt = readonly [number, number];
export type Role = 'cloud' | 'sun' | 'peakLit' | 'peakShade' | 'peakSnow' | 'peakSnowShade' | 'hill' | 'hill2' | 'wall' | 'wall2' | 'roof' | 'window' | 'wood' | 'smoke' | 'firFar' | 'fir' | 'firGold' | 'firSnow' | 'trunk'
  | 'earth' | 'stone' | 'snow' | 'post' | 'postGable' | 'door' | 'trim' | 'iron' | 'box' | 'letter' | 'lamp' | 'puff' | 'fur' | 'furBack' | 'pale' | 'pink' | 'cap' | 'badge' | 'scarf' | 'scarfBack' | 'bag' | 'eye' | 'shine' | 'burrow' | 'gorge';
export interface Shape { p: Pt[]; k: Role; light: (x: number, y: number) => number; dir: (x: number, y: number) => number; /** Lines that belong to the drawing: planks, folds, whiskers. */ lines: { p: Pt[]; w: number }[]; /** Distance: 0 in play, 1 far. */ far: number; hero?: boolean; size: number }
export const W = 32, H = 18, SUN: Pt = [18.6, 4.3];

/** A curve through points, as a hand would take it. */
export function curve(p: readonly Pt[], closed = true, k = 8): Pt[] {
  const n = p.length, o: Pt[] = [], g = (i: number) => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  for (let i = 0; i < (closed ? n : n - 1); i++) { const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2); for (let j = 0; j < k; j++) { const t = j / k, f = (q: 0 | 1) => b[q] + 0.5 * t * (c[q] - a[q] + t * (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q] + t * (3 * (b[q] - c[q]) + d[q] - a[q]))); o.push([f(0), f(1)]); } }
  if (!closed) o.push(p[n - 1]); return o;
}
/** A limb: a line with a thickness, round at its end. */
export function limb(p: readonly Pt[], w: (t: number) => number): Pt[] {
  const c = curve(p, false, 10), l: Pt[] = [], r: Pt[] = [];
  c.forEach((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(c.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / d, ny = (b[0] - a[0]) / d, s = w(i / (c.length - 1)); l.push([q[0] + nx * s, q[1] + ny * s]); r.push([q[0] - nx * s, q[1] - ny * s]); });
  const e = c[c.length - 1], f = c[c.length - 2], d = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, s = w(1), tip: Pt = [e[0] + ((e[0] - f[0]) / d) * s * 0.8, e[1] + ((e[1] - f[1]) / d) * s * 0.8];
  const b = c[0], v = Math.atan2(c[1][1] - b[1], c[1][0] - b[0]), q = w(0), start: Pt[] = [1.2, 0.8, 0.4, 0, -0.4, -0.8, -1.2].map((t) => [b[0] - Math.cos(v + t) * q * 0.75, b[1] - Math.sin(v + t) * q]);
  return [...l, tip, ...r.reverse(), ...(q > 0.16 ? start.reverse() : [])];
}
export const oval = (x: number, y: number, a: number, b = a, t = 0, n = 26): Pt[] => Array.from({ length: n }, (_, i) => { const g = (i / n) * 6.28318, u = Math.cos(g) * a, v = Math.sin(g) * b; return [x + u * Math.cos(t) - v * Math.sin(t), y + u * Math.sin(t) + v * Math.cos(t)]; });
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

export function scene(): Shape[] {
  const out: Shape[] = [];
  const add = (k: Role, p: Pt[], o: Partial<Omit<Shape, 'p' | 'k'>> = {}): Shape => { const s: Shape = { p, k, light: () => 0.5, dir: () => 0, lines: [], far: 0, size: 1, ...o }; out.push(s); return s; };

  // the sun, clouds with flat bellies
  add('sun', oval(SUN[0], SUN[1], 1.75, 1.75, 0, 60), { far: 1, light: () => 0.12 });
  const cloud = (x: number, y: number, w: number, s: number) => {
    const r = rng(s * 31 + 7), o = 0.30 + r() * 0.35, B = [[-0.40, 0.07, 0.10], [-0.24, 0.11, 0.145], [o - 0.5, 0.17, 0.19], [o - 0.26, 0.13, 0.15], [0.26, 0.09, 0.13], [0.41, 0.05, 0.085]].map(([a, h, q]) => [x + a * w, y - h * w * 0.8, q * w * (0.9 + r() * 0.2)]), top: Pt[] = [], n = 90;
    for (let i = 0; i <= n; i++) { const X = x - w / 2 + (w * i) / n; let Y = y - 0.02 * w; for (const [a, h, q] of B) { const d = Math.abs(X - a); if (d < q) Y = Math.min(Y, h - Math.sqrt(q * q - d * d) * 0.78); } top.push([X, Y]); }
    const low: Pt[] = curve([[x + w * 0.52, y - 0.01 * w], [x + w * 0.38, y + 0.035 * w], [x + w * 0.1, y + 0.02 * w], [x - w * 0.18, y + 0.045 * w], [x - w * 0.40, y + 0.02 * w], [x - w * 0.52, y - 0.01 * w]], false, 6);
    add('cloud', [...top, ...low], { far: 1, light: (xx, yy) => 1.0 - Math.max(0, yy - y + w * 0.10) * 5.5 / w + 0.12 * ((xx - x) / w), dir: () => 0, lines: [{ p: curve([[x - w * 0.34, y + 0.075 * w], [x, y + 0.062 * w], [x + w * 0.42, y + 0.075 * w]], false, 6), w: 0.05 }] });
  };
  cloud(5.6, 3.0, 5.6, 1); cloud(27.6, 2.4, 6.4, 2); cloud(12.4, 1.5, 3.4, 3); cloud(23.4, 6.3, 2.6, 5);

  // peaks: a lit face towards the sun, a face in shadow, snow that ran down the gullies
  const peak = (x: number, y: number, l: number, r: number, base: number, s: number, far: number, snow: number) => {
    const edge = (sx: number, seed: number): Pt[] => { const o: Pt[] = []; const n = 13; for (let i = 0; i <= n; i++) { const t = i / n; o.push([x + sx * (t ** 0.88) + noise(i * 0.9, seed) * 0.34 * Math.sin(t * 3.14) * Math.abs(sx) * 0.16, y + (base - y) * t + noise(i * 1.7 + 4, seed) * 0.32 * Math.sin(t * 3.14)]); } return o; };
    const L = edge(-l, s), R = edge(r, s + 9), M: Pt[] = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [x + (r - l) * 0.12 * t + (i % 2 ? 1 : -1) * 0.085 * (1 + t * 5) * (0.5 + 0.5 * noise(i, s)) + noise(i * 0.7, s + 3) * 0.9 * t, y + (base - y) * t]; });
    const toSun = (xx: number, yy: number) => 0.72 - 0.35 * ((yy - y) / (base - y)) + 0.18 * noise(xx * 1.1, yy * 1.1 + s);
    add('peakShade', [...L, ...[...M].reverse()], { far, light: (xx, yy) => 0.16 + 0.22 * noise(xx * 0.8 + s, yy * 0.8), dir: (xx, yy) => Math.atan2(base - y, -l) + 0.25 * noise(xx, yy + s) });
    add('peakLit', [...M, ...[...R].reverse()], { far, light: toSun, dir: (xx, yy) => Math.atan2(base - y, r) + 0.25 * noise(xx, yy + s) });
    const cut = (e: Pt[], seed: number): Pt[] => { const k = Math.round(snow * 13), a = e.slice(0, k + 1), b = M.slice(0, k + 2), z: Pt[] = [], p = a[a.length - 1], q = b[b.length - 1], n = 7; for (let i = 1; i < n; i++) { const t = i / n; z.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + (i % 2 ? 0.55 : -0.35) * (0.5 + 0.5 * Math.abs(noise(i * 2, seed))) * (base - y) * 0.12]); } return [...a, ...z, ...b.reverse()]; };
    add('peakSnowShade', cut(L, s + 2), { far, light: () => 0.55, dir: () => Math.atan2(base - y, -l) }); add('peakSnow', cut(R, s + 5), { far, light: () => 0.95, dir: () => Math.atan2(base - y, r) });
  };
  peak(5.4, 3.6, 6.4, 6.6, 12.2, 3, 1, 0.50); peak(26.6, 3.2, 6.6, 7.0, 12.2, 8, 1, 0.50); peak(14.2, 6.0, 4.4, 4.6, 12.2, 14, 0.85, 0.40); peak(20.9, 7.0, 3.6, 3.8, 12.2, 21, 0.8, 0.36); peak(-0.2, 6.6, 4.2, 4.8, 12.2, 27, 0.8, 0.3);

  // the valley and its village
  const hill = (k: Role, f: (x: number) => number, far: number) => add(k, [...Array.from({ length: 65 }, (_, i): Pt => [-0.5 + i * 0.52, f(-0.5 + i * 0.52)]), [33, 19], [-1, 19]], { far, light: (x, y) => 0.9 - (y - f(x)) * 0.10 + 0.1 * noise(x * 0.4, y), dir: (x) => Math.atan2(f(x + 0.2) - f(x), 0.2) });
  const h1 = (x: number) => 10.0 + 0.5 * Math.sin(x * 0.33 + 1.4) + 0.12 * noise(x * 0.8); hill('hill2', h1, 0.7);
  const small = (x: number, y: number, s: number, i: number) => { const w = 0.62 * s, h = 0.72 * s, r = 0.62 * s;
    if (i % 2) { const q: Pt[] = curve([[x + w * 0.5, y - h - r * 0.9], [x + w * 0.62, y - h - r - 0.45 * s], [x + w * 0.45, y - h - r - 0.85 * s], [x + w * 0.85, y - h - r - 1.35 * s]], false, 6); add('smoke', limb(q, (t) => (0.05 + 0.11 * t) * s), { far: 0.6, size: 0.4, light: () => 0.9 }); }
    add(i % 3 ? 'wall' : 'wall2', [[x - w, y], [x - w, y - h], [x, y - h - r], [x + w, y - h], [x + w, y]], { far: 0.6, size: 0.4, light: () => 0.25, lines: [1, 2, 3].map((k) => ({ p: [[x - w, y - h * k * 0.27], [x + w, y - h * k * 0.27]] as Pt[], w: 0.03 })) });
    add('roof', [[x - w - 0.2 * s, y - h + 0.13 * s], [x, y - h - r - 0.27 * s], [x + w + 0.2 * s, y - h + 0.13 * s], [x + w + 0.10 * s, y - h + 0.22 * s], [x, y - h - r + 0.02 * s], [x - w - 0.10 * s, y - h + 0.22 * s]], { far: 0.6, size: 0.4, light: () => 0.95 });
    for (const o of [-0.5, 0.5]) add('window', rect(x + o * w - 0.12 * s, y - h * 0.72, x + o * w + 0.12 * s, y - h * 0.34), { far: 0.6, size: 0.2, light: () => 1 }); };
  const far = (x: number, y: number, h: number, s: number, k: Role = 'firFar') => fir(x, y, h, s, k, 0.65);
  [[11.6, 0.95], [13.0, 0.8], [14.7, 1.1], [16.6, 0.9], [18.0, 1.05]].forEach(([x, s], i) => { if (i % 2) far(x + 0.9, h1(x) + 0.2, 1.5, i + 50); small(x, h1(x) + 0.45 + (i % 3) * 0.28, s, i); });
  far(12.2, h1(12) + 0.75, 1.5, 61); far(17.3, h1(17) + 0.9, 1.7, 62); far(15.7, h1(15) + 0.95, 1.3, 63);
  const h2 = (x: number) => 12.3 + 0.4 * Math.sin(x * 0.45 + 0.2) + 0.15 * noise(x * 0.9 + 9); hill('hill', h2, 0.4);
  far(13.6, h2(13.6) + 0.3, 2.0, 71); far(16.9, h2(16.9) + 0.3, 2.3, 72); far(15.4, h2(15.4) + 0.5, 1.6, 73, 'firGold');

  function fir(x: number, y: number, h: number, s: number, k: Role, dist = 0): void {
    const r = rng(s * 613 + 11), n = Math.max(4, Math.round(3.5 + h * 0.55)), Rw = h * (0.27 + r() * 0.03), tiers: { y: number; w: number; t: number }[] = [];
    add('trunk', rect(x - h * 0.03, y - h * 0.16, x + h * 0.03, y + 0.08), { far: dist, size: h * 0.1 });
    for (let i = 0; i < n; i++) tiers.push({ y: y - h * (0.10 + 0.74 * (i / n) ** 0.92), w: Rw * (1 - i / n) ** 0.85 + h * 0.03, t: h * (0.36 - 0.10 * (i / n)) });
    tiers.forEach((t, i) => {
      const jag = 4 + Math.round(t.w * 1.6), low: Pt[] = []; for (let j = 0; j <= jag * 2; j++) { const q = j / (jag * 2), a = -1 + 2 * q; low.push([x + a * t.w, t.y - Math.abs(a) ** 1.5 * -0.02 * h - (1 - a * a) * -0.10 * t.w + (j % 2 ? 0.02 : -0.14 * Math.min(1, t.w * 0.7)) * (0.7 + r() * 0.6)]); }
      const top: Pt = [x + (r() - 0.5) * 0.05, t.y - t.t], side = (sg: number): Pt[] => [0.75, 0.5, 0.25].map((q) => [x + sg * t.w * q ** 1.25 * (1 - 0.12 * Math.sin(q * 3.14)), t.y - t.t * (1 - q)] as Pt);
      const L = side(-1).reverse(), Rr = side(1);
      add(k, [top, ...L, ...low, ...Rr], { far: dist, size: Math.min(1, h * 0.15), light: (xx, yy) => 0.30 + 0.45 * ((xx - x) / t.w) - 0.30 * ((yy - t.y + t.t) / t.t - 0.5) + 0.16 * noise(xx * 2, yy * 2), dir: (xx) => 1.57 - ((xx - x) / t.w) * 1.05 });
      if (i < n) { const c = (sg: number): Pt[] => [0.78, 0.52, 0.27].map((q) => [x + sg * t.w * q ** 1.25 * 0.93, t.y - t.t * (1 - q) - 0.03] as Pt), z: Pt[] = [], m = 5 + Math.round(t.w * 1.5); for (let j = 0; j <= m; j++) { const a = -1 + (2 * j) / m; z.push([x + a * t.w * 0.72, t.y - t.t * (0.24 + 0.16 * r()) - (j % 2 ? 0.16 : 0) * t.t + a * a * 0.02]); } add('firSnow', [[top[0], top[1] - 0.05 * h * (i === n - 1 ? 1 : 0.2)], ...c(-1).reverse(), ...z, ...c(1)], { far: dist, size: Math.min(1, h * 0.13), light: (xx) => 0.8 + 0.3 * ((xx - x) / t.w), dir: (xx) => 1.57 - ((xx - x) / t.w) * 1.0 }); }
    });
  }

  // the two banks: snow on carved earth
  const bank = (x0: number, x1: number, f: (x: number) => number, s: number, cliff: [number, number]) => {
    const r = rng(s * 91 + 3), top: Pt[] = [], n = Math.ceil((x1 - x0) * 3); for (let i = 0; i <= n; i++) { const x = x0 + ((x1 - x0) * i) / n; top.push([x, f(x)]); }
    const wall = (x: number, sg: number): Pt[] => Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [x + sg * (-0.18 + 0.42 * noise(i * 0.8, s + sg) - t * 0.5), f(x) + 0.55 + (19 - f(x)) * t] as Pt; });
    const body = [...top.map(([x, y]) => [x, y + 0.35] as Pt), ...(cliff[1] ? wall(x1, 1) : [[x1, 19] as Pt]), ...(cliff[0] ? wall(x0, -1).reverse() : [[x0, 19] as Pt])];
    const wave = (x: number, y: number) => 0.34 * Math.sin(x * 0.55 + y * 0.5 + s) + 0.18 * noise(x * 0.5, y * 0.7 + s);
    const lines: Shape['lines'] = []; for (let y = f((x0 + x1) / 2) + 1.7; y < 19; y += 0.95) lines.push({ p: curve(Array.from({ length: 14 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 13; return [x, y + wave(x, y)] as Pt; }), false, 5), w: 0.07 });
    add('earth', body, { light: (x, y) => 0.34 - (y - f(x)) * 0.035 + 0.55 * Math.max(0, Math.sin((y + wave(x, y)) * 3.3)) ** 3 * (0.6 + 0.6 * noise(x * 0.6, y)) , dir: (x, y) => Math.atan2(wave(x + 0.1, y) - wave(x - 0.1, y), -0.2) + 3.14159, lines });
    for (let i = 0; i < (x1 - x0) * 0.75; i++) { const x = x0 + 0.9 + r() * (x1 - x0 - 1.8), y = f(x) + 1.6 + r() * 5, a = 0.16 + r() * 0.32; add('stone', curve(oval(x, y, a * 1.3, a, r() * 0.6, 7).map(([u, v]) => [u + (r() - 0.5) * a * 0.4, v + (r() - 0.5) * a * 0.4] as Pt), true, 4), { size: 0.3, light: (xx, yy) => 0.6 + (xx - x) / a * 0.3 - (yy - y) / a * 0.45, dir: () => 0.5 }); }
    const low: Pt[] = []; for (let i = n; i >= 0; i--) { const x = x0 + ((x1 - x0) * i) / n; low.push([x, f(x) + 0.62 + 0.30 * noise(x * 0.95, s) + 0.13 * Math.sin(x * 4.1 + s)]); }
    const lip = (x: number, sg: number): Pt[] => curve([[x, f(x)], [x + sg * 0.24, f(x) + 0.26], [x + sg * 0.17, f(x) + 0.95], [x - sg * 0.10, f(x) + 0.75]], false, 5);
    add('snow', [...top, ...(cliff[1] ? lip(x1, 1) : []), ...low, ...(cliff[0] ? lip(x0, -1).reverse() : [])], { light: (x, y) => 1.02 - (y - f(x)) * 1.05 + 0.10 * noise(x, y * 2), dir: (x) => Math.atan2(f(x + 0.2) - f(x), 0.2) });
  };
  const L = (x: number) => 12.35 + 0.22 * Math.sin(x * 0.5 + 0.6) - 0.10 * noise(x * 0.8), R = (x: number) => 10.9 + 0.12 * Math.sin(x * 0.7);
  const g = rng(41); add('gorge', [...Array.from({ length: 15 }, (_, i): Pt => [11.2 + i * 0.64, 14.15 + 0.35 * noise(i * 0.7, 5)]), [20.2, 19], [11.2, 19]], { far: 0.3, light: (x, y) => 0.62 - (y - 14.1) * 0.11 + 0.14 * noise(x * 1.6, y * 0.6), dir: () => 1.5, lines: Array.from({ length: 9 }, (_, i) => { const x = 12.2 + i * 0.85 + g() * 0.4, y = 14.7 + g() * 1.6; return { p: curve([[x, y], [x + 0.12, y + 0.8], [x - 0.10, y + 1.7 + g()]], false, 5), w: 0.05 }; }) });
  add('snow', [...Array.from({ length: 29 }, (_, i): Pt => [11.2 + i * 0.32, 14.02 + 0.35 * noise(i * 0.35, 5) - 0.05]), ...Array.from({ length: 29 }, (_, i): Pt => [20.2 - i * 0.32, 14.42 + 0.30 * noise((28 - i) * 0.9, 7) + (i % 5 === 2 ? 0.25 : 0)])], { far: 0.3, light: () => 0.55 });
  fir(1.0, 12.6, 7.6, 1, 'fir'); fir(4.1, 12.6, 6.0, 2, 'fir'); fir(9.0, 12.5, 4.4, 3, 'fir'); fir(6.5, 12.6, 2.8, 4, 'firGold'); fir(2.7, 12.7, 2.3, 5, 'fir');
  fir(20.9, 11.1, 4.6, 6, 'fir'); fir(30.6, 11.1, 6.8, 7, 'fir');

  // the post office, flat to us
  const hx = 25.8, hy = 11.1, w = 2.55, hh = 2.45, rise = 2.25;
  add('smoke', limb([[hx + 1.45, hy - hh - 1.9], [hx + 1.7, hy - hh - 2.5], [hx + 1.55, hy - hh - 3.1], [hx + 1.95, hy - hh - 3.8], [hx + 2.0, hy - hh - 4.4]], (t) => 0.10 + 0.30 * t + 0.07 * Math.abs(Math.sin(t * 9))), { light: (xx) => 0.75 + 0.2 * (xx - hx - 1.6), size: 0.6, far: 0.2, dir: () => 1.2 });
  add('wood', rect(hx + 1.18, hy - hh - 1.75, hx + 1.72, hy - hh - 0.7), { light: () => 0.35, size: 0.4 }); add('snow', curve([[hx + 1.08, hy - hh - 1.7], [hx + 1.15, hy - hh - 1.98], [hx + 1.75, hy - hh - 1.98], [hx + 1.82, hy - hh - 1.7]], true, 5), { size: 0.4, light: () => 1 });
  const planks = (n: number, a: number, b: number) => Array.from({ length: n }, (_, i) => ({ p: [[hx - w, a + ((b - a) * (i + 1)) / (n + 1)], [hx + w, a + ((b - a) * (i + 1)) / (n + 1)]] as Pt[], w: 0.05 }));
  add('post', rect(hx - w, hy - hh, hx + w, hy), { light: (x, y) => 0.30 + 0.14 * noise(x * 0.8, Math.floor((y - hy) / 0.31)) - (x - hx) * 0.04, dir: () => 0, lines: planks(7, hy - hh, hy) });
  add('postGable', [[hx - w, hy - hh], [hx, hy - hh - rise], [hx + w, hy - hh]], { light: () => 0.55, dir: () => 1.57, lines: Array.from({ length: 9 }, (_, i) => { const x = hx - w + (2 * w * (i + 1)) / 10; return { p: [[x, hy - hh], [x, hy - hh - rise * (1 - Math.abs(x - hx) / w)]] as Pt[], w: 0.045 }; }) });
  add('trim', [[hx - w - 0.5, hy - hh + 0.36], [hx, hy - hh - rise - 0.12], [hx + w + 0.5, hy - hh + 0.36], [hx + w + 0.36, hy - hh + 0.52], [hx, hy - hh - rise + 0.22], [hx - w - 0.36, hy - hh + 0.52]], { size: 0.4, light: () => 0.5 });
  { const top: Pt[] = [], low: Pt[] = []; for (let i = 0; i <= 20; i++) { const a = -1 + i / 10, x = hx + a * (w + 0.58), y = hy - hh + 0.42 - (rise + 0.56) * (1 - Math.abs(a)); top.push([x, y - 0.42 - 0.08 * noise(i * 0.8, 3) + (Math.abs(a) > 0.95 ? 0.16 : 0) + (Math.abs(a) < 0.06 ? 0.12 : 0)]); low.push([x, y + 0.03 + 0.09 * noise(i * 1.3, 8)]); } add('snow', [...top, ...low.reverse()], { light: (x, y) => 0.95 - Math.max(0, hx - x) * 0.06 - 0.15 * noise(x, y), dir: (x) => (x < hx ? -0.75 : 0.75) }); }
  const win = (x: number, y: number, a: number, b: number) => { add('trim', rect(x - a - 0.10, y - b - 0.10, x + a + 0.10, y + b + 0.12), { size: 0.3, light: () => 0.9 }); add('window', rect(x - a, y - b, x + a, y + b), { size: 0.4, light: () => 1, lines: [{ p: [[x - a * 0.35, y - b], [x - a * 0.55, y], [x - a * 0.95, y + b * 0.5]], w: 0.04 }, { p: [[x + a * 0.35, y - b], [x + a * 0.55, y], [x + a * 0.95, y + b * 0.5]], w: 0.04 }] }); add('snow', curve([[x - a - 0.18, y + b + 0.14], [x - a, y + b - 0.02], [x + a, y + b - 0.02], [x + a + 0.18, y + b + 0.14]], true, 4), { size: 0.3, light: () => 1 }); };
  win(hx + 1.2, hy - 1.35, 0.46, 0.44); win(hx, hy - hh - 0.85, 0.32, 0.36);
  add('trim', rect(hx - 1.52, hy - 2.06, hx - 0.38, hy), { size: 0.4, light: () => 0.9 }); add('door', rect(hx - 1.42, hy - 1.96, hx - 0.48, hy), { size: 0.5, light: () => 0.35, dir: () => 1.57, lines: [0.33, 0.66].map((t) => ({ p: [[hx - 1.42 + 0.94 * t, hy - 1.96], [hx - 1.42 + 0.94 * t, hy]] as Pt[], w: 0.035 })) }); add('window', rect(hx - 1.17, hy - 1.72, hx - 0.73, hy - 1.18), { size: 0.3, light: () => 1 }); add('badge', oval(hx - 0.62, hy - 0.92, 0.065), { size: 0.1 });
  // lantern and yellow box
  add('iron', limb([[20.0 + 2.0, 11.15], [22.0, 8.35]], () => 0.055), { size: 0.2, light: () => 0.2 }); add('lamp', oval(22.0, 7.95, 1.05, 1.05, 0, 40), { size: 1, light: () => 1 }); add('window', [[21.80, 7.72], [22.20, 7.72], [22.13, 8.26], [21.87, 8.26]], { size: 0.3, light: () => 1 }); add('iron', [[21.66, 7.74], [21.9, 7.46], [22.1, 7.46], [22.34, 7.74]], { size: 0.2, light: () => 0.2 }); add('iron', rect(21.82, 8.24, 22.18, 8.36), { size: 0.1 });
  add('snow', curve([[21.62, 7.68], [21.84, 7.36], [22.16, 7.36], [22.38, 7.68]], true, 5), { size: 0.3, light: () => 1 });
  bank(18.9, 33, R, 9, [1, 0]); bank(-1, 12.7, L, 4, [0, 1]); bank(14.2, 17.0, (x) => 15.9 + 0.06 * Math.sin(x * 2), 13, [1, 1]);
  add('iron', limb([[23.05 - 0.2, 11.2], [22.85, 10.2]], () => 0.05), { size: 0.1 }); add('box', curve([[22.52, 10.32], [22.52, 9.62], [22.64, 9.46], [23.06, 9.46], [23.18, 9.62], [23.18, 10.32]], true, 2), { size: 0.4, light: () => 0.6, lines: [{ p: [[22.66, 9.78], [23.04, 9.78]], w: 0.07 }] }); add('snow', curve([[22.46, 9.52], [22.62, 9.28], [23.08, 9.28], [23.24, 9.52]], true, 5), { size: 0.3, light: () => 1 });

  // the trail he swam under the snow, the burst, the leap
  add('puff', [...Array.from({ length: 13 }, (_, i): Pt => { const t = i / 12; return [6.2 + 4.4 * t, L(6.2 + 4.4 * t) + 0.02 - 0.24 * Math.sin(t * 3.14) - 0.09 * Math.abs(Math.sin(t * 18))]; }), [10.7, 12.75], [6.2, 12.6]], { size: 0.5, light: () => 0.95, lines: [] });
  const r = rng(77);
  const chunk = (x: number, y: number, s: number) => add('puff', curve(oval(x, y, s, s * 0.86, r() * 3, 8).map(([u, v]) => [u + (r() - 0.5) * s * 0.4, v + (r() - 0.5) * s * 0.4] as Pt), true, 4), { size: s, light: (xx, yy) => 0.85 + 0.5 * (xx - x) / s - 0.5 * (yy - y) / s, dir: () => 0.8 });
  for (let i = 0; i < 46; i++) { const a = -2.75 + r() * 2.3, q = 0.5 + 3.0 * r() ** 1.5, near = 1 - Math.abs(a + 0.95) * 0.35; chunk(10.75 + Math.cos(a) * q * near, 12.35 + Math.sin(a) * q * near, 0.045 + 0.20 * r() ** 2 * (1.25 - q / 3.6)); }
  // a crown of torn snow round the hole
  { const o: Pt[] = [], n = 11; for (let i = 0; i <= n; i++) { const t = i / n, a = -3.0 + 2.75 * t, k = 1.05 + 1.15 * Math.exp(-(((t - 0.68) / 0.2) ** 2)); o.push([10.7 + Math.cos(a) * 1.0 * k, 12.55 + Math.sin(a) * 0.95 * k]); if (i < n) { const b = a + 0.12; o.push([10.7 + Math.cos(b) * 0.66 * k, 12.52 + Math.sin(b) * 0.62 * k]); } } add('puff', [...curve([...o], false, 5), [11.7, 12.8], [9.7, 12.8]], { size: 0.8, light: (x, y) => 0.55 + (x - 10.7) * 0.32 - (y - 12) * 0.35, dir: (x, y) => Math.atan2(y - 12.9, x - 10.7) }); }
  for (let i = 0; i < 9; i++) chunk(9.7 + r() * 2.1, 12.45 + r() * 0.15, 0.12 + r() * 0.17);
  hare((k, p, o) => add(k, p, { ...o, hero: true }), 14.55, 7.85, 1.22, -0.13);
  return out;
}

/** Léon in full leap. Drawn by hand in his own frame, then placed. */
function hare(add: (k: Role, p: Pt[], o?: Partial<Omit<Shape, 'p' | 'k'>>) => void, X: number, Y: number, S: number, tilt: number): void {
  const c = Math.cos(tilt), s = Math.sin(tilt), T = (p: Pt[]): Pt[] => p.map(([x, y]) => [X + (x * c - y * s) * S, Y + (x * s + y * c) * S]);
  const back = (_x: number, y: number) => 0.75 - (y - Y + 0.6 * S) * 0.65, line = (p: Pt[], w = 0.035) => ({ p: T(p), w });
  const fur = { light: back, dir: () => 3.14159 + tilt - 0.05, size: 0.6 };
  // what the wind takes, behind
  add('scarfBack', T(limb([[0.80, -0.50], [0.05, -0.72], [-0.75, -0.42], [-1.55, -0.62], [-2.15, -0.34]], (t) => 0.10 + 0.07 * t)), { size: 0.4, light: () => 0.15, dir: () => 3.1 });
  add('furBack', T(limb([[-0.45, 0.10], [-0.95, 0.52], [-1.55, 0.66], [-2.05, 0.62]], (t) => 0.32 * (1 - t) + 0.10)), { ...fur, light: () => 0.12 }); add('furBack', T(limb([[0.55, 0.02], [0.98, 0.42], [1.45, 0.46]], (t) => 0.17 * (1 - t) + 0.09)), { ...fur, light: () => 0.12 });
  add('furBack', T(limb([[1.08, -0.98], [0.78, -1.40], [0.36, -1.72], [-0.02, -1.86]], (t) => 0.05 + 0.14 * Math.sin(3.14 * Math.min(1, t * 0.95 + 0.06)))), { ...fur, light: () => 0.12 });
  add('pale', T(curve([[-1.02, -0.36], [-1.28, -0.34], [-1.36, -0.10], [-1.14, 0.06], [-0.88, -0.06]], true, 6)), { size: 0.3, light: () => 1, dir: () => 2.6 });
  // body, the near legs
  add('fur', T(curve([[0.86, -0.56], [0.30, -0.66], [-0.40, -0.58], [-0.95, -0.28], [-1.02, 0.08], [-0.66, 0.34], [-0.05, 0.30], [0.55, 0.22], [0.96, -0.05]], true, 8)), fur);
  add('pale', T(curve([[-0.45, 0.30], [0.0, 0.17], [0.55, 0.06], [0.96, -0.14], [0.90, 0.06], [0.55, 0.23], [-0.05, 0.31]], true, 6)), { size: 0.3, light: () => 1 });
  add('fur', T(limb([[-0.62, -0.02], [-1.20, 0.30], [-1.85, 0.34], [-2.45, 0.12]], (t) => 0.40 * (1 - t) ** 1.1 + 0.105)), { ...fur, lines: [line([[-0.35, 0.10], [-0.62, 0.32], [-0.98, 0.40]])] }); add('pale', T(limb([[-2.02, 0.29], [-2.46, 0.11]], (t) => 0.095 + 0.02 * t)), { size: 0.2, light: () => 1 });
  add('fur', T(limb([[0.62, -0.10], [1.14, 0.18], [1.70, 0.04]], (t) => 0.20 * (1 - t) + 0.10)), fur); add('pale', T(limb([[1.52, 0.10], [1.72, 0.03]], () => 0.105)), { size: 0.2, light: () => 1 });
  // strap, letter, bag
  add('bag', T(limb([[0.62, -0.60], [0.35, -0.25], [0.02, 0.02]], () => 0.045)), { size: 0.1, light: () => 0.2 });
  add('letter', T([[-0.20, -0.32], [0.36, -0.24], [0.30, 0.12], [-0.26, 0.04]]), { size: 0.2, light: () => 1 }); add('scarf', T(oval(0.09, -0.19, 0.055)), { size: 0.08, light: () => 0.2 });
  add('bag', T(curve([[-0.42, -0.09], [0.36, 0.02], [0.30, 0.50], [-0.46, 0.40]], true, 5)), { size: 0.4, light: () => 0.4, dir: () => 0.1, lines: [line([[-0.44, 0.16], [-0.05, 0.27], [0.33, 0.26]], 0.045)] }); add('badge', T(oval(-0.04, 0.27, 0.05)), { size: 0.08 });
  // head
  add('fur', T(curve([[0.92, -0.92], [1.10, -1.16], [1.42, -1.10], [1.68, -0.86], [1.90, -0.66], [1.86, -0.50], [1.58, -0.36], [1.18, -0.36], [0.92, -0.56]], true, 7)), fur);
  add('pale', T(curve([[1.52, -0.60], [1.74, -0.66], [1.89, -0.60], [1.84, -0.49], [1.58, -0.37], [1.24, -0.38], [1.28, -0.52]], true, 6)), { size: 0.3, light: () => 1, lines: [line([[1.60, -0.52], [1.98, -0.42]], 0.018), line([[1.58, -0.48], [1.92, -0.28]], 0.018), line([[1.82, -0.53], [1.70, -0.46], [1.58, -0.47]], 0.028)] });
  add('pink', T(oval(1.885, -0.615, 0.055, 0.045)), { size: 0.08 }); add('pale', T(oval(1.44, -0.80, 0.135, 0.15, 0.1)), { size: 0.12, light: () => 1 }); add('eye', T(oval(1.475, -0.79, 0.092, 0.115, 0.1)), { size: 0.1, light: () => 0 }); add('shine', T(oval(1.505, -0.84, 0.030)), { size: 0.05, light: () => 1 });
  add('fur', T(limb([[1.02, -1.02], [0.58, -1.22], [0.05, -1.34], [-0.48, -1.20]], (t) => 0.05 + 0.155 * Math.sin(3.14 * Math.min(1, t * 0.95 + 0.06)))), fur); add('pink', T(limb([[0.84, -1.10], [0.52, -1.21], [0.08, -1.31], [-0.28, -1.24]], (t) => 0.015 + 0.075 * Math.sin(3.14 * Math.min(1, t * 0.95 + 0.04)))), { size: 0.2, light: () => 0.7 });
  // cap
  add('cap', T(curve([[0.93, -1.06], [0.88, -1.30], [1.12, -1.40], [1.44, -1.34], [1.50, -1.08], [1.22, -1.04]], true, 4)), { size: 0.3, light: (x, y) => 0.7 - (y - Y + 1.6) * 0.8, lines: [line([[0.93, -1.14], [1.22, -1.12], [1.49, -1.15]], 0.05)] }); add('cap', T([[1.38, -1.10], [1.52, -1.10], [1.80, -0.95], [1.74, -0.90], [1.42, -1.00]]), { size: 0.2, light: () => 0.1 }); add('badge', T(oval(1.40, -1.20, 0.06, 0.07)), { size: 0.08 });
  // the scarf in front
  add('scarf', T(limb([[0.70, -0.50], [-0.10, -0.98], [-0.95, -0.82], [-1.75, -1.14], [-2.62, -0.86]], (t) => 0.12 + 0.09 * t)), { size: 0.5, light: (x, y) => 0.30 + 0.35 * Math.sin((x + y * 0.4) * 5), dir: () => 1.57, lines: [line([[0.30, -0.78], [-0.10, -0.92], [-0.55, -0.90]]), line([[-1.10, -0.90], [-1.65, -1.08], [-2.10, -1.02]])] });
  add('scarf', T(limb([[0.74, -0.86], [0.80, -0.60], [0.96, -0.36], [1.20, -0.26]], (t) => 0.17 - 0.03 * t)), { size: 0.4, light: () => 0.35, dir: () => 0.4, lines: [line([[0.66, -0.62], [0.90, -0.44], [1.06, -0.22]])] });
}
export function flakes(n: number, seed: number): { x: number; y: number; r: number }[] { const r = rng(seed); return Array.from({ length: n }, () => ({ x: r() * W, y: r() * H, r: 0.025 + 0.075 * r() ** 2.2 })); }
