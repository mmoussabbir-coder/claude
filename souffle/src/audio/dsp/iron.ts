// Iron, and the wooden and iron things of a hot shop. Struck bodies again, but with many crowded modes that die fast: work, not music.
import { Biquad, Mode, Wander, add, bell, between, fades, rng, seamless, toLevel, toPeak } from './core.ts';

export type Tool = 'tongs' | 'rail' | 'plate' | 'pipe' | 'marver' | 'jacks' | 'link' | 'clamp' | 'bench' | 'block' | 'barrel' | 'paddle';
interface Body { /** First mode, Hz. */ f: number; r: number[]; w: number[]; t: number; /** Seconds of contact. */ c: number; thud: number; low: number; high: number }
const BODIES: Record<Tool, Body> = {
  tongs: { f: 612, r: [1, 1.63, 2.76, 3.9, 5.4], w: [1, 0.6, 0.5, 0.2, 0.1], t: 0.16, c: 0.0009, thud: 0.3, low: 150, high: 4200 },
  rail: { f: 176, r: [1, 2.756, 5.404, 8.933, 13.34, 3.9], w: [0.8, 1, 0.5, 0.22, 0.08, 0.25], t: 1.5, c: 0.0011, thud: 0.4, low: 90, high: 3600 },
  plate: { f: 231, r: [1, 1.52, 2.09, 2.83, 3.41, 4.6, 5.9], w: [1, 0.8, 0.7, 0.5, 0.4, 0.2, 0.12], t: 0.5, c: 0.0013, thud: 0.7, low: 70, high: 3000 },
  pipe: { f: 742, r: [1, 2.71, 4.9, 1.06], w: [1, 0.4, 0.16, 0.45], t: 0.42, c: 0.0007, thud: 0.16, low: 200, high: 4600 },
  marver: { f: 118, r: [1, 1.71, 2.4, 3.3, 4.7], w: [1, 0.7, 0.4, 0.22, 0.1], t: 0.34, c: 0.0024, thud: 1.1, low: 55, high: 1700 },
  jacks: { f: 1240, r: [1, 1.38, 2.2, 3.05], w: [1, 0.7, 0.32, 0.12], t: 0.09, c: 0.0005, thud: 0.1, low: 260, high: 5200 },
  link: { f: 1480, r: [1, 1.31, 1.92, 2.7], w: [1, 0.7, 0.4, 0.16], t: 0.075, c: 0.0004, thud: 0.05, low: 400, high: 5000 },
  clamp: { f: 86, r: [1, 1.58, 2.3, 3.62, 5.1, 7.4, 9.1], w: [1.2, 0.9, 0.7, 0.45, 0.32, 0.16, 0.08], t: 0.62, c: 0.0021, thud: 1.5, low: 46, high: 2300 },
  bench: { f: 196, r: [1, 2.1, 3.3, 4.7], w: [1, 0.5, 0.26, 0.1], t: 0.12, c: 0.002, thud: 0.7, low: 80, high: 2200 },
  block: { f: 308, r: [1, 2.44, 4.1], w: [1, 0.28, 0.1], t: 0.1, c: 0.0019, thud: 0.4, low: 110, high: 2500 },
  barrel: { f: 64, r: [1, 1.59, 2.3, 3.1], w: [1, 0.36, 0.16, 0.06], t: 0.62, c: 0.005, thud: 0.6, low: 40, high: 700 },
  paddle: { f: 520, r: [1, 1.84, 2.9], w: [1, 0.4, 0.15], t: 0.06, c: 0.0011, thud: 0.3, low: 130, high: 3400 },
};
export interface Hit { sr: number; tool: Tool; force?: number; /** Semitones off the tool's own note. */ tune?: number; damp?: number; seed: number }
export function hit(o: Hit): Float32Array {
  const { sr, tool, force = 0.6, tune = 0, damp = 0, seed } = o, b = BODIES[tool], r = rng(seed), f0 = b.f * 2 ** (tune / 12) * between(r, 0.994, 1.006);
  const life = b.t * (1 - 0.75 * damp), n = Math.round((life * 1.25 + 0.12) * sr), a = new Float32Array(n), modes: Mode[] = [];
  for (let k = 0; k < b.r.length; k++) {
    const g = b.w[k]! * between(r, 0.55, 1.2) * (0.5 + 0.5 * force) ** (k * 0.7), f = f0 * b.r[k]! * (1 + bell(r) * 0.007), t = life / (1 + 0.22 * k);
    modes.push(new Mode(f, t, g, sr)); if (k < 3) modes.push(new Mode(f * between(r, 1.004, 1.013), t * 0.8, g * 0.4, sr));
  }
  modes.push(new Mode(b.low, 0.07 + 0.05 * force, b.thud, sr));
  const c = Math.max(2, Math.round(b.c * (0.4 + force) ** -0.35 * sr)), rough = Biquad.low(b.high, 0.6, sr), out = Biquad.low(b.high * (0.9 + 0.8 * force), 0.55, sr);
  // Two irons never meet only once.
  const again = tool === 'tongs' || tool === 'link' || tool === 'clamp' ? Math.round(between(r, 0.009, 0.021) * sr) : 0;
  for (let i = 0; i < n; i++) {
    let x = 0;
    if (i < c) x = Math.sin(Math.PI * (i + 0.5) / c) ** 2 * 2 / c;
    if (again && i >= again && i < again + c) x += Math.sin(Math.PI * (i - again + 0.5) / c) ** 2 * 0.7 / c;
    x += rough.next(bell(r)) * 0.02 * Math.exp(-i / (0.0028 * sr));
    let y = 0; for (let k = 0; k < modes.length; k++) y += modes[k]!.next(x);
    a[i] = out.next(y);
  }
  return fades(toPeak(a, 0.62 * force ** 0.85), sr, 0.0002, Math.min(0.08, n / sr * 0.3));
}

/** Links falling on links. */
export function chain(sr: number, seconds: number, force: number, seed: number): Float32Array {
  const r = rng(seed), a = new Float32Array(Math.round((seconds + 0.25) * sr)); let t = 0;
  while (t < seconds) { const u = t / seconds; add(a, hit({ sr, tool: 'link', force: force * between(r, 0.15, 0.7) * (1 - 0.6 * u), tune: between(r, -9, 2), seed: seed + Math.round(t * 1e4) }), Math.round(t * sr)); t += between(r, 0.012, 0.06) * (1 + 1.6 * u); }
  return toLevel(a, 0.07 * force, sr, 0.1);
}

/** A carriage on a rail: rolling grain that makes the rail speak, and its joints. A loop. */
export function rolling(sr: number, seconds: number, seed: number): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), tail = Math.round(0.7 * sr), a = new Float32Array(n + tail);
  const modes = [[74, 0.2, 0.5], [131, 0.22, 0.5], [212, 0.2, 0.34], [388, 0.14, 0.16], [640, 0.08, 0.08]].map(([f, t, g]) => new Mode(f!, t!, g! * 0.08, sr));
  const grain = Biquad.low(420, 0.6, sr), out = Biquad.low(950, 0.6, sr), press = new Wander(3, sr, r), high = Biquad.high(45, 0.7, sr);
  for (let i = 0; i < a.length; i++) { const x = grain.next(bell(r)) * (1 + 0.45 * press.next()); let y = x * 0.18; for (const m of modes) y += m.next(x); a[i] = high.next(out.next(y)); }
  const s = toLevel(seamless(a, n), 0.07, sr, 1), step = seconds / Math.round(seconds / 0.74);
  for (let t = 0.1; t < seconds - 0.4; t += step) { add(s, hit({ sr, tool: 'bench', force: 0.22, tune: -7, damp: 0.4, seed: seed + Math.round(t * 99) }), Math.round(t * sr), 0.5); add(s, hit({ sr, tool: 'bench', force: 0.14, tune: -5, damp: 0.5, seed: seed + Math.round(t * 77) }), Math.round((t + 0.11) * sr), 0.5); }
  return s;
}

/** An arm that turns on a dry pin: sticks, lets go, sticks. */
export function creak(sr: number, seconds: number, from: number, to: number, seed: number, wood = false): Float32Array {
  const r = rng(seed), n = Math.round(seconds * sr), a = new Float32Array(n + Math.round(0.2 * sr)), hand = new Wander(5, sr, r);
  const modes = (wood ? [[310, 0.03, 0.8], [560, 0.025, 0.6], [930, 0.02, 0.3]] : [[205, 0.07, 0.7], [418, 0.08, 0.8], [688, 0.07, 0.5], [1130, 0.05, 0.3], [1720, 0.03, 0.12]]).map(([f, t, g]) => new Mode(f! * between(r, 0.96, 1.04), t!, g!, sr));
  let p = 0, x = 0; const out = Biquad.low(2200, 0.6, sr);
  for (let i = 0; i < a.length; i++) {
    const u = i / n, h = hand.next(); let y = 0;
    p += i < n ? (from + (to - from) * u) * (1 + 0.6 * h) / sr : 0;
    if (p >= 1) { p -= 1; x = between(r, 0.4, 1) * Math.sin(Math.PI * Math.min(1, u)) ** 0.6; }
    for (const m of modes) y += m.next(x + bell(r) * 0.01 * x); x *= 0.72; a[i] = out.next(y);
  }
  return fades(toLevel(a, 0.08, sr, 0.15), sr, 0.02, 0.1);
}
