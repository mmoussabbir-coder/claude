// Every sound that is made ahead and kept: glass at many heights, the soft and wet things, iron, the storm. Each recipe is a small scene with its
// own bodies and accidents, and several takes, so that the game never plays the same thing twice in a row.
import { Biquad, Mode, Soft, TAU, Wander, add, bell, between, ease, fades, hash, rng, scale, seamless, tame, toLevel, toPeak } from './dsp/core.ts';
import { rub, strike } from './dsp/glass.ts';
import { blow, breathe } from './dsp/breath.ts';
import { crackle, roar, whoomp } from './dsp/fire.ts';
import { type Tool, chain, creak, hit, rolling } from './dsp/iron.ts';
import { bubble, gliding, oozing, splash, splat, steam, stick, strain, wind } from './dsp/wet.ts';

type Make = (sr: number, seed: number) => Float32Array;
export interface Recipe { /** How many takes. */ takes: number; loop?: boolean; /** 0 needed to play, 1 scenes, 2 the Pinces, 3 later. */ stage: 0 | 1 | 2; /** Nothing above 9 kHz in it: kept at half the rate. */ half?: boolean; make: Make }

const len = (sr: number, s: number): Float32Array => new Float32Array(Math.round(s * sr));
const at = (sr: number, a: Float32Array, b: Float32Array, t: number, g = 1): void => add(a, b, Math.round(t * sr), g);
const soften = (a: Float32Array, f: number, sr: number): Float32Array => { const b = Biquad.low(f, 0.6, sr), c = Biquad.low(f * 1.2, 0.6, sr); for (let i = 0; i < a.length; i++) a[i] = c.next(b.next(a[i]!)); return a; };
/** Splinters that fall: many tiny plates, thick at first, then a few late ones. */
function shards(sr: number, r: () => number, n: number, over: number, lo: number, hi: number, g: number): Float32Array {
  const a = len(sr, over + 0.6); let t = 0;
  for (let i = 0; i < n; i++) { t += -Math.log(1 - r()) * over / n * 0.35 * (1 + 2.6 * i / n); if (t > over) break; const f = (1 - 0.75 * t / over) * between(r, 0.3, 1); at(sr, a, strike({ sr, midi: between(r, lo, hi), vessel: r() < 0.6 ? 'prism' : 'plate', force: 0.4 * f, hard: 0.75, damp: between(r, 0.05, 0.4), max: 0.4, seed: Math.floor(r() * 1e9) }), t, g); }
  return a;
}
/** A slow weight that falls. */
function thud(sr: number, f: number, life: number, r: () => number): Float32Array { const a = len(sr, life * 6); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; ph += TAU * f * (1 + 0.6 * Math.exp(-t / 0.03)) / sr; a[i] = Math.sin(ph) * (1 - Math.exp(-t / 0.006)) * Math.exp(-t / life); } void r; return a; }
/** Noise in a throat that moves. */
function gust(sr: number, seconds: number, f: (u: number) => number, env: (u: number) => number, q: number, r: () => number): Float32Array { const a = len(sr, seconds), b = new Biquad(), c = Biquad.low(3000, 0.6, sr), w = new Wander(8, sr, r); for (let i = 0; i < a.length; i++) { const u = i / a.length; if ((i & 31) === 0) b.bandpass(f(u), q, sr); a[i] = c.next(b.next(bell(r))) * env(u) * (1 + 0.35 * w.next()); } return a; }
/** Boots on wood and sand. */
function steps(sr: number, times: number[], force: number, r: () => number): Float32Array {
  const a = len(sr, times[times.length - 1]! + 0.5);
  times.forEach((t, i) => { const s = Math.floor(r() * 1e9), f = force * between(r, 0.75, 1.1); at(sr, a, hit({ sr, tool: 'bench', force: 0.55 * f, tune: -2 + (i % 2), damp: 0.4, seed: s }), t); at(sr, a, hit({ sr, tool: 'block', force: 0.24 * f, tune: -4, damp: 0.5, seed: s + 1 }), t + 0.07); at(sr, a, gust(sr, 0.12, () => 900, u => Math.sin(Math.PI * u) ** 2, 0.8, r), t + 0.02, 0.06 * f); });
  return a;
}

const LOOPS: Record<string, Recipe> = {
  roar: { takes: 1, half: true, loop: true, stage: 0, make: (sr, s) => roar(sr, 13, 0.7, s) },
  fire: { takes: 1, loop: true, stage: 0, make: (sr, s) => { const a = roar(sr, 7.3, 1, s), c = crackle(sr, 7.3, 9, s + 1, 0.4); for (let i = 0; i < a.length; i++) a[i] = a[i]! * 0.75 + c[i]! * 0.9; return a; } },
  crackle: { takes: 1, loop: true, stage: 0, make: (sr, s) => crackle(sr, 17, 2.2, s, 0.6) },
  glide: { takes: 1, half: true, loop: true, stage: 0, make: (sr, s) => gliding(sr, 5.1, s) },
  strain: { takes: 1, half: true, loop: true, stage: 0, make: (sr, s) => strain(sr, 5.7, s) },
  ooze: { takes: 1, half: true, loop: true, stage: 0, make: (sr, s) => oozing(sr, 3.7, s) },
  wind: { takes: 1, half: true, loop: true, stage: 0, make: (sr, s) => wind(sr, 11, s) },
  rolling: { takes: 1, half: true, loop: true, stage: 0, make: (sr, s) => rolling(sr, 5.92, s) },
  // Rain on a pane: drops, not hiss.
  rain: { takes: 1, loop: true, stage: 1, make: (sr, s) => {
    const r = rng(s), n = 9 * sr, a = new Float32Array(n + sr), bed = new Soft(900, sr), hp = Biquad.high(200, 0.7, sr);
    for (let i = 0; i < a.length; i++) a[i] = hp.next(bed.next(bell(r))) * 0.03;
    for (let t = 0; t < 9.8; t += -Math.log(1 - r()) / 70) { const f = between(r, 700, 2300), g = 0.045 * r() ** 2, m = new Mode(f, between(r, 0.006, 0.02), g, sr), o = new Mode(f * 0.41, 0.012, g * 0.8, sr), k = Math.round(t * sr); for (let i = 0; i < 0.03 * sr && k + i < a.length; i++) { const x = i < 8 ? 1 : 0; a[k + i]! += m.next(x) + o.next(x); } }
    return tame(toLevel(seamless(soften(a, 3200, sr), n), 0.05, sr, 1), 0.3);
  } },
  sea: { takes: 1, half: true, loop: true, stage: 1, make: (sr, s) => {
    const r = rng(s), n = 16 * sr, a = new Float32Array(n + 2 * sr), low = Biquad.low(240, 0.6, sr), mid = Biquad.band(520, 0.7, sr), brown = new Soft(400, sr), w = [0, 0, 0].map(() => new Wander(0.16, sr, r));
    for (let i = 0; i < a.length; i++) { const x = brown.next(bell(r)), p = w[0]!.next(), q = w[1]!.next(), c = 0.5 + 0.5 * Math.sin(TAU * i / sr / 8 + p * 2); a[i] = low.next(x) * (0.9 + 0.5 * q) + mid.next(x) * c * c * 1.2; }
    return toLevel(seamless(a, n), 0.08, sr, 2);
  } },
  turning: { takes: 1, half: true, loop: true, stage: 1, make: (sr, s) => { const a = rolling(sr, 2.96, s); return scale(soften(a, 700, sr), 0.6); } },
};

const TAPS: Record<string, Recipe> = {
  // Goutte, hot: wet, round, low.
  hop: { takes: 4, stage: 0, make: (sr, s) => { const r = rng(s), a = stick(sr, 0.5, s, true), f = between(r, 175, 215); at(sr, a, bubble(sr, f, 0.5, 0.022), 0.005, 0.12); return fades(toLevel(a, 0.05, sr, 0.05), sr, 0.002, 0.05); } },
  plop: { takes: 4, stage: 0, make: (sr, s) => splat(sr, 0.25, s) },
  splat: { takes: 4, stage: 0, make: (sr, s) => splat(sr, 0.9, s) },
  cling: { takes: 4, stage: 0, make: (sr, s) => stick(sr, 0.9, s) },
  sling: { takes: 4, stage: 0, make: (sr, s) => { const r = rng(s), a = len(sr, 0.75), d = between(r, 0.2, 0.26); at(sr, a, stick(sr, 0.9, s, true), 0); at(sr, a, blow({ sr, midi: 52 + between(r, -1, 1), dur: d, level: 0.22, rise: 0.03, air: 0.6, bend: t => -4 + 13 * ease(t / d), shape: u => 1 - 0.7 * u, seed: s }), 0.01); at(sr, a, gust(sr, 0.42, u => 320 + 900 * Math.sin(Math.PI * u ** 0.6), u => Math.sin(Math.PI * u ** 0.5) ** 1.5, 1.4, r), 0.015, 0.22); return fades(toLevel(a, 0.09, sr, 0.08), sr, 0.002, 0.2); } },
  // The change. Hot: a small warm sigh. Cold: a breath taken, and the skin that sets.
  warm: { takes: 5, stage: 0, make: (sr, s) => { const r = rng(s), a = len(sr, 0.5); at(sr, a, breathe({ sr, way: 'out', dur: 0.34, level: 0.5, lips: 1, seed: s }), 0, 0.9); at(sr, a, thud(sr, between(r, 98, 112), 0.07, r), 0.02, 0.12); at(sr, a, bubble(sr, between(r, 200, 260), 0.4, 0.03), 0.05, 0.05); return fades(toLevel(soften(a, 1800, sr), 0.05, sr, 0.08), sr, 0.004, 0.15); } },
  set: { takes: 5, stage: 0, make: (sr, s) => { const r = rng(s), a = len(sr, 0.42); at(sr, a, breathe({ sr, way: 'in', dur: 0.17, level: 0.4, lips: 0.8, seed: s }), 0, 0.8); let t = 0.03; for (let i = 0; i < 7; i++) { t += between(r, 0.007, 0.026); at(sr, a, strike({ sr, midi: between(r, 93, 104), vessel: 'prism', force: 0.05 + 0.05 * r(), hard: 0.55, damp: 0.7, max: 0.12, seed: s + i }), t, 0.6); } return fades(toLevel(soften(a, 4600, sr), 0.04, sr, 0.06), sr, 0.003, 0.1); } },
  // A pane that gives way. The ringing notes are added by the engine, in the chord.
  pane: { takes: 4, stage: 0, make: (sr, s) => { const r = rng(s), a = shards(sr, r, 30, 0.55, 80, 100, 1.4); at(sr, a, strike({ sr, midi: between(r, 70, 76), vessel: 'plate', force: 0.9, hard: 0.8, max: 0.4, seed: s }), 0, 0.8); at(sr, a, strike({ sr, midi: between(r, 77, 83), vessel: 'plate', force: 0.7, hard: 0.9, max: 0.3, seed: s + 1 }), 0.012, 0.6); at(sr, a, thud(sr, 130, 0.03, r), 0, 0.16); return fades(toLevel(soften(a, 8200, sr), 0.1, sr, 0.06), sr, 0.0005, 0.3); } },
  // She breaks. Sad, not violent: lower, quickly over.
  broken: { takes: 3, stage: 0, make: (sr, s) => { const r = rng(s), a = shards(sr, r, 36, 0.75, 72, 93, 1.1); for (const [t, m] of [[0, 62], [0.018, 69], [0.05, 57]] as const) at(sr, a, strike({ sr, midi: m + between(r, -1, 1), vessel: 'plate', force: 0.8, hard: 0.7, max: 0.6, seed: s + m }), t, 0.7); at(sr, a, thud(sr, 84, 0.06, r), 0, 0.2); return fades(toLevel(soften(a, 4300, sr), 0.11, sr, 0.08), sr, 0.0005, 0.35); } },
  steam: { takes: 3, stage: 0, make: (sr, s) => steam(sr, 1.3, s) },
  splash: { takes: 4, stage: 0, make: (sr, s) => splash(sr, 0.6, s) },
  skip: { takes: 4, stage: 0, make: (sr, s) => { const r = rng(s), a = splash(sr, 0.12, s); at(sr, a, bubble(sr, between(r, 420, 560), 0.5, 0.012), 0.004, 0.2); return toLevel(a, 0.05, sr, 0.05); } },
  bubbles: { takes: 5, stage: 0, make: (sr, s) => { const r = rng(s), a = len(sr, 0.7); let t = 0; for (let i = 0; i < 4; i++) { at(sr, a, bubble(sr, between(r, 230, 520), between(r, 0.1, 0.35), between(r, 0.012, 0.026)), t, between(r, 0.1, 0.3)); t += between(r, 0.05, 0.16); } return toLevel(a, 0.05, sr, 0.06); } },
  flame: { takes: 3, stage: 0, make: (sr, s) => whoomp(sr, 0.7, s, 1.6) },
  ember: { takes: 3, stage: 0, make: (sr, s) => { const r = rng(s), a = whoomp(sr, 0.3, s, 0.9); at(sr, a, breathe({ sr, way: 'in', dur: 0.4, level: 0.6, lips: 0.5, seed: s }), 0, 0.8); void r; return toLevel(a, 0.07, sr, 0.1); } },
  melt: { takes: 3, stage: 0, make: (sr, s) => { const a = steam(sr, 0.7, s); at(sr, a, crackle(sr, 0.7, 30, s, 0.7), 0, 0.8); return toLevel(soften(a, 1900, sr), 0.05, sr, 0.1); } },
  leave: { takes: 2, half: true, stage: 0, make: (sr, s) => { const r = rng(s); return fades(toLevel(gust(sr, 0.9, u => 260 + 420 * u, u => Math.sin(Math.PI * u ** 0.7) ** 1.6, 1.3, r), 0.05, sr, 0.1), sr, 0.02, 0.2); } },
  // A worker's breath, kept in a bottle.
  sigh: { takes: 3, half: true, stage: 0, make: (sr, s) => { const a = len(sr, 2.2); at(sr, a, breathe({ sr, way: 'out', dur: 1.7, level: 0.8, lips: 0.3, tremble: 0.35, seed: s }), 0.05); return fades(toLevel(a, 0.06, sr, 0.2), sr, 0.02, 0.3); } },
  // Iron.
  tick: { takes: 5, stage: 0, make: (sr, s) => { const r = rng(s), a = hit({ sr, tool: 'jacks', force: 0.42, tune: -6 + between(r, -0.6, 0.6), seed: s }); return toLevel(a, 0.05, sr, 0.03); } },
  iron: { takes: 4, stage: 0, make: (sr, s) => hit({ sr, tool: 'plate', force: 0.4, damp: 0.4, tune: 5, seed: s }) },
  door: { takes: 2, stage: 0, make: (sr, s) => { const a = len(sr, 1.6); at(sr, a, creak(sr, 0.7, 14, 26, s), 0, 0.5); at(sr, a, hit({ sr, tool: 'clamp', force: 0.5, damp: 0.4, seed: s }), 0.68, 0.6); return toLevel(a, 0.07, sr, 0.1); } },
  clamp: { takes: 3, stage: 2, make: (sr, s) => { const r = rng(s), a = len(sr, 1.3); at(sr, a, gust(sr, 0.22, u => 240 + 700 * u, u => u ** 2, 1.2, r), 0, 0.35); at(sr, a, hit({ sr, tool: 'clamp', force: 0.9, seed: s }), 0.2, 1); at(sr, a, hit({ sr, tool: 'plate', force: 0.5, damp: 0.5, seed: s + 1 }), 0.212, 0.4); return toLevel(a, 0.14, sr, 0.08); } },
  grip: { takes: 2, stage: 2, make: (sr, s) => { const a = len(sr, 0.9); at(sr, a, hit({ sr, tool: 'clamp', force: 0.35, damp: 0.5, seed: s }), 0, 0.7); at(sr, a, splat(sr, 0.3, s), 0.03, 0.8); return toLevel(a, 0.08, sr, 0.08); } },
  arm: { takes: 4, half: true, stage: 2, make: (sr, s) => { const r = rng(s), a = creak(sr, between(r, 0.7, 1), between(r, 17, 24), between(r, 30, 42), s); return toLevel(soften(a, 1700, sr), 0.05, sr, 0.15); } },
  letgo: { takes: 3, half: true, stage: 2, make: (sr, s) => { const a = steam(sr, 1.1, s); return fades(toLevel(soften(a, 2100, sr), 0.055, sr, 0.15), sr, 0.03, 0.4); } },
  chain: { takes: 2, stage: 2, make: (sr, s) => toLevel(soften(chain(sr, 0.8, 0.7, s), 3400, sr), 0.05, sr, 0.12) },
  bite: { takes: 3, stage: 2, make: (sr, s) => {
    const r = rng(s), a = len(sr, 3); at(sr, a, hit({ sr, tool: 'clamp', force: 1, seed: s }), 0, 1); at(sr, a, hit({ sr, tool: 'rail', force: 0.8, tune: -5, seed: s + 1 }), 0.01, 0.7); at(sr, a, hit({ sr, tool: 'marver', force: 1, seed: s + 2 }), 0.004, 0.8);
    at(sr, a, creak(sr, 0.8, 30, 9, s), 0.12, 0.8); at(sr, a, splash(sr, 1, s), 0.16, 0.8); at(sr, a, steam(sr, 2.2, s), 0.2, 0.9); void r; return fades(toLevel(a, 0.17, sr, 0.1), sr, 0.0005, 0.5);
  } },
};

const SCENES: Record<string, Recipe> = {
  'sc:inhale': { takes: 1, stage: 1, make: (sr, s) => fades(toLevel(breathe({ sr, way: 'in', dur: 1.7, level: 1, lips: 0.3, seed: s }), 0.1, sr), sr, 0.05, 0.05) },
  // Her breath going down the pipe, in two pushes and a rest; the glass opens and begins to sing on it.
  'sc:breathIn-glass': { takes: 1, half: true, stage: 1, make: (sr, s) => { const a = len(sr, 5.6); at(sr, a, breathe({ sr, way: 'out', dur: 1.9, level: 0.7, lips: 0.9, seed: s }), 0); at(sr, a, breathe({ sr, way: 'out', dur: 2.3, level: 0.8, lips: 1, seed: s + 1 }), 2.25); at(sr, a, blow({ sr, midi: 45, dur: 1.8, level: 0.1, rise: 0.5, air: 0.6, seed: s }), 0.1); at(sr, a, blow({ sr, midi: 45, dur: 2.2, level: 0.13, rise: 0.4, air: 0.5, bend: t => 0.3 * t, seed: s + 2 }), 2.3); at(sr, a, strain(sr, 2, s), 2.4, 0.12); return fades(toLevel(a, 0.09, sr), sr, 0.05, 0.5); } },
  'sc:thunder-far': { takes: 2, half: true, stage: 1, make: (sr, s) => thunder(sr, s, 5.5, 210) },
  'sc:thunder-near': { takes: 1, half: true, stage: 1, make: (sr, s) => { const a = thunder(sr, s, 5, 520); const r = rng(s); at(sr, a, soften(gust(sr, 0.35, () => 900, u => (1 - u) ** 2 * (0.4 + 0.6 * r()), 0.4, r), 2400, sr), 0.02, 0.35); return toLevel(a, 0.2, sr, 0.3); } },
  // Far up, behind the storm, but it has to be felt: first the crack, then the long rain of glass down the stairs.
  'sc:lens-burst': { takes: 1, stage: 1, make: (sr, s) => { const r = rng(s), a = len(sr, 4.6); for (const [t, m, g] of [[0, 50, 1], [0.03, 57, 0.8], [0.07, 64, 0.8], [0.16, 60, 0.5]] as const) at(sr, a, strike({ sr, midi: m + between(r, -0.6, 0.6), vessel: 'plate', force: 0.95, hard: 0.8, ring: 2.2, max: 1.4, seed: s + m }), t, g); at(sr, a, shards(sr, r, 80, 2.6, 68, 96, 1.3), 0.03); at(sr, a, thud(sr, 58, 0.14, r), 0, 0.22); for (const [t, m] of [[0.5, 74], [0.9, 69], [1.5, 64], [2.3, 62]] as const) at(sr, a, strike({ sr, midi: m, vessel: 'bowl', force: 0.3, hard: 0.6, ring: 0.7, seed: s + m }), t, 0.45); return fades(toLevel(soften(a, 4600, sr), 0.16, sr, 0.1), sr, 0.0005, 0.8); } },
  'sc:pipe-laid': { takes: 1, stage: 1, make: (sr, s) => { const a = len(sr, 1.4); at(sr, a, hit({ sr, tool: 'pipe', force: 0.3, tune: -7, seed: s }), 0); at(sr, a, hit({ sr, tool: 'pipe', force: 0.14, tune: -7, seed: s + 1 }), 0.13); at(sr, a, hit({ sr, tool: 'bench', force: 0.3, damp: 0.3, seed: s + 2 }), 0.005, 0.7); return toLevel(a, 0.07, sr, 0.08); } },
  'sc:lantern-lit': { takes: 1, stage: 1, make: (sr, s) => { const a = len(sr, 1.8); at(sr, a, hit({ sr, tool: 'jacks', force: 0.25, seed: s }), 0, 0.5); at(sr, a, whoomp(sr, 0.2, s, 0.8), 0.16, 0.8); at(sr, a, strike({ sr, midi: 81, vessel: 'flask', force: 0.2, hard: 0.6, seed: s }), 0.62, 0.7); return toLevel(a, 0.06, sr, 0.1); } },
  'sc:boots-away': { takes: 1, half: true, stage: 1, make: (sr, s) => { const r = rng(s), t: number[] = []; let x = 0; for (let i = 0; i < 8; i++) { t.push(x); x += between(r, 0.265, 0.3); } const a = steps(sr, t, 1, r); for (let i = 0; i < a.length; i++) a[i]! *= 1 - 0.55 * i / a.length; return toLevel(a, 0.08, sr, 0.1); } },
  'sc:door-wind': { takes: 1, half: true, stage: 1, make: (sr, s) => { const r = rng(s), a = wind(sr, 2.6, s, 330); for (let i = 0; i < a.length; i++) { const u = i / a.length; a[i]! *= Math.sin(Math.PI * u ** 0.55) ** 1.3; } at(sr, a, creak(sr, 0.5, 20, 34, s, true), 0, 0.35); void r; return toLevel(a, 0.1, sr, 0.3); } },
  'sc:door-shut': { takes: 1, half: true, stage: 1, make: (sr, s) => { const a = len(sr, 1.8); at(sr, a, hit({ sr, tool: 'barrel', force: 0.9, tune: 7, seed: s }), 0, 0.55); at(sr, a, hit({ sr, tool: 'marver', force: 0.8, damp: 0.4, seed: s + 1 }), 0.004, 0.9); at(sr, a, hit({ sr, tool: 'bench', force: 0.8, seed: s + 2 }), 0.002, 0.8); at(sr, a, hit({ sr, tool: 'tongs', force: 0.3, tune: -5, seed: s + 3 }), 0.09, 0.4); return toLevel(a, 0.17, sr, 0.1); } },
  // The furnace goes down by one notch.
  'sc:furnace-drop': { takes: 2, half: true, stage: 1, make: (sr, s) => { const r = rng(s), a = len(sr, 2.6); let ph = 0; for (let i = 0; i < a.length; i++) { const t = i / sr; ph += TAU * (37 + 38 * Math.exp(-t / 0.35)) / sr; a[i] = Math.sin(ph) * (1 - Math.exp(-t / 0.05)) * Math.exp(-t / 0.5) * 0.7; } at(sr, a, gust(sr, 1.8, u => 420 - 280 * u, u => Math.sin(Math.PI * u ** 0.35) ** 1.4, 1, r), 0, 0.5); at(sr, a, hit({ sr, tool: 'marver', force: 0.4, tune: -5, damp: 0.4, seed: s }), 0.05, 0.5); at(sr, a, crackle(sr, 1.6, 6, s, 0.7), 0.4, 0.8); return fades(toLevel(a, 0.13, sr, 0.2), sr, 0.005, 0.6); } },
  'sc:glass-sag': { takes: 1, half: true, stage: 1, make: (sr, s) => { const a = strain(sr, 2.6, s), r = rng(s); for (let i = 0; i < a.length; i++) a[i]! *= Math.sin(Math.PI * (i / a.length) ** 0.8); at(sr, a, rub({ sr, midi: 45, dur: 1.9, level: 0.4, rise: 0.5, bend: t => -2.4 * ease(t / 1.9), colour: 0.9, finger: 0.6, seed: s }), 0.1, 0.12); void r; return fades(toLevel(a, 0.06, sr, 0.3), sr, 0.03, 0.3); } },
  'sc:glass-thread': { takes: 1, stage: 1, make: (sr, s) => { const a = rub({ sr, midi: 71, dur: 0.92, level: 0.5, rise: 0.2, leave: 0.12, bend: t => 9 * (t / 0.92) ** 2, shape: u => 1 - 0.7 * u, colour: 0.4, finger: 0.5, vibrato: 0, seed: s }); return fades(toLevel(a, 0.03, sr, 0.2), sr, 0.02, 0.03); } },
  'sc:bubble-part': { takes: 1, stage: 1, make: (sr, s) => { const a = len(sr, 1.1); at(sr, a, bubble(sr, 330, 0.25, 0.03), 0, 0.3); at(sr, a, bubble(sr, 392, 0.3, 0.028), 0.34, 0.26); at(sr, a, bubble(sr, 520, 0.2, 0.02), 0.52, 0.1); return toLevel(a, 0.05, sr, 0.08); } },
  'sc:eyes-open': { takes: 1, stage: 1, make: (sr, s) => { const a = len(sr, 1.6); at(sr, a, strike({ sr, midi: 88, vessel: 'drop', force: 0.14, hard: 0.35, seed: s }), 0); at(sr, a, strike({ sr, midi: 93, vessel: 'drop', force: 0.1, hard: 0.35, seed: s + 1 }), 0.085); return toLevel(a, 0.035, sr, 0.08); } },
  'sc:iron-bend': { takes: 2, half: true, stage: 2, make: (sr, s) => { const a = len(sr, 2); at(sr, a, creak(sr, 1.3, 26, 8, s), 0); at(sr, a, hit({ sr, tool: 'rail', force: 0.4, tune: -8, seed: s }), 0.9, 0.35); at(sr, a, hit({ sr, tool: 'plate', force: 0.3, tune: -9, seed: s + 1 }), 0.3, 0.4); return toLevel(soften(a, 2000, sr), 0.1, sr, 0.15); } },
  'sc:water-run': { takes: 1, stage: 2, make: (sr, s) => { const r = rng(s), a = oozing(sr, 4.4, s), b = splash(sr, 0.5, s); at(sr, a, b, 0, 0.8); let t = 0.1; while (t < 4) { at(sr, a, bubble(sr, between(r, 380, 1200), between(r, 0.1, 0.4), between(r, 0.006, 0.016)), t, between(r, 0.03, 0.1)); t += between(r, 0.015, 0.07); } for (let i = 0; i < a.length; i++) a[i]! *= 1 - ease((i / a.length - 0.35) / 0.65); return toLevel(a, 0.075, sr, 0.3); } },
  'sc:steam-rise': { takes: 1, half: true, stage: 2, make: (sr, s) => { const r = rng(s), a = len(sr, 4.6); at(sr, a, steam(sr, 3.4, s), 0); at(sr, a, gust(sr, 4.4, u => 220 + 640 * ease(u), u => Math.sin(Math.PI * u ** 0.6) ** 1.2, 0.9, r), 0, 0.9); return fades(toLevel(a, 0.13, sr, 0.3), sr, 0.02, 0.8); } },
  'sc:whoosh-up': { takes: 2, half: true, stage: 2, make: (sr, s) => { const r = rng(s), a = gust(sr, 3.9, u => 200 + 900 * u ** 1.4, u => ease(u / 0.7) * (1 - ease((u - 0.88) / 0.12)), 1.5, r); at(sr, a, gust(sr, 3.9, u => 90 + 150 * u, u => ease(u / 0.6) * (1 - ease((u - 0.88) / 0.12)), 0.9, r), 0, 1.1); return fades(toLevel(a, 0.12, sr, 0.3), sr, 0.05, 0.2); } },
  'sc:steps-stop': { takes: 1, half: true, stage: 2, make: (sr, s) => toLevel(steps(sr, [0, 0.44, 0.93, 1.6], 0.6, rng(s)), 0.05, sr, 0.1) },
  'sc:steps-fast': { takes: 1, half: true, stage: 2, make: (sr, s) => { const r = rng(s), t: number[] = []; let x = 0; for (let i = 0; i < 11; i++) { t.push(x); x += between(r, 0.2, 0.235); } return toLevel(steps(sr, t, 0.7, r), 0.05, sr, 0.1); } },
  'sc:slide-roof': { takes: 1, half: true, stage: 2, make: (sr, s) => { const a = gliding(sr, 1.6, s); at(sr, a, rub({ sr, midi: 69, dur: 1.2, level: 0.5, rise: 0.1, bend: t => 3 - 6 * t, colour: 0.5, seed: s }), 0.05, 0.12); for (let i = 0; i < a.length; i++) a[i]! *= Math.sin(Math.PI * (i / a.length) ** 0.7); return fades(toLevel(a, 0.09, sr, 0.2), sr, 0.02, 0.2); } },
  'sc:fall-dark': { takes: 1, half: true, stage: 2, make: (sr, s) => { const r = rng(s), a = gust(sr, 1.9, u => 620 - 470 * ease(u), u => Math.sin(Math.PI * u ** 0.8) ** 1.2, 1.4, r); at(sr, a, thud(sr, 62, 0.13, r), 1.45, 0.4); return fades(toLevel(a, 0.1, sr, 0.2), sr, 0.03, 0.2); } },
};
function thunder(sr: number, seed: number, seconds: number, top: number): Float32Array {
  const r = rng(seed), a = len(sr, seconds), l1 = Biquad.low(top, 0.6, sr), l2 = Biquad.low(top * 0.6, 0.7, sr), h = Biquad.high(32, 0.7, sr), brown = new Soft(300, sr), rolls = Array.from({ length: 6 }, (_, i) => [i * seconds * 0.11 + r() * 0.3, between(r, 0.4, 1) * (1 - i * 0.12), between(r, 0.2, 0.6)] as const), w = new Wander(9, sr, r);
  for (let i = 0; i < a.length; i++) { const t = i / sr; let e = 0; for (const [t0, g, d] of rolls) if (t > t0) e += g * (1 - Math.exp(-(t - t0) / 0.05)) * Math.exp(-(t - t0) / d); a[i] = h.next(l2.next(l1.next(brown.next(bell(r)) * e * (1 + 0.6 * w.next())))); }
  return fades(toLevel(a, 0.12, sr, 0.4), sr, 0.01, 1);
}

/** Glass kept at many heights: the engine takes the nearest one and turns it a semitone at most. */
export const HEIGHTS = {
  drop: { from: 61, to: 94, by: 3, takes: 2 }, bowl: { from: 52, to: 88, by: 3, takes: 1 }, tube: { from: 62, to: 89, by: 3, takes: 1 }, bottle: { from: 38, to: 71, by: 3, takes: 1 }, rub: { from: 50, to: 86, by: 3, takes: 1 }, sing: { from: 60, to: 81, by: 3, takes: 1 },
} as const;
export type Pitched = keyof typeof HEIGHTS;
function note(kind: Pitched, midi: number): Recipe {
  const make: Make = kind === 'drop' ? (sr, s) => strike({ sr, midi, vessel: 'drop', force: 0.55, hard: 0.46, max: 1.7, seed: s })
    : kind === 'bowl' ? (sr, s) => strike({ sr, midi, vessel: 'bowl', force: 0.55, hard: 0.36, max: 3, seed: s })
    : kind === 'tube' ? (sr, s) => strike({ sr, midi, vessel: 'tube', force: 0.55, hard: 0.55, ring: 0.7, max: 1.8, seed: s })
    : kind === 'bottle' ? (sr, s) => toPeak(blow({ sr, midi, dur: 1.3, level: 0.5, rise: 0.1, air: 0.5, bend: t => -0.8 * Math.exp(-t / 0.05), shape: u => 1 - 0.6 * u, seed: s }), 0.3)
    : kind === 'rub' ? (sr, s) => toPeak(rub({ sr, midi, dur: 1.7, level: 0.6, rise: 0.24, leave: 1.3, vibrato: 0.6, shape: u => Math.sin(Math.PI * (0.2 + 0.8 * u) ** 0.8) ** 0.7 + 0.05, seed: s }), 0.3)
    : (sr, s) => { const n = Math.round(3.1 * sr); return toPeak(seamless(rub({ sr, midi, dur: 4.4, level: 0.5, rise: 0.12, leave: 0.1, vibrato: 0.35, finger: 0.9, colour: 0.4, seed: s }).slice(Math.round(0.6 * sr), Math.round(0.6 * sr) + n + Math.round(0.6 * sr)), n), 0.3); };
  return { takes: HEIGHTS[kind].takes, stage: 0, loop: kind === 'sing', make };
}

export const RECIPES: Record<string, Recipe> = { ...TAPS, ...LOOPS, ...SCENES };
for (const k of Object.keys(HEIGHTS) as Pitched[]) for (let m = HEIGHTS[k].from; m <= HEIGHTS[k].to; m += HEIGHTS[k].by) RECIPES[`${k}/${m}`] = note(k, m);
/** The rate a sound is kept at. */
export const rateOf = (id: string, sr: number): number => (RECIPES[id]?.half ? sr / 2 : sr);
/** One take of one sound, at `rateOf`. */
export function cook(id: string, take: number, sr: number): Float32Array { const r = RECIPES[id]; if (!r) throw new Error(`Sound? ${id}`); return r.make(rateOf(id, sr), hash(id) + take * 7717); }
export type { Tool };
