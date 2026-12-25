// Air. The breath of a chest, never a word; and the same air across the neck of a bottle.
import { Biquad, Soft, TAU, Wander, bell, between, clamp, ease, fades, hz, mix, rng, toLevel } from './core.ts';

export interface Breath { sr: number; way: 'in' | 'out'; dur: number; level?: number; /** 0 wide open, 1 nearly shut lips. */ lips?: number; tremble?: number; seed: number }
/** Moving air through a throat: noise made where the passage is narrow, coloured by the mouth, which changes shape as it goes. */
export function breathe(o: Breath): Float32Array {
  const { sr, way, dur, level = 0.5, lips = 0.4, tremble = 0.2, seed } = o, r = rng(seed), n = Math.round(dur * sr), a = new Float32Array(n);
  const inn = way === 'in', size = between(r, 0.96, 1.05);
  const F = inn ? [[520, 690], [1420, 1750], [2650, 2850]] : [[720, 470], [1250, 980], [2450, 2300]], G = inn ? [0.75, 0.8, 0.36] : [1, 0.5, 0.2], Q = [3.2, 5, 6];
  const f = F.map(() => new Biquad()), chest = Biquad.band(inn ? 230 : 185, 1.2, sr), top = Biquad.low((inn ? 4300 : 3300) - 1100 * lips, 0.6, sr), low = Biquad.high(130, 0.7, sr), pink = new Soft(1500, sr);
  const shake = new Wander(6.5, sr, r), drift = new Wander(1.4, sr, r);
  for (let i = 0; i < n; i++) {
    const u = i / n;
    if ((i & 63) === 0) for (let k = 0; k < 3; k++) f[k]!.bandpass(mix(F[k]![0]!, F[k]![1]!, ease(u)) * size * (1 + 0.05 * drift.next()), Q[k]!, sr);
    // In: gathers speed, then stops almost at once. Out: let go, then a long end.
    const env = inn ? Math.sin(Math.PI * Math.min(1, u ** 1.5)) ** 1.1 * (0.4 + 0.6 * u) : ease(u / 0.14) * (1 - ease((u - 0.14) / 0.86)) ** 1.35;
    const w = bell(r), p = pink.next(w) * 1.6 + w * 0.12, g = env * (1 + tremble * shake.next());
    const x = p * g;
    a[i] = top.next(low.next(f[0]!.next(x) * G[0]! + f[1]!.next(x) * G[1]! + f[2]!.next(x) * G[2]! + chest.next(x) * (inn ? 0.25 : 0.6)));
  }
  return fades(toLevel(a, 0.12 * level, sr, 0.2), sr, 0.01, 0.05);
}

export interface Blow { sr: number; midi: number; dur: number; level?: number; rise?: number; shape?: (u: number) => number; bend?: (t: number) => number; /** 0 clear, 1 mostly air. */ air?: number; seed: number }
/**
 * Across the neck of a bottle. The air in the neck is one mass on one spring; the jet feeds it only while it moves the right way, so the note
 * has to be coaxed, is always wrapped in air, and slides up a little when blown harder.
 */
export function blow(o: Blow): Float32Array {
  const { sr, midi, dur, level = 0.5, rise = 0.12, air = 0.4, seed } = o, r = rng(seed), held = Math.round(dur * sr), n = held + Math.round(0.35 * sr), a = new Float32Array(n);
  const f0 = hz(midi); let q = 0, v = 0, jet = 0, c = 1, s = 0, target = 0, last = 0;
  const wind = Biquad.band(clamp(f0 * 3.2, 500, 1900), 0.6, sr), near = Biquad.band(f0, 2.5, sr), lid = Biquad.low(Math.min(4200, f0 * 11), 0.6, sr), drift = new Wander(1.3, sr, r), shake = new Wander(6, sr, r);
  const k = 1 - Math.exp(-1 / (rise * 0.5 * sr)), kOff = 1 - Math.exp(-1 / (0.07 * sr)), smooth = Biquad.low(Math.min(5000, f0 * 9), 0.6, sr);
  for (let i = 0; i < n; i++) {
    if ((i & 31) === 0) {
      const t = i / sr, u = Math.min(1, t / dur);
      let d = 0, e = 0; for (let j = 0; j < 32; j++) { d = drift.next(); e = shake.next(); }
      target = i < held ? (o.shape ? o.shape(u) : 1) * (1 + 0.16 * d + 0.1 * e) : 0;
      const f = f0 * 2 ** (((o.bend ? o.bend(Math.min(t, dur)) : 0) + 0.22 * (jet - 0.9) + 0.05 * d) / 12), w = TAU * f / sr;
      c = Math.cos(w); s = Math.sin(w);
    }
    jet += (target - jet) * (i < held ? k : kOff);
    const w = bell(r), gust = near.next(w);
    // Loss against feed: feed fades as the air column's own movement grows.
    const feed = (jet * 46 / (1 + 3.2 * v * v) - 21) / sr;
    v += v * feed + gust * jet * (0.004 + 0.012 * air) + 0.004 * jet * w * air;
    const nv = v * c - q * s, nq = v * s + q * c; v = nv; q = nq;
    const y = v + 0.16 * v * v * Math.sign(v) * jet, d = y; last = d;
    a[i] = smooth.next(last * (1 - 0.35 * air)) * 0.4 + lid.next(wind.next(w)) * jet * jet * (0.03 + 0.16 * air);
  }
  for (let i = 0; i < n; i++) a[i]! *= level;
  return fades(a, sr, 0.005, 0.12);
}
