// What the set is built with: snow over stacked card, felt firs, wooden houses, mountains cut layer by layer.
import type { Lamp } from '../render/index';
import { chain, ID, move, noise, rng, ry, rz, size, type Mat, type Matter, type Mesh, type P2, type V3 } from '../render/mesh';

export const SNOW = 0xf4f3f8;
const mix = (a: number, b: number, t: number): number => { const c = (s: number) => Math.round(((a >> s) & 255) * (1 - t) + ((b >> s) & 255) * t) << s; return c(16) | c(8) | c(0); };

/** A length walked slowly near its two ends, so that round edges are really round. */
const eased = (u: number, len: number, r: number, k = 0.14): number => { const q = (v: number) => r * (1 - Math.cos((v / k) * Math.PI / 2)); return u < k ? q(u) : u > 1 - k ? len - q(1 - u) : r + ((u - k) / (1 - 2 * k)) * (len - 2 * r); };

export interface Land { x0: number; x1: number; z0: number; z1: number; /** Height of the snow. */ top: (x: number) => number; /** Lowest card. */ foot: number; seed?: number; deep?: number; tones?: number[]; dents?: [number, number, number, number][]; back?: (z: number) => number }
/** Snow on a block of stacked sheets, as model makers build ground. */
export function land(m: Mesh, l: Land): void {
  const s = l.seed ?? 1, deep = l.deep ?? 0.62, r = 0.75, W = l.x1 - l.x0, D = l.z1 - l.z0, tones = l.tones ?? [0x9a7a5c, 0x7d6a63, 0xb0906a, 0x6d5f68, 0x8f6f58, 0xa38a72];
  const h = (x: number, z: number) => {
    const kx = Math.max(0, 1 - Math.min(x - l.x0, l.x1 - x) / r), kz = Math.max(0, 1 - (z - l.z0) / r), k = Math.min(1, Math.hypot(kx, kz));
    let y = l.top(x) + (l.back?.(z) ?? 0) + 0.10 * noise(x * 0.55 + s, z * 0.6) * Math.min(1, z * 0.3 + 0.6) + 0.035 * noise(x * 1.9, z * 1.9 + s) + (deep + 0.22 * noise(x * 0.8 + s * 3)) * (1 - Math.sqrt(1 - k * k));
    for (const [a, b, q, d] of l.dents ?? []) { const e = Math.hypot(x - a, (z - b) * 1.1) / q; if (e < 1.6) y += d * (Math.exp(-e * e * 3) - 0.35 * Math.exp(-14 * (e - 1.05) * (e - 1.05))); }
    return y;
  };
  m.at(ID).mat('snow', SNOW).sheet(Math.ceil(W * 9), Math.ceil(24 + D * 4), (u, v) => { const x = l.x0 + eased(u, W, r, Math.min(0.2, 1.1 / W)), z = l.z0 + D * v * v * 0.6 + (v * 0.4) * D; return [x, h(x, l.z0 + eased(Math.min(1, (z - l.z0) / D), D, r)), l.z0 + eased(Math.min(1, (z - l.z0) / D), D, r)]; }, true);
  // the sheets
  const rnd = rng(s * 977 + 5); let y = -99, k = 0;
  for (let x = l.x0; x < l.x1; x += 0.5) y = Math.max(y, l.top(x)); y += deep * 0.86;
  while (y < l.foot) {
    const t = 0.20 + rnd() * 0.24, out: P2[] = [], back: P2[] = [], push = -0.05 + 0.24 * rnd() - Math.min(0.5, k * 0.035), n = Math.ceil(W * 2.2);
    const side = (e: number, z: number) => 0.30 + 0.32 * noise(z * 0.7 + e * 9, k * 0.45 + s) + push * 0.8;
    for (let i = 0; i <= n; i++) { const x = l.x0 + (W * i) / n; out.push([Math.min(l.x1 - side(1, 0), Math.max(l.x0 + side(0, 0), x)), l.z0 + 0.34 + push + 0.34 * noise(x * 0.75 + s, k * 0.4) + 0.10 * noise(x * 2.7, k + s)]); }
    for (let i = 0; i <= 8; i++) { const z = l.z0 + 0.8 + ((l.z1 - l.z0 - 0.8) * i) / 8; back.push([l.x1 - side(1, z), z]); }
    for (let i = 8; i >= 0; i--) { const z = l.z0 + 0.8 + ((l.z1 - l.z0 - 0.8) * i) / 8; back.push([l.x0 + side(0, z), z]); }
    // only where the snow above leaves room for it
    const c = tones[Math.floor(rnd() * tones.length)];
    m.mat('card', c); plateLong(m, [...out, ...back], y, t + 0.012, mix(c, SNOW, 0.35));
    y += t; k++;
  }
}
/** Like Mesh.plate, for long outlines: the top is a strip near the edge only (nobody sees the rest). */
function plateLong(m: Mesh, line: P2[], y: number, t: number, _top: number): void {
  const n = line.length; let area = 0; for (let i = 0; i < n; i++) { const a = line[i], b = line[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1, N = line.map((_, i) => { const a = line[(i + n - 1) % n], b = line[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [((b[1] - a[1]) / l) * s, (-(b[0] - a[0]) / l) * s] as const; });
  const e = 0.02;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = line[i], b = line[j], p = N[i], q = N[j];
    const v = (o: P2, w: readonly [number, number], yy: number, inn: number, ny: number) => m.v(o[0] - w[0] * inn, yy, o[1] - w[1] * inn, w[0] * (1 - Math.abs(ny)), ny, w[1] * (1 - Math.abs(ny)));
    v(a, p, y + e, 0, 0); v(b, q, y + e, 0, 0); v(b, q, y + t, 0, 0); v(a, p, y + e, 0, 0); v(b, q, y + t, 0, 0); v(a, p, y + t, 0, 0);
    v(a, p, y, e, -0.7); v(b, q, y, e, -0.7); v(b, q, y + e, 0, -0.7); v(a, p, y, e, -0.7); v(b, q, y + e, 0, -0.7); v(a, p, y + e, 0, -0.7);
    v(a, p, y, 1.1, -1); v(b, q, y, 1.1, -1); v(b, q, y, e, -1); v(a, p, y, 1.1, -1); v(b, q, y, e, -1); v(a, p, y, e, -1);
  }
}

/** Noise around a circle, without a seam. */
const round = (a: number, f: number, s: number): number => noise(Math.cos(a) * f + s * 1.37, Math.sin(a) * f + s * 0.71 + 4);
/** A fir of felt: skirts of cut wool one over the other, with the snow that stayed on them. */
export function fir(m: Mesh, x: number, y: number, z: number, h: number, colour: number, seed: number, snow = 1, lean = 0, sewn = false): void {
  const r = rng(seed * 7919 + 3), n = Math.max(4, Math.round(3.6 + h * 0.62)), R = h * (0.235 + r() * 0.05), base = chain(move(x, y, z), rz(lean + (r() - 0.5) * 0.05), ry(r() * 6)), fl = Math.min(0.42, 0.055 * h + 0.03);
  m.at(base).mat('wood', 0x5f4636).limb([[0, 0.2, 0], [0, -h * 0.3, 0]], () => h * 0.032 + 0.03, 9);
  for (let i = 0; i < n; i++) {
    const t = i / n, y0 = -h * (0.10 + 0.80 * t), len = (h * 1.5) / n, rad = R * (1 - t) ** 0.86 + h * 0.022, ph = r() * 9, f = 7 + Math.floor(r() * 3), c = mix(colour, r() < 0.5 ? 0x1f3a3c : 0x6f8a5a, r() * 0.24);
    const wave = (a: number, v: number): P2 => [v * v * rad * (0.10 * Math.sin(a * f + ph) + 0.10 * round(a, 1.3, i * 2.1 + seed)), v * v * rad * (0.16 * Math.sin(a * f + ph + 0.8) + 0.16 * round(a, 1.7, i * 3.3 + 7 + seed))];
    m.mat('felt', c, fl).lathe(0, y0, 0, (v) => (v < 0.8 ? [0.02 + rad * (v / 0.8) ** 1.12, -len * (1 - v / 0.8)] : [rad * (1 - (v - 0.8) * 1.6), (v - 0.8) * 0.4 * rad]), 40, 9, wave);
    if (sewn) { // a row of stitches along the hem, in lighter wool
      const thread = mix(colour, 0xf2e2b8, 0.62), k = Math.round(rad * 9) + 6; m.mat('card', thread);
      for (let q = 0; q < k; q++) { const a = (q / k) * 6.28318, on = (aa: number, v: number): V3 => { const w = wave(aa, v), kk = rad * (v / 0.8) ** 1.12 + w[0] + 0.02 + fl * 0.55; return [kk * Math.cos(aa), y0 - len * (1 - v / 0.8) + w[1] - 0.02 - fl * 0.45, kk * Math.sin(aa)]; }; const d = 3.4 / k; m.limb([on(a, 0.70), on(a + d * 0.5, 0.705), on(a + d, 0.70)], (t) => (t < 0.02 || t > 0.98 ? 0.004 : 0.010 * h ** 0.5 + 0.004), 5, 1, 2); }
    }
    if (snow > 0) { // it lies on the wool, follows its folds, and stops where it slid
      const reach = (a: number) => snow * (0.74 + 0.19 * round(a, 1.1, ph + i * 3 + seed) + 0.07 * Math.sin(a * f + ph)), th = 0.05 + 0.028 * h ** 0.7;
      m.mat('snow', SNOW).sheet(44, 11, (u, v) => { const a = u * 6.28318, k = Math.min(1, v / 0.8), e = 0.8 * reach(a) * k + (v > 0.8 ? 0.02 : 0), w = wave(a, e), d = th * (v < 0.8 ? Math.sqrt(Math.max(0, 1 - k ** 5)) * 0.9 + 0.12 : 0.12 - (v - 0.8) * 0.9) + fl * 0.32, q = rad * (e / 0.8) ** 1.12 + w[0] + d * 0.55; return [q * Math.cos(a), y0 - len * (1 - e / 0.8) + w[1] - d * 0.83, q * Math.sin(a)]; }, true);
    }
  }
  m.at(ID);
}

/** Mountains as relief maps are made: sheet on sheet, each cut a little smaller. */
export function mountain(m: Mesh, x: number, y: number, z: number, R: number, h: number, seed: number, low: number, high: number, snowAt = 0.45, layers = 22): void {
  const t = h / layers; m.at(ID);
  for (let k = 0; k < layers; k++) {
    // steep near the top, spread at the foot; ribs run down from it, and each sheet slides a little from the last
    const u = k / layers, rad = R * ((1 - u) ** 1.75 * 0.95 + 0.012 + 0.10 * (1 - u)), line: P2[] = [], n = 72, sx = noise(u * 1.6, seed) * R * 0.20 * (0.3 + u), sz = noise(u * 2.2 + 5, seed) * R * 0.10;
    for (let i = 0; i < n; i++) { const a = (i / n) * 6.28318, c = Math.cos(a), s = Math.sin(a), rib = 1 - Math.abs(round(a, 1.2, seed * 2.3 + u * 0.8)) * 1.5, q = 0.82 + 0.34 * rib + 0.26 * noise(c * 1.3 + seed * 3, s * 1.3 + u) + 0.13 * round(a, 3.1, u * 3 + seed) + 0.05 * round(a, 7, k * 0.8 + seed); line.push([x + sx + c * rad * q, z + sz + s * rad * q * 0.75]); }
    const w = Math.min(1, Math.max(0, (u - snowAt + 0.16 * noise(k * 0.55, seed)) * 5)), body = mix(mix(low, high, 0.5 + 0.5 * noise(k * 0.9, seed + 4)), SNOW, w);
    m.mat('card', body).plate(line, y - (k + 1) * t, t * 1.02, undefined, { matter: 'snow', colour: SNOW });
  }
}

/** Snow resting on two slopes: a thick soft fold. */
function roofSnow(m: Mesh, w: number, rise: number, z0: number, z1: number, thick: number, seed: number): void {
  const run = Math.hypot(w, rise), nx = rise / run, ny = -w / run;
  m.mat('snow', SNOW).sheet(56, 14, (u, v) => {
    const z = z0 + eased(v, z1 - z0, 0.22, 0.25), e = Math.min(1, Math.min(z - z0, z1 - z) / 0.22), th = thick * (0.15 + 0.85 * Math.sqrt(1 - (1 - e) ** 2)) * (1 + 0.22 * noise(u * 5 + seed, z * 0.9));
    // from the left eave, over the ridge, to the right eave
    const a = (u - 0.5) * 2, k = Math.min(1, Math.abs(a) / 0.9), s = Math.sign(a) || 1, d = k * run, end = Math.max(0, (Math.abs(a) - 0.9) / 0.1), sag = 0.07 * noise(z * 1.3 + s * 4, seed);
    const soft = Math.min(1, d / 0.35), px = (d / run) * w, py = -rise + (d / run) * rise, lift = th * Math.cos(end * 1.5708), out = th * 0.62 * Math.sin(Math.min(1, end) * 1.5708) + (k > 0.8 ? sag * (k - 0.8) * 5 : 0);
    return [s * (px + nx * lift * soft + (w / run) * out), py + ny * lift * (1 - 0.0 * soft) - 0.05 * (1 - soft) + (rise / run) * out, z];
  }, true);
}

export interface House { x: number; y: number; z: number; w: number; h: number; d: number; wall: number; trim: number; seed: number; lit?: number; turn?: number; scale?: number; smoke?: boolean; door?: boolean; lamps?: Lamp[] }
/** A chalet, gable to us. Windows have a curtain and one upright, never a cross. */
export function house(m: Mesh, o: House): void {
  const r = rng(o.seed * 131 + 9), k = o.scale ?? 1, base: Mat = chain(move(o.x, o.y, o.z), ry(o.turn ?? 0), size(k)), w = o.w / 2, rise = w * 0.82, lit = o.lit ?? 1;
  m.at(base).mat('card', 0x8b8791).box(-w - 0.06, -0.55, -0.06, w + 0.06, 0.5, o.d, 0.05);
  // planks, one by one
  const n = Math.round(o.h / 0.27); for (let i = 0; i < n; i++) { const y1 = -0.5 - (i * (o.h - 0.5)) / n, c = mix(o.wall, 0x3a2418, r() * 0.35); m.mat('wood', c).box(-w - r() * 0.03, y1 - (o.h - 0.5) / n + 0.012, -r() * 0.03, w + r() * 0.03, y1, o.d, 0.02); }
  const g = 9; for (let i = 0; i < g; i++) { const a = -w + (2 * w * i) / g, b = a + (2 * w) / g - 0.015, top = (q: number) => -o.h - rise * (1 - Math.abs(q) / w); m.mat('wood', mix(o.trim, 0x3a2418, 0.1 + r() * 0.35)); const pts: V3[] = [[a, -o.h, 0], [b, -o.h, 0], [b, top(b), 0], [a, top(a), 0]]; if (a < 0 && b > 0) { m.quad([a, -o.h, 0], [b, -o.h, 0], [b, top(b), 0], [a, top(a), 0], [0, 0, -1]).tri([a, top(a), 0], [b, top(b), 0], [0, -o.h - rise, 0], [0, 0, -1]); } else m.quad(pts[0], pts[1], pts[2], pts[3], [0, 0, -1]); }
  // roof boards, then the snow
  const over = 0.42, W = w + over, R = rise * (W / w), dy = -o.h + (R - rise);
  for (const s of [-1, 1]) { m.mat('wood', 0x54382a); const a: V3 = [0, dy - R - 0.02, 0], b: V3 = [s * W, dy, 0], f = -0.42, e = o.d + 0.3, t = 0.13; const n3: V3 = [s * R, -W, 0];
    m.quad([a[0], a[1], f], [b[0], b[1], f], [b[0], b[1], e], [a[0], a[1], e], n3).quad([a[0], a[1], f], [b[0], b[1], f], [b[0], b[1] + t, f], [a[0], a[1] + t, f], [0, 0, -1]).quad([b[0], b[1], f], [b[0], b[1] + t, f], [b[0], b[1] + t, e], [b[0], b[1], e], [s, 0.3, 0]).quad([a[0], a[1] + t, f], [b[0], b[1] + t, f], [b[0], b[1] + t, e], [a[0], a[1] + t, e], [-s * R, W, 0]);
    // cut edge of the gable: little scallops
    for (let i = 1; i < 11; i++) { const q = i / 11; m.mat('wood', o.trim).blob(s * W * q, dy - R * (1 - q) + t + 0.02, f + 0.01, 0.062, 0.075, 0.03, 0, 6); } }
  m.at(chain(base, move(0, dy, 0))); roofSnow(m, W + 0.04, R, -0.50, o.d + 0.36, 0.30, o.seed);
  // windows
  const win = (x: number, y: number, a: number, b: number) => {
    m.at(chain(base, move(x, y, 0))); m.mat('glow', 0xffb257, 0.30 * lit + 0.02).box(-a, -b, -0.035, a, b, -0.02, 0.004); m.mat('glow', 0xff9a48, 0.16 * lit + 0.01); for (const s of [-1, 1]) m.box(s < 0 ? -a : a * 0.45, -b, -0.045, s < 0 ? -a * 0.45 : a, b * 0.9, -0.036, 0.004);
    m.mat('wood', 0xe9dcc6); m.box(-a - 0.07, -b - 0.07, -0.10, a + 0.07, -b, -0.01, 0.012).box(-a - 0.07, b, -0.14, a + 0.07, b + 0.07, -0.01, 0.012).box(-a - 0.07, -b, -0.10, -a, b, -0.01, 0.012).box(a, -b, -0.10, a + 0.07, b, -0.01, 0.012).box(-0.016, -b, -0.07, 0.016, b, -0.03, 0.004);
    m.mat('wood', o.trim); for (const s of [-1, 1]) m.box(s < 0 ? -a - 0.07 - a * 0.95 : a + 0.09, -b - 0.03, -0.07, s < 0 ? -a - 0.09 : a + 0.07 + a * 0.95, b + 0.03, -0.02, 0.015);
    m.mat('snow', SNOW).blob(0, b - 0.005, -0.10, a + 0.08, 0.06, 0.07, 0.08, 10);
    if (o.lamps && lit > 0) o.lamps.push({ x: o.x + (x * Math.cos(o.turn ?? 0)) * k, y: o.y + y * k, z: o.z - 0.75 * k, colour: [1, 0.52, 0.20], power: 1.7 * lit * k, reach: 4.6 * k });
  };
  if (o.door) {
    m.at(base).mat('wood', o.trim).box(-0.42 - w * 0.36, -1.72, -0.07, 0.42 - w * 0.36, -0.12, 0, 0.02); m.mat('wood', 0xe9dcc6).box(-0.50 - w * 0.36, -1.80, -0.05, 0.50 - w * 0.36, -0.12, 0.02, 0.02); m.mat('metal', 0xe0b04a).blob(0.26 - w * 0.36, -0.88, -0.11, 0.04, 0.04, 0.04, 0, 6);
    m.mat('glow', 0xffb257, 0.24 * lit).box(-0.22 - w * 0.36, -1.55, -0.085, 0.22 - w * 0.36, -1.12, -0.07, 0.01); win(w * 0.42, -1.18, 0.34, 0.36);
  } else { win(-w * 0.46, -1.12, 0.27, 0.32); win(w * 0.46, -1.12, 0.27, 0.32); }
  win(0, -o.h - rise * 0.22, 0.25, 0.28);
  // chimney
  m.at(chain(base, move(w * 0.52, dy - R * 0.62, o.d * 0.55))).mat('card', 0x9a8d8a).box(-0.20, -0.62, -0.20, 0.20, 0.6, 0.20, 0.03); m.mat('snow', SNOW).blob(0, -0.66, 0, 0.27, 0.13, 0.27, 0.06, 12);
  if (o.smoke) smoke(m, chain(base, move(w * 0.52, dy - R * 0.62 - 0.75, o.d * 0.55)), o.seed, 1);
  m.at(ID);
}
/** Carded cotton on a wire. */
export function smoke(m: Mesh, at: Mat, seed: number, k: number): void { const r = rng(seed + 71); m.at(at).mat('cotton', 0xd9d3e2, 0.30); for (let i = 0; i < 9; i++) { const t = i / 8, s = (0.13 + 0.36 * t) * k; m.blob(0.75 * t * t * k * 1.6 + (r() - 0.5) * 0.2 * t, -2.3 * t * k, (r() - 0.5) * 0.25, s * 1.15, s, s, 0.16, 10); } m.at(ID); }
export function cloud(m: Mesh, x: number, y: number, z: number, w: number, seed: number, colour = 0xf3e6ea): void {
  const r = rng(seed * 37 + 1); m.at(ID).mat('cotton', colour, 0.5); const n = 9 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) { const t = (i + 0.5) / n - 0.5, s = w * (0.09 + 0.11 * Math.cos(t * 2.9)) * (0.75 + r() * 0.5); m.blob(x + t * w, y - s * 0.55 - (r() - 0.5) * w * 0.05, z + (r() - 0.5) * w * 0.12, s * 1.35, s * 0.80, s, 0.14, 12); }
}
/** A lantern on an iron stem. */
export function post(m: Mesh, x: number, y: number, z: number, h: number, lamps: Lamp[]): void {
  m.at(move(x, y, z)).mat('metal', 0x2e3038).lathe(0, 0, 0, (v) => (v < 0.15 ? [0.16 - v * 0.5, 0.1 - v * 1.2] : [0.05, -0.08 - (v - 0.15) * (h - 0.1) / 0.85]), 14, 12);
  m.at(move(x, y - h, z)).lathe(0, 0, 0, (v) => [0.05 + v * 0.10, -0.04 - v * 0.07], 6, 2); m.mat('glow', 0xffc06a, 0.85).lathe(0, 0, 0, (v) => [0.11 + 0.05 * v, -0.11 - v * 0.36], 6, 3);
  m.mat('metal', 0x2e3038); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.28318; m.limb([[Math.cos(a) * 0.12, -0.10, Math.sin(a) * 0.12], [Math.cos(a) * 0.175, -0.49, Math.sin(a) * 0.175]], () => 0.014, 5); } m.lathe(0, 0, 0, (v) => [0.24 * (1 - v) + 0.02, -0.48 - v * 0.20], 6, 3);
  m.mat('snow', SNOW).blob(0, -0.64, 0, 0.23, 0.13, 0.23, 0.05, 12); m.at(ID); lamps.push({ x, y: y - h - 0.3, z: z - 0.35, colour: [1, 0.56, 0.23], power: 5.2, reach: 9 });
}
/** Little bulbs on a sagging thread. */
export function garland(m: Mesh, a: V3, b: V3, sag: number, n: number, lamps: Lamp[]): void {
  const at = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t], hues = [0xffc266, 0xff8a5c, 0xffe2a0, 0xf0a0b4];
  m.at(ID).mat('leather', 0x2a2430).limb(Array.from({ length: 12 }, (_, i) => at(i / 11)), () => 0.016, 5);
  for (let i = 1; i < n; i++) { const p = at(i / n); m.mat('metal', 0x4a4048).blob(p[0], p[1] + 0.05, p[2], 0.035, 0.05, 0.035, 0, 6); m.mat('glow', hues[i % 4], 0.75).blob(p[0], p[1] + 0.15, p[2], 0.07, 0.09, 0.07, 0, 8); if (i % 3 === 1) lamps.push({ x: p[0], y: p[1] + 0.15, z: p[2] - 0.2, colour: [1, 0.55, 0.26], power: 0.9, reach: 3.4 }); }
}
/** Two rows of slats, never quite straight. */
export function fence(m: Mesh, x0: number, x1: number, y: (x: number) => number, z: number, seed: number): void {
  const r = rng(seed * 17 + 2); m.at(ID);
  for (let x = x0; x < x1; x += 0.2) { const h = 0.52 + r() * 0.13, a = (r() - 0.5) * 0.07; m.at(chain(move(x, y(x) + 0.1, z), rz(a))).mat('wood', mix(0xb79a70, 0x7a6248, r())).box(-0.082, -h, -0.03, 0.082, 0.1, 0.03, 0.02); m.mat('snow', SNOW).blob(0, -h - 0.01, 0, 0.10, 0.055 + r() * 0.03, 0.07, 0.05, 8); }
  m.at(ID);
}
export type { Matter };
