// Soft hot glass and water. Both speak in bubbles: a ball of air in a liquid rings at a note set by its size, and the note climbs as it rises.
import { Biquad, Mode, Soft, TAU, Wander, add, bell, between, clamp, ease, fades, rng, seamless, toLevel } from './core.ts';

/** One bubble. */
export function bubble(sr: number, f: number, climb: number, life: number): Float32Array {
  const n = Math.round(life * 5 * sr), a = new Float32Array(n); let ph = 0;
  for (let i = 0; i < n; i++) { const t = i / sr; ph += TAU * f * (1 + climb * t / life) / sr; a[i] = Math.sin(ph) * Math.exp(-t / life) * (1 - Math.exp(-t * f * 1.5)); }
  return a;
}
function pour(a: Float32Array, sr: number, r: () => number, at: number, spread: number, count: number, lo: number, hi: number, g: number): void {
  for (let i = 0; i < count; i++) { const f = lo * (hi / lo) ** r(), life = clamp(3.4 / f, 0.004, 0.03) * between(r, 0.7, 1.6); add(a, bubble(sr, f, between(r, 0.03, 0.3), life), Math.round((at + spread * r() ** 1.6) * sr), g * between(r, 0.2, 1) * (lo / f) ** 0.5); }
}

/** Honey-heavy glass that falls flat on brick. */
export function splat(sr: number, force: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(0.5 * sr), a = new Float32Array(n); let ph = 0; const f = between(r, 88, 108) * (1.12 - 0.3 * force), lp = new Biquad(), noise = new Soft(500, sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr, up = 1 - Math.exp(-t / 0.004); ph += TAU * f * (1 + 0.7 * Math.exp(-t / 0.022)) / sr;
    if ((i & 31) === 0) lp.lowpass(260 + 700 * force * Math.exp(-t / 0.05), 0.9, sr);
    a[i] = Math.sin(ph) * Math.exp(-t / (0.045 + 0.03 * force)) * up * 0.75 + lp.next(noise.next(bell(r))) * up * Math.exp(-t / (0.035 + 0.04 * force)) * 2.2;
  }
  pour(a, sr, r, 0.012, 0.12 + 0.12 * force, 4 + Math.round(6 * force), 190, 620, 0.17 * (0.5 + force));
  return fades(toLevel(a, 0.13 * (0.35 + 0.65 * force), sr, 0.06), sr, 0.001, 0.1);
}
/** The skin that sticks, then the skin that lets go. */
export function stick(sr: number, force: number, seed: number, off = false): Float32Array {
  const r = rng(seed), n = Math.round(0.26 * sr), a = new Float32Array(n), lp = Biquad.low(620, 0.8, sr);
  for (let i = 0; i < n; i++) { const t = i / sr, e = off ? ease(t / 0.05) * Math.exp(-Math.max(0, t - 0.05) / 0.018) : (1 - Math.exp(-t / 0.003)) * Math.exp(-t / 0.03); a[i] = lp.next(bell(r)) * e; }
  pour(a, sr, r, off ? 0.03 : 0.004, 0.06, 3, off ? 320 : 210, off ? 700 : 430, 0.3);
  return fades(toLevel(a, 0.09 * force, sr, 0.05), sr, 0.002, 0.08);
}
/** Through a grate: many small mouths. A loop. */
export function oozing(sr: number, seconds: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n + Math.round(0.4 * sr)), lp = Biquad.low(420, 0.8, sr), w = new Wander(4, sr, r);
  for (let i = 0; i < a.length; i++) a[i] = lp.next(bell(r)) * (0.25 + 0.2 * w.next());
  for (let t = 0; t < seconds; t += between(r, 0.02, 0.09)) pour(a, sr, r, t, 0.02, 1, 170, 560, 0.3);
  return toLevel(seamless(a, n), 0.07, sr, 0.5);
}
export function splash(sr: number, force: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round((0.8 + 0.4 * force) * sr), a = new Float32Array(n), lp = new Biquad(), hp = Biquad.high(170, 0.7, sr);
  for (let i = 0; i < n; i++) { const t = i / sr; if ((i & 31) === 0) lp.lowpass(500 + (1300 + 1500 * force) * Math.exp(-t / 0.13), 0.6, sr); a[i] = hp.next(lp.next(bell(r))) * ease(t / 0.012) * (Math.exp(-t / 0.07) + 0.25 * Math.exp(-t / 0.28)); }
  pour(a, sr, r, 0.03, 0.55, 12 + Math.round(20 * force), 300, 1500, 0.4);
  return fades(toLevel(a, 0.13 * (0.4 + 0.6 * force), sr, 0.1), sr, 0.001, 0.2);
}
/** Hot glass in water: steam that chokes. Low enough not to hiss. */
export function steam(sr: number, seconds: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n), b1 = Biquad.band(1500, 0.8, sr), b2 = Biquad.band(620, 0.8, sr), top = Biquad.low(3400, 0.6, sr), boil = new Wander(28, sr, r);
  for (let i = 0; i < n; i++) { const t = i / sr, w = bell(r); a[i] = top.next(b1.next(w) * Math.exp(-t / (seconds * 0.16)) + b2.next(w) * Math.exp(-t / (seconds * 0.28)) * 1.3) * ease(t / 0.02) * (1 + 0.8 * boil.next()); }
  pour(a, sr, r, 0.02, seconds * 0.6, 26, 180, 700, 0.35);
  return fades(toLevel(a, 0.12, sr, 0.12), sr, 0.002, seconds * 0.3);
}
/** Hot glass pulled long: it holds, gives a little, holds. The game raises its speed and its filter with the pull. A loop. */
export function strain(sr: number, seconds: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n + Math.round(0.5 * sr)), hand = new Wander(3.2, sr, r), size = new Wander(1.7, sr, r);
  const modes = [[118, 0.12, 0.3], [187, 0.12, 0.7], [276, 0.1, 0.8], [421, 0.07, 0.6], [655, 0.05, 0.36], [980, 0.03, 0.14]].map(([f, t, g]) => new Mode(f!, t!, g!, sr)); let p = 0, x = 0;
  const lp = Biquad.low(1300, 0.7, sr), round = new Soft(700, sr);
  for (let i = 0; i < a.length; i++) { p += 21 * (1 + 0.55 * hand.next()) / sr; const s = size.next(); if (p >= 1) { p -= 1; x = between(r, 0.5, 1) * (0.7 + 0.5 * s); } const e = round.next(x); x *= 0.985; let y = 0; for (const m of modes) y += m.next(e); a[i] = lp.next(y); }
  return toLevel(seamless(a, n), 0.08, sr, 0.6);
}
/** Glass sliding on brick: a grain under a hand, kept low; the singing part is added by the engine, in tune. A loop. */
export function gliding(sr: number, seconds: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n + Math.round(0.6 * sr)), b1 = Biquad.band(420, 0.9, sr), b2 = Biquad.band(980, 1.0, sr), top = Biquad.low(1500, 0.6, sr), w = new Wander(9, sr, r), v = new Wander(2, sr, r);
  let bump = 0; const brick = new Mode(240, 0.03, 0.5, sr);
  for (let i = 0; i < a.length; i++) { const x = bell(r); if (r() < 34 / sr) bump = between(r, 0.2, 1) * 1.6; a[i] = top.next(b1.next(x) * (1 + 0.5 * w.next()) + b2.next(x) * 0.5 * (1 + 0.6 * v.next()) + brick.next(bump) * 0.4); bump *= 0.9; }
  return toLevel(seamless(a, n), 0.07, sr, 0.5);
}
/** Wind through a door or a duct: moving bands, no whistle. A loop. */
export function wind(sr: number, seconds: number, seed: number, low = 240): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n + Math.round(2 * sr)), b1 = new Biquad(), b2 = new Biquad(), g = new Wander(0.5, sr, r), h = new Wander(0.23, sr, r), top = Biquad.low(1500, 0.5, sr); let G = 0, H = 0;
  for (let i = 0; i < a.length; i++) { G = g.next(); H = h.next(); if ((i & 63) === 0) { b1.bandpass(low * (1 + 0.45 * G), 1.6, sr); b2.bandpass(low * 2.3 * (1 + 0.4 * H), 2.2, sr); } const x = bell(r); a[i] = top.next(b1.next(x) + b2.next(x) * 0.3 * (1 + H)) * (0.55 + 0.45 * G + 0.2 * H); }
  return toLevel(seamless(a, n), 0.08, sr, 1.5);
}
