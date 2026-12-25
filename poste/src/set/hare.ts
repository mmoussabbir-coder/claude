// The postman: a needle-felted hare, about as tall as a hand, with a knitted scarf, a cap and a bag. Built again at each picture from a pose.
import { chain, ID, move, put, rx, ry, rz, size, type Mat, type Mesh, type V3 } from '../render/mesh';

export interface Pose {
  x: number; y: number; /** 1 to the right. */ face: number; /** Body leaning, radians, forward positive. */ lean: number; head: number; /** Turned to us, 0 to 1. */ look: number;
  /** Ears swept back 0 to 1, each. */ ears: [number, number]; /** Hind feet and hands, from the body, facing right. */ feet: [V3, V3]; hands: [V3, V3];
  stretch: number; blink: number; /** The scarf's free ends, in the world, from the neck outwards. */ scarf: V3[][]; bag: number;
}
const FUR = 0xb48f6d, PALE = 0xe6d8c2, DARK = 0x8a5f3d, PINK = 0xe59a8c, RED = 0xc6352b, NAVY = 0x27405c, BRASS = 0xe0b04a, HIDE = 0x9a5a2e;

export function hare(m: Mesh, p: Pose): void {
  const K = 1.36, base = chain(move(p.x, p.y, 0), size(p.face * K, K, K), rz(p.lean)), turn = 0.40 + 0.42 * p.look;
  const body = chain(base, ry(turn * 0.7), size(1 / Math.sqrt(p.stretch), p.stretch, 1 / Math.sqrt(p.stretch)));
  // body: a pear, pale in front
  m.at(body).mat('felt', FUR, 0.10).sheet(30, 18, pear(0.40, 0.56, 0), true);
  m.at(chain(body, move(0.135, 0.05, -0.10), rz(-0.08))).mat('felt', PALE, 0.09).sheet(22, 14, pear(0.30, 0.44, 0.02), true);
  // tail
  m.at(chain(base, move(-0.44, 0.30, 0.06))).mat('felt', PALE, 0.22).blob(0, 0, 0, 0.17, 0.16, 0.16, 0.06, 10);

  // legs behind first: thigh, then the long foot
  p.feet.forEach((f, i) => {
    const z = i ? -0.20 : 0.20, hip: V3 = [-0.10, 0.28, z], a = base;
    m.at(a).mat('felt', i ? FUR : 0xa07e5e, 0.09).limb([hip, [(hip[0] + f[0]) / 2 + (f[0] < hip[0] ? 0.10 : 0.16), (hip[1] + f[1]) / 2 - 0.02, z * 1.25], [f[0], f[1], z * 1.2]], (t) => (t < 0.02 ? 0.05 : 0.235 * (1 - t) ** 0.8 + 0.085 * t), 14);
    const air = f[0] < -0.4 ? 1.95 : 0.0;
    m.at(chain(a, move(f[0], f[1], z * 1.2), rz(air - p.lean * (1 - Math.min(1, air))))).mat('felt', PALE, 0.08).blob(0.13, 0.02, 0, 0.27, 0.095, 0.115, 0.03, 10);
  });

  // head, turned a little to us
  const neck: Mat = chain(base, move(0.10, -0.50 * p.stretch, -0.02), rz(p.head)), head = chain(neck, ry(turn), move(0.05, -0.30, 0));
  m.at(head).mat('felt', FUR, 0.09).sheet(32, 20, skull, true);
  m.mat('felt', PALE, 0.08).blob(0.26, 0.10, 0, 0.185, 0.135, 0.20, 0.03, 12); // muzzle
  m.blob(0.10, 0.17, 0, 0.24, 0.13, 0.25, 0.02, 12); // cheeks
  m.mat('felt', PINK, 0.02).blob(0.435, 0.045, 0, 0.045, 0.036, 0.05, 0.02, 8);
  for (const s of [-1, 1]) {
    // a bead sewn in a pale ring, looking ahead and a little to the side
    const at = chain(head, move(0.235, -0.085, 0.205 * s), ry(s < 0 ? 0.62 : -0.62));
    m.at(at).mat('felt', PALE, 0.03).blob(0, 0, 0.0, 0.085, 0.10, 0.085, 0.02, 9);
    if (p.blink > 0.6) m.at(at).mat('leather', 0x4a2f1f).limb([[0.075, 0.01, -0.05 * 1], [0.09, 0.03, 0], [0.075, 0.01, 0.05]], () => 0.012, 6);
    else { m.at(chain(at, move(0.032, 0.0, 0), size(1, 1 - p.blink, 1))).mat('bead', 0x0d0a0c).blob(0, 0, 0, 0.070, 0.082, 0.070, 0, 12); m.at(chain(at, move(0.088, -0.032, -0.026 * s * -1))).mat('glow', 0xffffff, 0.45).blob(0, 0, 0, 0.0145, 0.0145, 0.0145, 0, 6); }
  }
  // whiskers: nylon thread
  m.at(head).mat('card', 0xfff6e6); for (const s of [-1, 1]) for (const k of [0, 1, 2]) m.limb([[0.30, 0.09 + k * 0.03, 0.13 * s], [0.36, 0.07 + k * 0.06, 0.30 * s], [0.33, 0.06 + k * 0.10, 0.50 * s]], () => 0.0055, 4);

  // ears: long flat lobes, bent by the air
  p.ears.forEach((back, i) => {
    const s = i ? -1 : 1, root = chain(head, move(-0.03, -0.25, 0.115 * s), rz(-0.10 - back * 1.25), rx(-0.16 * s));
    const line = (t: number): V3 => [-0.34 * back * t * t - 0.05 * t, -0.98 * t + 0.20 * back * t * t, 0.04 * s * t];
    const w = (t: number) => 0.055 + 0.125 * Math.sin(Math.PI * Math.min(1, t * 0.93 + 0.05)) ** 0.75;
    const lobe = (k: number, d: number, lift: number) => (u: number, v: number): V3 => { const c = line(v), a = u * 6.28318, r = w(v) * k * (v > 0.985 ? 0.02 : v < 0.01 ? 0.2 : 1); return [c[0] + lift + Math.cos(a) * r * d, c[1], c[2] + Math.sin(a) * r]; };
    m.at(chain(root, ry(0.75))).mat('felt', i ? FUR : 0xa6825f, 0.06).sheet(16, 18, lobe(1, 0.36, 0), false);
    m.mat('felt', PINK, 0.05).sheet(14, 16, lobe(0.64, 0.22, 0.066), false);
    m.mat('felt', DARK, 0.07).at(chain(root, ry(0.75))).sheet(12, 4, (u, v) => lobe(1.05, 0.42, -0.006)(u, 0.88 + v * 0.115), false);
  });

  // cap: navy felt, a brass badge, a peak
  const cap = chain(head, move(0.055, -0.235, 0), rz(0.16));
  m.at(cap).mat('felt', NAVY, 0.035).lathe(0, 0, 0, (v) => (v < 0.4 ? [0.235 * Math.sqrt(v / 0.4) + 0.001, -0.135 + 0.02 * v] : v < 0.7 ? [0.235 - (v - 0.4) * 0.09, -0.127 + (v - 0.4) * 0.25] : [0.208, -0.052 + (v - 0.7) * 0.22]), 26, 10);
  m.mat('leather', 0x1c1a22).sheet(16, 4, (u, v) => { const a = (u - 0.5) * 2.3, r = 0.20 + v * 0.13 * Math.cos(a * 0.9); return [Math.cos(a) * r, 0.012 + v * 0.045, Math.sin(a) * r]; }).sheet(16, 4, (u, v) => { const a = (u - 0.5) * 2.3, r = 0.20 + v * 0.13 * Math.cos(a * 0.9); return [Math.cos(a) * r, 0.024 + v * 0.045, Math.sin(a) * r]; }, true);
  m.mat('leather', 0x8c3326).lathe(0, 0, 0, (v) => [0.214, -0.038 + v * 0.05], 26, 2);
  m.mat('metal', BRASS).blob(0.222, -0.028, -0.03, 0.018, 0.038, 0.045, 0, 8);

  // scarf: a ring round the neck, and what the wind takes
  const ring = chain(base, move(0.07, -0.47 * p.stretch, -0.01), rz(0.12), ry(turn * 0.5));
  m.at(ring).mat('knit', RED, 0.12).sheet(40, 12, (u, v) => { const a = u * 6.28318, b = v * 6.28318, r = 0.115 + 0.012 * Math.sin(a * 3); return [Math.cos(a) * (0.215 + r * 0.62 * Math.cos(b)), Math.sin(b) * r * 0.92 + 0.02 * Math.sin(a * 2), Math.sin(a) * (0.225 + r * 0.62 * Math.cos(b))]; }, false, (u, v) => [v * 10, u * 34, 0]);
  m.at(ID); p.scarf.forEach((pts) => { const o = put(ring, [-0.17, 0.05, -0.10]); pts = [o, ...pts.slice(1)]; ribbon(m, pts, 0.135, RED); const e = pts[pts.length - 1], f = pts[pts.length - 2], dx = e[0] - f[0], dy = e[1] - f[1], l = Math.hypot(dx, dy) || 1; for (let k = 0; k < 6; k++) { const o = (k / 5 - 0.5) * 0.24, q: V3 = [e[0] - (dy / l) * o, e[1] + (dx / l) * o, e[2]]; m.mat('knit', 0xe8dcc6).limb([q, [q[0] + (dx / l) * 0.07, q[1] + (dy / l) * 0.07 + 0.01, q[2]], [q[0] + (dx / l) * 0.12, q[1] + (dy / l) * 0.12 + 0.05, q[2]]], () => 0.017, 5, 1, 2); } });

  // the bag on its strap, a letter sticking out
  const bag = chain(base, move(-0.12, 0.20, -0.36), rz(p.bag), ry(-0.12));
  m.at(chain(base, ry(turn * 0.4))).mat('leather', 0x6e3d1e).sheet(30, 3, (u, v) => { const a = u * 6.28318; return [Math.cos(a) * 0.30 * (1 - 0.2 * Math.sin(a)) - 0.02 + (v - 0.5) * 0.07, Math.sin(a) * 0.47 - 0.08, -0.40 * Math.cos(a - 0.9) * 0.9 - 0.03]; }, true).sheet(30, 3, (u, v) => { const a = u * 6.28318; return [Math.cos(a) * 0.30 * (1 - 0.2 * Math.sin(a)) - 0.02 + (v - 0.5) * 0.07, Math.sin(a) * 0.47 - 0.08, -0.40 * Math.cos(a - 0.9) * 0.9 - 0.035]; });
  m.at(chain(bag, rz(-0.12))).mat('card', 0xfaf1dd).box(-0.15, -0.31, 0.015, 0.13, 0.05, 0.03, 0.004); m.mat('felt', RED, 0.01).blob(-0.01, -0.22, 0.012, 0.028, 0.028, 0.01, 0, 6);
  m.at(bag).mat('leather', HIDE).box(-0.23, -0.17, -0.055, 0.23, 0.19, 0.07, 0.035); m.mat('leather', 0x82481f).box(-0.24, -0.18, -0.08, 0.24, 0.035, -0.045, 0.02); m.mat('metal', BRASS).box(-0.03, -0.005, -0.10, 0.03, 0.065, -0.075, 0.01);

  // arms in front
  p.hands.forEach((h, i) => { const z = i ? -0.30 : 0.27, s: V3 = [0.10, -0.24, z * 0.86]; m.at(base).mat('felt', i ? FUR : 0xa07e5e, 0.07).limb([s, [(s[0] + h[0]) / 2 - 0.02, (s[1] + h[1]) / 2 + 0.07, z * 1.1], [h[0], h[1], z + h[2]]], (t) => (t < 0.02 ? 0.03 : 0.105 - 0.03 * t), 12); m.mat('felt', PALE, 0.07).blob(h[0], h[1], z + h[2], 0.095, 0.088, 0.09, 0.03, 9); });
  m.at(ID);
}
const pear = (a: number, b: number, dx: number) => (u: number, v: number): V3 => { const t = u * 6.28318, p = v * Math.PI, y = -Math.cos(p), r = Math.sin(p) * (0.76 + 0.30 * y); return [dx + a * r * Math.cos(t) - 0.10 * y * y, y * b, a * 0.94 * r * Math.sin(t)]; };
const skull = (u: number, v: number): V3 => { const t = u * 6.28318, p = v * Math.PI, y = -Math.cos(p), s = Math.sin(p), c = Math.cos(t); return [0.30 * s * c + 0.09 * Math.max(0, c) * s * (0.6 + 0.8 * y) - 0.02, 0.285 * y - 0.02 * c * s, 0.285 * s * Math.sin(t) * (1 - 0.10 * c)]; };
/** Knitted band: wide in the picture, thin in depth. */
function ribbon(m: Mesh, pts: V3[], half: number, colour: number): void {
  m.mat('knit', colour, 0.1);
  let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  const at = (t: number): V3 => { const k = Math.min(pts.length - 1.0001, t * (pts.length - 1)), i = Math.floor(k), f = k - i, s = f * f * (3 - 2 * f) * 0.35 + f * 0.65, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * s, a[1] + (b[1] - a[1]) * s, a[2] + (b[2] - a[2]) * s]; };
  m.sheet(16, pts.length * 5, (u, v) => { const p = at(v), a = at(Math.max(0, v - 0.04)), b = at(Math.min(1, v + 0.04)), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, t = u * 6.28318, w = Math.cos(t) * half * (0.75 + 0.25 * Math.min(1, v * 4)), z = Math.sin(t) * 0.042; return [p[0] - (dy / l) * w, p[1] + (dx / l) * w, p[2] + z + w * 0.25]; }, false, (u, v) => [(u < 0.5 ? u : 1 - u) * 14, v * len * 11, 0]);
}
