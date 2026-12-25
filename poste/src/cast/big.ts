// The big ones: she who watches, the plough, the train.
import { curve, limb, noise, oval, rect, rng, type Pt } from '../chalk/hand.ts';
import { ink, type Colour, type Look, type Pen } from '../chalk/pen.ts';
import { C } from '../chalk/things.ts';
import { BELL, BLADE } from '../sim/boss/plough.ts';
import type { Boss } from '../sim/boss/index.ts';
import { gaspard } from './people.ts';

const INK = ink('#0c0e16'), FEA = ink('#b07a48'), FEAE = ink('#f2cd9c'), DARK = ink('#7a5138'), DARKE = ink('#d6a276'), DISC = ink('#f6e6c8'), EYE = ink('#ffd23a'), EYEE = ink('#fff2a8'), HOT = ink('#ff6a2a'), HOTE = ink('#ffc08a'), BODY = ink('#2f6f8f'), BODYE = ink('#7fc4e0'), STEEL = ink('#6a7488'), STEELE = ink('#b4c0d6');

export interface OwlLook { x: number; y: number; t: number; boil: number; /** 0 folded, 1 wide. */ wing: number; /** Where the wings are in their beat, -1 to 1. */ beat: number; look: Pt; /** How open the eyes are. */ eye: number; angry: boolean; /** Head down, feet up. */ turn: number; talk?: boolean; size?: number }
export function owl(pen: Pen, o: OwlLook): void {
  const z = o.size ?? 1.22, c = Math.cos(o.turn), n = Math.sin(o.turn), P = (u: number, v: number): Pt => [o.x + (u * c - v * n) * z, o.y + (u * n + v * c) * z], M = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(u, v)), seed = 1 + (o.boil % 4);
  const put = (q: readonly Pt[], fill: Colour, edge: Colour, k: Partial<Look> = {}) => pen.shape(M(q), { fill, edge, much: 1.35, rub: 0.42, step: 0.075 * z, edgeWidth: 0.042, edgeLight: 0.95, light: () => 0.68, seed, halo: 0.06, ...k });
  const wing = (s: 1 | -1) => {
    if (o.wing < 0.15) { put(curve([[s * 0.44, -0.62], [s * 0.86, -0.15], [s * 0.78, 0.62], [s * 0.42, 0.98], [s * 0.40, 0.2]], true, 5), DARK, DARKE, { dir: () => 1.5 - s * 0.2 }); for (const v of [0.1, 0.35, 0.6]) pen.line(M([[s * 0.5, v], [s * 0.72, v + 0.12]]), 0.03, FEAE, 0.8, v * 9); pen.lift(); return; }
    const w = o.wing, a = -0.25 - o.beat * 0.75, tip: Pt = [s * (0.5 + 1.75 * w * Math.cos(a)), -0.45 + 1.75 * w * Math.sin(a)], top = curve([[s * 0.34, -0.55], [s * (0.34 + 0.8 * w), -0.75 + 0.8 * Math.sin(a) * w - 0.18], tip], false, 6), low: Pt[] = [];
    for (let i = 0; i <= 12; i++) { const k = i / 12, x = tip[0] + (s * 0.36 - tip[0]) * k, y = tip[1] + (0.55 - tip[1]) * k + 0.5 * Math.sin(k * 3.14) * w; low.push([x + s * (i % 2 ? 0.0 : 0.10), y + (i % 2 ? -0.10 : 0.17)]); }
    put([...top, ...low], DARK, DARKE, { dir: (x, y) => Math.atan2(y - P(0, -0.5)[1], x - P(0, -0.5)[0]) + s * 0.7, step: 0.09 * z }); for (let i = 1; i < 6; i++) { const k = i / 6, x = s * 0.36 + (tip[0] - s * 0.36) * k, y = -0.35 + (tip[1] + 0.35) * k; pen.line(M([[x, y], [x + s * 0.04, y + 0.34 * w]]), 0.035, FEAE, 0.75, i); } pen.lift();
  };
  wing(-1); wing(1); if (o.wing > 0.4) put([[-0.25, 0.7], [-0.36, 1.25], [-0.12, 1.12], [0.0, 1.3], [0.12, 1.12], [0.36, 1.25], [0.25, 0.7]], DARK, DARKE, { dir: () => 1.57 });
  put(curve([[0, -0.72], [-0.52, -0.42], [-0.62, 0.22], [-0.38, 0.86], [0, 1.02], [0.38, 0.86], [0.62, 0.22], [0.52, -0.42]], true, 5), FEA, FEAE, { dir: () => 1.5 });
  for (let r = 0; r < 4; r++) for (let i = 0; i <= r % 2 + 2; i++) { const x = (i - (r % 2 + 2) / 2) * 0.26, y = 0.02 + r * 0.21; pen.line(M([[x - 0.07, y - 0.05], [x, y + 0.05], [x + 0.07, y - 0.05]]), 0.032, DISC, 0.85, r + i); } pen.lift();
  for (const s of [-1, 1]) for (const d of [-0.09, 0.02, 0.13]) pen.line(M([[s * 0.2 + d, 0.96], [s * 0.2 + d * 1.6, 1.13]]), 0.05, C.gold, 0.95, d * 9); pen.lift();
  // the face: a pale heart, two lamps
  const N = o.talk ? 0.02 * Math.sin(o.t * 9) : 0; for (const s of [-1, 1]) put([[s * 0.16, -1.12 + N], [s * 0.52, -1.42 + N], [s * 0.54, -0.98 + N]], DARK, DARKE, { dir: () => 1.4 });
  put(curve([[0, -1.24 + N], [-0.48, -1.12 + N], [-0.62, -0.74 + N], [-0.36, -0.38 + N], [0, -0.30 + N], [0.36, -0.38 + N], [0.62, -0.74 + N], [0.48, -1.12 + N]], true, 5), FEA, FEAE); put(curve([[0, -0.98 + N], [-0.26, -1.10 + N], [-0.50, -0.88 + N], [-0.40, -0.56 + N], [0, -0.38 + N], [0.40, -0.56 + N], [0.50, -0.88 + N], [0.26, -1.10 + N]], true, 5), DISC, C.paper, { halo: 0, step: 0.055 * z, dir: (x, y) => Math.atan2(y - P(0, -0.75)[1], x - P(0, -0.75)[0]) });
  for (const s of [-1, 1]) { const e = Math.max(0.12, o.eye); put(oval(s * 0.235, -0.78 + N, 0.175, 0.175 * e, 0, 16), EYE, EYEE, { rub: 0.95, step: 0.05 * z, halo: 0, edgeWidth: 0.03 }); if (e > 0.3) put(oval(s * 0.235 + o.look[0] * 0.07, -0.78 + N + o.look[1] * 0.06 * e, 0.085, 0.10 * e, 0, 12), INK, INK, { much: 0, rub: 1, halo: 0, edgeWidth: 0.006 }); pen.line(M([[s * 0.07, -0.90 + N + (o.angry ? 0.05 : 0)], [s * 0.30, -1.0 + N], [s * 0.46, -0.98 + N - (o.angry ? 0.08 : 0)]]), 0.06, DARK, 0.95, 3); pen.lift(); }
  put([[-0.07, -0.68 + N], [0.07, -0.68 + N], [0.0, -0.49 + N + (o.talk ? 0.04 * Math.sin(o.t * 17) : 0)]], C.gold, C.goldEdge, { halo: 0, step: 0.04, edgeWidth: 0.02 });
}
/** Only what one sees of her from far below: two moons that follow. */
export function eyes(pen: Pen, x: number, y: number, open: number, look: Pt, t: number, seen: number): void {
  if (open < 0.22) { // asleep, or pretending: two lids and their lashes
    for (const s of [-1, 1]) { const cx = x + s * 0.95; pen.line(curve([[cx - 0.6, y - 0.05], [cx - 0.3, y + 0.2], [cx, y + 0.28], [cx + 0.3, y + 0.2], [cx + 0.6, y - 0.05]], false, 4), 0.07, FEAE, 0.6, s + 3); for (const d of [-0.34, 0, 0.34]) pen.line([[cx + d, y + 0.27 - Math.abs(d) * 0.3], [cx + d * 1.35, y + 0.47 - Math.abs(d) * 0.3]], 0.05, FEAE, 0.5, d * 5); } pen.lift(); return; }
  for (const s of [-1, 1]) { const cx = x + s * 0.95, e = Math.max(0.06, open); pen.shape(oval(cx, y, 0.62, 0.62 * e, 0, 24), { fill: seen > 0.6 ? C.sun : EYE, much: 1.5, rub: 0.75, step: 0.1, edge: EYEE, edgeWidth: 0.06, halo: 0.1, light: () => 0.7, seed: Math.floor(t * 6) % 3 }); if (e > 0.25) pen.shape(oval(cx + look[0] * 0.26, y + look[1] * 0.2 * e, 0.26, 0.32 * e, 0, 16), { fill: INK, rub: 1, much: 0, edge: INK, edgeWidth: 0.02 }); pen.line([[cx - s * 0.62, y - 0.28 * e - 0.12 + seen * 0.16], [cx, y - 0.72 * e - 0.05], [cx + s * 0.75, y - 0.62 * e - 0.05 - seen * 0.1]], 0.09, FEAE, 0.85, s + 3); } pen.lift();
}
/** The plough: a blue house that rolls behind an orange blade, a bell on a hook, and someone asleep at the wheel. */
export function plough(pen: Pen, b: Boss, floor: number, t: number, boil: number): void {
  const d = b.dir, jolt = b.state === 'come' ? 0.05 * Math.sin(t * 31) : b.state === 'dazed' ? 0.14 * Math.sin(t * 24) * Math.max(0, 1 - b.t) : 0.012 * Math.sin(t * 9), P = (u: number, v: number): Pt => [b.x + u * d, floor + v + jolt * (v < -0.5 ? 1 : 0.3)], M = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(u, v)), seed = 1 + (boil % 4);
  const put = (q: readonly Pt[], fill: Colour, edge: Colour, k: Partial<Look> = {}) => pen.shape(M(q), { fill, edge, much: 1.25, rub: 0.40, step: 0.1, edgeWidth: 0.05, edgeLight: 0.95, light: (_x, y) => 0.85 - (y - floor + 3.4) * 0.10, seed, halo: 0.07, ...k });
  // the hook and the bell
  put(limb([[-1.9, -2.2], [-2.0, -4.6], [-2.12, -5.45], [-2.4, -5.95 + 0.02]], () => 0.07, 6), STEEL, STEELE, { step: 0.06 }); const sw = b.state === 'dazed' ? 0.7 * Math.sin(t * 19) * Math.max(0, 1 - b.t / 1.5) : 0.13 * Math.sin(t * 5), B = (u: number, v: number): Pt => [-BELL.back + u * Math.cos(sw) - v * Math.sin(sw), -5.82 + u * Math.sin(sw) + v * Math.cos(sw)];
  put([B(-0.11, 0.05), B(-0.2, 0.28), B(-0.26, 0.62), B(-0.42, 0.88), B(0.42, 0.88), B(0.26, 0.62), B(0.2, 0.28), B(0.11, 0.05)], C.box, C.boxEdge, { much: 1.8, rub: 0.75, step: 0.07 }); put(oval(...B(0, 0.95), 0.12, 0.12, 0, 10), C.wood, C.woodEdge, { step: 0.05, halo: 0 });
  // back, cab, bonnet
  put([[-2.9, -0.55], [-2.9, -1.9], [-1.2, -2.05], [-1.2, -0.5]], C.brown, C.brownEdge, { dir: () => 0.05 }); for (const v of [-1.0, -1.45]) pen.line(M([[-2.85, v], [-1.25, v - 0.05]]), 0.04, C.brownEdge, 0.8, v * 3); pen.lift(); put(curve([[-2.95, -1.85], [-2.5, -2.35], [-1.9, -2.2], [-1.3, -2.45], [-1.1, -1.95]], true, 5), C.snow, C.white, { step: 0.09 });
  put([[-1.25, -0.5], [-1.25, -3.35], [-0.95, -3.55], [0.65, -3.5], [0.95, -2.0], [0.95, -0.5]], BODY, BODYE, { dir: () => 1.5 }); put([[-0.85, -2.05], [-0.85, -3.1], [0.45, -3.1], [0.68, -2.05]], b.won ? INK : C.lamp, C.lampEdge, { much: b.won ? 0 : 1.2, rub: b.won ? 1 : 0.4, step: 0.08, edgeWidth: 0.06 });
  if (!b.won) { const wake = b.state === 'dazed'; pen.lift(); sleeper(pen, P(-0.2, -1.22), d, t, boil, wake); put([[-1.0, -0.5], [-1.0, -2.02], [0.75, -2.02], [0.8, -0.5]], BODY, BODYE, { dir: () => 1.5, halo: 0 }); }
  pen.line(M([[-0.55, -1.5], [-0.3, -1.5]]), 0.06, STEELE, 0.9, 3); pen.lift(); put(curve([[-1.4, -3.4], [-0.9, -3.85], [0.0, -3.72], [0.6, -3.86], [0.85, -3.42]], true, 5), C.snow, C.white, { step: 0.09 });
  put([[0.9, -0.5], [0.92, -1.75], [2.05, -1.55], [2.15, -0.5]], BODY, BODYE, { dir: () => 0.05 }); for (const u of [1.25, 1.5, 1.75]) pen.line(M([[u, -1.4], [u + 0.02, -0.85]]), 0.05, BODYE, 0.8, u); pen.lift(); put(oval(2.05, -1.2, 0.2, 0.24, 0, 14), C.lamp, C.lampEdge, { much: 2, rub: 0.9, step: 0.07 });
  put(limb([[1.4, -1.65], [1.42, -2.35], [1.2, -2.6]], () => 0.09, 4), STEEL, STEELE, { step: 0.06 });
  for (const u of [-2.1, 0.0, 1.35]) { const R = 0.56, a = (b.x / R) * 1, w = P(u, -0.36); pen.shape(oval(w[0], w[1], R, R, 0, 22), { fill: INK, much: 0, rub: 1, edge: STEELE, edgeWidth: 0.09, halo: 0.06 }); pen.shape(oval(w[0], w[1], 0.24, 0.24, 0, 12), { fill: STEEL, much: 1, step: 0.07, edge: STEELE, edgeWidth: 0.03 }); for (let i = 0; i < 9; i++) { const g = a + i * 0.698; pen.seg(w[0] + Math.cos(g) * 0.42, w[1] + Math.sin(g) * 0.42, w[0] + Math.cos(g) * 0.62, w[1] + Math.sin(g) * 0.62, 0.06, STEELE, 0.9, i); } pen.lift(); }
  // the blade: the only hot thing on it, hence the only one that hurts
  put(limb([[2.0, -0.7], [2.6, -0.75]], () => 0.11, 3), STEEL, STEELE, { step: 0.06 }); const low = b.hits === 0 || b.won ? 0.1 : 0.95;
  put(curve([[BLADE.from + 0.25, -BLADE.up], [BLADE.from + 0.65, -1.3], [BLADE.from + 0.75, -0.5], [BLADE.to, low], [BLADE.to - 0.45, low + 0.08], [BLADE.from + 0.3, -0.3], [BLADE.from + 0.15, -1.3]], true, 5), HOT, HOTE, { much: 1.9, rub: 0.7, step: 0.09, dir: () => 1.3 }); if (b.state === 'come') { const r = rng(boil * 7 + 3); for (let i = 0; i < 16; i++) { const q = P(BLADE.to - 0.2 + r() * 1.3, -r() * 1.7); pen.stroke(q[0], q[1], -0.7 * d + r(), 0.05 + r() * 0.12, 0.10, i % 3 ? C.white : C.snowBlue, 0.95); } pen.lift(); }
  for (let i = 0; i < b.sparks.length; i += 4) { const x = b.sparks[i], y = b.sparks[i + 1], a = Math.atan2(b.sparks[i + 3], b.sparks[i + 2]); pen.shape(oval(x, y, 0.26, 0.22, a, 9), { fill: HOT, much: 2, rub: 0.9, step: 0.07, edge: HOTE, edgeWidth: 0.05, halo: 0.06 }); pen.seg(x - Math.cos(a) * 0.3, y - Math.sin(a) * 0.3, x - Math.cos(a) * 0.85, y - Math.sin(a) * 0.85, 0.07, HOTE, 0.8, i); pen.lift(); }
}
function sleeper(pen: Pen, at: Pt, d: 1 | -1, t: number, boil: number, wake: boolean): void {
  gaspard(pen, { x: at[0], y: at[1] + (wake ? 0 : 0.12 + 0.03 * Math.sin(t * 2)), face: d, t, boil, talk: false, does: wake ? 'idle' : 'sleep' });
  if (!wake) for (let i = 0; i < 3; i++) { const k = (t * 0.45 + i / 3) % 1, x = at[0] - d * (0.3 + k * 1.3), y = at[1] - 2.6 - k * 1.5, s = 0.10 + 0.13 * k; pen.line([[x - s, y - s], [x + s, y - s], [x - s, y + s], [x + s, y + s]], 0.05, C.paper, 0.95 * (1 - k), i); } pen.lift();
}
/** The night train, seen from the side: it does not look at anyone. `x` is its nose. */
export function train(pen: Pen, x: number, y: number, t: number, left: number, right: number, still = false): void {
  const L = (fill: Colour, edge: Colour, k: Partial<Look> = {}): Look => ({ fill, edge, much: 0.95, rub: 0.30, step: 0.13, edgeWidth: 0.05, edgeLight: 0.8, light: (_a, b) => 0.75 - (b - y + 3) * 0.1, halo: 0.05, ...k }), roll = still ? 0 : 0.03 * Math.sin(t * 22);
  const wheel = (cx: number, r: number) => { if (cx < left - 1 || cx > right + 1) return; pen.shape(oval(cx, y - r, r, r, 0, 18), { fill: INK, rub: 1, much: 0, edge: STEELE, edgeWidth: 0.06, edgeLight: 0.75 }); for (let i = 0; i < 5; i++) { const g = (still ? 0 : x / r) + i * 1.257; pen.seg(cx, y - r, cx + Math.cos(g) * r * 0.85, y - r + Math.sin(g) * r * 0.85, 0.035, STEELE, 0.7, i); } pen.lift(); };
  for (let i = 5; i >= 0; i--) { // the coaches, last first
    const a = x - 7.4 - i * 6.3 - 5.9, b = a + 5.9; if (b < left || a > right) continue; const q = roll * (i % 2 ? 1 : -1); wheel(a + 1, 0.36); wheel(a + 1.9, 0.36); wheel(b - 1, 0.36); wheel(b - 1.9, 0.36); pen.shape(rect(b - 0.1, y - 1.0, b + 0.5, y - 0.75), L(STEEL, STEELE));
    pen.shape([[a, y - 0.55], [a, y - 2.75 + q], [b, y - 2.75 + q], [b, y - 0.55]], L(i % 2 ? ink('#2c5c78') : ink('#2f6e68'), i % 2 ? ink('#74aeca') : ink('#74c4b4'), { dir: () => 0.02 })); pen.line([[a, y - 1.0], [b, y - 1.0]], 0.05, C.gold, 0.7, i); pen.lift();
    for (let k = 0; k < 5; k++) { const u = a + 0.55 + k * 1.02; pen.shape(curve([[u, y - 1.4 + q], [u, y - 2.25 + q], [u + 0.35, y - 2.4 + q], [u + 0.7, y - 2.25 + q], [u + 0.7, y - 1.4 + q]], true, 3), L(C.lamp, C.lampEdge, { much: 1.7, rub: 0.7, step: 0.09, edgeWidth: 0.035, halo: 0 })); if ((i * 5 + k) % 4 === 1) pen.shape(curve([[u + 0.16, y - 1.42 + q], [u + 0.2, y - 1.8 + q], [u + 0.36, y - 2.02 + q], [u + 0.52, y - 1.8 + q], [u + 0.56, y - 1.42 + q]], true, 4), { fill: INK, rub: 1, much: 0 }); }
    pen.shape(curve([[a - 0.15, y - 2.68 + q], [a + 0.4, y - 3.02 + q], [(a + b) / 2, y - 2.95 + q], [b - 0.5, y - 3.05 + q], [b + 0.15, y - 2.68 + q]], true, 6), L(C.snow, C.white, { much: 1.1, step: 0.1 }));
  }
  if (x > left - 8 && x - 8 < right) {
    const X = (u: number): number => x - u; wheel(X(6.6), 0.42); wheel(X(5.7), 0.42); pen.shape(rect(X(7.2), y - 2.0 + roll, X(5.2), y - 0.6), L(STEEL, STEELE)); pen.shape(curve([[X(7.1), y - 1.95], [X(6.6), y - 2.35], [X(5.9), y - 2.25], [X(5.3), y - 1.95]], true, 4), L(INK, GREY_, { much: 0.4 }));
    pen.shape(rect(X(5.1), y - 3.1 + roll, X(3.5), y - 0.6), L(BODY, BODYE)); pen.shape(rect(X(4.75), y - 2.65 + roll, X(3.95), y - 1.85 + roll), L(C.lamp, C.lampEdge, { much: 1.8, rub: 0.7 })); pen.shape(curve([[X(5.4), y - 3.0], [X(4.9), y - 3.42], [X(3.7), y - 3.38], [X(3.25), y - 3.0]], true, 5), L(C.snow, C.white, { much: 1.2 }));
    pen.shape(curve([[X(3.5), y - 0.75], [X(3.5), y - 2.35 + roll], [X(0.9), y - 2.35 + roll], [X(0.45), y - 1.6 + roll], [X(0.9), y - 0.75]], true, 4), L(BODY, BODYE, { dir: () => 0.03 })); for (const u of [2.8, 1.9, 1.2]) pen.line([[X(u), y - 0.8], [X(u), y - 2.3]], 0.06, C.gold, 0.75, u); pen.lift();
    pen.shape([[X(1.5), y - 2.3], [X(1.65), y - 3.2 + roll], [X(0.95), y - 3.2 + roll], [X(1.1), y - 2.3]], L(STEEL, STEELE)); pen.shape(oval(X(2.4), y - 2.42, 0.28, 0.24, 0, 12), L(C.gold, C.goldEdge)); pen.shape(oval(X(0.55), y - 1.85 + roll, 0.24, 0.24, 0, 14), L(C.lamp, C.lampEdge, { much: 2.2, rub: 0.95 })); for (const u of [3.0, 1.9, 0.95]) wheel(X(u), u > 0.96 ? 0.56 : 0.36);
    if (!still) { const c = Math.cos(x / 0.56) * 0.3, s = Math.sin(x / 0.56) * 0.3; pen.line([[X(3.0) + c, y - 0.56 + s], [X(1.9) + c, y - 0.56 + s]], 0.08, STEELE, 0.95, 2); pen.lift(); } pen.shape([[X(0.6), y - 0.6], [X(-0.25), y - 0.05], [X(0.7), y - 0.05]], L(HOT_IRON, STEELE));
    for (let i = 0; i < 9; i++) { const k = (t * (still ? 0.22 : 0.7) + i / 9) % 1, sx = X(1.3) - k * (still ? 1.6 : 9) - k * k * (still ? 1 : 3), sy = y - 3.4 - k * 2.6 + 0.3 * noise(i * 3, t), r = 0.28 + k * 0.95; pen.shape(oval(sx, sy, r * 1.25, r, 0.2, 14).map(([a, b], j): Pt => [a + 0.16 * r * noise(j * 1.7, i + Math.floor(t * 6)), b + 0.16 * r * noise(j * 1.3 + 5, i)]), { fill: C.smoke, much: 0.95 * (1 - k), rub: 0.10 * (1 - k), step: 0.16, edge: C.cloudEdge, edgeWidth: 0.05, edgeLight: 0.8 * (1 - k), sheer: k > 0.4, light: () => 0.6, dir: (a, b) => Math.atan2(b - sy, a - sx) + 1.6 }); }
  }
}
const GREY_ = ink('#8d97a8'), HOT_IRON = ink('#5a6478');
