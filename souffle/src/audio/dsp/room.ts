// The places, as the ear knows them: first the walls one by one (mirror images of the source in a box), then the cloud they make together,
// each band of it dying at its own speed.
import { Biquad, bell, between, fades, rng } from './core.ts';

export type Hall = 'hall' | 'cellar' | 'greenhouse' | 'ballroom' | 'shore';
interface Box { size: [number, number, number]; /** How much of a wave a wall gives back. */ wall: number; dull: number; /** Seconds, low to high: 125, 500, 2000, 6000 Hz. */ t60: [number, number, number, number]; pre: number; late: number; early: number }
const BOXES: Record<Hall, Box> = {
  // Brick, soot and iron under a high roof.
  hall: { size: [23, 14, 11], wall: 0.8, dull: 2900, t60: [2.5, 2.3, 1.55, 0.7], pre: 0.022, late: 1, early: 0.8 },
  cellar: { size: [13, 6, 2.9], wall: 0.88, dull: 2300, t60: [2.0, 1.6, 1.05, 0.5], pre: 0.009, late: 0.9, early: 1.1 },
  greenhouse: { size: [18, 9, 7], wall: 0.9, dull: 5200, t60: [0.9, 1.7, 1.8, 0.95], pre: 0.014, late: 0.85, early: 0.9 },
  ballroom: { size: [30, 18, 9], wall: 0.86, dull: 3800, t60: [2.8, 2.9, 2.2, 1.0], pre: 0.027, late: 1, early: 0.7 },
  shore: { size: [60, 60, 40], wall: 0.3, dull: 1800, t60: [0.9, 0.8, 0.5, 0.25], pre: 0.03, late: 0.5, early: 0.4 },
};
/** Left and right, energy near 1 for each ear. */
export function impulse(sr: number, hall: Hall, seed = 7): [Float32Array, Float32Array] {
  const b = BOXES[hall], r = rng(seed), n = Math.round((Math.max(...b.t60) * 0.92 + 0.1) * sr), ears = [new Float32Array(n), new Float32Array(n)] as [Float32Array, Float32Array];
  const [X, Y, Z] = b.size, src = [X * 0.37, Y * 0.42, 1.4], me = [X * 0.56, Y * 0.66, 1.7];
  for (let e = 0; e < 2; e++) {
    const out = ears[e]!, ear = [me[0]! + (e ? 0.17 : -0.17), me[1]!, me[2]!], early = new Float32Array(n);
    const direct = Math.hypot(src[0]! - ear[0]!, src[1]! - ear[1]!, src[2]! - ear[2]!);
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) {
      const order = Math.abs(i) + Math.abs(j) + Math.abs(k); if (!order || order > 5) continue;
      const px = i & 1 ? (i + 1) * X - src[0]! : i * X + src[0]!, py = j & 1 ? (j + 1) * Y - src[1]! : j * Y + src[1]!, pz = k & 1 ? (k + 1) * Z - src[2]! : k * Z + src[2]!;
      const d = Math.hypot(px - ear[0]!, py - ear[1]!, pz - ear[2]!), t = (d - direct) / 343 * sr, at = Math.floor(t), fr = t - at; if (at >= n - 2 || at > 0.14 * sr) continue;
      // Side walls belong to one ear more than to the other.
      const side = 1 + 0.45 * Math.sign(px - ear[0]!) * (e ? 1 : -1) * Math.min(1, Math.abs(px - ear[0]!) / d * 1.4), g = b.wall ** order * direct / d * side * (((i + j + k) & 1) ? -1 : 1) * 0.6;
      early[at]! += g * (1 - fr); early[at + 1]! += g * fr;
    }
    const soft = Biquad.low(b.dull, 0.6, sr), soft2 = Biquad.low(b.dull * 1.3, 0.6, sr);
    let E = 0; for (let i = 0; i < n; i++) { early[i] = soft2.next(soft.next(early[i]!)); E += early[i]! ** 2; }
    // The cloud: noise that begins sparse and closes up, in four bands.
    const cloud = new Float32Array(n), cut = [250, 1000, 3300];
    const bands = [Biquad.low(cut[0]!, 0.6, sr), Biquad.band(500, 0.75, sr), Biquad.band(1750, 0.8, sr), Biquad.high(cut[2]!, 0.7, sr)], lid = Biquad.low(7500, 0.6, sr), floor = Biquad.high(70, 0.7, sr), gains = [0.9, 1, 0.8, 0.34];
    const pre = b.pre * sr, w0 = [1.8, 1.15, 0.72, 0.4];
    let L = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr, dens = Math.min(1, 0.03 + (t / 0.075) ** 2), x = r() < dens ? bell(r) / Math.sqrt(dens) : 0; let y = 0;
      for (let k = 0; k < 4; k++) y += bands[k]!.next(x) * gains[k]! * w0[k]! * Math.exp(-6.9078 * t / b.t60[k]!);
      const up = i < pre ? 0 : 1 - Math.exp(-(i - pre) / (0.018 * sr));
      cloud[i] = lid.next(floor.next(y)) * up; L += cloud[i]! ** 2;
    }
    const ge = b.early * 0.55 / Math.sqrt(E || 1), gl = b.late * 0.83 / Math.sqrt(L || 1);
    for (let i = 0; i < n; i++) out[i] = early[i]! * ge + cloud[i]! * gl;
    fades(out, sr, 0.0002, 0.4); void between;
  }
  return ears;
}
