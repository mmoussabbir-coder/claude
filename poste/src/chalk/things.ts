// What the valley is made of. Every piece is a few shapes cut out of the night; only their lit side is drawn.
import { curve, limb, noise, oval, rect, rng, type Pt } from './hand.ts';
import { ink, type Colour, type Look, type Pen } from './pen.ts';

export const C = {
  sun: ink('#ff7a4a'), sunEdge: ink('#ffd0a0'), cloud: ink('#7f9abd'), cloudEdge: ink('#b0c4de'), rock: ink('#3f6b94'), rockEdge: ink('#6d9fc4'), rockDark: ink('#27466f'), peak: ink('#e6f0fa'), peakDark: ink('#6885b2'), field: ink('#5f86b4'), fieldEdge: ink('#9cc0e4'),
  green: ink('#2a9484'), greenEdge: ink('#58cdb2'), gold: ink('#d9952f'), goldEdge: ink('#ffcc66'), white: ink('#f7fbff'), snow: ink('#e2eefb'), snowBlue: ink('#7fb0e6'), snowDeep: ink('#4b7dbb'), ice: ink('#58d0dc'), iceEdge: ink('#c0fbff'),
  earth: ink('#74665c'), earthEdge: ink('#c4b09a'), stone: ink('#93846f'), stoneEdge: ink('#d8c8b0'), wood: ink('#a8713f'), woodEdge: ink('#e0a869'), wall: ink('#4f86a8'), wallEdge: ink('#8cc4e4'), brown: ink('#7a5a4a'), brownEdge: ink('#c9a07a'), lamp: ink('#ffc94d'), lampEdge: ink('#ffe9a8'), iron: ink('#6a7488'), ironEdge: ink('#a5b0c6'), box: ink('#ffc733'), boxEdge: ink('#ffe58f'), paper: ink('#fff4dc'), red: ink('#ff3f35'), redEdge: ink('#ff8f7a'), redDark: ink('#b3202c'), thorn: ink('#ff6a3a'), thornEdge: ink('#ffb08a'), smoke: ink('#8f9cb5'),
};
const L = (fill: Colour, edge: Colour, much: number, o: Partial<Look> = {}): Look => ({ fill, edge, much, step: 0.12, light: () => 0.6, ...o });

export function fir(pen: Pen, x: number, y: number, h: number, s: number, far = 0, gold = false): void {
  const r = rng(s * 613 + 11), n = Math.max(4, Math.round(3.5 + h * 0.55)), Rw = h * (0.27 + r() * 0.03), st = 0.075 + Math.min(0.075, h * 0.012), d = 1 - far * 0.45, e = far > 0.4 ? 0.035 : 0.05;
  pen.shape(rect(x - h * 0.03, y - h * 0.16, x + h * 0.03, y + 0.1), L(C.brown, C.brownEdge, 0.6 * d, { step: 0.08, edgeWidth: 0.03, dir: () => 1.57 }));
  for (let i = 0; i < n; i++) {
    const ty = y - h * (0.10 + 0.74 * (i / n) ** 0.92), tw = Rw * (1 - i / n) ** 0.85 + h * 0.03, tt = h * (0.36 - 0.10 * (i / n)), jag = 4 + Math.round(tw * 1.6), low: Pt[] = [];
    for (let j = 0; j <= jag * 2; j++) { const a = -1 + j / jag; low.push([x + a * tw, ty + Math.abs(a) ** 1.5 * 0.02 * h + (1 - a * a) * 0.10 * tw + (j % 2 ? 0.02 : -0.14 * Math.min(1, tw * 0.7)) * (0.7 + r() * 0.6)]); }
    const top: Pt = [x + (r() - 0.5) * 0.05, ty - tt], side = (sg: number, k = 1): Pt[] => [0.75, 0.5, 0.25].map((q) => [x + sg * tw * q ** 1.25 * (1 - 0.12 * Math.sin(q * 3.14)) * k, ty - tt * (1 - q)] as Pt);
    pen.shape([top, ...side(-1).reverse(), ...low, ...side(1)], L(gold ? C.gold : C.green, gold ? C.goldEdge : C.greenEdge, (gold ? 1.2 : 1) * d, { step: st, seed: s * 31 + i, edgeWidth: e, edgeLight: 0.85 * d, dir: (xx) => 1.57 - ((xx - x) / tw) * 1.05, light: (xx, yy) => 0.34 + 0.5 * ((xx - x) / tw) - 0.32 * ((yy - ty + tt) / tt - 0.5) + 0.16 * noise(xx * 2, yy * 2) }));
    const z: Pt[] = [], m = 5 + Math.round(tw * 1.5); for (let j = 0; j <= m; j++) { const a = -1 + (2 * j) / m; z.push([x + a * tw * 0.66, ty - tt * (0.26 + 0.16 * r()) - (j % 2 ? 0.16 : 0) * tt]); }
    pen.shape([[top[0], top[1] - 0.05 * h * (i === n - 1 ? 1 : 0.2)], ...side(-1, 0.9).map(([a, b]) => [a, b - 0.03] as Pt).reverse(), ...z, ...side(1, 0.9).map(([a, b]) => [a, b - 0.03] as Pt)], L(C.snow, C.white, 1.1 * d, { step: st * 0.9, seed: s * 17 + i, edgeWidth: e * 0.7, edgeLight: 0.8 * d, dir: (xx) => 1.57 - ((xx - x) / tw), light: (xx) => 0.62 + 0.42 * ((xx - x) / tw) }));
  }
}
export function window_(pen: Pen, x: number, y: number, a: number, b: number): void {
  pen.shape(rect(x - a - 0.08, y - b - 0.08, x + a + 0.08, y + b + 0.1), L(C.paper, C.paper, 0.5, { step: 0.06, edgeWidth: 0.03 })); pen.shape(rect(x - a, y - b, x + a, y + b), L(C.lamp, C.lampEdge, 2.4, { rub: 0.6, step: 0.07, edgeWidth: 0.03, light: () => 0.9 }));
  if (a > 0.25) for (const s of [-1, 1]) pen.line(curve([[x + s * a * 0.35, y - b], [x + s * a * 0.6, y], [x + s * a, y + b * 0.55]], false, 4), 0.03, C.thorn, 0.75, s + 3); pen.lift();
  pen.shape(curve([[x - a - 0.16, y + b + 0.16], [x - a, y + b], [x + a, y + b], [x + a + 0.16, y + b + 0.16]], true, 4), L(C.snow, C.white, 1.3, { step: 0.05, edgeWidth: 0.025 }));
}
/** A house seen from its gable. */
export function house(pen: Pen, x: number, y: number, w: number, o: { h?: number; tint?: Colour; tintEdge?: Colour; gable?: Colour; door?: boolean; smoke?: boolean; seed?: number; lit?: boolean; far?: number } = {}): void {
  const h = o.h ?? w * 0.95, rise = w * 0.9, far = o.far ?? 0, d = 1 - far * 0.4, st = 0.06 + 0.035 * Math.min(1.6, w * 0.6), s = o.seed ?? 1, fine = w > 1.2;
  if (o.smoke) pen.shape(limb([[x + w * 0.57, y - h - rise * 0.8], [x + w * 0.67, y - h - rise * 1.2], [x + w * 0.6, y - h - rise * 1.55], [x + w * 0.82, y - h - rise * 2.05]], (t) => w * (0.04 + 0.12 * t + 0.03 * Math.abs(Math.sin(t * 9)))), L(C.smoke, C.smoke, 0.55 * d, { step: st, dir: () => 1.2, edgeWidth: 0.03, edgeLight: 0.55 }));
  pen.shape(rect(x + w * 0.46, y - h - rise * 0.8, x + w * 0.68, y - h - rise * 0.3), L(C.brown, C.brownEdge, 0.6 * d, { step: st, edgeWidth: 0.03 }));
  pen.shape(rect(x - w, y - h, x + w, y + 0.05), L(o.tint ?? C.wall, o.tintEdge ?? C.wallEdge, 0.8 * d, { step: st, seed: s, edgeWidth: 0.04 * d + 0.01, light: (xx, yy) => 0.42 + 0.2 * noise(xx * 0.8, Math.floor((yy - y) / 0.31)) + (xx - x) / w * 0.12 }));
  const n = Math.max(2, Math.round(h / (fine ? 0.34 : 0.24))); for (let i = 1; i < n; i++) pen.line([[x - w, y - h * i / n], [x, y - h * i / n + 0.012], [x + w, y - h * i / n]], 0.025, o.tintEdge ?? C.wallEdge, 0.4 * d, i + s); pen.lift();
  pen.shape([[x - w, y - h], [x, y - h - rise], [x + w, y - h]], L(o.gable ?? C.wood, C.woodEdge, 0.85 * d, { step: st, seed: s + 4, dir: () => 1.57, edgeWidth: 0.035 }));
  const over = w * 0.2, top: Pt[] = [], low: Pt[] = []; for (let i = 0; i <= 18; i++) { const a = -1 + i / 9, X = x + a * (w + over), Y = y - h + over * 0.75 - (rise + over * 0.95) * (1 - Math.abs(a)), k = Math.min(1, w * 0.55); top.push([X, Y - 0.36 * k - 0.08 * k * noise(i * 0.8, s) + (Math.abs(a) > 0.95 ? 0.14 * k : 0) + (Math.abs(a) < 0.07 ? 0.1 * k : 0)]); low.push([X, Y + 0.02 + 0.08 * k * noise(i * 1.3, s + 8)]); }
  pen.shape([...top, ...low.reverse()], L(C.snow, C.white, 1.1 * d, { step: st, seed: s + 2, edgeWidth: 0.045 * d, dir: (xx) => (xx < x ? -0.75 : 0.75), light: (xx) => 0.7 + 0.25 * (xx - x) / w }));
  if (o.lit === false) return;
  if (!fine) { for (const k of [-0.5, 0.5]) pen.shape(rect(x + k * w - w * 0.17, y - h * 0.72, x + k * w + w * 0.17, y - h * 0.34), L(C.lamp, C.lampEdge, 2.2 * d, { rub: 0.5 * d, step: 0.06, edgeWidth: 0.02 })); return; }
  window_(pen, x, y - h - rise * 0.38, w * 0.125, w * 0.14);
  if (o.door === false) { window_(pen, x - w * 0.45, y - h * 0.55, w * 0.17, w * 0.17); window_(pen, x + w * 0.45, y - h * 0.55, w * 0.17, w * 0.17); return; }
  window_(pen, x + w * 0.47, y - h * 0.55, w * 0.18, w * 0.17); const dx = x - w * 0.38, dw = w * 0.2, dh = Math.min(1.95, h * 0.78);
  pen.shape(rect(dx - dw - 0.08, y - dh - 0.08, dx + dw + 0.08, y + 0.04), L(C.paper, C.paper, 0.4, { edgeWidth: 0.03, step: 0.06 })); pen.shape(rect(dx - dw, y - dh, dx + dw, y + 0.04), L(C.gold, C.goldEdge, 1.0, { step: 0.075, dir: () => 1.57, edgeWidth: 0.03 }));
  pen.shape(rect(dx - dw * 0.5, y - dh * 0.88, dx + dw * 0.5, y - dh * 0.6), L(C.lamp, C.lampEdge, 2.2, { rub: 0.5, step: 0.05, edgeWidth: 0.025 })); pen.shape(oval(dx + dw * 0.68, y - dh * 0.47, 0.05), { fill: C.lampEdge, rub: 1, much: 0 });
}
/** A lantern on its post; its light is added by the renderer. */
export function lantern(pen: Pen, x: number, y: number, h = 2.7): void {
  pen.shape(limb([[x, y + 0.1], [x + 0.03, y - h * 0.5], [x, y - h]], (t) => 0.065 - 0.02 * t, 4), L(C.iron, C.ironEdge, 0.7, { step: 0.06, dir: () => 1.57, edgeWidth: 0.025 }));
  pen.shape([[x - 0.21, y - h - 0.56], [x + 0.21, y - h - 0.56], [x + 0.14, y - h], [x - 0.14, y - h]], L(C.lamp, C.lampEdge, 2.6, { rub: 0.8, step: 0.06, edgeWidth: 0.035 }));
  pen.shape(curve([[x - 0.4, y - h - 0.52], [x - 0.24, y - h - 0.8], [x + 0.02, y - h - 0.92], [x + 0.26, y - h - 0.8], [x + 0.4, y - h - 0.52]], true, 5), L(C.snow, C.white, 1.3, { step: 0.06, edgeWidth: 0.035 }));
}
export function mailbox(pen: Pen, x: number, y: number, on: number, t = 0): void {
  pen.shape(limb([[x, y + 0.05], [x + 0.02, y - 0.7]], () => 0.06, 3), L(C.iron, C.ironEdge, 0.7, { step: 0.06, dir: () => 1.57, edgeWidth: 0.025, halo: 0.05 }));
  const w = 0.36, k = Math.sin(t * 22) * 0.05 * on * Math.max(0, 1 - t); const b = curve([[x - w + k, y - 0.66], [x - w + k, y - 1.24], [x - w * 0.6 + k, y - 1.42], [x + w * 0.6 + k, y - 1.42], [x + w + k, y - 1.24], [x + w + k, y - 0.66]], true, 3);
  pen.shape(b, L(C.box, C.boxEdge, on ? 1.7 : 0.62, { rub: on ? 0.55 : 0.12, step: 0.07, edgeWidth: 0.045, halo: 0.07 })); pen.line([[x - 0.18 + k, y - 1.18], [x + 0.18 + k, y - 1.18]], 0.06, C.redDark, 0.9, 2); pen.lift();
  // the little flag goes up
  const a = -0.2 - 1.35 * on, fx = x + w + 0.03 + k, fy = y - 0.92; pen.shape([[fx, fy], [fx + Math.cos(a) * 0.46, fy + Math.sin(a) * 0.46], [fx + Math.cos(a) * 0.46 + 0.24, fy + Math.sin(a) * 0.46 + 0.06], [fx + Math.cos(a) * 0.27 + 0.2, fy + Math.sin(a) * 0.27 + 0.05], [fx + Math.cos(a) * 0.27, fy + Math.sin(a) * 0.27], [fx + 0.05, fy]], { fill: C.red, much: 2, rub: 0.7, step: 0.05, edge: C.redEdge, edgeWidth: 0.03 });
  pen.shape(curve([[x - w - 0.08 + k, y - 1.32], [x - 0.2 + k, y - 1.56], [x + 0.18 + k, y - 1.58], [x + w + 0.08 + k, y - 1.32]], true, 5), L(C.snow, C.white, 1.3, { step: 0.05, edgeWidth: 0.035 }));
}
export function letter(pen: Pen, x: number, y: number, a: number, s = 1): void {
  const c = Math.cos(a) * s, n = Math.sin(a) * s, P = (u: number, v: number): Pt => [x + u * c - v * n, y + u * n + v * c];
  pen.shape([P(-0.36, -0.24), P(0.36, -0.24), P(0.36, 0.24), P(-0.36, 0.24)], { fill: C.paper, much: 1.6, rub: 0.75, step: 0.07, edge: C.white, edgeWidth: 0.045, halo: 0.07 }); pen.line([P(-0.34, -0.22), P(0, 0.04), P(0.34, -0.22)], 0.035, C.wood, 0.85, 4); pen.lift(); pen.shape(oval(...P(0, 0.05), 0.085 * s), { fill: C.red, rub: 1, much: 2, step: 0.04, edge: C.redEdge, edgeWidth: 0.02 });
}
/** A big snowflake: six bent twigs, never a cross. */
export function flake(pen: Pen, x: number, y: number, a: number, s: number): void {
  if (s < 0.05) return; pen.shape(oval(x, y, 0.5 * s), { much: 0, fill: C.ice });
  for (let i = 0; i < 6; i++) { const b = a + i * 1.0472, u = Math.cos(b), v = Math.sin(b), q = 0.42 * s; pen.line([[x + u * 0.05, y + v * 0.05], [x + u * q, y + v * q]], 0.06 * s, C.iceEdge, 0.95, i); for (const e of [-0.75, 0.75]) pen.line([[x + u * q * 0.5, y + v * q * 0.5], [x + u * q * 0.5 + Math.cos(b + e) * q * 0.42, y + v * q * 0.5 + Math.sin(b + e) * q * 0.42]], 0.045 * s, C.ice, 0.95, i + 9); } pen.lift();
}
export function fence(pen: Pen, x: number, y: number, n: number, s: number): void { const r = rng(s * 77 + 5); for (let i = 0; i < n; i++) { const X = x + i * 0.34, h = 0.62 + r() * 0.2, a = (r() - 0.5) * 0.12; pen.shape([[X - 0.07, y + 0.1], [X - 0.07 + a, y - h], [X + a, y - h - 0.12], [X + 0.07 + a, y - h], [X + 0.07, y + 0.1]], L(C.wood, C.woodEdge, 0.7, { step: 0.06, dir: () => 1.57, edgeWidth: 0.03, seed: i + s })); } }
/** A board on a stake that points the way. */
export function sign(pen: Pen, x: number, y: number, to: 1 | -1 = 1): void {
  pen.shape(limb([[x, y + 0.1], [x + 0.04, y - 0.8]], () => 0.06, 3), L(C.wood, C.woodEdge, 0.7, { step: 0.06, dir: () => 1.57, edgeWidth: 0.03 }));
  const q = (u: number, v: number): Pt => [x + 0.04 + u * to, y - 1.1 + v + u * 0.05]; pen.shape([q(-0.5, -0.26), q(0.5, -0.26), q(0.82, 0), q(0.5, 0.26), q(-0.5, 0.26)], L(C.wood, C.woodEdge, 1.0, { step: 0.08, edgeWidth: 0.045 })); pen.line([q(-0.25, 0), q(0.35, 0)], 0.05, C.paper, 0.9, 3); pen.line([q(0.18, -0.12), q(0.36, 0), q(0.18, 0.12)], 0.05, C.paper, 0.9, 3); pen.lift();
}
export function peak(pen: Pen, x: number, y: number, l: number, r: number, base: number, s: number, snow: number, d = 1): void {
  const edge = (sx: number, z: number): Pt[] => Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [x + sx * t ** 0.88 + noise(i * 0.9, z) * 0.055 * Math.sin(t * 3.14) * Math.abs(sx), y + (base - y) * t + noise(i * 1.7 + 4, z) * 0.32 * Math.sin(t * 3.14)]; });
  const A = edge(-l, s), B = edge(r, s + 9), M: Pt[] = Array.from({ length: 14 }, (_, i) => { const t = i / 13; return [x + (r - l) * 0.12 * t + (i % 2 ? 1 : -1) * 0.085 * (1 + t * 5) * (0.5 + 0.5 * noise(i, s)) + noise(i * 0.7, s + 3) * 0.9 * t, y + (base - y) * t]; }), H = base - y;
  pen.shape([...A, ...[...M].reverse()], { fill: C.rockDark, much: 0.75 * d, step: 0.15, seed: s, edge: C.rock, edgeWidth: 0.035, edgeLight: 0.6 * d, dir: (a, b) => Math.atan2(H, -l) + 0.25 * noise(a, b + s), light: (a, b) => 0.3 + 0.25 * noise(a * 0.8 + s, b * 0.8) - ((b - y) / H) * 0.2 });
  pen.shape([...M, ...[...B].reverse()], { fill: C.rock, much: 0.85 * d, step: 0.15, seed: s + 1, edge: C.rockEdge, edgeWidth: 0.035, edgeLight: 0.6 * d, dir: (a, b) => Math.atan2(H, r) + 0.25 * noise(a, b + s), light: (a, b) => 0.72 - 0.5 * ((b - y) / H) + 0.18 * noise(a * 1.1, b * 1.1 + s) });
  const cut = (e: Pt[], z: number): Pt[] => { const k = Math.round(snow * 13), a = e.slice(0, k + 1), b = M.slice(0, k + 2), o: Pt[] = [], p = a[a.length - 1], q = b[b.length - 1]; for (let i = 1; i < 7; i++) { const t = i / 7; o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + (i % 2 ? 0.55 : -0.35) * (0.5 + 0.5 * Math.abs(noise(i * 2, z))) * H * 0.12]); } return [...a, ...o, ...b.reverse()]; };
  pen.shape(cut(A, s + 2), { fill: C.peakDark, much: 0.85 * d, step: 0.13, seed: s + 2, edge: C.cloudEdge, edgeWidth: 0.03, edgeLight: 0.6 * d, dir: () => Math.atan2(H, -l), light: () => 0.6 }); pen.shape(cut(B, s + 5), { fill: C.peak, much: d, step: 0.13, seed: s + 3, edge: C.white, edgeWidth: 0.035, edgeLight: 0.85 * d, dir: () => Math.atan2(H, r), light: (a, b) => 0.9 + 0.2 * noise(a, b) });
}
export function cloud(pen: Pen, x: number, y: number, w: number, s: number, d = 1): void {
  const r = rng(s * 31 + 7), o = 0.30 + r() * 0.35, B = [[-0.40, 0.07, 0.10], [-0.24, 0.11, 0.145], [o - 0.5, 0.17, 0.19], [o - 0.26, 0.13, 0.15], [0.26, 0.09, 0.13], [0.41, 0.05, 0.085]].map(([a, h, q]) => [x + a * w, y - h * w * 0.8, q * w * (0.9 + r() * 0.2)]), top: Pt[] = [];
  for (let i = 0; i <= 60; i++) { const X = x - w / 2 + (w * i) / 60; const e = (X - x) / (w * 0.5); let Y = y - 0.02 * w - 0.135 * w * Math.sqrt(Math.max(0, 1 - e * e)); for (const [a, h, q] of B) { const k = Math.abs(X - a); if (k < q) Y = Math.min(Y, h - Math.sqrt(q * q - k * k) * 0.78); } top.push([X, Y]); }
  pen.shape([...top, ...curve([[x + w * 0.52, y - 0.01 * w], [x + w * 0.38, y + 0.035 * w], [x + w * 0.1, y + 0.02 * w], [x - w * 0.18, y + 0.045 * w], [x - w * 0.52, y - 0.01 * w]], false, 6)], { fill: C.cloud, much: 0.62 * d, step: 0.14, seed: s, edge: C.cloudEdge, edgeWidth: 0.045, edgeLight: 0.7 * d, light: (a, b) => 1.0 - Math.max(0, b - y + w * 0.10) * 5.5 / w + 0.12 * ((a - x) / w) });
}
/** Long soft ground, from left to right. */
export function hill(pen: Pen, x0: number, x1: number, f: (x: number) => number, base: number, s: number, d = 1, step = 0.16): void {
  const n = Math.ceil((x1 - x0) * 1.6), top = Array.from({ length: n + 1 }, (_, i): Pt => { const x = x0 + ((x1 - x0) * i) / n; return [x, f(x)]; });
  pen.shape([...top, [x1, base], [x0, base]], { fill: C.field, much: 0.62 * d, step, seed: s, edge: C.fieldEdge, edgeWidth: 0.05, edgeLight: 0.75 * d, dir: (x) => Math.atan2(f(x + 0.2) - f(x), 0.2), light: (x, y) => 0.95 - (y - f(x)) * 0.26 + 0.2 * noise(x * 0.4, y) });
}

/** The station: long, low, lit, with its round clock. `ten`: minutes past six. */
export function station(pen: Pen, x: number, y: number, ten = 8): void {
  const W = 4.6, h = 2.9; pen.shape(rect(x - W, y - h, x + W, y + 0.05), L(C.wall, C.wallEdge, 0.85, { step: 0.1, edgeWidth: 0.05, light: (a, b) => 0.45 + 0.2 * noise(a * 0.8, Math.floor((b - y) / 0.31)) + ((a - x) / W) * 0.12 })); for (let i = 1; i < 8; i++) pen.line([[x - W, y - (h * i) / 8], [x + W, y - (h * i) / 8]], 0.026, C.wallEdge, 0.4, i); pen.lift();
  pen.shape([[x - W - 0.7, y - h + 0.15], [x - W + 0.6, y - h - 1.35], [x + W - 0.6, y - h - 1.35], [x + W + 0.7, y - h + 0.15]], L(C.brown, C.brownEdge, 0.8, { dir: () => 1.57, edgeWidth: 0.05 })); const top: Pt[] = [], low: Pt[] = []; for (let i = 0; i <= 26; i++) { const X = x - W - 0.75 + ((2 * W + 1.5) * i) / 26, e = Math.min(1, Math.min(i, 26 - i) / 3.2); top.push([X, y - h + 0.02 - 1.62 * e - 0.1 * noise(i, 3)]); low.push([X, y - h + 0.22 - 1.05 * e + 0.16 * noise(i * 1.3, 8)]); } pen.shape([...top, ...low.reverse()], L(C.snow, C.white, 1.15, { step: 0.09, edgeWidth: 0.05 }));
  pen.shape([[x - 1.1, y - h - 0.2], [x - 1.1, y - h - 1.7], [x, y - h - 2.5], [x + 1.1, y - h - 1.7], [x + 1.1, y - h - 0.2]], L(C.wood, C.woodEdge, 0.9, { dir: () => 1.57, edgeWidth: 0.045 })); pen.shape(curve([[x - 1.4, y - h - 1.62], [x - 0.05, y - h - 2.85], [x + 1.4, y - h - 1.62], [x + 0.9, y - h - 1.78], [x, y - h - 2.42], [x - 0.9, y - h - 1.78]], true, 4), L(C.snow, C.white, 1.2, { step: 0.08, edgeWidth: 0.045 }));
  const cy = y - h - 1.05; pen.shape(oval(x, cy, 0.58, 0.58, 0, 26), L(C.paper, C.white, 1.5, { rub: 0.8, step: 0.08, edgeWidth: 0.07 })); for (let i = 0; i < 12; i++) { const a = i * 0.5236; pen.seg(x + Math.sin(a) * 0.44, cy - Math.cos(a) * 0.44, x + Math.sin(a) * 0.51, cy - Math.cos(a) * 0.51, 0.05, C.iron, 0.95, i); } const mm = (ten / 60) * 6.283, hh = ((6 + ten / 60) / 12) * 6.283; pen.seg(x, cy, x + Math.sin(mm) * 0.40, cy - Math.cos(mm) * 0.40, 0.055, C.brown, 0.98, 3); pen.seg(x, cy, x + Math.sin(hh) * 0.27, cy - Math.cos(hh) * 0.27, 0.075, C.brown, 0.98, 4); pen.lift();
  for (const u of [-3.4, -2.05, 2.05, 3.4]) window_(pen, x + u, y - 1.55, 0.42, 0.52); pen.shape(rect(x - 0.7, y - 2.25, x + 0.7, y + 0.04), L(C.gold, C.goldEdge, 0.95, { step: 0.08, dir: () => 1.57, edgeWidth: 0.04 })); pen.line([[x, y - 2.2], [x, y]], 0.035, C.goldEdge, 0.8, 5); pen.lift(); for (const u of [-0.36, 0.36]) pen.shape(rect(x + u - 0.2, y - 2.0, x + u + 0.2, y - 1.25), L(C.lamp, C.lampEdge, 2.2, { rub: 0.6, step: 0.06, edgeWidth: 0.025 }));
}
export function suitcase(pen: Pen, x: number, y: number): void { pen.shape(curve([[x - 0.34, y - 0.02], [x - 0.35, y - 0.44], [x - 0.3, y - 0.48], [x + 0.3, y - 0.48], [x + 0.35, y - 0.44], [x + 0.34, y - 0.02]], true, 3), L(C.wood, C.woodEdge, 1.1, { step: 0.06, rub: 0.3, edgeWidth: 0.035, halo: 0.05 })); for (const u of [-0.18, 0.18]) pen.line([[x + u, y - 0.47], [x + u, y - 0.03]], 0.05, C.brown, 0.95, u * 9); pen.line(curve([[x - 0.12, y - 0.49], [x - 0.1, y - 0.62], [x + 0.1, y - 0.62], [x + 0.12, y - 0.49]], false, 4), 0.045, C.woodEdge, 0.95, 4); pen.lift(); }
/** What tells the post office from the other houses. */
export function postSign(pen: Pen, x: number, y: number, t = 0): void { pen.line([[x, y], [x + 0.75, y - 0.02]], 0.07, C.ironEdge, 0.95, 2); pen.lift(); letter(pen, x + 0.5, y + 0.36, 0.05 * Math.sin(t * 1.3), 0.82); }
