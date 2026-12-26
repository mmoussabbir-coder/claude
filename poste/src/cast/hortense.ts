// Hortense, the great owl. Old, proud, half blind of her left eye, and dressed: every feather that counts is a shape of its own.
// She is drawn from the front, the middle of her body at x, y, her feet 1.3 below. All of her is numbers, so that one attitude flows into the next.
import { curve, limb, noise, oval, type Pt } from '../chalk/hand.ts';
import { ink, type Colour, type Look, type Pen } from '../chalk/pen.ts';

const BACK = ink('#7d5236'), BACKE = ink('#d9a676'), QUILL = ink('#5f3d2a'), WARM = ink('#b27a4a'), WARME = ink('#efc896'), CHEST = ink('#d3a774'), CHESTE = ink('#f6dfb6'), BAR = ink('#4a2c1f'), DISC = ink('#eedcb8'), DISCE = ink('#fff4da'), RIM = ink('#5b3524'),
  BROW = ink('#fffaf0'), AMBER = ink('#ffb02e'), AMBERE = ink('#ffe28a'), MILK = ink('#a9b6b4'), MILKE = ink('#e2ebe6'), INK = ink('#0b0c13'), HORN = ink('#3b3a44'), HORNE = ink('#c9c2b4'), GAPE = ink('#c4503a'), HOT = ink('#ff6a3a'), HOTE = ink('#ffb08a'), RUST = ink('#8a4a2a');

/** Everything about her that can move. Angles in turns of the hand: radians, 0 straight out, more is lower. */
export interface Pose {
  /** 0 folded, 1 as wide as she goes. */ open: number; /** Of the open wings: -1 up over the head, 1 down in front. */ flap: number; /** How far the ends lag behind the arms. */ lag: number; /** The whole body, leaning; positive to the right. */ tilt: number;
  /** Head against the body. */ hx: number; hy: number; /** Head on its side, as they do to hear. */ cock: number; /** Which way the face points, -1 to 1. */ gx: number; gy: number;
  /** Eyelids, her good one and the clouded one: 0 shut, 1 open. */ good: number; bad: number; /** Pupils: 1 wide as in the dark. */ wide: number; /** Brows: 1 furious, -1 sorry. */ brow: number; beak: number; /** Tufts: 1 up, -1 flat. */ ears: number;
  /** Feet: 0 under her feathers, 1 thrown out with the claws spread. */ claws: number; /** Which way they are thrown. */ reach: number; /** Feathers on end. */ ruffle: number; /** Drawn together, 1 is herself. */ tall: number; tail: number;
}
const REST: Pose = { open: 0, flap: 0, lag: 0, tilt: 0, hx: 0, hy: 0, cock: 0, gx: 0, gy: 0.1, good: 0.72, bad: 0.4, wide: 0.45, brow: 0.12, beak: 0, ears: 0.35, claws: 0.25, reach: 0, ruffle: 0.2, tall: 1, tail: 0.15 };
/** Her attitudes; what is not said is as at rest. */
export const POSES = {
  perch: {}, look: { good: 1, bad: 0.55, ears: 0.9, brow: 0.45, hy: -0.06, tall: 1.05, ruffle: 0.05 }, listen: { good: 0.08, bad: 0.05, ears: 1, brow: 0.1, cock: 0.5, hy: 0.04, ruffle: 0 }, crouch: { open: 0.34, flap: -0.2, good: 1, bad: 0.7, ears: -0.6, brow: 1, hy: 0.42, tall: 0.8, claws: 0.3, ruffle: 0.6, tail: 0.7 },
  hover: { open: 1, good: 1, bad: 0.7, ears: 0.3, brow: 0.6, claws: 0.45, tail: 0.8, ruffle: 0.1 }, glide: { open: 1, flap: -0.12, good: 1, bad: 0.8, ears: -0.9, brow: 0.9, claws: 0.75, tail: 0.6, ruffle: 0, hy: 0.16 },
  stoop: { open: 0.72, flap: -1.35, good: 1, bad: 0.9, wide: 0.2, ears: -1, brow: 1, beak: 0.5, claws: 1, tail: 0.25, ruffle: 0, tall: 1.1, hy: 0.1 }, brake: { open: 1, flap: 0.35, good: 1, bad: 0.8, ears: 0.7, brow: 0.4, claws: 0.9, tail: 1, ruffle: 0.4, tilt: 0 },
  stuck: { open: 0.85, good: 1, bad: 1, wide: 0.95, ears: 0.9, brow: -0.7, beak: 0.55, claws: 0, tail: 0.9, ruffle: 0.8, hy: -0.05 }, dazed: { open: 0.3, flap: 0.8, good: 0.45, bad: 0.2, wide: 0.9, ears: -0.7, brow: -0.9, beak: 0.3, claws: 0.5, tall: 0.88, ruffle: 1, hy: 0.18 },
  hurt: { open: 0.95, flap: -0.5, good: 0.05, bad: 0.02, ears: -1, brow: -1, beak: 1, claws: 0.9, ruffle: 1, tail: 1 }, swell: { open: 1, flap: -1.1, good: 1, bad: 0.9, ears: 1, brow: 1, beak: 0.15, claws: 0.6, ruffle: 1, tall: 1.12, tail: 1, hy: -0.06 },
  beat: { open: 1, flap: 0.95, good: 0.75, bad: 0.5, ears: -0.5, brow: 1, beak: 0.7, claws: 0.7, ruffle: 0, tall: 0.94, tail: 0.9, hy: 0.12 }, pant: { open: 0.92, good: 0.5, bad: 0.2, ears: -0.3, brow: -0.3, beak: 0.5, claws: 0.3, ruffle: 0.7, hy: 0.14, tail: 0.6 },
  tired: { good: 0.6, bad: 0.3, ears: -0.15, brow: -0.35, hy: 0.09, ruffle: 0.75, tall: 0.96, claws: 0.25 },
} satisfies Record<string, Partial<Pose>>;
export type Attitude = keyof typeof POSES;
const KEYS = Object.keys(REST) as (keyof Pose)[];
/** She has weight: what is asked of her comes with a little delay, and the lightest parts swing past it. */
export class Rig {
  p: Pose = { ...REST }; private v: Record<string, number> = {}; private last = -1;
  /** `t` seconds; `quick` is how fast she takes the attitude. */
  to(t: number, name: Attitude, more: Partial<Pose> = {}, quick = 1): Pose {
    const goal: Pose = { ...REST, ...POSES[name], ...more }; let dt = t - this.last; this.last = t; if (dt < 0 || dt > 0.25) { Object.assign(this.p, goal); this.v = {}; return this.p; } const flap = this.p.flap;
    for (; dt > 1e-5; dt -= 1 / 240) { const s = Math.min(dt, 1 / 240); for (const k of KEYS) { if (k === 'lag') continue; const soft = k === 'ears' || k === 'ruffle' || k === 'tail', w = (k === 'good' || k === 'bad' || k === 'flap' ? 34 : soft ? 15 : 19) * quick, z = soft ? 0.42 : k === 'hx' || k === 'hy' ? 0.62 : 0.95, v = (this.v[k] ??= 0) + (w * w * (goal[k] - this.p[k]) - 2 * z * w * this.v[k]) * s; this.v[k] = v; this.p[k] += v * s; } }
    const pull = Math.max(-1, Math.min(1, (this.p.flap - flap) * 5.5)); this.p.lag += (pull - this.p.lag) * 0.3; return this.p;
  }
}

export interface At { x: number; y: number; t: number; boil: number; talk?: boolean; size?: number; /** Only this much light on her, 0 to 1. */ light?: number }
const mix = (a: number, b: number, k: number) => a + (b - a) * k, hold = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export function hortense(pen: Pen, at: At, p: Pose): void {
  const z = at.size ?? 1, lit = at.light ?? 1, seed = 1 + (at.boil % 4), c = Math.cos(p.tilt), n = Math.sin(p.tilt), breath = 0.012 * Math.sin(at.t * 2.1) * (1 + p.ruffle);
  const P = (u: number, v: number): Pt => { u *= 2 - p.tall + breath; v *= p.tall; return [at.x + (u * c - v * n) * z, at.y + (u * n + v * c) * z]; }, M = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => P(u, v));
  const put = (q: readonly Pt[], fill: Colour, edge: Colour, k: Partial<Look> = {}) => pen.shape(q, { fill, edge, much: 1.25 * lit, rub: 0.2 * lit, step: 0.085 * z, edgeWidth: 0.036 * z, edgeLight: 0.92 * lit, light: () => 0.62, seed, halo: 0.045, ...k });
  const mark = (q: readonly Pt[], w: number, col: Colour, a = 0.85, s = 1) => pen.line(q, w * z, col, a * lit, s);
  /** One feather from the body, along an angle, bent; dark bars across. */
  const feather = (r: Pt, a: number, l: number, w: number, bend: number, fill: Colour, edge: Colour, i: number, bars: number) => {
    const o: Pt[] = [0, 0.35, 0.7, 1].map((k) => { const g = a + bend * k; return [r[0] + Math.cos(g) * l * k * z, r[1] + Math.sin(g) * l * k * z]; }), dir = Math.atan2(o[3][1] - r[1], o[3][0] - r[0]);
    put(limb(o, (k) => w * z * (0.55 + 0.6 * Math.sin(Math.min(1, k * 1.25) * 1.9)) * (k > 0.82 ? 1 - (k - 0.82) * 3.6 : 1), 4), fill, edge, { dir: () => dir, halo: 0.03, edgeWidth: 0.028 * z, seed: seed + i }); const q = curve(o, false, 4);
    for (let b = 1; b <= bars; b++) { const k = 0.3 + 0.62 * (b / (bars + 0.4)), j = Math.round(k * (q.length - 1)), e = q[j], f = q[Math.max(0, j - 1)], d = Math.atan2(e[1] - f[1], e[0] - f[0]) + 1.57, h = w * 0.72 * z; pen.seg(e[0] - Math.cos(d) * h, e[1] - Math.sin(d) * h, e[0] + Math.cos(d + 0.35) * h, e[1] + Math.sin(d + 0.35) * h, 0.075 * z, BAR, 0.8 * lit, b + i); } pen.lift();
  };

  /* wings: the arm, then what hangs from it, the long ones first */
  const wing = (s: 1 | -1) => {
    const o = hold(p.open, 0, 1.05), f = p.flap + s * p.tilt * 0.2, out = (a: number) => (s > 0 ? a : Math.PI - a), S = P(s * 0.4, -0.5), turn = p.tilt, step = (q: Pt, a: number, l: number): Pt => [q[0] + Math.cos(out(a) + turn) * l * z, q[1] + Math.sin(out(a) + turn) * l * z];
    const a1 = mix(1.22, -0.42 + f * 0.62, o), a2 = mix(1.75, -0.16 + f * 0.86, o), E = step(S, a1, mix(0.42, 0.72, o)), W = step(E, a2, mix(0.3, 0.8, o)), sway = 0.05 * Math.sin(at.t * 3 + s) + p.lag * 0.5, F = (a: number) => out(a) + turn;
    if (o < 0.3) { // folded: a cloak, its hem of long feathers crossing over the tail
      const k = 1 - o / 0.3, T = (u: number, v: number): Pt => { const q = P(s * (u + (1 - k) * (0.25 + v * 0.18)), v); return q; };
      for (let i = 0; i < 4; i++) feather(T(0.62 - i * 0.05, 0.25 + i * 0.12), F(1.5 + 0.12 * i + (1 - k) * -0.5), 1.02 - i * 0.10, 0.105, 0.14, QUILL, BACKE, i, 3);
      put(curve([T(0.36, -0.66), T(0.66, -0.5), T(0.85, -0.02), T(0.84, 0.44), T(0.66, 0.86), T(0.52, 0.62), T(0.47, 0.1)], true, 5), BACK, BACKE, { dir: () => F(1.4), light: (x, y) => 0.62 - ((y - at.y) / z) * 0.26 + s * ((x - at.x) / z - s * 0.6) * 0.5 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 3; i++) { const u = 0.55 + i * 0.115 + (r % 2) * 0.04, v = -0.36 + r * 0.24 + i * 0.05; mark([T(u - 0.055, v - 0.02), T(u - 0.045, v + 0.055), T(u, v + 0.085), T(u + 0.045, v + 0.055), T(u + 0.05, v - 0.02)], 0.03, (r + i) % 3 ? BACKE : CHESTE, 0.8, r + i); } pen.lift(); return;
    }
    const i0 = 30, long = [1.42, 1.62, 1.70, 1.62, 1.42, 1.22]; for (let i = 0; i < 6; i++) { const k = i / 5, a = mix(1.35 + 0.05 * i, a2 - 0.28 + k * 1.35 + (f < 0 ? -f * 0.12 : 0), Math.min(1, o * 1.15)); feather(step(W, a2, 0.02 - k * 0.2), F(a - sway * (1.2 - k)), long[i] * mix(0.65, 1, o), 0.12, s * (0.20 - k * 0.1) + s * p.lag * -0.35, i % 2 ? QUILL : BACK, BACKE, i, 4); }
    for (let i = 0; i < 6; i++) { const k = (i + 0.5) / 6, r: Pt = k < 0.5 ? [mix(W[0], E[0], k * 2), mix(W[1], E[1], k * 2)] : [mix(E[0], S[0], k * 2 - 1), mix(E[1], S[1], k * 2 - 1)], a = mix(1.4, 1.42 + f * 0.36 - (0.5 - k) * 0.35, o); feather(r, F(a - sway * 0.5), (1.04 - 0.16 * k) * mix(0.75, 1, o), 0.145, s * 0.08, i % 2 ? BACK : RUST, BACKE, i + 7, 2); }
    // the coverts, two rows of scales, and the arm itself
    const top = curve([S, step(S, a1 - 0.10, 0.36), E, step(E, a2 - 0.12, 0.4), W], false, 5), low: Pt[] = []; for (let i = 0; i <= 14; i++) { const k = i / 14, q = curve([W, E, S], false, 7)[Math.round(k * 14)], d = (0.52 + (i % 2 ? 0.09 : -0.02)) * mix(0.8, 1, o); low.push([q[0] + Math.cos(F(1.45 + f * 0.3)) * d * z, q[1] + Math.sin(F(1.45 + f * 0.3)) * d * z]); }
    for (const j of [0, 1]) feather(step(W, a2, 0.02), F(a2 - 0.42 + j * 0.3), (0.62 - j * 0.1) * mix(0.6, 1, o), 0.085, s * 0.25, WARM, WARME, i0 + j, 1);
    put([...top.map(([x, y]): Pt => [x + n * 0.1, y - 0.09 * z]), step(W, a2, 0.12), step(W, a2 + 0.6, 0.26), step(W, a2 + 1.1, 0.42), ...low.slice(1)], WARM, WARME, { dir: () => F(1.45 + f * 0.3), light: (x, y) => { let m = 9; for (const q of top) m = Math.min(m, Math.hypot(x - q[0], y - q[1])); return 0.92 - (m / z) * 1.05 + 0.15 * noise(x * 3, y * 3); } }); for (let i = 1; i < 9; i++) { const q = curve([W, E, S], false, 5)[i], d = F(1.45 + f * 0.3), h = 0.24 * z, e: Pt = [q[0] + Math.cos(d) * h, q[1] + Math.sin(d) * h]; mark([[e[0] - 0.09 * z, e[1] - 0.05 * z], [e[0] - 0.06 * z, e[1] + 0.03 * z], [e[0], e[1] + 0.06 * z], [e[0] + 0.06 * z, e[1] + 0.03 * z], [e[0] + 0.09 * z, e[1] - 0.05 * z]], 0.036, i % 3 ? BACK : CHESTE, 0.85, i); } pen.lift();
  };

  /* tail */
  { const o = p.tail; for (const i of [-2, 2, -1, 1, 0]) feather(P(i * 0.07, 0.72), 1.571 + p.tilt - i * (0.08 + 0.2 * o) - p.lag * 0.1, 0.82 + 0.1 * o - Math.abs(i) * 0.05, 0.11, 0, i % 2 ? QUILL : BACK, BACKE, i + 20, 3); }
  const front = p.open > 0.3; if (front) { wing(-1); wing(1); }

  /* legs: feathered to the toes; the claws are what one sees when it is too late */
  const leg = (s: 1 | -1) => {
    const k = hold(p.claws, 0, 1), h: Pt = P(s * 0.26, 0.72), f: Pt = P(s * mix(0.24, 0.32, k) + p.reach * k * 0.75, mix(1.2, 1.52, k) - Math.abs(p.reach) * k * 0.15), d = Math.atan2(f[1] - h[1], f[0] - h[0]);
    for (const j of [-1, 0, 1]) { const a = d + j * mix(0.62, 0.5, k) - (k < 0.4 ? 0 : 0), l = mix(0.16, 0.40, k * k) * z, m: Pt = [f[0] + Math.cos(a) * l, f[1] + Math.sin(a) * l * mix(0.5, 1, k)], e: Pt = [m[0] + Math.cos(a + j * -0.9 + (j ? 0 : 0.3 * s)) * l * 0.95, m[1] + Math.sin(a + j * -0.9 + (j ? 0 : 0.3 * s)) * l * 0.95]; const hot = k > 0.72, g = a + j * -0.35, q: Pt = [m[0] + Math.cos(g) * l * 0.7, m[1] + Math.sin(g) * l * 0.7]; put(limb([f, m], (u) => z * mix(mix(0.062, 0.085, k), 0.055, u), 3), HORN, HORNE, { halo: 0.02, rub: 0.7 * lit, edgeWidth: 0.024 * z, step: 0.05 }); put(limb([m, q, [q[0] + (e[0] - m[0]) * 0.55, q[1] + (e[1] - m[1]) * 0.55 + (hot ? 0.06 * z : 0)]], (u) => z * mix(mix(0.045, 0.06, k), 0.006, u), 4), hot ? HOT : HORN, hot ? HOTE : HORNE, { halo: 0.02, rub: 0.8 * lit, edgeWidth: 0.022 * z, step: 0.05 }); }
    put(limb([h, [(h[0] + f[0]) / 2 + s * 0.05 * z, (h[1] + f[1]) / 2], f], (q) => z * mix(0.21, 0.085, q), 4), CHEST, CHESTE, { dir: () => d, step: 0.07 * z, halo: 0.03 });
  }; leg(-1); leg(1);

  /* body: bib, breast barred like bark */
  const r = p.ruffle, body: Pt[] = []; { const q: Pt[] = [[0, -0.86], [0.42, -0.74], [0.64, -0.36], [0.69, 0.1], [0.57, 0.6], [0.3, 0.93], [0, 1.02], [-0.3, 0.93], [-0.57, 0.6], [-0.69, 0.1], [-0.64, -0.36], [-0.42, -0.74]], o = curve(q, true, 5); o.forEach(([u, v], i) => { const d = Math.hypot(u, v) || 1, w = (i % 2 ? 0.05 : -0.012) * r * (v > -0.6 ? 1 : 0.3) + 0.03 * r; body.push(P(u + (u / d) * w, v + (v / d) * w)); }); }
  put(body, CHEST, CHESTE, { dir: (x) => 1.57 + p.tilt - (x - at.x) * 0.4, step: 0.08 * z, light: (x, y) => 0.66 + 0.2 * noise(x * 4, y * 2) - Math.max(0, Math.abs((x - at.x) / z + 0.12) - 0.2) * 0.85 - Math.max(0, (y - at.y) / z - 0.2) * 0.35 });
  for (let k = 0; k < 6; k++) { const v = -0.24 + k * 0.2, half = 0.58 * Math.sqrt(Math.max(0, 1 - ((v - 0.1) / 0.98) ** 2)), m = 3 + (k % 2); for (let i = 0; i < m; i++) { const u = (i - (m - 1) / 2) * ((half * 2) / m) * 0.98, h = 0.075 + 0.02 * r; mark([P(u - h, v - 0.055), P(u - h * 0.3, v + 0.02), P(u + h * 0.3, v + 0.02), P(u + h, v - 0.055)], 0.052, i % 2 === k % 2 ? BAR : RUST, 0.88, k * 5 + i); mark([P(u, v + 0.03), P(u, v + 0.10)], 0.03, BAR, 0.6, i); } } pen.lift();
  if (!front) { wing(-1); wing(1); }

  /* head: it turns on its own; the face slides over it */
  const N = at.talk ? 0.022 * Math.sin(at.t * 8.3) + 0.014 * Math.sin(at.t * 13) : 0, gx = hold(p.gx, -1, 1), gy = hold(p.gy, -1, 1), ck = p.cock + p.tilt * -0.35, cc = Math.cos(ck), cn = Math.sin(ck), Hx = p.hx, Hy = -0.98 + p.hy + N;
  const H = (u: number, v: number): Pt => P(Hx + u * cc - v * cn, Hy + u * cn + v * cc), Q = (u: number, v: number): Pt => { const far = Math.sign(u) === Math.sign(gx) ? 1 - 0.20 * Math.abs(gx) : 1 + 0.03 * Math.abs(gx); return H(u * far + gx * 0.15, v + gy * 0.07); }, HM = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => H(u, v)), QM = (q: readonly Pt[]): Pt[] => q.map(([u, v]) => Q(u, v));
  for (const s of [-1, 1] as const) for (const [i, l, d] of [[0, 0.50, 0.30], [1, 0.60, 0.05], [2, 0.42, -0.24]] as const) { const up = p.ears, a = -1.57 + s * (0.52 + d * 0.9 + (1 - up) * 0.41), b: Pt = [s * (0.36 + d * 0.22) - gx * 0.05, -0.33]; const e: Pt = [b[0] + Math.cos(a) * l * (0.85 + 0.15 * up), b[1] + Math.sin(a) * l * (0.85 + 0.15 * up)], m: Pt = [(b[0] + e[0]) / 2 + s * 0.05, (b[1] + e[1]) / 2 - 0.01]; put(limb(HM([b, m, e]), (k) => z * mix(0.115, 0.018, k ** 1.4), 4), i === 1 ? QUILL : BACK, BACKE, { dir: () => a + p.tilt, step: 0.06 * z, halo: 0.03 }); }
  { const q = curve(HM([[0, -0.50], [0.40, -0.44], [0.69, -0.14], [0.68, 0.24], [0.42, 0.50], [0, 0.58], [-0.42, 0.50], [-0.68, 0.24], [-0.69, -0.14], [-0.40, -0.44]]), true, 5); put(q, WARM, WARME, { dir: (x, y) => Math.atan2(y - H(0, 0)[1], x - H(0, 0)[0]), light: (x, y) => 0.62 + 0.3 * noise(x * 5, y * 5) - ((x - at.x) / z) * 0.25 - Math.max(0, (y - H(0, 0)[1]) / z) * 0.5 }); for (let i = 0; i < 9; i++) { const u = -0.4 + i * 0.1; mark(HM([[u - 0.03, -0.41 + u * u * 0.6], [u + 0.01, -0.33 + u * u * 0.6]]), 0.04, BAR, 0.8, i); } pen.lift(); }
  // the disc: two dishes that gather every sound, a dark rim around
  const disc = (g: number): Pt[] => curve(QM([[0, -0.20 * g], [0.20 * g, -0.36 * g], [0.45 * g, -0.27 * g], [0.58 * g, 0.03 * g], [0.45 * g, 0.34 * g], [0.17 * g, 0.47 * g], [0, 0.43 * g], [-0.17 * g, 0.47 * g], [-0.45 * g, 0.34 * g], [-0.58 * g, 0.03 * g], [-0.45 * g, -0.27 * g], [-0.20 * g, -0.36 * g]]), true, 4);
  put(disc(1.08), RIM, BAR, { halo: 0, rub: 0.75 * lit, much: 0.6 * lit, edgeWidth: 0.02 }); const L = Q(-0.27, 0.02), R = Q(0.27, 0.02); put(disc(1), DISC, DISCE, { halo: 0, step: 0.055 * z, much: 1.35 * lit, rub: 0.42 * lit, dir: (x, y) => { const m = Math.abs(x - L[0]) < Math.abs(x - R[0]) ? L : R; return Math.atan2(y - m[1], x - m[0]); }, light: (x, y) => { const m = Math.abs(x - L[0]) < Math.abs(x - R[0]) ? L : R, d = Math.hypot(x - m[0], y - m[1]) / z; return 0.86 - (d > 0.24 && d < 0.29 ? 0.35 : 0) - (d < 0.16 ? 0.4 : 0); } });
  // eyes: amber on her right, milk on her left
  for (const s of [-1, 1] as const) {
    const bad = s > 0, e = hold(bad ? p.bad : p.good, 0, 1), cx = s * 0.255, cy = 0.0, R0 = 0.172; put(curve(QM([[cx - 0.21, cy], [cx, cy - 0.215], [cx + 0.21, cy + 0.01], [cx, cy + 0.205]]), true, 4), BAR, BAR, { halo: 0, much: 0.2, rub: 0.92 * lit, edgeWidth: 0.02 });
    if (e > 0.07) { // the lid comes from above, the brow leans on it
      const o: Pt[] = []; for (let i = 0; i <= 10; i++) { const g = Math.PI * (i / 10); o.push([cx + Math.cos(g) * R0, cy + Math.sin(g) * R0 * (0.55 + 0.45 * e)]); } for (let i = 1; i < 10; i++) { const g = Math.PI * (1 + i / 10); o.push([cx + Math.cos(g) * R0, cy + Math.sin(g) * R0 * (2 * e - 1)]); }
      put(QM(o), bad ? MILK : AMBER, bad ? MILKE : AMBERE, { halo: 0, rub: 0.92, much: 0.7, step: 0.045 * z, edgeWidth: 0.026 * z, edgeLight: 1 }); const pr = bad ? 0.055 : mix(0.052, 0.118, p.wide), px = cx + gx * 0.055, py = cy + gy * 0.045 + (1 - e) * 0.05; if (e > 0.22) { put(QM(oval(px, py, pr, pr * Math.min(1, 0.35 + e), 0, 12)), bad ? HORN : INK, bad ? MILK : INK, { halo: 0, much: 0, rub: bad ? 0.55 : 1, edgeWidth: 0.012 }); const g = Q(px - 0.045, py - 0.055); if (!bad || e > 0.6) { pen.stroke(g[0], g[1], 0.5, 0.012 * z, 0.05 * z, BROW, bad ? 0.5 : 1); pen.lift(); } }
    } else { mark(curve(QM([[cx - 0.16, cy + 0.01], [cx, cy + 0.075], [cx + 0.16, cy + 0.0]]), false, 4), 0.04, WARME, 0.95, s + 4); for (const d of [-0.09, 0, 0.09]) mark(QM([[cx + d, cy + 0.06], [cx + d * 1.3, cy + 0.12]]), 0.026, WARME, 0.8, d * 9); pen.lift(); }
  }
  // beak: hooked, between two moustaches
  { const b = hold(p.beak + (at.talk ? 0.35 + 0.35 * Math.sin(at.t * 15.7) * (0.6 + 0.4 * Math.sin(at.t * 4.3)) : 0), 0, 1); if (b > 0.06) put(QM([[-0.055, 0.16], [0.055, 0.16], [0.045, 0.27 + b * 0.10], [0, 0.31 + b * 0.12], [-0.045, 0.27 + b * 0.10]]), GAPE, HORNE, { halo: 0, rub: 0.95 * lit, much: 0.4, edgeWidth: 0.022 * z }); put(curve(QM([[0, 0.02], [0.075, 0.11], [0.062, 0.22], [0.012, 0.335], [-0.03, 0.30], [-0.062, 0.22], [-0.075, 0.11]]), true, 4), HORN, HORNE, { halo: 0, rub: 0.85 * lit, step: 0.04, edgeWidth: 0.026 * z }); mark(QM([[-0.012, 0.07], [-0.03, 0.2]]), 0.022, HORNE, 0.8); pen.lift();
    for (const s of [-1, 1]) for (const [i, l] of [[0, 0.17], [1, 0.21], [2, 0.15]]) { const y0 = 0.10 + i * 0.05; mark(QM([[s * 0.075, y0], [s * (0.10 + l * 0.35), y0 + 0.07 + 0.02 * i], [s * (0.09 + l * 0.6), y0 + 0.14 + 0.05 * i]]), 0.034, BROW, 0.95, i + s); } pen.lift(); }
  // brows: white, long, and they have grown down past her face
  for (const s of [-1, 1] as const) { const a = p.brow, sw = p.lag * 0.05 + 0.012 * Math.sin(at.t * 1.7 + s); for (const [i, len] of [[0, 1], [1, 0.82], [2, 0.62]] as const) { const d = i * 0.045; put(limb(QM([[s * 0.06, -0.10 + a * 0.07 + d], [s * (0.24), -0.25 + d + a * 0.045], [s * (0.24 + 0.28 * len), -0.24 + d - a * 0.09 + (1 - len) * 0.02], [s * (0.30 + 0.45 * len) + sw, -0.08 + d * 1.6 - a * 0.16 + sw]]), (k) => z * 0.052 * (1 - 0.72 * k) * (0.6 + 0.4 * len), 4), BROW, BROW, { halo: i ? 0 : 0.02, rub: 0.8 * lit, step: 0.045 * z, edgeWidth: 0.018 }); } }
  // ruff under the chin
  for (let i = 0; i < 7; i++) { const u = -0.36 + i * 0.12, v = 0.50 - u * u * 0.55 + 0.03 * r; mark(HM([[u, v], [u * 1.1, v + 0.10 + 0.05 * r], [u * 1.25 + 0.015, v + 0.19 + 0.08 * r]]), 0.05, i % 2 ? BROW : CHESTE, 0.95, i + 2); } pen.lift();
}
/** What is left of her in the dark. The clouded one gives less light, and shuts a little after the other. */
export function lamps(pen: Pen, x: number, y: number, size: number, good: number, bad: number, look: Pt, anger: number, hers: boolean): void {
  for (const s of [-1, 1] as const) { const o = hold(s > 0 ? bad : good, 0, 1), cx = x + s * 0.30 * size, R0 = 0.20 * size, dim = hers && s > 0; if (o < 0.08) { pen.line(curve([[cx - R0, y], [cx, y + R0 * 0.45], [cx + R0, y - 0.01]], false, 4), 0.035 * size, dim ? MILK : AMBER, 0.35, s + 3); pen.lift(); continue; }
    const q: Pt[] = []; for (let i = 0; i <= 10; i++) { const g = Math.PI * (i / 10); q.push([cx + Math.cos(g) * R0, y + Math.sin(g) * R0 * (0.5 + 0.5 * o)]); } for (let i = 1; i < 10; i++) { const g = Math.PI * (1 + i / 10), k = Math.cos(g) * s; q.push([cx + Math.cos(g) * R0, y + Math.sin(g) * R0 * (2 * o - 1) + anger * R0 * 0.55 * Math.max(0, -k)]); }
    pen.shape(q, { fill: dim ? MILK : AMBER, edge: dim ? MILKE : AMBERE, rub: dim ? 0.55 : 0.95, much: dim ? 0.4 : 1, step: 0.05, edgeWidth: 0.03 * size, edgeLight: dim ? 0.55 : 1 }); if (o > 0.25) pen.shape(oval(cx + look[0] * 0.05 * size, y + look[1] * 0.04 * size + (1 - o) * 0.05, 0.085 * size, 0.095 * size * Math.min(1, 0.3 + o), 0, 12), { fill: INK, rub: 1, much: 0, edge: INK, edgeWidth: 0.01 }); }
}
