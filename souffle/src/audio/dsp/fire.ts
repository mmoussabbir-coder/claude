// The furnace: a big slow animal. Its roar is turbulent air in a brick throat, its crackle is wood and glass letting go, its heart is the
// door that shakes when the flame pulls.
import { Biquad, Mode, Soft, TAU, Wander, bell, between, ease, fades, rng, seamless, tame, toLevel } from './core.ts';

/** Breathing roar, as a loop. `power` 0 (dying) to 1 (full). */
export function roar(sr: number, seconds: number, power: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), tail = Math.round(1.6 * sr), a = new Float32Array(n + tail);
  const deep = Biquad.low(85 + 40 * power, 0.7, sr), deep2 = Biquad.high(32, 0.7, sr), throat = Biquad.band(150 + 60 * power, 1.1, sr), brick = Biquad.band(340, 1.3, sr), air = Biquad.band(620, 0.7, sr);
  const top = Biquad.low(900 + 500 * power, 0.5, sr), brown = new Soft(260, sr);
  const flick = new Wander(7, sr, r), slow = new Wander(0.9, sr, r), pull = new Wander(2.6, sr, r);
  let phase = r(), cycle = between(r, 5.2, 6.6);
  for (let i = 0; i < a.length; i++) {
    phase += 1 / (cycle * sr); if (phase >= 1) { phase -= 1; cycle = between(r, 4.8, 7); }
    // In for two fifths, out for three: the way a chest works.
    const breath = phase < 0.4 ? ease(phase / 0.4) : 1 - ease((phase - 0.4) / 0.6);
    const w = brown.next(bell(r)), f = flick.next(), s = slow.next(), p = pull.next();
    const y = deep2.next(deep.next(w)) * (1.15 + 0.4 * s) + throat.next(w) * (1.2 + 0.7 * p) * (0.5 + 0.7 * breath) + brick.next(w) * (0.8 + 0.5 * f) * (0.35 + 0.8 * breath) + air.next(w) * 0.34 * (breath * 0.8 + 0.2 * f);
    a[i] = top.next(y) * (0.62 + 0.38 * breath);
  }
  return toLevel(seamless(a, n), 0.1, sr, 1);
}

/** Sparks and wood, scattered the way they really are: long waits, small bursts, a rare big one. */
export function crackle(sr: number, seconds: number, rate: number, seed: number, dark = 0.5): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), tail = Math.round(0.6 * sr), a = new Float32Array(n + tail);
  const soft = Biquad.low(5200 - 2600 * dark, 0.6, sr), soft2 = Biquad.low(6500 - 3000 * dark, 0.6, sr);
  let t = 0;
  while (t < seconds) {
    t += -Math.log(1 - r()) / rate * (r() < 0.35 ? 0.12 : 1.3);
    const big = Math.min(1, 0.045 / Math.max(0.03, r()) ** 1.15), f = between(r, 420, 2600) * (1.1 - 0.5 * big), at = Math.round(t * sr);
    const m1 = new Mode(f, between(r, 0.006, 0.022) + 0.02 * big, big * 0.5, sr), m2 = new Mode(f * between(r, 1.4, 1.9), 0.007, big * 0.28, sr), m3 = new Mode(190, 0.03, big * big * 0.12, sr);
    const dur = Math.round(sr * 0.07), puff = Math.max(1, Math.round(sr * between(r, 0.0002, 0.0011)));
    for (let i = 0; i < dur && at + i < a.length; i++) { const x = i < puff ? (0.6 + 0.8 * r()) * Math.sin(Math.PI * i / puff + 0.2) : 0; a[at + i]! += m1.next(x) + m2.next(x) + m3.next(x); }
  }
  for (let i = 0; i < a.length; i++) a[i] = soft2.next(soft.next(a[i]!));
  return tame(toLevel(seamless(a, n), 0.03, sr, 2), 0.3);
}

/** The heart: two soft blows. */
export function heart(sr: number, force: number, seed: number): Float32Array {
  const r = rng(seed), a = new Float32Array(Math.round(0.95 * sr)), gap = between(r, 0.235, 0.255);
  for (const [t0, g, f] of [[0, 1, 47], [gap, 0.62, 56]] as const) {
    const at = Math.round(t0 * sr); let ph = 0;
    const skin = new Mode(f * 2.02, 0.16, 0.012, sr), wood = new Mode(f * 3.3, 0.07, 0.006, sr), dust = Biquad.low(260, 0.6, sr);
    for (let i = 0; i + at < a.length; i++) {
      const t = i / sr, up = 1 - Math.exp(-t / 0.007);
      ph += TAU * f * (1 + 0.55 * Math.exp(-t / 0.028)) / sr;
      const x = i < 0.006 * sr ? Math.sin(Math.PI * i / (0.006 * sr)) : 0;
      a[at + i]! += g * (Math.sin(ph) * up * Math.exp(-t / 0.105) + (skin.next(x) + wood.next(x)) * 0.8 + dust.next(bell(r)) * 0.25 * Math.exp(-t / 0.03) * up);
    }
  }
  const low = Biquad.low(170 + 260 * force, 0.6, sr);
  for (let i = 0; i < a.length; i++) a[i] = low.next(a[i]!) * 0.62 * (0.4 + 0.6 * force);
  return fades(a, sr, 0.001, 0.2);
}

/** A flame that takes. */
export function whoomp(sr: number, force: number, seed: number, seconds = 1.5): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n), brown = new Soft(700, sr), lp = new Biquad(), body = Biquad.band(130, 1, sr), flick = new Wander(11, sr, r), high = Biquad.high(45, 0.7, sr);
  for (let i = 0; i < n; i++) {
    const t = i / sr, up = ease(t / 0.09), env = up * Math.exp(-Math.max(0, t - 0.09) / (0.28 + 0.2 * force));
    if ((i & 31) === 0) lp.lowpass(180 + (700 + 700 * force) * env, 0.8, sr);
    const w = brown.next(bell(r));
    a[i] = high.next(lp.next(w) * env * (1 + 0.5 * flick.next()) * 1.4 + body.next(w) * env * 1.6);
  }
  const c = crackle(sr, seconds, 16, seed + 5, 0.6);
  for (let i = 0; i < n; i++) a[i]! += c[i]! * 0.25 * Math.exp(-i / sr / 0.6) * ease(i / sr / 0.1);
  return fades(toLevel(a, 0.16 * (0.4 + 0.6 * force), sr, 0.15), sr, 0.002, 0.3);
}
