// Glass, struck. A vessel is a set of modes: pairs of nearly equal frequencies (no blown rim is perfectly round, so the two halves of a pair
// beat slowly), each losing its energy at its own rate. A mallet is a push that lasts: the softer and heavier it is, the longer it stays, and
// the fewer high modes it wakes. A hand on the rim takes the high modes first.
import { Biquad, Mode, TAU, bell, between, clamp, fades, hz, rng } from './core.ts';

export type Vessel = 'bowl' | 'tube' | 'bottle' | 'drop' | 'prism' | 'flask' | 'plate';

interface Shape {
  /** Frequency against the first mode. */
  r: number[];
  /** How much each mode radiates. */
  w: number[];
  /** Seconds to fall by 60 dB, for the first mode at 440 Hz. */
  t60: number;
  /** How much faster the high modes die. */
  fall: number;
  /** Air shut inside: its note against the first mode, its level, its time. */
  air: [number, number, number];
}
const SHAPES: Record<Vessel, Shape> = {
  // Rim modes of a thin goblet, as measured on wine glasses: 1, 2.32, 4.25, 6.63, 9.38. The second one is ground a little lower, as makers do.
  bowl: { r: [1, 2.32, 4.25, 6.63, 9.38], w: [1, 0.55, 0.42, 0.27, 0.15], t60: 4.2, fall: 0.5, air: [0.5, 0.1, 0.12] },
  // A bar free at both ends.
  tube: { r: [1, 2.756, 5.404, 8.933], w: [1, 0.5, 0.36, 0.2], t60: 3.0, fall: 0.55, air: [0.62, 0.05, 0.08] },
  bottle: { r: [1, 1.52, 2.44, 3.1, 4.6, 6.2], w: [1, 0.35, 0.22, 0.12, 0.06, 0.02], t60: 0.55, fall: 0.7, air: [0.27, 0.55, 0.22] },
  // Goutte herself: a solid drop, almost harmonic, rounder than any vessel.
  drop: { r: [1, 2.004, 3.02, 4.19, 5.42], w: [1, 0.46, 0.32, 0.22, 0.12], t60: 2.1, fall: 0.6, air: [0.5, 0.16, 0.07] },
  prism: { r: [1, 1.47, 2.09, 2.56, 3.86, 5.1], w: [1, 0.42, 0.26, 0.16, 0.08, 0.03], t60: 1.5, fall: 0.6, air: [0.5, 0.0, 0.05] },
  flask: { r: [1, 2.12, 3.71, 5.5], w: [1, 0.42, 0.26, 0.12], t60: 1.6, fall: 0.6, air: [0.33, 0.4, 0.3] },
  plate: { r: [1, 1.73, 2.33, 3.91, 4.11, 6.3, 6.71], w: [1, 0.5, 0.4, 0.3, 0.24, 0.12, 0.1], t60: 0.35, fall: 0.35, air: [0.4, 0.05, 0.04] },
};

export interface Strike {
  sr: number;
  /** Note, in semitones (69 = A at 440). */
  midi: number;
  vessel?: Vessel;
  /** 0 to 1: how hard. */
  force?: number;
  /** 0 felt, 0.4 cork, 0.7 wood, 1 iron. */
  hard?: number;
  /** 0 free, 1 held in the hand. */
  damp?: number;
  /** Multiplies the ring time. */
  ring?: number;
  /** The most it may last, in seconds. */
  max?: number;
  seed: number;
}

/** One blow. The peak follows `force`; about 0.5 for force 1. */
export function strike(o: Strike): Float32Array {
  const { sr, midi, vessel = 'bowl', force = 0.6, hard = 0.35, damp = 0, ring = 1, seed } = o;
  const r = rng(seed), s = SHAPES[vessel], f0 = hz(midi);
  // Hertz contact: a harder blow is also a shorter one.
  const contact = 0.0019 * Math.pow(0.045, hard) * Math.pow(0.35 + force, -0.35) * Math.pow(440 / f0, 0.5);
  const base = s.t60 * ring * Math.pow(440 / f0, 0.55);
  const where = r() * TAU, n0 = Math.max(2, Math.round(contact * sr));
  const life = 1 / (1 / base + damp * 7);
  const len = Math.round(Math.min(o.max ?? 5, life * 0.95 + 0.12) * sr);
  const out = new Float32Array(len);

  // The push, with the grain of the mallet in it.
  const push = new Float32Array(n0 + Math.round(0.012 * sr));
  let area = 0;
  for (let i = 0; i < n0; i++) { const v = Math.sin(Math.PI * ((i + 0.5) / n0) ** 0.72); push[i] = v * v; area += v * v; }
  const grain = Biquad.low(900 + 3200 * hard, 0.6, sr);
  for (let i = 0; i < push.length; i++) push[i] = push[i]! / area + grain.next(bell(r)) * (0.012 + 0.02 * hard) * Math.exp(-i / (0.0022 * sr));

  const modes: Mode[] = [];
  for (let k = 0; k < s.r.length; k++) {
    const f = f0 * s.r[k]! * (k ? 1 + bell(r) * 0.004 : 1);
    if (f > sr * 0.42) break;
    // Where the mallet lands decides how much of each half of the pair it wakes.
    const m = k + 2, split = between(r, 0.25, 0.7) / f0 * (1 + k * 0.6), g = s.w[k]! * (k ? between(r, 0.6, 1.25) : 1) * (0.55 + 0.45 * force) ** (k * 0.8);
    const t = 1 / ((1 + s.fall * (s.r[k]! - 1)) / base + damp * (5 + 6 * s.r[k]!));
    const c = 0.35 + 0.65 * Math.cos(m * where) ** 2, d = 1.35 - c;
    modes.push(new Mode(f * (1 - split), t, g * c, sr), new Mode(f * (1 + split), t * between(r, 0.8, 1), g * d * 0.32, sr));
  }
  if (s.air[1] > 0) modes.push(new Mode(f0 * s.air[0] * between(r, 0.97, 1.03), s.air[2] * (440 / f0) ** 0.4, s.air[1] * 1.6, sr));
  for (const m of modes) {
    for (let i = 0; i < push.length && i < len; i++) out[i]! += m.next(push[i]!);
    for (let i = push.length; i < len; i++) out[i]! += m.next(0);
  }
  // The dull touch itself, before the glass has begun to sing.
  const touch = Biquad.band(clamp(f0 * 0.8, 180, 900), 0.8, sr);
  for (let i = 0; i < Math.min(len, Math.round(0.05 * sr)); i++) out[i]! += touch.next(i < push.length ? push[i]! : 0) * (0.5 + 0.5 * hard);

  const g = 0.36 * force ** 0.9;
  for (let i = 0; i < len; i++) out[i]! *= g;
  return fades(out, sr, 0.0002, Math.min(0.25, len / sr * 0.3));
}

export interface Rub {
  sr: number;
  midi: number;
  /** Seconds the finger stays. */
  dur: number;
  /** 0 to 1. */
  level?: number;
  /** Seconds the glass takes to begin to sing. */
  rise?: number;
  /** Seconds it rings on after the finger leaves. */
  leave?: number;
  /** Loudness over the held time, from u = 0 to 1; multiplies `level`. */
  shape?: (u: number) => number;
  /** Semitones added over the held time (for the voices). */
  bend?: (t: number) => number;
  /** 0 to 1. */
  vibrato?: number;
  /** Wetness of the finger you hear. */
  finger?: number;
  /** 0 pure, 1 with a grain. */
  colour?: number;
  seed: number;
}

/**
 * Glass, rubbed: a finger that sticks and slips on a turning rim. This is not a sum of sine waves with an envelope: the modes are pushed by a
 * friction force that depends on how fast the finger slides against the vibrating glass, so the note has to catch, grows by itself, settles
 * where friction and loss are equal, and never stands still because the finger does not.
 */
export function rub(o: Rub): Float32Array {
  const { sr, midi, dur, level = 0.6, rise = 0.18, leave = 1.1, vibrato = 0.4, finger = 0.4, colour = 0.4, seed } = o;
  const r = rng(seed), held = Math.round(dur * sr), len = held + Math.round(leave * sr), out = new Float32Array(len);
  const ratio = [1, 1, 2.32, 4.25, 6.63], weigh = [1, 0.55, 0.34, 0.2, 0.1], loss = [2.2, 2.5, 9, 18, 30];
  const f = hz(midi), K = ratio.length, split = between(r, 0.35, 0.8) / f;
  // A finger that presses hard on a low glass flattens it: the player tunes by ear and aims a little higher.
  const grow = Math.min((5 + 0.6 * rise) / rise, f * 0.22), f0 = f * 2 ** (470 * (grow / f) ** 2 / 1200);
  const q = new Float64Array(K), v = new Float64Array(K), c = new Float64Array(K), s = new Float64Array(K), e = new Float64Array(K);
  const kinds = ratio.map((x, k) => (k === 1 ? 1 + split : x * (k > 1 ? 1 + bell(r) * 0.004 : 1)));
  // The rim turns: the two halves of the first pair trade places slowly.
  let turn = r() * TAU; const speed = between(r, 0.12, 0.3) * TAU / sr;
  const CONTROL = 32, dt = 1 / sr;
  const catchUp = 1 - Math.exp(-1 / (rise * 0.55 * sr));
  // The touch: the finger lands, and wakes every mode a little before one of them wins.
  v[0] = level * (o.shape ? Math.max(0.15, o.shape(0)) : 1) * 0.1; v[2] = v[0] * 0.5; v[3] = v[0] * 0.3; v[4] = v[0] * 0.15;
  let vb = level * 0.12, push = 0, phase = r() * TAU, wa = 0, wb = r() * 2 - 1, wt = 0, da = 0, dbb = r() * 2 - 1, dtt = 0;
  const wet = Biquad.band(clamp(f0 * 2.3, 600, 2600), 0.7, sr);
  let phiA = 1, phiB = 0, vbIn = 0, pushIn = 0, low = 0, low2 = 0, prev = 0;
  const tone = colour * 420 * clamp((520 / f0) ** 0.6, 0.35, 1.9);
  const off = Math.exp(-3.2 / (leave * sr)), a = 6.0;
  let quiet = 1;
  for (let i = 0; i < len; i++) {
    if (i % CONTROL === 0) {
      const t = i / sr, u = Math.min(1, t / dur), on = i < held;
      // The hand: pressure that wanders, and a vibrato that comes late and is never even.
      wt += CONTROL * dt * 2.1; if (wt >= 1) { wt -= 1; wa = wb; wb = r() * 2 - 1; }
      dtt += CONTROL * dt * 0.9; if (dtt >= 1) { dtt -= 1; da = dbb; dbb = r() * 2 - 1; }
      const w1 = wa + (wb - wa) * wt * wt * (3 - 2 * wt), w2 = da + (dbb - da) * dtt * dtt * (3 - 2 * dtt);
      phase += TAU * (4.5 + 0.7 * w1) * CONTROL * dt;
      const late = vibrato * clamp((t - 0.35) / 0.9, 0, 1), vib = Math.sin(phase) * late;
      const shape = o.shape ? o.shape(u) : 1;
      vbIn = on ? level * shape * (1 + 0.13 * vib + 0.09 * w1 + 0.06 * w2) : vbIn;
      pushIn = on ? 1 + 0.16 * w1 : 0;
      const cents = (o.bend ? o.bend(Math.min(t, dur)) * 100 : 0) + 3.2 * vib + 2.2 * w2 - 9 * Math.exp(-t / (rise * 0.7));
      const fNow = f0 * 2 ** (cents / 1200);
      for (let k = 0; k < K; k++) {
        const fk = fNow * kinds[k]!; if (fk > sr * 0.4) { c[k] = 0; s[k] = 0; e[k] = 0; continue; }
        const w = TAU * fk * dt; c[k] = Math.cos(w); s[k] = Math.sin(w); e[k] = Math.exp(-loss[k]! * (on ? 1 : 1.2) * dt);
      }
      phiA = 0.9 + 0.1 * Math.cos(turn); phiB = 0.35 * Math.sin(turn);
    }
    turn += speed;
    vb += (vbIn - vb) * catchUp; push += (pushIn - push) * (i < held ? 0.0016 : 0.004);
    // Sliding speed between finger and glass, counted in bow speeds, so loud and soft notes behave alike.
    const slip = (vb - (phiA * v[0]! + phiB * v[1]! + 0.42 * v[2]! + 0.3 * v[3]! + 0.2 * v[4]!)) / (vb + 1e-4);
    const mu = 5.7 * slip * Math.exp(-a * slip * slip);
    const grain = r() - 0.5;
    const F = push * grow * vb * (mu * (1 + 0.55 * finger * grain) + 0.05 * finger * grain) * 9 * dt;
    let y = 0;
    for (let k = 0; k < K; k++) {
      const phi = k === 0 ? phiA : k === 1 ? phiB : k === 2 ? 0.42 : k === 3 ? 0.3 : 0.2;
      const vk = v[k]! + phi * F, qk = q[k]!;
      const nv = (vk * c[k]! - qk * s[k]!) * e[k]!, nq = (vk * s[k]! + qk * c[k]!) * e[k]!;
      v[k] = nv; q[k] = nq; y += nv * weigh[k]!;
    }
    // The finger itself is heard a little: the force, softened by the skin, gives the harmonics; its water gives the breath around the note.
    low += 0.3 * (F - low); low2 += 0.3 * (low - low2);
    const skin = low2 - prev; prev = low2;
    if (i >= held) quiet *= off;
    out[i] = (y * 0.55 + skin * tone + wet.next(grain) * finger * 0.03 * vb * push) * quiet;
  }
  return fades(out, sr, 0.004, Math.min(0.3, leave * 0.5));
}
