// Rousse: a small throat that laughs at people, and a great deal of snow in the way.
import type { Noise } from '../bank.ts';
import { Biquad, TAU, add, bell, between, fades, type Rng } from '../dsp/core.ts';

type A = Float32Array; const len = (sr: number, s: number): A => new Float32Array(Math.round(s * sr)), mix = (sr: number, s: number, parts: [A, number, number][]): A => { const a = len(sr, s); for (const [p, t, g] of parts) add(a, p, Math.round(t * sr), g); return a; };
/** One syllable: the pitch goes from f0 to f1 through a throat; `rough`: how much breath and gravel. */
function bark(sr: number, r: Rng, s: number, f0: number, f1: number, rough: number): A { const a = len(sr, s), b = Biquad.band(1150, 1.1, sr), c = Biquad.band(2600, 1.6, sr); let p = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; p += TAU * (f0 + (f1 - f0) * u ** 0.7) * (1 + 0.03 * rough * bell(r)) / sr; const x = Math.sin(p) + 0.6 * Math.sin(2 * p) + 0.45 * Math.sin(3 * p) + 0.3 * Math.sin(5 * p) + rough * bell(r); a[i] = (b.next(x) + 0.6 * c.next(x) + 0.15 * x) * Math.sin(Math.PI * Math.min(1, u * 1.02)) ** 0.6; } return fades(a, sr, 0.004, 0.02); }
/** Snow pushed aside, or air. */
function rush(sr: number, r: Rng, s: number, f0: number, f1: number, q: number, up = 0.1): A { const a = len(sr, s), b = new Biquad(); let g = 1, n = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; if (!(i & 31)) b.bandpass(f0 * (f1 / f0) ** u, q, sr); if (--n <= 0) { n = Math.floor(between(r, 30, 260)); g = 0.5 + r(); } a[i] = b.next(bell(r) * g) * (u < up ? u / up : ((1 - u) / (1 - up)) ** 1.6); } return fades(a, sr, 0.002, 0.03); }
function weight(sr: number, f0: number, f1: number, s: number): A { const a = len(sr, s); let p = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; p += TAU * (f1 + (f0 - f1) * Math.exp(-u * 9)) / sr; a[i] = Math.sin(p) * (1 - u) ** 2.2; } return fades(a, sr, 0.001, 0.03); }
export const NOISES: Record<string, Noise> = {
  'fox-yelp': { takes: 3, level: 0.26, make: (sr, r) => mix(sr, 0.7, [[bark(sr, r, 0.16, 820, 1240, 0.3), 0, 1], [bark(sr, r, 0.22, 1050, 560, 0.5), 0.13, 0.8], [rush(sr, r, 0.3, 3600, 1600, 0.8, 0.03), 0, 0.5]]) },
  'fox-laugh': { takes: 2, level: 0.17, make: (sr, r) => mix(sr, 1.1, [0, 1, 2, 3].map((i): [A, number, number] => [bark(sr, r, 0.11, 700 + 60 * i, 520 + 50 * i, 0.4), i * 0.17, 1 - i * 0.15])) },
  'fox-growl': { takes: 2, level: 0.18, make: (sr, r) => mix(sr, 0.9, [[bark(sr, r, 0.8, 150, 210, 1.4), 0, 1]]) },
  'fox-sniff': { takes: 3, level: 0.10, make: (sr, r) => mix(sr, 0.5, [[rush(sr, r, 0.1, 2200, 3400, 1.2, 0.5), 0, 1], [rush(sr, r, 0.12, 2400, 3800, 1.2, 0.5), 0.16, 1]]) },
  'fox-puff': { takes: 2, level: 0.12, make: (sr, r) => mix(sr, 0.4, [[rush(sr, r, 0.3, 900, 1800, 0.7, 0.2), 0, 1]]) },
  'fox-wiggle': { takes: 2, level: 0.12, make: (sr, r) => mix(sr, 0.5, [0, 1, 2, 3].map((i): [A, number, number] => [rush(sr, r, 0.09, 1300, 2300, 0.9, 0.4), i * 0.09, 0.6 + i * 0.13])) },
  'fox-dash': { takes: 3, level: 0.20, make: (sr, r) => mix(sr, 0.5, [[rush(sr, r, 0.4, 700, 3000, 0.8, 0.12), 0, 1], [weight(sr, 120, 60, 0.14), 0, 0.5]]) },
  'fox-leap': { takes: 3, level: 0.15, make: (sr, r) => mix(sr, 0.6, [[rush(sr, r, 0.45, 500, 1900, 0.8, 0.3), 0, 1], [bark(sr, r, 0.09, 560, 780, 0.5), 0, 0.35]]) },
  'fox-kick': { takes: 2, level: 0.18, make: (sr, r) => mix(sr, 0.35, [[weight(sr, 190, 80, 0.13), 0, 1], [rush(sr, r, 0.2, 2200, 1100, 0.8, 0.03), 0, 0.6]]) },
  'fox-land': { takes: 3, level: 0.16, make: (sr, r) => mix(sr, 0.4, [[weight(sr, 130, 55, 0.18), 0, 1], [rush(sr, r, 0.26, 1900, 800, 0.7, 0.03), 0, 0.8]]) },
  'fox-plunge': { takes: 3, level: 0.26, make: (sr, r) => mix(sr, 0.8, [[weight(sr, 140, 42, 0.3), 0, 0.9], [rush(sr, r, 0.6, 2600, 500, 0.6, 0.03), 0, 1]]) },
  'fox-pop': { takes: 2, level: 0.18, make: (sr, r) => mix(sr, 0.5, [[weight(sr, 90, 260, 0.09), 0, 1], [rush(sr, r, 0.35, 900, 2700, 0.7, 0.05), 0.04, 0.8]]) },
  'fox-swell': { takes: 3, level: 0.17, make: (sr, r) => mix(sr, 0.7, [[rush(sr, r, 0.55, 300, 900, 0.7, 0.7), 0, 1], [weight(sr, 48, 75, 0.5), 0, 0.6]]) },
  'fox-burst': { takes: 3, level: 0.26, make: (sr, r) => mix(sr, 0.7, [[rush(sr, r, 0.5, 600, 3400, 0.6, 0.05), 0, 1], [weight(sr, 100, 45, 0.2), 0, 0.7], [bark(sr, r, 0.1, 500, 900, 0.7), 0.03, 0.4]]) },
  'fox-throw': { takes: 3, level: 0.13, make: (sr, r) => mix(sr, 0.3, [[rush(sr, r, 0.2, 900, 2600, 1, 0.3), 0, 1]]) },
  'fox-splat': { takes: 4, level: 0.13, make: (sr, r) => mix(sr, 0.3, [[rush(sr, r, 0.2, 2400, 900, 0.7, 0.02), 0, 1], [weight(sr, 150, 70, 0.1), 0, 0.5]]) },
  'fox-dig': { takes: 4, level: 0.13, make: (sr, r) => mix(sr, 0.3, [[rush(sr, r, 0.2, 1500, 2600, 0.7, 0.1), 0, 1]]) },
  'fox-slip': { takes: 2, level: 0.18, make: (sr, r) => mix(sr, 1, [[rush(sr, r, 0.7, 700, 1800, 0.6, 0.4), 0, 0.8], [weight(sr, 95, 40, 0.3), 0.6, 1]]) },
  'fox-shake': { takes: 2, level: 0.12, make: (sr, r) => mix(sr, 0.6, [0, 1, 2, 3, 4].map((i): [A, number, number] => [rush(sr, r, 0.08, 2600, 1700, 0.9, 0.3), i * 0.085, 1 - i * 0.12])) },
  'fox-bonk': { takes: 2, level: 0.22, make: (sr, r) => mix(sr, 0.5, [[weight(sr, 260, 120, 0.12), 0, 1], [bark(sr, r, 0.14, 640, 420, 0.4), 0.05, 0.5]]) },
};
