// The double bass. Two travelling waves on a string, a bow that holds it and lets it go, and a wooden box that answers at its own notes.
// Plucked, the same string is pulled aside and released. High on the string it sings like a cello: that is the second voice of the score.
import { Biquad, Mode, bell, between, clamp, fades, hz, rng } from './core.ts';

/** The box: air note, plates, and the hill where a bass "speaks". Frequency, sharpness, level. */
const BODY: [number, number, number][] = [
  [61, 9, 0.75], [99, 11, 0.95], [114, 13, 0.7], [147, 12, 0.5], [186, 14, 0.62], [228, 14, 0.5], [285, 13, 0.52], [352, 12, 0.42], [447, 11, 0.36], [580, 9, 0.3], [760, 8, 0.22], [1040, 6, 0.2], [1600, 3, 0.15],
];
/** The same family, smaller box: for the singing register. */
const SMALL: [number, number, number][] = [
  [98, 10, 0.45], [148, 12, 0.6], [185, 13, 0.75], [221, 13, 0.7], [276, 13, 0.55], [345, 12, 0.6], [430, 11, 0.48], [560, 10, 0.42], [710, 8, 0.36], [930, 7, 0.3], [1350, 5, 0.3], [2100, 2.5, 0.26], [2900, 2.5, 0.16],
];
class Box {
  private readonly m: Biquad[]; private readonly g: number[]; private readonly out: Biquad; private readonly rumble: Biquad;
  constructor(kind: 'bass' | 'song', sr: number, dark: number) {
    const b = kind === 'bass' ? BODY : SMALL;
    this.m = b.map(([f, q]) => Biquad.band(f, q * 0.55, sr)); this.g = b.map(x => x[2]);
    this.rumble = Biquad.high(kind === 'bass' ? 30 : 70, 0.7, sr);
    this.out = Biquad.low(kind === 'bass' ? 2300 - 1100 * dark : 4200 - 1600 * dark, 0.6, sr);
  }
  next(x: number): number {
    x = this.rumble.next(x);
    let y = x * 0.16;
    for (let i = 0; i < this.m.length; i++) y += this.m[i]!.next(x) * this.g[i]!;
    return this.out.next(y);
  }
}

export interface Bow {
  sr: number;
  midi: number;
  dur: number;
  level?: number;
  /** Seconds the bow takes to reach its speed. */
  attack?: number;
  shape?: (u: number) => number;
  /** Semitones added, over seconds: slides between notes. */
  bend?: (t: number) => number;
  vibrato?: number;
  /** 0 clear, 1 over the fingerboard, veiled. */
  dark?: number;
  box?: 'bass' | 'song';
  seed: number;
}

export function bow(o: Bow): Float32Array {
  const { sr, midi, dur, level = 0.6, attack = 0.12, vibrato = 0.35, dark = 0.5, box = 'bass', seed } = o;
  const r = rng(seed), held = Math.round(dur * sr), tail = Math.round(0.55 * sr), len = held + tail, out = new Float32Array(len);
  const f0 = hz(midi), beta = between(r, 0.12, 0.14) + 0.05 * dark;
  const size = 1 << Math.ceil(Math.log2(sr / f0 + 8)), mask = size - 1;
  const neck = new Float32Array(size), bridge = new Float32Array(size);
  const body = new Box(box, sr, dark);
  // What the string loses at each end: more of the high end than of the low.
  const pole = clamp(0.62 + 0.2 * dark - (f0 - 60) * 0.0006, 0.35, 0.85), delayOfPole = pole / (1 - pole);
  let lp = 0, w = 0, v = 0, wa = 0, wb = r() * 2 - 1, wt = 0, da = 0, dbv = r() * 2 - 1, dt2 = 0, phase = r() * 6.28;
  let dN = 0, dB = 0, vt = 0, press = 0;
  const rate = between(r, 4.7, 5.4), hair = Biquad.band(1400, 0.5, sr);
  const settle = 1 - Math.exp(-1 / (attack * 0.45 * sr));
  for (let i = 0; i < len; i++) {
    const on = i < held;
    if ((i & 31) === 0) {
      const t = i / sr, u = Math.min(1, t / dur);
      wt += 32 / sr * 2.4; if (wt >= 1) { wt -= 1; wa = wb; wb = r() * 2 - 1; }
      dt2 += 32 / sr * 1.1; if (dt2 >= 1) { dt2 -= 1; da = dbv; dbv = r() * 2 - 1; }
      const w1 = wa + (wb - wa) * wt * wt * (3 - 2 * wt), w2 = da + (dbv - da) * dt2 * dt2 * (3 - 2 * dt2);
      phase += 6.28319 * rate * (1 + 0.12 * w2) * 32 / sr;
      const vib = vibrato * clamp((t - 0.25) / 0.7, 0, 1) * Math.sin(phase);
      const semi = (o.bend ? o.bend(Math.min(t, dur)) : 0) + 0.11 * vib + 0.025 * w2 - 0.12 * Math.exp(-t / 0.03);
      const period = sr / (f0 * 2 ** (semi / 12)) - delayOfPole;
      dB = period * beta; dN = period - dB;
      vt = on ? level * (o.shape ? o.shape(u) : 1) * (1 + 0.1 * w1 + 0.05 * vib) : 0;
      press = on ? 1 + 0.12 * w2 : 0;
    }
    v += (vt - v) * (on ? settle : 0.0009);
    // Read both ends, between samples.
    const pn = w - dN, pb = w - dB, i1 = Math.floor(pn), i2 = Math.floor(pb), a1 = pn - i1, a2 = pb - i2;
    const fromNut = -(neck[i1 & mask]! * (1 - a1) + neck[(i1 + 1) & mask]! * a1) * (on ? 0.995 : 0.985);
    const end = bridge[i2 & mask]! * (1 - a2) + bridge[(i2 + 1) & mask]! * a2;
    lp = end * (1 - pole) + lp * pole;
    const fromBridge = -lp * 0.975;
    const s = fromNut + fromBridge;
    let push = 0;
    if (press > 0 && v > 1e-5) {
      const slip = v * 0.32 - s, x = Math.abs(slip) / (v * 0.32) * 0.72 + 0.74 - 0.05 * press;
      const x2 = x * x; let hold = 1 / (x2 * x2); if (hold > 0.985) hold = 0.985;
      push = slip * hold * (1 + 0.1 * (r() - 0.5));
    }
    neck[w & mask] = fromBridge + push; bridge[w & mask] = fromNut + push;
    w++;
    out[i] = body.next(end + (on ? hair.next(bell(r)) * 0.012 * v : 0));
  }
  return fades(out, sr, 0.004, 0.15);
}

export interface Pluck { sr: number; midi: number; force?: number; ring?: number; dark?: number; seed: number }
/** Fingers: flesh, no nail. */
export function pluck(o: Pluck): Float32Array {
  const { sr, midi, force = 0.6, ring = 1, dark = 0.5, seed } = o, r = rng(seed), f0 = hz(midi);
  const len = Math.round(1.9 * ring * sr), out = new Float32Array(len), n = Math.max(8, sr / f0), size = 1 << Math.ceil(Math.log2(n + 4)), mask = size - 1;
  const line = new Float32Array(size), box = new Box('bass', sr, dark), where = between(r, 0.2, 0.28), P = Math.round(n);
  const round = Biquad.low(650 + 900 * force * (1 - 0.5 * dark), 0.6, sr);
  for (let i = 0; i < P * 2; i++) { const u = (i % P) / P, y = u < where ? u / where : (1 - u) / (1 - where), z = round.next(y - 0.5); if (i >= P) line[i - P] = z; }
  const pole = 0.5 + 0.2 * dark, dl = pole / (1 - pole); let lp = 0, w = P;
  const keep = 10 ** (-3 / (f0 * 2.6 * ring));
  const knock = new Mode(104, 0.09, 0.5, sr);
  for (let i = 0; i < len; i++) {
    const sharp = 1 + 0.0035 * force * Math.exp(-i / (0.09 * sr)), at = w - (n / sharp - dl), k = Math.floor(at), a = at - k;
    const y = line[k & mask]! * (1 - a) + line[(k + 1) & mask]! * a;
    lp = y * (1 - pole) + lp * pole; line[w & mask] = lp * keep; w++;
    out[i] = box.next(y * 1.7 + (i < 90 ? bell(r) * 0.05 : 0)) * force + knock.next(i < 60 ? 0.006 * force : 0);
  }
  return fades(out, sr, 0.003, 0.2);
}
