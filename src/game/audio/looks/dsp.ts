// The instruments and noises of the drawn looks, computed sample by sample (no AudioContext here: these are
// plain functions, tested without a browser). Each returns one mono sound; sounds.ts keeps them in memory and the
// players start them like a sampler would. Nothing is recorded: strings, bars, reeds, paper and wood are modelled.

export type Rand = () => number;
const TAU = Math.PI * 2;
const DB60 = Math.log(1000);

/** Same accidents every time for the same seed. */
export function seeded(seed: number): Rand {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ── Tools ─────────────────────────────────────────────────────────────────────────────────────────

type FilterKind = 'low' | 'high' | 'band' | 'peak';

/** Filters `x` in place (biquad). `band` has unit gain at its centre. `f1`: the frequency glides there. */
export function filter(x: Float32Array, sr: number, kind: FilterKind, f0: number, q = 0.707, f1 = f0, db = 0): Float32Array {
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  const glide = f1 !== f0;
  const n = x.length;
  for (let i = 0; i < n; i++) {
    if (i === 0 || (glide && (i & 31) === 0)) {
      const f = Math.min(sr * 0.47, glide ? f0 * Math.pow(f1 / f0, i / n) : f0);
      const w = (TAU * f) / sr;
      const c = Math.cos(w);
      const al = Math.sin(w) / (2 * q);
      if (kind === 'peak') {
        const A = Math.pow(10, db / 40);
        const a0 = 1 + al / A;
        b0 = (1 + al * A) / a0; b1 = (-2 * c) / a0; b2 = (1 - al * A) / a0; a1 = b1; a2 = (1 - al / A) / a0;
      } else {
        const a0 = 1 + al;
        if (kind === 'low') { b0 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; b2 = b0; }
        else if (kind === 'high') { b0 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; b2 = b0; }
        else { b0 = al / a0; b1 = 0; b2 = -b0; }
        a1 = (-2 * c) / a0; a2 = (1 - al) / a0;
      }
    }
    const v = x[i];
    const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1; x1 = v; y2 = y1; y1 = y;
    x[i] = y;
  }
  return x;
}

/** Peak at `peak`, no DC, and a short fade at the very end so that no sound is cut. */
export function finish(x: Float32Array, sr: number, peak = 0.9): Float32Array {
  filter(x, sr, 'high', 24, 0.707);
  let m = 0;
  for (let i = 0; i < x.length; i++) m = Math.max(m, Math.abs(x[i]));
  const k = m > 1e-9 ? peak / m : 0;
  const fade = Math.min(x.length >> 2, Math.floor(sr * 0.012));
  for (let i = 0; i < x.length; i++) x[i] *= k * Math.min(1, (x.length - 1 - i) / fade);
  return x;
}

const make = (sr: number, sec: number) => new Float32Array(Math.max(64, Math.floor(sr * sec)));

function add(out: Float32Array, x: Float32Array, gain = 1, at = 0): Float32Array {
  for (let i = 0; i < x.length && at + i < out.length; i++) out[at + i] += x[i] * gain;
  return out;
}

/** White noise under an envelope: attack, then decay to −60 dB at the end of `sec`. */
function noise(sr: number, sec: number, rnd: Rand, attack = 0.001, curve = 1): Float32Array {
  const x = make(sr, sec);
  const a = Math.max(1, attack * sr);
  for (let i = 0; i < x.length; i++) {
    const u = i / x.length;
    x[i] = (rnd() * 2 - 1) * Math.min(1, i / a) * Math.exp(-DB60 * Math.pow(u, curve));
  }
  return x;
}

/** One ringing mode: a sine that dies (t60). Recursive, so cheap. */
function mode(out: Float32Array, sr: number, f: number, amp: number, t60: number, at = 0, phase = 0): void {
  if (f > sr * 0.45 || amp === 0) return;
  const w = (TAU * f) / sr;
  const r = Math.exp(-DB60 / (t60 * sr));
  const c = 2 * r * Math.cos(w);
  const rr = r * r;
  let y1 = amp * Math.sin(phase - w) / r;
  let y2 = amp * Math.sin(phase - 2 * w) / rr;
  const end = Math.min(out.length, at + Math.floor(t60 * 1.2 * sr));
  for (let i = at; i < end; i++) {
    const y = c * y1 - rr * y2;
    y2 = y1; y1 = y;
    out[i] += y;
  }
}

/** Struck things: [ratio to f, level, t60]. */
type Modes = ReadonlyArray<readonly [number, number, number]>;
function struck(sr: number, sec: number, f: number, modes: Modes, rnd: Rand, click = 0, clickHz = 3000, clickMs = 4): Float32Array {
  const x = make(sr, sec);
  for (const [r, a, t] of modes) mode(x, sr, f * r, a, t, 0, 0);
  if (click) add(x, filter(noise(sr, clickMs / 1000, rnd, 0.0003), sr, 'band', clickHz, 0.8), click);
  return x;
}

/** Slow wandering between −1 and 1, about `hz` changes a second. */
function wander(rnd: Rand, sr: number, hz: number): () => number {
  let from = 0, to = rnd() * 2 - 1, u = 0;
  const step = hz / sr;
  return () => {
    u += step;
    if (u >= 1) { u -= 1; from = to; to = rnd() * 2 - 1; }
    const s = u * u * (3 - 2 * u);
    return from + (to - from) * s;
  };
}

// ── Strings ───────────────────────────────────────────────────────────────────────────────────────

interface PluckSpec {
  /** Seconds to −60 dB. */
  t60: number;
  /** Colour of the finger or plectrum, Hz. */
  tone: number;
  /** Loop damping 0…1: how fast the highs die. */
  damp: number;
  /** Where on the string (0…0.5). */
  pos: number;
  /** Resonances of the body: [Hz, Q, level]. */
  body: ReadonlyArray<readonly [number, number, number]>;
  dry: number;
  /** Knock of the finger on the wood. */
  thump?: number;
}

/** Plucked string: Karplus-Strong with a tuned loop, a plucking point and a wooden body. */
export function pluck(sr: number, f: number, sec: number, rnd: Rand, s: PluckSpec): Float32Array {
  const x = make(sr, sec);
  const period = sr / f;
  const whole = Math.max(2, Math.floor(period - s.damp - 0.35));
  const frac = period - s.damp - whole;
  const ap = (1 - frac) / (1 + frac);
  const g = Math.pow(10, -3 / (f * s.t60));
  // The finger: soft noise plus a round push, combed by where it plucks.
  const ex = new Float32Array(whole);
  for (let i = 0; i < whole; i++) ex[i] = (rnd() * 2 - 1) * 0.55 + Math.sin((Math.PI * i) / whole) * 0.8;
  filter(ex, sr, 'low', s.tone, 0.6);
  filter(ex, sr, 'low', s.tone * 1.6, 0.6);
  const comb = Math.max(1, Math.floor(whole * s.pos));
  const line = new Float32Array(whole);
  let mean = 0;
  for (let i = 0; i < whole; i++) { line[i] = ex[i] - ex[(i + whole - comb) % whole]; mean += line[i]; }
  mean /= whole;
  for (let i = 0; i < whole; i++) line[i] -= mean;
  let p = 0, last = 0, ax = 0, ay = 0;
  for (let i = 0; i < x.length; i++) {
    const v = line[p];
    const lp = g * ((1 - s.damp) * v + s.damp * last);
    last = v;
    const y = ap * (lp - ay) + ax;
    ax = lp; ay = y;
    line[p] = y;
    p = p + 1 === whole ? 0 : p + 1;
    x[i] = v;
  }
  const out = make(sr, sec);
  add(out, x, s.dry);
  for (const [hz, q, lvl] of s.body) add(out, filter(x.slice(), sr, 'band', hz, q), lvl);
  if (s.thump) {
    mode(out, sr, s.body[0]?.[0] ?? 120, s.thump, 0.09);
    add(out, filter(noise(sr, 0.025, rnd), sr, 'low', 700), s.thump * 0.6);
  }
  return finish(out, sr);
}

const CELLO_BODY = [[108, 5, 0.9], [205, 6, 0.8], [290, 5, 0.7], [470, 4, 0.5], [760, 3, 0.35]] as const;
const BASS_BODY = [[62, 4, 0.8], [98, 5, 0.9], [160, 4, 0.7], [240, 4, 0.5], [420, 3, 0.35]] as const;

export const pizz = (sr: number, f: number, rnd: Rand) =>
  pluck(sr, f, Math.min(1.1, 0.5 + 60 / f), rnd, { t60: Math.min(0.95, 0.32 + 70 / f), tone: 1500 + f * 1.4, damp: 0.42, pos: 0.18, body: CELLO_BODY, dry: 0.45, thump: 0.16 });

export const contrabass = (sr: number, f: number, rnd: Rand) =>
  pluck(sr, f, 1.7, rnd, { t60: 1.9, tone: 900, damp: 0.36, pos: 0.13, body: BASS_BODY, dry: 0.6, thump: 0.3 });

/** The bass slapped against its neck: brighter, shorter. */
export const slapBass = (sr: number, f: number, rnd: Rand) => {
  const x = pluck(sr, f, 0.9, rnd, { t60: 0.8, tone: 2100, damp: 0.3, pos: 0.08, body: BASS_BODY, dry: 0.7, thump: 0.5 });
  add(x, filter(noise(sr, 0.012, rnd), sr, 'band', 1900, 1), 0.5);
  return finish(x, sr);
};

/** Clavinet: a string hammered on an anvil and heard by two pickups. */
export const clav = (sr: number, f: number, rnd: Rand) => {
  const x = pluck(sr, f, 0.55, rnd, { t60: 1.1, tone: 5200, damp: 0.22, pos: 0.09, body: [], dry: 1 });
  const tap = Math.max(1, Math.floor((sr / f) * 0.31));
  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    // The yarn of the damper stops it.
    const u = i / x.length;
    y[i] = (x[i] - 0.75 * (i >= tap ? x[i - tap] : 0)) * (u > 0.55 ? Math.pow((1 - u) / 0.45, 2) : 1);
  }
  filter(y, sr, 'peak', 950, 1.1, 950, 6);
  filter(y, sr, 'low', 3300, 0.6);
  filter(y, sr, 'high', 160, 0.7);
  for (let i = 0; i < y.length; i++) y[i] = Math.tanh(y[i] * 1.6);
  return finish(y, sr);
};

/** Taut rope or cable plucked: used by the effects (grapple, strings of the puppet). */
export const twang = (sr: number, f: number, sec: number, rnd: Rand, tone = 2600) =>
  pluck(sr, f, sec, rnd, { t60: sec * 1.1, tone, damp: 0.3, pos: 0.07, body: [[190, 4, 0.6], [520, 4, 0.5]], dry: 0.7, thump: 0.12 });

// ── Struck bars ───────────────────────────────────────────────────────────────────────────────────

/** A tine of a music box: almost a pure tone, a tiny click, the wooden case under it. */
export const musicBox = (sr: number, f: number, rnd: Rand) => {
  const t = Math.min(2.4, 0.7 + 620 / f);
  const x = struck(sr, Math.min(2.4, t * 1.1), f, [[1, 0.8, t], [1.0017, 0.28, t * 0.8], [2.003, 0.13, t * 0.45], [6.27, 0.13, 0.16], [17.5, 0.03, 0.04]], rnd, 0.22, 3600, 5);
  mode(x, sr, 236, 0.1, 0.07);
  mode(x, sr, 410, 0.06, 0.05);
  return finish(x, sr);
};

/** Toy piano: little steel rods hit by plastic hammers in a thin box. */
export const toyPiano = (sr: number, f: number, rnd: Rand) => {
  const k = Math.min(1.3, 0.35 + 260 / f);
  const x = struck(sr, 1.15, f, [[1, 0.75, 0.95 * k], [1.004, 0.2, 0.7 * k], [2.02, 0.12, 0.4 * k], [2.92, 0.26, 0.3 * k], [5.43, 0.13, 0.14], [8.9, 0.06, 0.07]], rnd, 0.4, 2300, 7);
  mode(x, sr, 320, 0.22, 0.05);
  mode(x, sr, 610, 0.12, 0.04);
  return finish(x, sr);
};

/** A small bell (tin star, stage bell). */
export const bell = (sr: number, f: number, rnd: Rand, t60 = 1.3) =>
  finish(struck(sr, t60 * 1.05, f, [[0.5, 0.14, t60], [1, 0.7, t60], [1.183, 0.26, t60 * 0.7], [1.506, 0.2, t60 * 0.6], [2.0, 0.34, t60 * 0.5], [2.51, 0.14, t60 * 0.3], [3.01, 0.1, t60 * 0.2]], rnd, 0.14, 3300, 4), sr);

/** Wood: a block, a peg, a stage floor, depending on pitch and ring. */
export const wood = (sr: number, f: number, rnd: Rand, t60 = 0.075, click = 0.4) =>
  finish(struck(sr, Math.max(0.09, t60 * 1.5), f, [[1, 0.9, t60], [1.47, 0.34, t60 * 0.7], [2.31, 0.3, t60 * 0.55], [3.9, 0.16, t60 * 0.3], [5.7, 0.08, t60 * 0.2]], rnd, click, Math.min(3000, f * 2.6), 6), sr);

/** Thin sheet metal: tin plate, bucket, tool. */
export const tin = (sr: number, f: number, rnd: Rand, t60 = 0.35) => {
  const m: Array<[number, number, number]> = [];
  for (let i = 0; i < 11; i++) m.push([1 + i * 0.52 + rnd() * 0.22, (0.5 / (1 + i * 0.35)) * (0.6 + rnd() * 0.6), t60 * (1.1 - i * 0.075)]);
  return finish(struck(sr, t60 * 1.15, f, m, rnd, 0.5, 2600, 9), sr);
};

/** Felt piano: stiff strings, a soft hammer, the wood of the instrument and the breath of the felt. */
export const feltPiano = (sr: number, f: number, rnd: Rand, hard = 0.35) => {
  const sec = Math.min(5.2, 1.6 + 520 / f);
  const x = make(sr, sec);
  const stiff = 0.00035 * Math.pow(f / 262, 1.4);
  const edge = 620 + 1500 * hard + f * 0.9;
  const t1 = Math.min(7.5, 2.2 + 900 / f);
  for (let k = 1; k <= 14; k++) {
    const fk = f * k * Math.sqrt(1 + stiff * k * k);
    if (fk > 7000) break;
    // Hammer: spectrum falls past its edge, with the hole of the striking point (1/8 of the string).
    const amp = (Math.exp(-fk / edge) * (0.25 + Math.abs(Math.sin((Math.PI * k) / 8.2)))) / Math.pow(k, 0.35);
    if (amp < 0.002) continue;
    const t = t1 / (1 + 0.42 * (k - 1)) / (1 + fk / 5200);
    // Two strings not quite together: a fast fall, then a long quiet one.
    mode(x, sr, fk, amp * 0.62, t * 0.42, 0, 0.2);
    mode(x, sr, fk * (1 + 0.00042 + rnd() * 0.0004), amp * 0.4, t, 0, 0.9);
  }
  const attack = Math.floor(sr * (0.011 - 0.006 * hard));
  for (let i = 0; i < attack; i++) x[i] *= 0.5 - 0.5 * Math.cos((Math.PI * i) / attack);
  const felt = filter(noise(sr, 0.06, rnd, 0.004), sr, 'low', 420, 0.7);
  add(x, felt, 0.34);
  mode(x, sr, 92, 0.05, 0.12);
  mode(x, sr, 176, 0.035, 0.09);
  return finish(x, sr);
};

// ── Held sounds ───────────────────────────────────────────────────────────────────────────────────

/** Band-limited sawtooth step (PolyBLEP). */
function blep(t: number, dt: number): number {
  if (t < dt) { const u = t / dt; return u + u - u * u - 1; }
  if (t > 1 - dt) { const u = (t - 1) / dt; return u * u + u + u + 1; }
  return 0;
}

/** Bowed string (cello, viola): the stick-slip sawtooth through a wooden body, a bow that is never steady. */
export const bowed = (sr: number, f: number, sec: number, rnd: Rand) => {
  const x = make(sr, sec);
  const drift = wander(rnd, sr, 5);
  const press = wander(rnd, sr, 9);
  const speed = 5.1 + rnd() * 0.5;
  let ph = rnd(), vib = 0;
  const air = make(sr, sec);
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    // Vibrato comes once the note is settled, and it breathes.
    const depth = 0.0042 * Math.min(1, Math.max(0, (t - 0.45) / 0.9));
    vib += (TAU * (speed + 0.35 * press())) / sr;
    const scoop = -0.012 * Math.exp(-t * 26);
    const fr = f * (1 + depth * Math.sin(vib) + 0.0013 * drift() + scoop);
    const dt = fr / sr;
    ph += dt;
    if (ph >= 1) ph -= 1;
    const s = 2 * ph - 1 - blep(ph, dt);
    const p = 1 + 0.09 * press();
    x[i] = s * p;
    // The hair of the bow: noise let through as the string slips.
    air[i] = (rnd() * 2 - 1) * (0.35 + 0.65 * (1 - ph)) * (0.8 + 1.8 * Math.exp(-t * 14));
  }
  filter(air, sr, 'band', 1900, 0.5);
  add(x, air, 0.1);
  filter(x, sr, 'low', Math.min(2600, 700 + f * 3.2), 0.6);
  const out = make(sr, sec);
  add(out, x, 0.42);
  for (const [hz, q, l] of [[112, 5, 0.6], [212, 6, 0.8], [385, 5, 0.65], [690, 4, 0.5], [1150, 3, 0.3], [2150, 2.4, 0.16]] as const) add(out, filter(x.slice(), sr, 'band', hz, q), l);
  return finish(out, sr);
};

/** Reed organ out of breath: two brass reeds a hair apart, bellows that pump, a leak of air. */
export const reedOrgan = (sr: number, f: number, sec: number, rnd: Rand) => {
  const x = make(sr, sec);
  const pump = wander(rnd, sr, 1.7);
  const drift = wander(rnd, sr, 3);
  const beat = 0.7 + rnd() * 0.5;
  const n = Math.min(16, Math.floor(5200 / f));
  // One period of the reed, read at two speeds.
  const size = 2048;
  const table = new Float32Array(size + 1);
  for (let k = 1; k <= n; k++) {
    const a = (k % 2 ? 1 : 0.62) / Math.pow(k, 0.92) * Math.exp(-(k * f) / 2900);
    for (let i = 0; i <= size; i++) table[i] += a * Math.sin((TAU * k * i) / size + k * k * 0.31);
  }
  let p1 = rnd(), p2 = rnd();
  const read = (p: number) => { const u = p * size; const i = u | 0; return table[i] + (table[i + 1] - table[i]) * (u - i); };
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    const wind = 1 + 0.1 * pump() + 0.045 * Math.sin(TAU * 0.62 * t);
    const fr = f * (1 + 0.0012 * drift() - 0.01 * Math.exp(-t * 11));
    p1 += fr / sr; if (p1 >= 1) p1 -= 1;
    p2 += (fr + beat) / sr; if (p2 >= 1) p2 -= 1;
    x[i] = (read(p1) + 0.8 * read(p2)) * wind;
  }
  const leak = make(sr, sec);
  for (let i = 0; i < leak.length; i++) leak[i] = rnd() * 2 - 1;
  filter(leak, sr, 'band', 1300, 0.6);
  add(x, leak, 0.16);
  const att = Math.floor(sr * 0.07);
  for (let i = 0; i < att; i++) x[i] *= i / att;
  filter(x, sr, 'peak', 620, 1, 620, 4);
  filter(x, sr, 'low', 2600, 0.6);
  return finish(x, sr);
};

/** Musical saw: nearly a sine, bent into place, trembling like a voice. */
export const singingSaw = (sr: number, f: number, sec: number, rnd: Rand) => {
  const x = make(sr, sec);
  const drift = wander(rnd, sr, 4);
  let ph = 0, vib = 0;
  const speed = 5.5 + rnd() * 0.5;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    vib += (TAU * speed) / sr;
    const depth = 0.0035 + 0.0075 * Math.min(1, t / 0.7);
    ph += (TAU * f * (1 + depth * Math.sin(vib) + 0.0012 * drift() - 0.035 * Math.exp(-t * 16))) / sr;
    x[i] = Math.sin(ph) + 0.16 * Math.sin(2 * ph + 0.4) + 0.07 * Math.sin(3.01 * ph);
  }
  const hair = make(sr, sec);
  for (let i = 0; i < hair.length; i++) hair[i] = (rnd() * 2 - 1) * (0.7 + Math.exp((-i / sr) * 9));
  filter(hair, sr, 'band', Math.min(3000, f * 3), 0.8);
  add(x, hair, 0.05);
  const att = Math.floor(sr * 0.1);
  for (let i = 0; i < att; i++) x[i] *= i / att;
  return finish(x, sr);
};

/** Brass with a mute: three players, the sound opens with the lip pressure. `mute` 0 cup … 1 harmon. */
export const mutedBrass = (sr: number, f: number, sec: number, rnd: Rand, mute = 0.5, stab = false) => {
  const x = make(sr, sec);
  const parts = Math.min(22, Math.floor(5600 / f));
  for (const cents of stab ? [-7, 0, 6] : [0]) {
    const drift = wander(rnd, sr, 5);
    const late = Math.floor(sr * (stab ? rnd() * 0.012 : 0));
    let ph = rnd() * TAU, vib = 0;
    const base = f * Math.pow(2, cents / 1200);
    for (let i = late; i < x.length; i++) {
      const t = (i - late) / sr;
      const u = (i - late) / x.length;
      const blow = stab ? Math.min(1, t / 0.014) * Math.exp(-u * 2.6) : Math.min(1, t / 0.045) * (0.82 + 0.18 * Math.sin(Math.min(1, u * 1.3) * Math.PI));
      vib += (TAU * 5.2) / sr;
      const depth = stab ? 0 : 0.005 * Math.min(1, Math.max(0, (t - 0.35) / 0.6));
      ph += (TAU * base * (1 + depth * Math.sin(vib) + 0.0014 * drift() - 0.03 * Math.exp(-t * 48))) / sr;
      // Partials by a closed sum: the brighter the harder it blows.
      const r = 0.42 + 0.36 * blow;
      const c = Math.cos(ph);
      const den = 1 - 2 * r * c + r * r;
      x[i] += ((r * Math.sin(ph)) / den) * blow;
    }
  }
  if (parts < 6) filter(x, sr, 'low', 5200, 0.6);
  filter(x, sr, 'low', 3600, 0.6);
  // The mute takes the bottom away and leaves a nose.
  filter(x, sr, 'high', 170 + 330 * mute, 0.6);
  filter(x, sr, 'peak', 820 + 520 * mute, 1.4, 820 + 520 * mute, 5 + 3 * mute);
  add(x, filter(noise(sr, 0.03, rnd, 0.004), sr, 'band', 1500, 0.8), 0.12);
  return finish(x, sr);
};

/** Comb and paper: a hum that makes a sheet buzz. */
export const combPaper = (sr: number, f: number, sec: number, rnd: Rand) => {
  const x = make(sr, sec);
  const drift = wander(rnd, sr, 6);
  let ph = 0, vib = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    vib += (TAU * 5.4) / sr;
    ph += (TAU * f * (1 + 0.006 * Math.min(1, t / 0.5) * Math.sin(vib) + 0.003 * drift() - 0.05 * Math.exp(-t * 22))) / sr;
    const hum = Math.sin(ph) + 0.35 * Math.sin(2 * ph);
    // The paper touches the comb once a cycle.
    const buzz = hum > 0.55 ? (hum - 0.55) * (1.2 + 0.5 * (rnd() * 2 - 1)) : 0;
    x[i] = (0.4 * hum + 1.5 * buzz) * Math.min(1, t / 0.03);
  }
  filter(x, sr, 'peak', 900, 1.2, 900, 5);
  filter(x, sr, 'low', 2800, 0.6);
  filter(x, sr, 'high', 220, 0.7);
  return finish(x, sr);
};

/** Air through a mouth: `f0` → `f1` is the shape it makes. */
export const breath = (sr: number, sec: number, rnd: Rand, f0 = 700, f1 = 1100, swell = 0.4) => {
  const x = make(sr, sec);
  for (let i = 0; i < x.length; i++) {
    const u = i / x.length;
    const e = u < swell ? Math.sin((u / swell) * (Math.PI / 2)) : Math.cos(((u - swell) / (1 - swell)) * (Math.PI / 2));
    x[i] = (rnd() * 2 - 1) * Math.pow(e, 1.4);
  }
  const y = x.slice();
  filter(x, sr, 'band', f0, 1.6, f1);
  filter(y, sr, 'band', f0 * 2.7, 1.8, f1 * 2.4);
  add(x, y, 0.35);
  filter(x, sr, 'low', 4200, 0.7);
  return finish(x, sr);
};

// ── Percussion and matter ─────────────────────────────────────────────────────────────────────────

/** Skin or cloth stretched on a frame. */
export const drum = (sr: number, f: number, rnd: Rand, t60 = 0.32, slack = 0.6, skin = 0.3) => {
  const x = make(sr, t60 * 1.3);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    ph += (TAU * f * (1 + slack * Math.exp(-t * 38))) / sr;
    x[i] = Math.sin(ph) * Math.exp((-DB60 * t) / t60) * Math.min(1, t / 0.002);
  }
  mode(x, sr, f * 1.59, 0.25, t60 * 0.5);
  add(x, filter(noise(sr, 0.05, rnd), sr, 'low', 900), skin);
  return finish(x, sr);
};

/** The hand press coming down: weight, lever, the paper squeezed. */
export const press = (sr: number, rnd: Rand, weight = 58) => {
  const x = make(sr, 0.42);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    ph += (TAU * weight * (1 + 1.5 * Math.exp(-t * 55))) / sr;
    x[i] = Math.sin(ph) * Math.exp(-t * 15) * Math.min(1, t / 0.0015);
  }
  add(x, wood(sr, 178, rnd, 0.07, 0.3), 0.42);
  add(x, tin(sr, 520, rnd, 0.09), 0.13, Math.floor(sr * 0.007));
  add(x, filter(noise(sr, 0.13, rnd, 0.02), sr, 'band', 1700, 0.7), 0.07, Math.floor(sr * 0.03));
  return finish(x, sr);
};

/** Hands: three or four people, never together. */
export const clap = (sr: number, rnd: Rand) => {
  const x = make(sr, 0.26);
  for (const [at, g] of [[0, 0.6], [0.009, 0.75], [0.019, 0.9], [0.027, 1]] as const) {
    const hit = noise(sr, at === 0.027 ? 0.2 : 0.02, rnd, 0.0005);
    add(x, hit, g, Math.floor(sr * (at + rnd() * 0.002)));
  }
  const y = x.slice();
  filter(x, sr, 'band', 1150, 1.3);
  filter(y, sr, 'band', 2100, 1.2);
  add(x, y, 0.4);
  return finish(x, sr);
};

/** Paper, by grains: many small cracks whose number and colour follow a gesture. */
export interface PaperSpec {
  sec: number;
  /** Cracks a second at the start and at the end. */
  d0: number;
  d1: number;
  /** Colour at the start and at the end, Hz. */
  f0: number;
  f1: number;
  /** Continuous rustle under the cracks. */
  hiss: number;
  /** Where the gesture is strongest, 0…1. */
  top: number;
  /** Weight of the sheet: low flap. */
  flap?: number;
}
export const paper = (sr: number, rnd: Rand, s: PaperSpec) => {
  const x = make(sr, s.sec);
  const n = x.length;
  const wave = wander(rnd, sr, 34);
  let grain = 0, len = 0, amp = 0;
  for (let i = 0; i < n; i++) {
    const u = i / n;
    const e = Math.pow(u < s.top ? Math.sin(((u / Math.max(0.02, s.top)) * Math.PI) / 2) : Math.cos((((u - s.top) / (1 - s.top)) * Math.PI) / 2), 1.2);
    if (rnd() < (s.d0 + (s.d1 - s.d0) * u) / sr) { len = Math.floor(sr * (0.0008 + rnd() * 0.0035)); grain = len; amp = 0.35 + rnd() * rnd() * 1.3; }
    const g = grain > 0 ? (grain-- / len) * amp : 0;
    x[i] = (rnd() * 2 - 1) * (g + s.hiss * (0.65 + 0.35 * wave())) * e;
  }
  const y = x.slice();
  filter(x, sr, 'band', s.f0, 0.75, s.f1);
  filter(y, sr, 'low', s.f0 * 0.5, 0.7, s.f1 * 0.5);
  add(x, y, 0.35);
  filter(x, sr, 'low', 6200, 0.6);
  if (s.flap) {
    const at = Math.floor(n * s.top * 0.8);
    mode(x, sr, 118, s.flap, 0.1, at);
    add(x, filter(noise(sr, 0.07, rnd, 0.004), sr, 'low', 420), s.flap, at);
  }
  return finish(x, sr);
};

/** A nib on rough paper: scratches along the grain, a stroke with weight in the middle. */
export const nib = (sr: number, rnd: Rand, sec = 0.16, f0 = 2300, f1 = 3100, grain = 190) => {
  const x = make(sr, sec);
  const tooth = wander(rnd, sr, grain);
  const hand = wander(rnd, sr, 16);
  for (let i = 0; i < x.length; i++) {
    const u = i / x.length;
    const e = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.8);
    const t = Math.max(0, tooth());
    x[i] = (rnd() * 2 - 1) * (0.12 + t * t * 1.3) * e * (0.8 + 0.4 * hand());
  }
  const y = x.slice();
  filter(x, sr, 'band', f0, 1.4, f1);
  filter(y, sr, 'band', f0 * 0.42, 1.2, f1 * 0.42);
  add(x, y, 0.5);
  filter(x, sr, 'low', 5400, 0.6);
  return finish(x, sr);
};

/** A drop of ink: the bubble it closes sings upwards. */
export const drop = (sr: number, f: number, rnd: Rand, sec = 0.16, rise = 0.55) => {
  const x = make(sr, sec);
  let ph = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / sr;
    const u = i / x.length;
    ph += (TAU * f * (1 + rise * u * u)) / sr;
    x[i] = Math.sin(ph) * Math.exp(-DB60 * u) * Math.min(1, t / 0.0025);
  }
  add(x, filter(noise(sr, 0.008, rnd), sr, 'low', 2400), 0.3);
  mode(x, sr, f * 0.31, 0.3, sec * 0.5);
  return finish(x, sr);
};

/** Something cutting the air. `rough` 0 silk … 1 canvas. */
export const whoosh = (sr: number, rnd: Rand, sec: number, f0: number, f1: number, q = 1.4, top = 0.35, rough = 0.2) => {
  const x = make(sr, sec);
  const flap = wander(rnd, sr, 42);
  for (let i = 0; i < x.length; i++) {
    const u = i / x.length;
    const e = u < top ? Math.sin(((u / top) * Math.PI) / 2) : Math.cos((((u - top) / (1 - top)) * Math.PI) / 2);
    x[i] = (rnd() * 2 - 1) * Math.pow(e, 1.5) * (1 - rough + rough * Math.abs(flap()) * 2);
  }
  filter(x, sr, 'band', f0, q, f1);
  filter(x, sr, 'low', 6000, 0.6);
  return finish(x, sr);
};

/** Rope or wood under load: it holds, slips, holds. */
export const creak = (sr: number, rnd: Rand, sec: number, f0: number, f1: number, body = 480) => {
  const x = make(sr, sec);
  let next = 0;
  let i = 0;
  while (i < x.length) {
    const u = i / x.length;
    const e = Math.sin(Math.PI * Math.pow(u, 0.8));
    const f = f0 * Math.pow(f1 / f0, u);
    x[i] += (0.6 + 0.4 * rnd()) * e;
    if (i + 1 < x.length) x[i + 1] -= 0.5 * e;
    next = sr / (f * (0.86 + rnd() * 0.28));
    i += Math.max(2, Math.floor(next));
  }
  const y = make(sr, sec);
  for (const [r, q, l] of [[1, 9, 1], [1.73, 10, 0.7], [2.9, 9, 0.4], [4.6, 8, 0.2]] as const) add(y, filter(x.slice(), sr, 'band', body * r, q), l);
  return finish(y, sr);
};

/** Teeth of a cog, `n` of them, from one speed to another. */
export const ratchet = (sr: number, rnd: Rand, sec: number, r0: number, r1: number, f = 1500) => {
  const x = make(sr, sec);
  let t = 0;
  while (t < sec - 0.03) {
    const u = t / sec;
    const hit = struck(sr, 0.03, f * (0.94 + rnd() * 0.12), [[1, 0.8, 0.018], [1.7, 0.5, 0.012], [0.31, 0.5, 0.025]], rnd, 0.5, 2600, 3);
    add(x, hit, 0.7 + rnd() * 0.3, Math.floor(t * sr));
    t += 1 / (r0 + (r1 - r0) * u);
  }
  return finish(x, sr);
};

/** A thud with a body: things falling on the stage, stamps, bundles. */
export const thud = (sr: number, rnd: Rand, f = 70, sec = 0.3, dirt = 0.5, dirtHz = 600) => {
  const x = drum(sr, f, rnd, sec, 0.9, 0.2);
  add(x, filter(noise(sr, sec * 0.45, rnd, 0.001), sr, 'low', dirtHz, 0.7), dirt);
  return finish(x, sr);
};

/** Loops for the held sounds (wind, zero-g, rollers): a seamless band of noise with a turning gate. */
export const airLoop = (sr: number, rnd: Rand, sec: number, bands: ReadonlyArray<readonly [number, number, number]>, turns: number, depth: number) => {
  const over = 0.25;
  const n = Math.floor(sr * sec);
  const m = Math.floor(sr * over);
  const raw = new Float32Array(n + m);
  for (let i = 0; i < raw.length; i++) raw[i] = rnd() * 2 - 1;
  const y = new Float32Array(n + m);
  for (const [f, q, l] of bands) add(y, filter(raw.slice(), sr, 'band', f, q), l);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const v = i < m ? y[i] * Math.sqrt(i / m) + y[n + i] * Math.sqrt(1 - i / m) : y[i];
    x[i] = v * (1 - depth + depth * (0.5 - 0.5 * Math.cos((TAU * turns * i) / n)) * 2);
  }
  let p = 0;
  for (let i = 0; i < n; i++) p = Math.max(p, Math.abs(x[i]));
  for (let i = 0; i < n; i++) x[i] *= 0.9 / p;
  return x;
};
