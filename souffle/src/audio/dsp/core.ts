// Small tools every instrument uses. Pure arithmetic: it runs in the worker, in Node and in the page alike.

export const TAU = Math.PI * 2;

/** Dice that give the same throws for the same seed. */
export type Rng = () => number;
export function rng(seed: number): Rng {
  let s = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Bell curve, spread 1. */
export const bell = (r: Rng): number => Math.sqrt(-2 * Math.log(1 - r() * 0.999999)) * Math.cos(TAU * r());
export const between = (r: Rng, a: number, b: number): number => a + (b - a) * r();
export const clamp = (v: number, a: number, b: number): number => (v < a ? a : v > b ? b : v);
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
/** 0 to 1 with soft ends. */
export const ease = (t: number): number => { const u = clamp(t, 0, 1); return u * u * (3 - 2 * u); };
export const hz = (midi: number): number => 440 * 2 ** ((midi - 69) / 12);
export const db = (d: number): number => 10 ** (d / 20);
/** Text to a number, for seeds. */
export function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Slow wandering between -1 and 1: a hand, a flame, a player. Never a plain sine wave. */
export class Wander {
  private a = 0; private b = 0; private c = 0; private d = 0; private t = 1;
  private readonly step: number;
  constructor(rate: number, sr: number, private readonly r: Rng) {
    this.step = rate / sr;
    this.a = r() * 2 - 1; this.b = r() * 2 - 1; this.c = r() * 2 - 1; this.d = r() * 2 - 1; this.t = r();
  }
  next(): number {
    this.t += this.step;
    if (this.t >= 1) { this.t -= 1; this.a = this.b; this.b = this.c; this.c = this.d; this.d = this.r() * 2 - 1; }
    const t = this.t, { a, b, c, d } = this;
    // Uniform cubic B-spline: smooth to the second derivative.
    const u = 1 - t;
    return (u * u * u * a + (3 * t * t * t - 6 * t * t + 4) * b + (-3 * t * t * t + 3 * t * t + 3 * t + 1) * c + t * t * t * d) / 4;
  }
}

/** A mode that rings: two-pole resonator, struck by its input. `gain` is the level reached by a unit click. */
export class Mode {
  private y1 = 0; private y2 = 0;
  private a1 = 0; private a2 = 0; private g = 0;
  constructor(f: number, t60: number, gain: number, sr: number) { this.set(f, t60, gain, sr); }
  set(f: number, t60: number, gain: number, sr: number): void {
    if (f > sr * 0.46) { this.g = 0; return; }
    const r = Math.exp(-6.9078 / (Math.max(0.0005, t60) * sr));
    const w = TAU * f / sr;
    this.a1 = 2 * r * Math.cos(w); this.a2 = -r * r; this.g = gain * Math.sin(w);
  }
  next(x: number): number {
    const y = this.a1 * this.y1 + this.a2 * this.y2 + this.g * x;
    this.y2 = this.y1; this.y1 = y;
    return y;
  }
}

/** The usual two-pole filter (transposed direct form II). */
export class Biquad {
  private b0 = 1; private b1 = 0; private b2 = 0; private a1 = 0; private a2 = 0; private z1 = 0; private z2 = 0;
  static low(f: number, q: number, sr: number): Biquad { return new Biquad().lowpass(f, q, sr); }
  static high(f: number, q: number, sr: number): Biquad { return new Biquad().highpass(f, q, sr); }
  static band(f: number, q: number, sr: number): Biquad { return new Biquad().bandpass(f, q, sr); }
  static peak(f: number, q: number, gainDb: number, sr: number): Biquad { return new Biquad().bell(f, q, gainDb, sr); }
  static shelfHigh(f: number, gainDb: number, sr: number): Biquad { return new Biquad().highshelf(f, gainDb, sr); }
  private put(b0: number, b1: number, b2: number, a0: number, a1: number, a2: number): this {
    this.b0 = b0 / a0; this.b1 = b1 / a0; this.b2 = b2 / a0; this.a1 = a1 / a0; this.a2 = a2 / a0; return this;
  }
  lowpass(f: number, q: number, sr: number): this {
    const w = TAU * clamp(f, 5, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    return this.put((1 - c) / 2, 1 - c, (1 - c) / 2, 1 + al, -2 * c, 1 - al);
  }
  highpass(f: number, q: number, sr: number): this {
    const w = TAU * clamp(f, 5, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    return this.put((1 + c) / 2, -(1 + c), (1 + c) / 2, 1 + al, -2 * c, 1 - al);
  }
  /** Peak at 0 dB. */
  bandpass(f: number, q: number, sr: number): this {
    const w = TAU * clamp(f, 5, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q);
    return this.put(al, 0, -al, 1 + al, -2 * c, 1 - al);
  }
  bell(f: number, q: number, gainDb: number, sr: number): this {
    const w = TAU * clamp(f, 5, sr * 0.45) / sr, c = Math.cos(w), al = Math.sin(w) / (2 * q), a = 10 ** (gainDb / 40);
    return this.put(1 + al * a, -2 * c, 1 - al * a, 1 + al / a, -2 * c, 1 - al / a);
  }
  highshelf(f: number, gainDb: number, sr: number): this {
    const w = TAU * clamp(f, 5, sr * 0.45) / sr, c = Math.cos(w), a = 10 ** (gainDb / 40), al = Math.sin(w) / 2 * Math.SQRT2, k = 2 * Math.sqrt(a) * al;
    return this.put(a * (a + 1 + (a - 1) * c + k), -2 * a * (a - 1 + (a + 1) * c), a * (a + 1 + (a - 1) * c - k), a + 1 - (a - 1) * c + k, 2 * (a - 1 - (a + 1) * c), a + 1 - (a - 1) * c - k);
  }
  next(x: number): number {
    const y = this.b0 * x + this.z1;
    this.z1 = this.b1 * x - this.a1 * y + this.z2;
    this.z2 = this.b2 * x - this.a2 * y;
    return y;
  }
}

/** One-pole low pass. */
export class Soft {
  y = 0; private k = 0;
  constructor(f: number, sr: number) { this.set(f, sr); }
  set(f: number, sr: number): void { this.k = 1 - Math.exp(-TAU * f / sr); }
  next(x: number): number { this.y += this.k * (x - this.y); return this.y; }
}

/** Highest value of a sound. */
export function peakOf(a: Float32Array): number { let m = 0; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]!); if (v > m) m = v; } return m; }
export function scale(a: Float32Array, g: number): Float32Array { for (let i = 0; i < a.length; i++) a[i]! *= g; return a; }
export const toPeak = (a: Float32Array, p: number): Float32Array => scale(a, p / (peakOf(a) || 1));
/** Mean power, as a level, over the loudest stretch of `win` seconds. */
export function loudest(a: Float32Array, sr: number, win = 0.2): number {
  const n = Math.min(a.length, Math.round(win * sr)); let s = 0, m = 0;
  for (let i = 0; i < a.length; i++) { s += a[i]! * a[i]!; if (i >= n) s -= a[i - n]! * a[i - n]!; if (s > m) m = s; }
  return Math.sqrt(m / Math.max(1, n));
}
export const toLevel = (a: Float32Array, rms: number, sr: number, win = 0.2): Float32Array => scale(a, rms / (loudest(a, sr, win) || 1));
export function add(into: Float32Array, what: Float32Array, at: number, g = 1): void {
  const s = Math.max(0, -at), n = Math.min(what.length, into.length - at);
  for (let i = s; i < n; i++) into[at + i]! += what[i]! * g;
}
/** Soft ends, so nothing clicks. */
export function fades(a: Float32Array, sr: number, inn = 0.001, out = 0.03): Float32Array {
  const i1 = Math.min(a.length >> 1, Math.round(inn * sr)), o1 = Math.min(a.length >> 1, Math.round(out * sr));
  for (let i = 0; i < i1; i++) a[i]! *= ease(i / i1);
  for (let i = 0; i < o1; i++) a[a.length - 1 - i]! *= ease(i / o1);
  return a;
}
/** Turns a sound of length n + tail into a loop of n: the tail is folded under the start, at equal power. */
export function seamless(a: Float32Array, n: number): Float32Array {
  const out = a.slice(0, n), t = a.length - n;
  for (let i = 0; i < t; i++) { const u = i / t; out[i] = a[i]! * Math.sin(u * Math.PI / 2) + a[n + i]! * Math.cos(u * Math.PI / 2); }
  return out;
}

/** In-place FFT, n a power of two. */
export function fft(re: Float64Array, im: Float64Array, back = false): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b;
    if (i < j) { const t = re[i]!; re[i] = re[j]!; re[j] = t; const u = im[i]!; im[i] = im[j]!; im[j] = u; }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const h = len >> 1, ang = (back ? TAU : -TAU) / len, wr = Math.cos(ang), wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1, ci = 0;
      for (let k = 0; k < h; k++) {
        const a = i + k, b = a + h, xr = re[b]! * cr - im[b]! * ci, xi = re[b]! * ci + im[b]! * cr;
        re[b] = re[a]! - xr; im[b] = im[a]! - xi; re[a]! += xr; im[a]! += xi;
        const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t;
      }
    }
  }
  if (back) for (let i = 0; i < n; i++) { re[i]! /= n; im[i]! /= n; }
}
/** Offline convolution, for the renders and the tests. */
export function convolve(x: Float32Array, h: Float32Array): Float32Array {
  let n = 1; while (n < x.length + h.length) n <<= 1;
  const ar = new Float64Array(n), ai = new Float64Array(n);
  ar.set(x); ai.set(h); fft(ar, ai);
  // Both real signals went in one transform: take them apart and multiply.
  const br = new Float64Array(n), bi = new Float64Array(n);
  for (let k = 0; k < n; k++) {
    const m = (n - k) & (n - 1);
    const xr = (ar[k]! + ar[m]!) / 2, xi = (ai[k]! - ai[m]!) / 2, hr = (ai[k]! + ai[m]!) / 2, hi = -(ar[k]! - ar[m]!) / 2;
    br[k] = xr * hr - xi * hi; bi[k] = xr * hi + xi * hr;
  }
  fft(br, bi, true);
  const out = new Float32Array(x.length + h.length - 1);
  for (let i = 0; i < out.length; i++) out[i] = br[i]!;
  return out;
}
/** Rounds the rare very high peaks, leaves the rest alone. */
export function tame(a: Float32Array, limit: number): Float32Array { for (let i = 0; i < a.length; i++) { const x = a[i]!, v = Math.abs(x); if (v > limit * 0.6) a[i] = Math.sign(x) * (limit * 0.6 + limit * 0.4 * Math.tanh((v - limit * 0.6) / (limit * 0.4))); } return a; }
