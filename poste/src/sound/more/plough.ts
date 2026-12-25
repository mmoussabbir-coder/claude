// Two tons of tin, rubber and frost, and somebody snoring inside.
import type { Noise } from '../bank.ts';
import { Biquad, Mode, TAU, add, bell, between, ease, fades, type Rng } from '../dsp/core.ts';

type A = Float32Array; const len = (sr: number, s: number): A => new Float32Array(Math.round(s * sr)), mix = (sr: number, s: number, parts: [A, number, number][]): A => { const a = len(sr, s); for (const [p, t, g] of parts) add(a, p, Math.round(t * sr), g); return a; };
/** Something struck, that rings by its own bars: each [ratio, seconds, loudness]. */
function struck(sr: number, r: Rng, f: number, s: number, bars: [number, number, number][], hard = 40): A { const a = len(sr, s), m = bars.map(([k, t, v]) => new Mode(f * k * between(r, 0.992, 1.008), t, v, sr)); for (let i = 0; i < a.length; i++) { const x = i < hard ? bell(r) * (1 - i / hard) : 0; let y = x * 0.1; for (const q of m) y += q.next(x); a[i] = y; } return fades(a, sr, 0.0005, 0.06); }
const PLATE: [number, number, number][] = [[1, 0.16, 1], [1.47, 0.12, 0.8], [2.09, 0.09, 0.7], [2.9, 0.07, 0.5], [4.3, 0.04, 0.4]], GLASS: [number, number, number][] = [[1, 0.12, 0.8], [2.76, 0.08, 0.7], [5.4, 0.05, 0.5]], BRONZE: [number, number, number][] = [[0.5, 2.2, 0.5], [1, 1.7, 1], [1.19, 1.3, 0.65], [1.5, 1.0, 0.5], [2, 0.9, 0.7], [2.66, 0.5, 0.4], [4.1, 0.25, 0.3]];
/** A weight that comes down. */
function weight(sr: number, f0: number, f1: number, s: number): A { const a = len(sr, s); let p = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; p += TAU * (f1 + (f0 - f1) * Math.exp(-u * 9)) / sr; a[i] = Math.sin(p) * (1 - u) ** 2.2; } return fades(a, sr, 0.001, 0.03); }
/** Snow or air, through a filter that travels from f0 to f1; `grain`: how much it breaks rather than blows. */
function rush(sr: number, r: Rng, s: number, f0: number, f1: number, q: number, grain: number, up = 0.1): A { const a = len(sr, s), b = new Biquad(); let g = 1, n = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; if (!(i & 31)) b.bandpass(f0 * (f1 / f0) ** u, q, sr); if (--n <= 0) { n = Math.floor(between(r, 20, 240)); g = 1 - grain + grain * 2.2 * r() ** 2; } a[i] = b.next(bell(r) * g) * (u < up ? ease(u / up) : (1 - (u - up) / (1 - up)) ** 1.6); } return fades(a, sr, 0.002, 0.03); }
/** The engine: a cough so many times a second, that quickens. */
function motor(sr: number, r: Rng, s: number, f0: number, f1: number): A { const a = len(sr, s), b = Biquad.low(420, 1.1, sr), c = Biquad.band(900, 0.8, sr); let p = 0, k = 1; for (let i = 0; i < a.length; i++) { const u = i / a.length, f = f0 + (f1 - f0) * ease(u * 1.6); p += f / sr; if (p >= 1) { p -= 1; k = between(r, 0.7, 1.2); } const x = Math.exp(-p * 7) * k * (Math.sin(p * 21) + 0.5 * bell(r)); a[i] = (b.next(x) * 1.6 + 0.35 * c.next(x)) * Math.min(1, u * 14) * Math.min(1, (1 - u) * 4); } return fades(a, sr, 0.004, 0.05); }
/** Rubber or iron held against something that will not have it. */
function squeal(sr: number, r: Rng, s: number, f0: number, f1: number, rough: number): A { const a = len(sr, s), b = Biquad.band((f0 + f1) / 2, 1.4, sr); let p = 0, j = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; if (!(i % 130)) j += (bell(r) * 0.05 - j) * 0.5; p += TAU * (f0 + (f1 - f0) * u) * (1 + j) / sr; const x = Math.sin(p) + 0.5 * Math.sin(2.02 * p) + 0.3 * Math.sin(3.1 * p) + bell(r) * rough; a[i] = b.next(x) * Math.min(1, u * 12) * (1 - u) ** 1.2 * (0.7 + 0.3 * Math.sin(i / sr * TAU * 31)); } return fades(a, sr, 0.003, 0.04); }
/** A small horn that says it goes backwards. */
function peep(sr: number, s: number, f: number): A { const a = len(sr, s); let p = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; p += TAU * f / sr; a[i] = (Math.sin(p) + 0.28 * Math.sin(3 * p)) * Math.min(1, t / 0.008) * Math.min(1, (s - t) / 0.03); } return a; }
const shards = (sr: number, r: Rng, n: number, over: number, lo: number, hi: number): [A, number, number][] => Array.from({ length: n }, () => [struck(sr, r, between(r, lo, hi), 0.25, GLASS, 24), over * r() ** 1.7, between(r, 0.15, 0.6)]);

export const NOISES: Record<string, Noise> = {
  'plough-bell': { takes: 3, level: 0.36, make: (sr, r) => mix(sr, 3, [[struck(sr, r, 523 * [1, 1.06, 0.944][Math.floor(r() * 3)], 2.8, BRONZE, 60), 0, 1], [struck(sr, r, 523, 2.2, BRONZE, 40), 0.19, 0.5], [struck(sr, r, 523, 2.0, BRONZE, 40), 0.37, 0.28], [weight(sr, 170, 80, 0.14), 0, 0.2]]) },
  'plough-stop': { takes: 1, level: 0.26, make: (sr, r) => mix(sr, 2.4, [[motor(sr, r, 1.1, 26, 7), 0, 1], [motor(sr, r, 0.35, 12, 6), 1.2, 0.8], [struck(sr, r, 210, 0.5, PLATE), 1.55, 0.35], [rush(sr, r, 0.8, 3200, 700, 0.8, 0.1), 1.5, 0.45]]) },
  'plough-rev': { takes: 3, level: 0.22, make: (sr, r) => mix(sr, 1.0, [[motor(sr, r, 0.9, 16, between(r, 44, 54)), 0, 1], [struck(sr, r, 340, 0.2, PLATE), 0.02, 0.12]]) },
  'plough-beep': { takes: 1, level: 0.09, make: (sr) => mix(sr, 0.3, [[peep(sr, 0.2, 988), 0, 1]]) },
  'plough-skid': { takes: 4, level: 0.17, make: (sr, r) => mix(sr, 0.9, [[squeal(sr, r, 0.55, between(r, 760, 900), between(r, 520, 600), 0.6), 0, 0.5], [rush(sr, r, 0.8, 2600, 700, 0.7, 0.6), 0, 1]]) },
  'plough-scrape': { takes: 4, level: 0.12, make: (sr, r) => mix(sr, 0.4, [[squeal(sr, r, 0.3, between(r, 1700, 2300), between(r, 1500, 1900), 1.6), 0, 0.6], [rush(sr, r, 0.34, 1400, 900, 0.8, 0.8, 0.3), 0, 0.8]]) },
  'plough-thump': { takes: 4, level: 0.24, make: (sr, r) => mix(sr, 0.5, [[weight(sr, 130, 38, 0.3), 0, 1], [struck(sr, r, between(r, 180, 230), 0.3, PLATE), 0.01, 0.3], [rush(sr, r, 0.22, 1300, 600, 0.6, 0.7), 0, 0.5]]) },
  'plough-fall': { takes: 1, level: 0.24, make: (sr, r) => mix(sr, 2.2, [[rush(sr, r, 2.1, 500, 1500, 0.5, 0.5, 0.35), 0, 1], [weight(sr, 62, 30, 1.2), 0.2, 0.7]]) },
  'plough-heap': { takes: 2, level: 0.36, make: (sr, r) => mix(sr, 1.4, [[weight(sr, 150, 34, 0.6), 0, 1], [rush(sr, r, 1.3, 3200, 500, 0.6, 0.6, 0.03), 0, 1]]) },
  'plough-roll': { takes: 2, level: 0.14, make: (sr, r) => mix(sr, 0.8, [0, 1, 2, 3, 4].map((i): [A, number, number] => [rush(sr, r, 0.16, 900, 500, 0.8, 0.8), i * 0.13, 0.9 - i * 0.14])) },
  'plough-lump': { takes: 4, level: 0.15, make: (sr, r) => mix(sr, 0.35, [[weight(sr, 160, 60, 0.14), 0, 0.6], [rush(sr, r, 0.25, between(r, 1700, 2300), 900, 0.7, 0.8, 0.03), 0, 1]]) },
  'plough-blow': { takes: 3, level: 0.22, make: (sr, r) => mix(sr, 0.6, [[rush(sr, r, 0.4, 400, 2400, 0.9, 0.1, 0.15), 0, 1], [weight(sr, 70, 180, 0.16), 0, 0.6]]) },
  'plough-roof': { takes: 3, level: 0.18, make: (sr, r) => mix(sr, 0.5, [[struck(sr, r, between(r, 150, 175), 0.45, PLATE), 0, 1], [weight(sr, 190, 95, 0.12), 0, 0.5]]) },
  'plough-tink': { takes: 3, level: 0.13, make: (sr, r) => mix(sr, 0.4, [[struck(sr, r, between(r, 1500, 1800), 0.3, GLASS, 20), 0, 1]]) },
  'plough-chip': { takes: 2, level: 0.27, make: (sr, r) => mix(sr, 0.9, [[struck(sr, r, 900, 0.3, GLASS), 0, 1], [rush(sr, r, 0.25, 4200, 2000, 0.7, 0.9, 0.02), 0, 0.7], ...shards(sr, r, 9, 0.4, 1400, 3400)]) },
  'plough-shatter': { takes: 2, level: 0.32, make: (sr, r) => mix(sr, 1.5, [[struck(sr, r, 700, 0.4, GLASS), 0, 1], [rush(sr, r, 0.5, 4600, 1500, 0.6, 0.9, 0.02), 0, 0.9], ...shards(sr, r, 26, 0.9, 1200, 4200)]) },
  'plough-crack': { takes: 3, level: 0.30, make: (sr, r) => mix(sr, 0.9, [[weight(sr, 210, 55, 0.25), 0, 0.9], [struck(sr, r, 420, 0.25, GLASS), 0, 0.8], [rush(sr, r, 0.6, 2800, 900, 0.6, 0.9, 0.02), 0, 0.9], ...shards(sr, r, 8, 0.4, 800, 1900)]) },
  'plough-freeze': { takes: 3, level: 0.10, make: (sr, r) => mix(sr, 0.8, [[rush(sr, r, 0.6, 2400, 5600, 1.4, 0.95, 0.5), 0, 1], ...shards(sr, r, 6, 0.55, 2400, 4800)]) },
};
