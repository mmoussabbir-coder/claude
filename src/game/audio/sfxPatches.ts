// Data-driven sound effects (ported from the Windows demo).
//
// A patch is a list of voices played together: each voice is an oscillator (or the shared noise buffer),
// an optional filter sweep and a short attack / exponential decay envelope. Keeping sounds as data makes
// them easy to tune and lets the world ambience reuse the same player for enemy calls.

import type { FootstepMaterial } from '../types';

export interface PatchVoice {
  /** Oscillator wave, or 'noise' for the shared white-noise buffer. */
  w: OscillatorType | 'noise';
  /** Start / end frequency in Hz (ignored for noise). */
  f0?: number;
  f1?: number;
  dur: number;
  /** Peak gain. */
  v: number;
  /** Delay from the patch start, seconds. */
  at?: number;
  /** Attack time, seconds (capped at 40 % of the duration). */
  a?: number;
  /** Oscillator detune in cents. */
  det?: number;
  /** Optional filter with a frequency sweep ff0 → ff1. */
  ft?: BiquadFilterType;
  ff0?: number;
  ff1?: number;
  q?: number;
  /** Optional FM modulator ratio relative to carrier frequency (e.g. 2.76 for metallic bar). */
  fmRatio?: number;
  /** Optional FM deviation multiplier relative to carrier frequency (decays over dur). */
  fmDepth?: number;
  /** Optional per-voice stereo offset −1 … 1 (added to opts.pan). */
  pan?: number;
}

export type SfxPatch = readonly PatchVoice[];

export interface PatchOptions {
  /** Random pitch spread, ± fraction (default 0.04). */
  vary?: number;
  pitch?: number;
  gain?: number;
  /** Stereo position −1 … 1. */
  pan?: number;
}

/** Plays a patch now on `out`. `noise` may be null: noise voices are then skipped. */
export function playPatch(ctx: AudioContext, out: AudioNode, noise: AudioBuffer | null, patch: SfxPatch, opts: PatchOptions = {}): void {
  const vary = opts.vary ?? 0.04;
  const pitch = (opts.pitch ?? 1) * (1 + (Math.random() * 2 - 1) * vary);
  const gain = (opts.gain ?? 1) * (1 + (Math.random() * 2 - 1) * 0.06);
  const basePan = opts.pan ?? 0;
  let dest: AudioNode = out;
  if (Math.abs(basePan) > 0.02) {
    const panner = ctx.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, basePan));
    panner.connect(out);
    dest = panner;
  }
  const now = ctx.currentTime;
  for (const voice of patch) {
    const t0 = now + (voice.at ?? 0);
    const dur = Math.max(0.01, voice.dur);
    const attack = Math.min(voice.a ?? 0.004, dur * 0.4);
    const env = ctx.createGain();
    env.gain.setValueAtTime(1e-4, t0);
    env.gain.linearRampToValueAtTime(voice.v * gain, t0 + attack);
    env.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);

    let src: AudioNode;
    if (voice.w === 'noise') {
      if (!noise) continue;
      const buf = ctx.createBufferSource();
      buf.buffer = noise;
      buf.start(t0, Math.random() * 1.2, dur + 0.05);
      src = buf;
    } else {
      const osc = ctx.createOscillator();
      osc.type = voice.w;
      const fStart = (voice.f0 ?? 440) * pitch;
      const fEnd = (voice.f1 ?? voice.f0 ?? 440) * pitch;
      osc.frequency.setValueAtTime(Math.max(20, fStart), t0);
      if (fEnd !== fStart) osc.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd), t0 + dur);
      if (voice.det) osc.detune.value = voice.det;
      if (voice.fmRatio && voice.fmDepth) {
        const mod = ctx.createOscillator();
        const modG = ctx.createGain();
        mod.type = 'sine';
        mod.frequency.setValueAtTime(Math.max(20, fStart * voice.fmRatio), t0);
        if (fEnd !== fStart) mod.frequency.exponentialRampToValueAtTime(Math.max(20, fEnd * voice.fmRatio), t0 + dur);
        modG.gain.setValueAtTime(Math.max(1, fStart * voice.fmDepth), t0);
        modG.gain.exponentialRampToValueAtTime(0.5, t0 + dur * 0.85);
        mod.connect(modG);
        modG.connect(osc.frequency);
        mod.start(t0);
        mod.stop(t0 + dur + 0.03);
      }
      osc.start(t0);
      osc.stop(t0 + dur + 0.03);
      src = osc;
    }

    let tail: AudioNode = env;
    if (voice.pan && Math.abs(voice.pan) > 0.02) {
      const vp = ctx.createStereoPanner();
      vp.pan.value = Math.max(-1, Math.min(1, voice.pan));
      env.connect(vp);
      tail = vp;
    }

    if (voice.ft) {
      const filter = ctx.createBiquadFilter();
      filter.type = voice.ft;
      const ff0 = voice.ff0 ?? 1000;
      const ff1 = voice.ff1 ?? ff0;
      filter.frequency.setValueAtTime(ff0, t0);
      if (ff1 !== ff0) filter.frequency.exponentialRampToValueAtTime(Math.max(20, ff1), t0 + dur);
      filter.Q.value = voice.q ?? 0.8;
      src.connect(filter);
      filter.connect(env);
    } else {
      src.connect(env);
    }
    tail.connect(dest);
  }
}

// ── Player and enemy one-shots ────────────────────────────────────────────────────────────────────

export const SFX = {
  // Magnetic-boot spring pop + hollow titanium toe-off + subtle airy lift
  jump: [
    { w: 'sine', f0: 190, f1: 520, dur: 0.125, v: 0.125, fmRatio: 2.0, fmDepth: 0.32 },
    { w: 'triangle', f0: 380, f1: 980, dur: 0.085, at: 0.008, v: 0.042, ft: 'lowpass', ff0: 2600 },
    { w: 'noise', dur: 0.048, v: 0.022, ft: 'bandpass', ff0: 2600, ff1: 5800, q: 1.8 },
  ],
  // Weightless plasma-wing unfurl + shimmering Lydian harmonic glass chime
  airJump: [
    { w: 'sine', f0: 587.33, f1: 1174.66, dur: 0.15, v: 0.095, fmRatio: 3.0, fmDepth: 0.22, pan: -0.18 },
    { w: 'sine', f0: 880, f1: 1661.22, dur: 0.19, at: 0.042, v: 0.072, fmRatio: 2.76, fmDepth: 0.18, pan: 0.18 },
    { w: 'triangle', f0: 1760, f1: 1775, dur: 0.24, at: 0.085, v: 0.032 },
    { w: 'noise', dur: 0.14, v: 0.02, ft: 'bandpass', ff0: 1800, ff1: 6800, q: 1.6 },
  ],
  // Dry boot heel kick against bulkhead + gritty friction snap
  wallJump: [
    { w: 'sine', f0: 185, f1: 72, dur: 0.072, v: 0.115 },
    { w: 'triangle', f0: 295, f1: 710, dur: 0.105, at: 0.012, v: 0.085, fmRatio: 2.4, fmDepth: 0.4 },
    { w: 'noise', dur: 0.036, v: 0.028, ft: 'bandpass', ff0: 1950, ff1: 3200, q: 2.2 },
  ],
  // Electromagnetic railgun slip + vacuum implosion + crystalline whip
  dash: [
    { w: 'noise', dur: 0.21, v: 0.075, a: 0.008, ft: 'bandpass', ff0: 380, ff1: 4200, q: 1.9 },
    { w: 'sine', f0: 410, f1: 98, dur: 0.18, v: 0.105, fmRatio: 1.5, fmDepth: 0.55 },
    { w: 'triangle', f0: 920, f1: 1980, dur: 0.08, v: 0.032, pan: 0.22 },
  ],
  // Pressurized pneumatic drum membrane + hollow coil spring overtone
  bounce: [
    { w: 'sine', f0: 145, f1: 660, dur: 0.22, v: 0.14, fmRatio: 2.756, fmDepth: 0.55 },
    { w: 'triangle', f0: 290, f1: 1180, dur: 0.17, at: 0.018, v: 0.062 },
    { w: 'sine', f0: 1180, f1: 1196, dur: 0.24, at: 0.09, v: 0.032 },
  ],
  // Cracked glass crunch + muffled low sub-hull thump
  hurt: [
    { w: 'triangle', f0: 540, f1: 148, dur: 0.24, v: 0.115, fmRatio: 2.13, fmDepth: 0.7 },
    { w: 'triangle', f0: 568, f1: 158, dur: 0.24, v: 0.092, pan: 0.18 },
    { w: 'sine', f0: 122, f1: 42, dur: 0.29, v: 0.16 },
  ],
  // Shattering orbital glass bells + descending gravity vacuum (exact 6 voices preserved!)
  death: [
    { w: 'sine', f0: 132, f1: 34, dur: 0.46, v: 0.17 },
    { w: 'sine', f0: 1479.98, f1: 1396, dur: 0.22, v: 0.058, fmRatio: 2.76, fmDepth: 0.45, pan: -0.35 },
    { w: 'sine', f0: 1108.73, f1: 1046, dur: 0.24, at: 0.055, v: 0.056, fmRatio: 2.76, fmDepth: 0.35, pan: 0.32 },
    { w: 'sine', f0: 830.61, f1: 780, dur: 0.26, at: 0.11, v: 0.056, fmRatio: 2.76, fmDepth: 0.25, pan: -0.2 },
    { w: 'sine', f0: 554.37, f1: 493.88, dur: 0.38, at: 0.17, v: 0.062, pan: 0.12 },
    { w: 'noise', dur: 0.1, v: 0.036, ft: 'bandpass', ff0: 3600, ff1: 980, q: 1.7 },
  ],
  // Reverse-blooming crystal glass reformation chord (D Lydian!)
  reform: [
    { w: 'sine', f0: 587.33, dur: 0.16, a: 0.025, v: 0.068, fmRatio: 2.76, fmDepth: 0.2, pan: -0.22 },
    { w: 'sine', f0: 739.99, dur: 0.18, at: 0.042, a: 0.022, v: 0.068, pan: 0.22 },
    { w: 'sine', f0: 880.0, dur: 0.2, at: 0.084, a: 0.02, v: 0.072, pan: -0.1 },
    { w: 'sine', f0: 1174.66, dur: 0.34, at: 0.13, a: 0.02, v: 0.082, fmRatio: 3.0, fmDepth: 0.14 },
    { w: 'triangle', f0: 2349.32, dur: 0.28, at: 0.14, a: 0.03, v: 0.024, pan: 0.28 },
  ],
  // Inverted orbital resonance sweep UP — bass drops while Doppler bell arcs skyward
  flipUp: [
    { w: 'sine', f0: 185, f1: 880, dur: 0.26, v: 0.115, fmRatio: 2.0, fmDepth: 0.45, pan: -0.2 },
    { w: 'sine', f0: 370, f1: 1661.22, dur: 0.22, at: 0.018, v: 0.052, fmRatio: 2.76, fmDepth: 0.25, pan: 0.2 },
    { w: 'noise', dur: 0.22, v: 0.028, ft: 'bandpass', ff0: 320, ff1: 3200, q: 2.4 },
  ],
  // Inverted orbital resonance sweep DOWN — deep metallic bell plunging into weight
  flipDown: [
    { w: 'sine', f0: 880, f1: 185, dur: 0.26, v: 0.115, fmRatio: 2.0, fmDepth: 0.45, pan: 0.2 },
    { w: 'sine', f0: 1661.22, f1: 370, dur: 0.22, at: 0.018, v: 0.052, fmRatio: 2.76, fmDepth: 0.25, pan: -0.2 },
    { w: 'noise', dur: 0.22, v: 0.028, ft: 'bandpass', ff0: 3200, ff1: 320, q: 2.4 },
  ],
  // Instant cryo-lock crystallization: quartz singing glasses + sharp CO2 frost snap
  freeze: [
    { w: 'sine', f0: 1661.22, dur: 0.48, v: 0.056, fmRatio: 2.76, fmDepth: 0.25, pan: -0.35 },
    { w: 'sine', f0: 2217.46, dur: 0.54, at: 0.028, v: 0.048, fmRatio: 3.0, fmDepth: 0.18, pan: 0.35 },
    { w: 'sine', f0: 2793.83, dur: 0.58, at: 0.056, v: 0.036, pan: -0.15 },
    { w: 'triangle', f0: 3322.44, dur: 0.38, at: 0.095, v: 0.018, pan: 0.15 },
    { w: 'sine', f0: 370, f1: 554.37, dur: 0.22, v: 0.06 },
    { w: 'noise', dur: 0.24, v: 0.018, ft: 'highpass', ff0: 6200 },
  ],
  // Resonant induction coil magnet pull
  magnetAttract: [
    { w: 'sine', f0: 98, f1: 220, dur: 0.32, a: 0.045, v: 0.135, fmRatio: 1.5, fmDepth: 0.35 },
    { w: 'triangle', f0: 440, f1: 880, dur: 0.28, a: 0.04, v: 0.038, ft: 'bandpass', ff0: 980, ff1: 1850, q: 2.2 },
    { w: 'sine', f0: 659.25, f1: 1318.5, dur: 0.2, at: 0.06, v: 0.028 },
  ],
  // Explosive magnetic field snap repel
  magnetRepel: [
    { w: 'sine', f0: 240, f1: 62, dur: 0.32, v: 0.145, fmRatio: 2.0, fmDepth: 0.5 },
    { w: 'triangle', f0: 920, f1: 240, dur: 0.26, v: 0.042, ft: 'bandpass', ff0: 1900, ff1: 420, q: 1.8 },
    { w: 'noise', dur: 0.12, v: 0.028, ft: 'bandpass', ff0: 1050, ff1: 360, q: 1.4 },
  ],
  // Analog tape-stop slowdown + deep resonant bell droop
  slowTime: [
    { w: 'sine', f0: 784, f1: 98, dur: 0.65, v: 0.105, fmRatio: 2.756, fmDepth: 0.38 },
    { w: 'triangle', f0: 392, f1: 49, dur: 0.68, v: 0.065, ft: 'lowpass', ff0: 2400, ff1: 240, q: 2.6 },
    { w: 'sine', f0: 1568, f1: 196, dur: 0.5, v: 0.028 },
  ],
  // Elastic tape rewind snap-back + crisp fifth lock chime
  slowTimeEnd: [
    { w: 'sine', f0: 110, f1: 784, dur: 0.32, v: 0.105, fmRatio: 2.0, fmDepth: 0.28 },
    { w: 'triangle', f0: 55, f1: 392, dur: 0.32, v: 0.055 },
    { w: 'sine', f0: 1760, dur: 0.22, at: 0.28, v: 0.042, fmRatio: 2.76, fmDepth: 0.2 },
  ],
  // Antique acoustic modem / singing relay handshake
  hackConnect: [
    { w: 'sine', f0: 987.77, dur: 0.06, v: 0.06, fmRatio: 2.76, fmDepth: 0.3 },
    { w: 'sine', f0: 1318.51, dur: 0.06, at: 0.045, v: 0.06, fmRatio: 2.76, fmDepth: 0.25 },
    { w: 'sine', f0: 1479.98, dur: 0.06, at: 0.09, v: 0.06, fmRatio: 2.76, fmDepth: 0.2 },
    { w: 'triangle', f0: 2217.46, dur: 0.16, at: 0.135, v: 0.068 },
    { w: 'sine', f0: 280, f1: 1180, dur: 0.22, v: 0.048 },
  ],
  hackEject: [
    { w: 'sine', f0: 1975.53, dur: 0.06, v: 0.06, fmRatio: 2.76, fmDepth: 0.2 },
    { w: 'sine', f0: 1479.98, dur: 0.06, at: 0.045, v: 0.06 },
    { w: 'triangle', f0: 987.77, dur: 0.12, at: 0.09, v: 0.062 },
    { w: 'sine', f0: 840, f1: 185, dur: 0.24, v: 0.052 },
  ],
  // Forged steel grappling claw latch + cable twang
  grappleSnap: [
    { w: 'triangle', f0: 560, f1: 1380, dur: 0.085, v: 0.1, fmRatio: 3.1, fmDepth: 0.5 },
    { w: 'sine', f0: 1320, f1: 1290, dur: 0.22, at: 0.035, v: 0.052, fmRatio: 2.76, fmDepth: 0.25 },
    { w: 'noise', dur: 0.028, v: 0.028, ft: 'highpass', ff0: 3600 },
  ],
  // Whirring steel zip-cable scream
  zipLaunch: [
    { w: 'noise', dur: 0.34, v: 0.05, a: 0.02, ft: 'bandpass', ff0: 620, ff1: 4800, q: 2.2 },
    { w: 'sine', f0: 280, f1: 960, dur: 0.32, v: 0.082, fmRatio: 1.5, fmDepth: 0.3 },
    { w: 'triangle', f0: 840, f1: 1920, dur: 0.22, at: 0.08, v: 0.032 },
  ],
  // Heavy rail-cannon pop + metallic bolt ring + sub punch
  turretFire: [
    { w: 'triangle', f0: 920, f1: 155, dur: 0.16, v: 0.135, fmRatio: 2.0, fmDepth: 0.5, ft: 'lowpass', ff0: 2400, ff1: 580 },
    { w: 'sine', f0: 195, f1: 42, dur: 0.2, v: 0.165 },
    { w: 'noise', dur: 0.068, v: 0.055, ft: 'bandpass', ff0: 1900, ff1: 720, q: 1.4 },
    { w: 'sine', f0: 1480, f1: 980, dur: 0.14, at: 0.025, v: 0.036, fmRatio: 2.0, fmDepth: 0.25, pan: 0.25 },
  ],
  // Snappy cheeky plasma-dart pew with warm chirp
  droneShot: [
    { w: 'sine', f0: 1320, f1: 360, dur: 0.16, v: 0.115, fmRatio: 2.0, fmDepth: 0.42 },
    { w: 'triangle', f0: 780, f1: 195, dur: 0.14, v: 0.08, ft: 'bandpass', ff0: 1850, ff1: 480, q: 1.4 },
    { w: 'sine', f0: 1680, f1: 880, dur: 0.08, v: 0.038, pan: -0.2 },
  ],
  // Elastic goblin coil-spring launch + grinning upward boing
  jumperLeap: [
    { w: 'triangle', f0: 120, f1: 520, dur: 0.24, v: 0.155, fmRatio: 2.0, fmDepth: 0.48, ft: 'lowpass', ff0: 1650 },
    { w: 'sine', f0: 64, f1: 195, dur: 0.2, v: 0.145 },
    { w: 'sine', f0: 440, f1: 660, dur: 0.16, at: 0.09, v: 0.064, fmRatio: 2.0, fmDepth: 0.25 },
  ],
  // Massive ringing titanium plate anvil clank
  enemyClank: [
    { w: 'sine', f0: 920, f1: 660, dur: 0.22, v: 0.125, fmRatio: 2.2, fmDepth: 0.65, pan: -0.15 },
    { w: 'sine', f0: 1180, f1: 920, dur: 0.24, v: 0.075, fmRatio: 1.618, fmDepth: 0.45, pan: 0.15 },
    { w: 'noise', dur: 0.032, v: 0.048, ft: 'bandpass', ff0: 2100, q: 1.5 },
  ],
  // Theatrical chassis explosion + falling capacitor whine + iron debris
  enemyDestroy: [
    { w: 'sine', f0: 175, f1: 30, dur: 0.42, v: 0.22 },
    { w: 'triangle', f0: 420, f1: 62, dur: 0.28, v: 0.115, fmRatio: 2.0, fmDepth: 0.55, ft: 'lowpass', ff0: 1900, ff1: 280 },
    { w: 'noise', dur: 0.24, v: 0.1, ft: 'bandpass', ff0: 1750, ff1: 340, q: 1.1 },
    { w: 'noise', dur: 0.048, at: 0.09, v: 0.05, ft: 'bandpass', ff0: 2200, q: 2.0, pan: -0.3 },
    { w: 'noise', dur: 0.044, at: 0.18, v: 0.044, ft: 'bandpass', ff0: 1650, q: 2.0, pan: 0.3 },
    { w: 'sine', f0: 780, f1: 54, dur: 0.62, at: 0.04, v: 0.076, fmRatio: 2.0, fmDepth: 0.35 },
  ],
} satisfies Record<string, SfxPatch>;

export type SfxName = keyof typeof SFX;

// ── Footsteps and landings by surface ─────────────────────────────────────────────────────────────

const SURFACES: Record<FootstepMaterial, { pitch: number; glass: boolean; soft: boolean }> = {
  metal: { pitch: 1, glass: false, soft: false },
  ice: { pitch: 1.25, glass: true, soft: false },
  water_ice: { pitch: 1.15, glass: true, soft: false },
  sticky: { pitch: 0.7, glass: false, soft: true },
  conveyor: { pitch: 1.1, glass: false, soft: false },
  bridge: { pitch: 1.3, glass: false, soft: false },
  crumble: { pitch: 0.8, glass: false, soft: true },
  hover: { pitch: 1.5, glass: false, soft: true },
  crate: { pitch: 0.85, glass: false, soft: false },
};

export function footstepPatch(surface: FootstepMaterial): { patch: SfxPatch; pitch: number } {
  const s = SURFACES[surface] ?? SURFACES.metal;
  const patch: PatchVoice[] = [
    { w: 'sine', f0: 180, f1: 90, dur: 0.05, v: s.soft ? 0.06 : 0.05 },
    { w: 'triangle', f0: 380, f1: 260, dur: 0.03, v: 0.018 },
  ];
  if (!s.soft) patch.push({ w: 'noise', dur: 0.018, v: 0.01, ft: 'bandpass', ff0: 2400, q: 2 });
  if (s.glass) patch.push({ w: 'sine', f0: 2637, dur: 0.06, v: 0.012 });
  return { patch, pitch: s.pitch };
}

export function landPatch(surface: FootstepMaterial): { patch: SfxPatch; pitch: number } {
  const s = SURFACES[surface] ?? SURFACES.metal;
  const patch: PatchVoice[] = [
    { w: 'sine', f0: 150, f1: 52, dur: 0.15, v: 0.15 },
    { w: 'triangle', f0: 300, f1: 120, dur: 0.06, v: 0.05 },
    { w: 'noise', dur: 0.07, v: s.soft ? 0.02 : 0.026, ft: 'lowpass', ff0: 1100, ff1: 300 },
  ];
  if (s.glass) {
    patch.push({ w: 'sine', f0: 2093, dur: 0.12, at: 0.01, v: 0.025 });
    patch.push({ w: 'sine', f0: 2637, dur: 0.14, at: 0.03, v: 0.018 });
  }
  return { patch, pitch: s.pitch };
}

// ── Enemy voices: each robot type has a recognisable call heard when it is near ───────────────────

export interface EnemyCall {
  /** Designer note describing the sound. */
  label: string;
  /** Seconds between two calls: [min, max]. */
  every: readonly [number, number];
  /** Audible distance in world pixels. */
  range: number;
  call: SfxPatch;
}

const ENEMY_CALL_DEFS: Record<string, EnemyCall> = {
  sentinel: {
    label: 'Sentinelle — double pulsation magnétique grave',
    every: [3.5, 5.5],
    range: 620,
    call: [
      { w: 'sine', f0: 70, f1: 95, dur: 0.22, a: 0.04, v: 0.16 },
      { w: 'triangle', f0: 140, f1: 190, dur: 0.2, a: 0.04, v: 0.05, ft: 'lowpass', ff0: 500 },
      { w: 'sine', f0: 70, f1: 95, dur: 0.22, at: 0.28, a: 0.04, v: 0.14 },
      { w: 'triangle', f0: 140, f1: 190, dur: 0.2, at: 0.28, a: 0.04, v: 0.045, ft: 'lowpass', ff0: 500 },
    ],
  },
  drone: {
    label: 'Drone — gazouillis interrogatif',
    every: [2.8, 4.5],
    range: 650,
    call: [
      { w: 'sine', f0: 880, f1: 1400, dur: 0.09, v: 0.06 },
      { w: 'sine', f0: 1400, f1: 1050, dur: 0.12, at: 0.09, v: 0.055 },
      { w: 'sine', f0: 1050, f1: 1500, dur: 0.1, at: 0.22, v: 0.05 },
    ],
  },
  turret: {
    label: 'Tourelle — servo + double clic',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'triangle', f0: 380, f1: 620, dur: 0.16, a: 0.02, v: 0.05, ft: 'lowpass', ff0: 1400 },
      { w: 'square', f0: 1800, dur: 0.012, at: 0.18, v: 0.03, ft: 'lowpass', ff0: 4000 },
      { w: 'square', f0: 1800, dur: 0.012, at: 0.25, v: 0.03, ft: 'lowpass', ff0: 4000 },
    ],
  },
  jumper: {
    label: 'Sauteur — ressort grave qui rebondit',
    every: [2.5, 4],
    range: 600,
    call: [
      { w: 'triangle', f0: 180, f1: 330, dur: 0.1, v: 0.08, ft: 'lowpass', ff0: 900 },
      { w: 'triangle', f0: 330, f1: 200, dur: 0.1, at: 0.1, v: 0.07, ft: 'lowpass', ff0: 900 },
      { w: 'triangle', f0: 200, f1: 300, dur: 0.08, at: 0.22, v: 0.05, ft: 'lowpass', ff0: 900 },
    ],
  },
  shield: {
    label: 'Bouclier — gong profond',
    every: [4.5, 6.5],
    range: 650,
    call: [
      { w: 'sine', f0: 98, dur: 0.9, a: 0.01, v: 0.12 },
      { w: 'sine', f0: 196.5, dur: 0.7, a: 0.01, v: 0.05 },
      { w: 'sine', f0: 296, dur: 0.5, a: 0.01, v: 0.03 },
      { w: 'sine', f0: 441, dur: 0.3, a: 0.005, v: 0.015 },
    ],
  },
  blinker: {
    label: 'Téléporteur — bip scintillant',
    every: [2.5, 4],
    range: 600,
    call: [
      { w: 'sine', f0: 1800, f1: 2400, dur: 0.14, v: 0.04 },
      { w: 'sine', f0: 1814, f1: 2420, dur: 0.14, v: 0.04 },
      { w: 'sine', f0: 2400, dur: 0.1, at: 0.15, v: 0.025 },
    ],
  },
  shooter: {
    label: 'Tireur — sifflement qui monte + clic',
    every: [3, 4.5],
    range: 650,
    call: [
      { w: 'sine', f0: 600, f1: 1700, dur: 0.24, a: 0.05, v: 0.05 },
      { w: 'triangle', f0: 1200, f1: 3400, dur: 0.2, a: 0.05, v: 0.015 },
      { w: 'square', f0: 2200, dur: 0.012, at: 0.26, v: 0.03, ft: 'lowpass', ff0: 5000 },
    ],
  },
  parasite: {
    label: 'Parasite — petit couinement double',
    every: [2, 3.5],
    range: 450,
    call: [
      { w: 'sine', f0: 1100, f1: 1380, dur: 0.05, v: 0.032 },
      { w: 'sine', f0: 1160, f1: 1460, dur: 0.05, at: 0.08, v: 0.028 },
    ],
  },
  alarm: {
    label: 'Alarme — sirène deux tons',
    every: [3, 4.5],
    range: 700,
    call: [
      { w: 'triangle', f0: 660, dur: 0.14, a: 0.01, v: 0.045 },
      { w: 'triangle', f0: 523, dur: 0.18, at: 0.15, a: 0.01, v: 0.045 },
    ],
  },
  magnet: {
    label: 'Aimant — vrombissement grave pulsé',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'sine', f0: 55, dur: 0.14, a: 0.03, v: 0.14 },
      { w: 'sine', f0: 110, dur: 0.14, a: 0.03, v: 0.05 },
      { w: 'sine', f0: 55, dur: 0.14, at: 0.17, a: 0.03, v: 0.12 },
      { w: 'sine', f0: 110, dur: 0.14, at: 0.17, a: 0.03, v: 0.045 },
      { w: 'sine', f0: 55, dur: 0.18, at: 0.34, a: 0.03, v: 0.1 },
    ],
  },
  manta: {
    label: 'Manta — chant de baleine',
    every: [4, 6],
    range: 650,
    call: [
      { w: 'sine', f0: 300, f1: 460, dur: 0.35, a: 0.12, v: 0.06 },
      { w: 'sine', f0: 460, f1: 340, dur: 0.4, at: 0.33, a: 0.05, v: 0.05 },
      { w: 'triangle', f0: 600, f1: 920, dur: 0.35, a: 0.12, v: 0.012 },
    ],
  },
  cutter: {
    label: 'Coupeur — lame métallique feutrée',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'triangle', f0: 1200, f1: 960, dur: 0.2, v: 0.028 },
      { w: 'sine', f0: 1650, f1: 1420, dur: 0.24, v: 0.016 },
      { w: 'noise', dur: 0.08, v: 0.018, ft: 'bandpass', ff0: 2100, q: 1.5 },
    ],
  },
  lens: {
    label: 'Lentille — accord de verre',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'sine', f0: 659, dur: 0.4, v: 0.025 },
      { w: 'sine', f0: 784, dur: 0.4, at: 0.03, v: 0.02 },
      { w: 'sine', f0: 988, dur: 0.4, at: 0.06, v: 0.016 },
    ],
  },
  coil: {
    label: 'Bobine — trois zaps électriques',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'square', f0: 220, f1: 880, dur: 0.04, v: 0.03, ft: 'lowpass', ff0: 2500 },
      { w: 'square', f0: 240, f1: 900, dur: 0.04, at: 0.07, v: 0.03, ft: 'lowpass', ff0: 2500 },
      { w: 'square', f0: 200, f1: 1000, dur: 0.06, at: 0.14, v: 0.035, ft: 'lowpass', ff0: 2500 },
    ],
  },
  tether: {
    label: 'Câble — corde pincée « twang »',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'triangle', f0: 330, f1: 300, dur: 0.6, a: 0.003, v: 0.06, ft: 'lowpass', ff0: 2400, ff1: 500 },
      { w: 'triangle', f0: 333, f1: 302, dur: 0.6, a: 0.003, v: 0.04, ft: 'lowpass', ff0: 2400, ff1: 500 },
    ],
  },
  lattice: {
    label: 'Treillis — arpège cristallin',
    every: [3.5, 5],
    range: 600,
    call: [
      { w: 'triangle', f0: 523, dur: 0.08, v: 0.035 },
      { w: 'triangle', f0: 587, dur: 0.08, at: 0.06, v: 0.035 },
      { w: 'triangle', f0: 698, dur: 0.08, at: 0.12, v: 0.035 },
      { w: 'triangle', f0: 587, dur: 0.12, at: 0.18, v: 0.03 },
    ],
  },
  horizon: {
    label: 'Horizon — bourdon profond qui gonfle',
    every: [4.5, 6.5],
    range: 700,
    call: [
      { w: 'sine', f0: 146, dur: 0.9, a: 0.35, v: 0.07 },
      { w: 'sine', f0: 219, dur: 0.9, a: 0.35, v: 0.04 },
      { w: 'sine', f0: 292, dur: 0.7, a: 0.35, v: 0.02 },
    ],
  },
  pendulum: {
    label: "Pendule — tic-tac d'horloge",
    every: [2.5, 3.5],
    range: 650,
    call: [
      { w: 'triangle', f0: 1200, dur: 0.03, v: 0.05, ft: 'lowpass', ff0: 3000 },
      { w: 'triangle', f0: 900, dur: 0.03, at: 0.32, v: 0.05, ft: 'lowpass', ff0: 3000 },
    ],
  },
  glaive: {
    label: 'Glaive — lame qui tournoie',
    every: [3, 4.5],
    range: 600,
    call: [
      { w: 'noise', dur: 0.14, a: 0.05, v: 0.03, ft: 'bandpass', ff0: 700, ff1: 2000, q: 2 },
      { w: 'noise', dur: 0.14, at: 0.14, a: 0.05, v: 0.03, ft: 'bandpass', ff0: 2000, ff1: 700, q: 2 },
      { w: 'sine', f0: 240, f1: 300, dur: 0.28, a: 0.05, v: 0.04 },
    ],
  },
  dredge: {
    label: 'Drague — ping sonar + bulle grave',
    every: [4, 6],
    range: 700,
    call: [
      { w: 'sine', f0: 1046, dur: 0.6, a: 0.005, v: 0.04 },
      { w: 'sine', f0: 65, f1: 98, dur: 0.18, at: 0.05, v: 0.12 },
    ],
  },
};

/** Per-type loudness balance applied on top of the raw calls (thin high calls up, deep ones down). */
const CALL_LOUDNESS: Record<string, number> = {
  pendulum: 2.2,
  lattice: 1.7,
  parasite: 1.5,
  turret: 1.5,
  coil: 1.5,
  cutter: 1.4,
  lens: 1.5,
  alarm: 1.3,
  glaive: 1.3,
  drone: 1.2,
  sentinel: 0.85,
  shield: 0.85,
  magnet: 0.85,
};

export const ENEMY_CALLS: Record<string, EnemyCall> = Object.fromEntries(
  Object.entries(ENEMY_CALL_DEFS).map(([kind, def]) => {
    const k = CALL_LOUDNESS[kind] ?? 1;
    return [kind, { ...def, call: def.call.map((v) => ({ ...v, v: v.v * k })) }];
  })
);

/** The same call, slowed and falling: played once when that robot is destroyed. */
export function enemyDeathCall(kind: string): SfxPatch | null {
  const def = ENEMY_CALLS[kind];
  if (!def) return null;
  return def.call.map((v) => {
    if (v.w === 'noise') return { ...v, dur: v.dur * 1.6, v: v.v * 0.8 };
    const f0 = v.f0 ?? 440;
    return { ...v, f0, f1: f0 * 0.32, dur: Math.max(0.25, v.dur * 2), v: v.v * 0.9, a: 0.004 };
  });
}
