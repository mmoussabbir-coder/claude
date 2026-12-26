import type { Noise } from '../bank.ts';
import { Biquad, Mode, TAU, add, bell, between, ease, fades, type Rng } from '../dsp/core.ts';

type Part = [Float32Array, number, number];
const len = (sr: number, s: number) => new Float32Array(Math.round(s * sr));
const all = (sr: number, s: number, p: Part[]): Float32Array => { const a = len(sr, s); for (const [x, t, g] of p) add(a, x, Math.round(t * sr), g); return a; };
/** Steam or wind: noise through a filter that travels, with its own rise and fall. */
const air = (sr: number, r: Rng, s: number, f0: number, f1: number, q: number, up: number): Float32Array => { const a = len(sr, s), b = new Biquad(), c = new Biquad(); for (let i = 0; i < a.length; i++) { const u = i / a.length; if (!(i & 31)) { const f = f0 * (f1 / f0) ** u; b.bandpass(f, q, sr); c.bandpass(f * 1.7, q, sr); } const x = bell(r); a[i] = (b.next(x) + 0.5 * c.next(x)) * (u < up ? ease(u / up) : (1 - (u - up) / (1 - up)) ** 1.7); } return fades(a, sr, 0.002, 0.03); };
/** Something heavy. */
const weight = (sr: number, f0: number, f1: number, s: number): Float32Array => { const a = len(sr, s); let p = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; p += TAU * (f1 + (f0 - f1) * Math.exp(-u * 9)) / sr; a[i] = Math.sin(p) * (1 - u) ** 2.4; } return fades(a, sr, 0.001, 0.02); };
/** A bar of iron or a sheet of ice that is struck: a few notes that do not belong together. */
const struck = (sr: number, r: Rng, f: number, t: number, of: readonly number[]): Float32Array => { const a = len(sr, t + 0.1), m = of.map((k, i) => new Mode(f * k * between(r, 0.985, 1.015), t / (1 + i * 0.55), 0.5 / (1 + i * 0.4), sr)); for (let i = 0; i < a.length; i++) { const x = i < 40 ? bell(r) * (1 - i / 40) : 0; let y = 0; for (const q of m) y += q.next(x); a[i] = y; } return fades(a, sr, 0.0005, 0.08); };
const IRON = [1, 1.47, 2.36, 3.21, 4.6, 6.1], ICE = [1, 1.83, 2.9, 4.31, 5.4];
/** Splinters: small breaks, thick at first. */
const splinters = (sr: number, r: Rng, s: number, n: number, f: number): Float32Array => { const a = len(sr, s + 0.1); for (let i = 0; i < n; i++) add(a, struck(sr, r, f * between(r, 0.6, 1.9), between(r, 0.03, 0.12), ICE), Math.floor(r() ** 2 * s * sr), between(r, 0.15, 0.6)); return a; };
/** Shoe on wheel: iron that sticks and slips. Three voices sliding down, each a little out of tune with the others, shaken by the wheel's turning. */
const squeal = (sr: number, r: Rng, s: number, f0: number, f1: number): Float32Array => { const a = len(sr, s), b = Biquad.band(2600, 0.7, sr), h = Biquad.high(500, 0.7, sr), k = [1, 1.187, 1.506], p = [0, 0, 0]; let j = 0, J = 0; for (let i = 0; i < a.length; i++) { const u = i / a.length; if (!(i % 400)) J = bell(r) * 0.012; j += (J - j) * 0.01; const f = f1 + (f0 - f1) * (1 - u) ** 0.7, turn = 0.7 + 0.3 * Math.sin(TAU * (13 * (1 - u) * u * 4 + 9 * u * (1 - 0.5 * u)) * s * 0.5); let x = 0; for (let n = 0; n < 3; n++) { p[n] += TAU * f * k[n] * (1 + j * (n + 1)) / sr; x += Math.sin(p[n] + 0.8 * Math.sin(p[n])) / (1 + n * 0.5); } a[i] = h.next(x * 0.5 + b.next(bell(r)) * 0.8) * turn * Math.min(1, u * 14) * (1 - u) ** 0.8; } return fades(a, sr, 0.01, 0.12); };
/** Three pipes under one lid. */
const pipes = (sr: number, r: Rng, s: number, notes: readonly number[]): Float32Array => { const a = len(sr, s + 0.25); for (const f of notes) { const b = Biquad.band(f * 2, 1.6, sr); let p = r() * 6; for (let i = 0; i < a.length; i++) { const t = i / sr, e = Math.min(1, t / 0.07) * Math.min(1, Math.max(0, s + 0.22 - t) / 0.28); p += TAU * f * (0.93 + 0.07 * Math.min(1, t / 0.1)) * (1 + 0.004 * Math.sin(TAU * 6 * t)) / sr; a[i] += e * (Math.sin(p) + 0.35 * Math.sin(2 * p) + 0.7 * b.next(bell(r))) / notes.length; } } return fades(a, sr, 0.01, 0.05); };

export const NOISES: Record<string, Noise> = {
  'train-whistle': { takes: 2, level: 0.26, make: (sr, r) => all(sr, 1.5, [[pipes(sr, r, 0.18, [587, 698, 880]), 0, 0.8], [pipes(sr, r, 0.75, [587, 698, 880]), 0.32, 1]]) },
  'train-bell': { takes: 3, level: 0.13, make: (sr, r) => all(sr, 0.8, [0, 0.13, 0.26, 0.39].map((t): Part => [struck(sr, r, 1180, 0.22, IRON), t, 0.8])) },
  'train-ice': { takes: 4, level: 0.3, make: (sr, r) => all(sr, 0.9, [[weight(sr, 170, 60, 0.2), 0, 0.7], [struck(sr, r, 740, 0.35, ICE), 0, 1], [splinters(sr, r, 0.5, 34, 1900), 0.02, 0.6], [struck(sr, r, 210, 0.5, IRON), 0.01, 0.5]]) },
  'train-squeal': { takes: 2, level: 0.27, make: (sr, r) => all(sr, 1.9, [[squeal(sr, r, 1.5, 1650, 980), 0.05, 0.8], [weight(sr, 120, 38, 0.6), 0, 1], [struck(sr, r, 160, 0.8, IRON), 0.02, 0.7], [air(sr, r, 1.4, 900, 300, 0.5, 0.1), 0, 0.4]]) },
  /** The last one lasts as long as the train takes to stand. */
  'train-stop': { takes: 1, level: 0.3, make: (sr, r) => all(sr, 2.6, [[weight(sr, 110, 34, 0.7), 0, 1], [struck(sr, r, 130, 0.9, IRON), 0, 0.6], [struck(sr, r, 170, 0.7, IRON), 0.16, 0.4], [struck(sr, r, 150, 0.7, IRON), 0.29, 0.25], [air(sr, r, 2.2, 2600, 900, 0.5, 0.12), 0.35, 0.6]]) },
  'train-long': { takes: 1, level: 0.27, make: (sr, r) => all(sr, 5.4, [[squeal(sr, r, 5.1, 1900, 620), 0, 1], [squeal(sr, r, 4.6, 1240, 430), 0.3, 0.5], [air(sr, r, 5, 700, 120, 0.5, 0.05), 0, 0.5]]) },
  'train-gust': { takes: 2, level: 0.2, make: (sr, r) => all(sr, 2.3, [[air(sr, r, 2.2, 380, 900, 1.1, 0.5), 0, 1], [air(sr, r, 1.6, 900, 2300, 0.9, 0.45), 0.35, 0.45]]) },
  'train-dump': { takes: 2, level: 0.17, make: (sr, r) => all(sr, 0.7, [[air(sr, r, 0.6, 1800, 700, 0.5, 0.1), 0, 1], [weight(sr, 110, 50, 0.16), 0, 0.5]]) },
  'train-chain': { takes: 1, level: 0.24, make: (sr, r) => all(sr, 1.6, [0, 0.17, 0.3, 0.52, 0.63, 0.86, 0.98, 1.07, 1.16].map((t): Part => [struck(sr, r, between(r, 300, 520), 0.16, IRON), t, between(r, 0.5, 1)])) },
  'train-snap': { takes: 1, level: 0.33, make: (sr, r) => all(sr, 1.4, [[weight(sr, 190, 45, 0.35), 0, 1], [struck(sr, r, 260, 0.9, IRON), 0, 1], [squeal(sr, r, 1.1, 900, 500), 0.12, 0.4]]) },
  'train-chuff': { takes: 3, level: 0.2, make: (sr, r) => all(sr, 0.6, [[air(sr, r, 0.45, 520, 260, 0.6, 0.06), 0, 1], [weight(sr, 95, 45, 0.2), 0, 0.8], [air(sr, r, 0.35, 2600, 1400, 0.6, 0.1), 0.02, 0.35]]) },
  'train-valve': { takes: 2, level: 0.16, make: (sr, r) => all(sr, 1.7, [[air(sr, r, 0.4, 3200, 4600, 1.4, 0.8), 0, 0.4], [air(sr, r, 1.25, 4200, 2200, 0.45, 0.06), 0.4, 1], [struck(sr, r, 620, 0.12, IRON), 0.38, 0.5]]) },
  'train-glow': { takes: 2, level: 0.09, make: (sr, r) => all(sr, 0.7, [[air(sr, r, 0.65, 1500, 3400, 1.6, 0.85), 0, 1], [splinters(sr, r, 0.6, 9, 1100), 0, 0.3]]) },
  'train-ember': { takes: 3, level: 0.12, make: (sr, r) => all(sr, 0.5, [[air(sr, r, 0.42, 5200, 2600, 0.7, 0.03), 0, 1], [weight(sr, 140, 70, 0.08), 0, 0.5]]) },
  'train-light': { takes: 1, level: 0.12, make: (sr, r) => all(sr, 1.2, [[air(sr, r, 1.1, 240, 1300, 0.7, 0.7), 0, 1]]) },
  'train-scrape': { takes: 2, level: 0.26, make: (sr, r) => all(sr, 0.5, [[weight(sr, 160, 50, 0.22), 0, 1], [air(sr, r, 0.4, 700, 320, 0.8, 0.03), 0, 0.9]]) },
  'train-track': { takes: 2, level: 0.24, make: (sr, r) => all(sr, 0.7, [[weight(sr, 130, 50, 0.25), 0, 1], [air(sr, r, 0.6, 1300, 500, 0.5, 0.04), 0, 0.8]]) },
  /** Four axles over one joint. */
  'train-rail': { takes: 4, level: 0.13, make: (sr, r) => all(sr, 0.6, [0, 0.1, 0.27, 0.37].flatMap((t, i): Part[] => [[weight(sr, 150, 62, 0.1), t, 0.9 - i * 0.15], [struck(sr, r, 430, 0.05, IRON), t, 0.4]])) },
};
